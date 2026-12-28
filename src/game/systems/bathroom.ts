import Phaser from 'phaser';
import type { BathSpots } from '../../content/rooms';
import { addStat, getState } from '../../core/state';
import type { Any } from '../entities/Any';

const BUBBLE_TEXTURE = 'burbuja';
const DROP_TEXTURE = 'gotita';
const SOAP_HALF = { x: 68, y: 60 };
const SOAP_OFFSET_Y = -66;
const SHOWER_HALF = { x: 62, y: 100 };
const SHOWER_OFFSET_Y = -110;
const SOAP_WIDTH = 160;
const SOAP_HEIGHT = 131;
const SHOWER_WIDTH = 138;
const SHOWER_HEIGHT = 220;
const SHOWER_HEAD_X = 18;
const SHOWER_HEAD_Y = -142;
const SUDS_COUNT = 20;
const BUBBLE_CLEAN = 5;
const BUBBLE_DROP_MS = 130;
const DROP_SPAWN_MS = 55;
const SOAP_SUDS_MS = 45;
const DRAG_TOLERANCE = 8;
const MAX_ALPHA = 0.92;
const HOME_MS = 240;
const BUBBLE_FALL_MS = 480;
const DROP_FALL_MS = 420;

interface Bubble {
  sprite: Phaser.GameObjects.Image;
  float: Phaser.Tweens.Tween;
}

type DragKind = 'soap' | 'shower';

function ensureTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(BUBBLE_TEXTURE)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 0.3);
    g.fillCircle(32, 32, 28);
    g.lineStyle(3, 0xffffff, 0.95);
    g.strokeCircle(32, 32, 27);
    g.lineStyle(2, 0xaee6ff, 0.9);
    g.strokeCircle(32, 32, 21);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(22, 21, 7);
    g.fillStyle(0x9fe8ff, 0.55);
    g.fillCircle(42, 43, 5);
    g.generateTexture(BUBBLE_TEXTURE, 64, 64);
    g.destroy();
  }
  if (!scene.textures.exists(DROP_TEXTURE)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x62cbf5, 0.95);
    g.fillCircle(16, 23, 10);
    g.fillTriangle(16, 2, 6, 22, 26, 22);
    g.fillStyle(0xffffff, 0.75);
    g.fillCircle(12, 24, 3.5);
    g.generateTexture(DROP_TEXTURE, 32, 38);
    g.destroy();
  }
}

export class Bathroom {
  private readonly soap: Phaser.GameObjects.Image;
  private readonly shower: Phaser.GameObjects.Image;
  private readonly soapHome: { x: number; y: number };
  private readonly showerHome: { x: number; y: number };
  private readonly bubbles: Bubble[] = [];
  private readonly drops: Phaser.GameObjects.Image[] = [];
  private drag: DragKind | null = null;
  private grab = { x: 0, y: 0 };
  private downAt = { x: 0, y: 0 };
  private pointer = { x: 0, y: 0 };
  private moved = false;
  private soapTween: Phaser.Tweens.Tween | null = null;
  private showerTween: Phaser.Tweens.Tween | null = null;
  private rinseAccum = 0;
  private dropAccum = 0;
  private soapAccum = 0;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly any: Any,
    spots: BathSpots,
  ) {
    ensureTextures(scene);
    this.soapHome = { ...spots.soap };
    this.showerHome = { ...spots.shower };
    this.soap = scene.add
      .image(spots.soap.x, spots.soap.y, 'soap')
      .setOrigin(0.5, 1)
      .setDisplaySize(SOAP_WIDTH, SOAP_HEIGHT)
      .setDepth(4);
    this.shower = scene.add
      .image(spots.shower.x, spots.shower.y, 'shower')
      .setOrigin(0.5, 1)
      .setDisplaySize(SHOWER_WIDTH, SHOWER_HEIGHT)
      .setDepth(5);
  }

  isBusy(): boolean {
    return this.drag !== null;
  }

  overObject(wx: number, wy: number): boolean {
    return this.hitSoap(wx, wy) || this.hitShower(wx, wy);
  }

  pointerDown(wx: number, wy: number): boolean {
    if (this.drag) return true;
    if (this.hitSoap(wx, wy)) {
      this.beginDrag('soap', wx, wy);
      return true;
    }
    if (this.hitShower(wx, wy)) {
      this.beginDrag('shower', wx, wy);
      return true;
    }
    return false;
  }

  pointerMove(wx: number, wy: number): void {
    this.pointer.x = wx;
    this.pointer.y = wy;
    if (!this.drag) return;
    const target = this.drag === 'soap' ? this.soap : this.shower;
    target.setPosition(wx + this.grab.x, wy + this.grab.y);
    if (Phaser.Math.Distance.Between(this.downAt.x, this.downAt.y, wx, wy) > DRAG_TOLERANCE) this.moved = true;
  }

  pointerUp(wx: number, wy: number): void {
    if (!this.drag) return;
    const kind = this.drag;
    this.drag = null;
    this.pointer.x = wx;
    this.pointer.y = wy;
    this.soapAccum = 0;
    if (kind === 'soap') {
      if (!this.moved) this.applySuds();
      this.returnHome(this.soap, this.soapHome, 'soap');
      return;
    }
    this.rinseAccum = 0;
    this.dropAccum = 0;
    this.returnHome(this.shower, this.showerHome, 'shower');
  }

  cancel(): void {
    this.drag = null;
    this.soapAccum = 0;
    this.rinseAccum = 0;
    this.dropAccum = 0;
    this.returnHome(this.soap, this.soapHome, 'soap', true);
    this.returnHome(this.shower, this.showerHome, 'shower', true);
  }

  update(_time: number, delta: number): void {
    if (this.destroyed) return;
    if (this.drag === 'soap') {
      if (!this.any.containsPoint(this.pointer.x, this.pointer.y) || this.bubbles.length >= SUDS_COUNT) {
        this.soapAccum = 0;
        return;
      }
      this.soapAccum += delta;
      while (this.soapAccum >= SOAP_SUDS_MS && this.bubbles.length < SUDS_COUNT) {
        this.soapAccum -= SOAP_SUDS_MS;
        this.addSudsAt(this.pointer.x, this.pointer.y);
      }
      return;
    }
    this.soapAccum = 0;
    if (this.drag !== 'shower') {
      this.rinseAccum = 0;
      this.dropAccum = 0;
      return;
    }
    if (!this.any.containsPoint(this.pointer.x, this.pointer.y)) {
      this.rinseAccum = 0;
      this.dropAccum = 0;
      return;
    }
    this.dropAccum += delta;
    while (this.dropAccum >= DROP_SPAWN_MS) {
      this.dropAccum -= DROP_SPAWN_MS;
      this.spawnDrop();
    }
    if (this.bubbles.length === 0) {
      this.rinseAccum = 0;
      return;
    }
    this.rinseAccum += delta;
    while (this.rinseAccum >= BUBBLE_DROP_MS && this.bubbles.length > 0) {
      this.rinseAccum -= BUBBLE_DROP_MS;
      this.dropBubble();
      addStat('limpieza', BUBBLE_CLEAN);
      if (getState().stats.limpieza >= 100) {
        this.dropRemainingBubbles();
        this.rinseAccum = 0;
        break;
      }
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.killTween(this.soapTween);
    this.killTween(this.showerTween);
    this.soapTween = null;
    this.showerTween = null;
    for (const bubble of [...this.bubbles]) this.destroyBubble(bubble);
    this.bubbles.length = 0;
    for (const drop of [...this.drops]) drop.destroy();
    this.drops.length = 0;
    this.soap.destroy();
    this.shower.destroy();
  }

  private beginDrag(kind: DragKind, wx: number, wy: number): void {
    const target = kind === 'soap' ? this.soap : this.shower;
    this.killTween(kind === 'soap' ? this.soapTween : this.showerTween);
    if (kind === 'soap') this.soapTween = null;
    else this.showerTween = null;
    this.drag = kind;
    this.moved = false;
    this.downAt = { x: wx, y: wy };
    this.pointer = { x: wx, y: wy };
    this.grab = { x: target.x - wx, y: target.y - wy };
    this.rinseAccum = 0;
    this.dropAccum = 0;
    this.soapAccum = 0;
    target.setDepth(6);
  }

  private hitSoap(wx: number, wy: number): boolean {
    return (
      Math.abs(wx - this.soap.x) <= SOAP_HALF.x &&
      Math.abs(wy - (this.soap.y + SOAP_OFFSET_Y)) <= SOAP_HALF.y
    );
  }

  private hitShower(wx: number, wy: number): boolean {
    return (
      Math.abs(wx - this.shower.x) <= SHOWER_HALF.x &&
      Math.abs(wy - (this.shower.y + SHOWER_OFFSET_Y)) <= SHOWER_HALF.y
    );
  }

  private applySuds(): void {
    if (this.destroyed || !this.any.isVisible()) return;
    const missing = SUDS_COUNT - this.bubbles.length;
    if (missing <= 0) return;
    const bounds = this.any.bounds();
    for (let i = 0; i < missing; i += 1) {
      const marginX = 18;
      const marginTop = 24;
      const marginBottom = 24;
      const x = bounds.x + marginX + Math.random() * Math.max(1, bounds.width - marginX * 2);
      const y = bounds.y + marginTop + Math.random() * Math.max(1, bounds.height - marginTop - marginBottom);
      this.spawnBubble(x, y);
    }
  }

  private addSudsAt(wx: number, wy: number): void {
    if (this.destroyed || !this.any.isVisible() || this.bubbles.length >= SUDS_COUNT) return;
    const bounds = this.any.bounds();
    const marginX = 18;
    const marginY = 24;
    const x = Phaser.Math.Clamp(
      wx + Phaser.Math.Between(-26, 26),
      bounds.x + marginX,
      bounds.x + bounds.width - marginX,
    );
    const y = Phaser.Math.Clamp(
      wy + Phaser.Math.Between(-22, 22),
      bounds.y + marginY,
      bounds.y + bounds.height - marginY,
    );
    this.spawnBubble(x, y);
  }

  private spawnBubble(x: number, y: number): void {
    const scale = Phaser.Math.FloatBetween(0.42, 1.12);
    const sprite = this.scene.add.image(x, y, BUBBLE_TEXTURE).setDepth(7).setScale(scale).setAlpha(0);
    this.scene.tweens.add({ targets: sprite, alpha: MAX_ALPHA, duration: 160 });
    const float = this.scene.tweens.add({
      targets: sprite,
      y: y - Phaser.Math.Between(5, 16),
      duration: Phaser.Math.Between(900, 1600),
      delay: Phaser.Math.Between(0, 240),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.bubbles.push({ sprite, float });
  }

  private dropBubble(): void {
    const bubble = this.bubbles.shift();
    if (bubble) this.fallBubble(bubble);
  }

  private dropRemainingBubbles(): void {
    for (const bubble of this.bubbles.splice(0)) this.fallBubble(bubble);
  }

  private fallBubble(bubble: Bubble): void {
    this.killTween(bubble.float);
    const { sprite } = bubble;
    this.scene.tweens.add({
      targets: sprite,
      x: sprite.x + Phaser.Math.Between(-26, 26),
      y: sprite.y + Phaser.Math.Between(150, 240),
      alpha: 0,
      scale: sprite.scale * 1.2,
      duration: BUBBLE_FALL_MS,
      ease: 'Sine.easeIn',
      onComplete: () => sprite.destroy(),
    });
  }

  private destroyBubble(bubble: Bubble): void {
    this.killTween(bubble.float);
    bubble.sprite.destroy();
  }

  private spawnDrop(): void {
    const x = this.shower.x + SHOWER_HEAD_X + Phaser.Math.Between(-22, 22);
    const y = this.shower.y + SHOWER_HEAD_Y;
    const drop = this.scene.add
      .image(x, y, DROP_TEXTURE)
      .setDepth(6)
      .setScale(Phaser.Math.FloatBetween(0.45, 0.8))
      .setAlpha(0.95);
    this.drops.push(drop);
    this.scene.tweens.add({
      targets: drop,
      x: x + Phaser.Math.Between(-34, 34),
      y: y + Phaser.Math.Between(130, 220),
      alpha: 0,
      duration: DROP_FALL_MS,
      ease: 'Quad.easeIn',
      onComplete: () => {
        const index = this.drops.indexOf(drop);
        if (index >= 0) this.drops.splice(index, 1);
        drop.destroy();
      },
    });
  }

  private returnHome(
    target: Phaser.GameObjects.Image,
    home: { x: number; y: number },
    kind: DragKind,
    instant = false,
  ): void {
    this.killTween(kind === 'soap' ? this.soapTween : this.showerTween);
    if (kind === 'soap') this.soapTween = null;
    else this.showerTween = null;
    const tween = this.scene.tweens.add({
      targets: target,
      x: home.x,
      y: home.y,
      duration: instant ? 0 : HOME_MS,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (kind === 'soap') {
          if (this.soapTween === tween) this.soapTween = null;
        } else if (this.showerTween === tween) {
          this.showerTween = null;
        }
        target.setDepth(kind === 'soap' ? 4 : 5);
      },
    });
    if (kind === 'soap') this.soapTween = tween;
    else this.showerTween = tween;
  }

  private killTween(tween: Phaser.Tweens.Tween | null): void {
    if (tween && tween.parent) tween.remove();
  }
}
