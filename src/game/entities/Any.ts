import Phaser from 'phaser';
import {
  ANY_EXPRESSION_FRAMES,
  ANY_FRAMES,
  ANY_MOUTH_OFFSET,
  ANY_POSES,
  ANY_SLEEP_HEIGHT,
  type AnyExpression,
  type Pose,
} from '../../content/assets';
import { playSfx } from '../audio';

export type { AnyExpression, Pose } from '../../content/assets';

const BREATH_DEPTH = 0.9925;
const BREATH_MS = 3200;
const HOP_PX = 24;
const EAT_OPEN_MS = 320;
const EAT_CHEW_MS = 150;
const EAT_CHEW_AUDIO_MS = 1541;
const NAA_COOLDOWN_MS = 350;
const PET_SOUND_COOLDOWN_MS = 600;
const REFUSE_NO_DELAY_MS = 260;
const REFUSE_CLOSE_MS = 500;
export const EAT_TOTAL_MS = EAT_OPEN_MS + EAT_CHEW_AUDIO_MS;

export interface BedSpot {
  x: number;
  y: number;
}

export class Any {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly home: { x: number; y: number; height: number };
  private x: number;
  private y: number;
  private expression: AnyExpression = 'normal';
  private sleeping = false;
  private mouthOpen = false;
  private eating = false;
  private eatTimers: Phaser.Time.TimerEvent[] = [];
  private pose: Pose = ANY_POSES.awake;
  private baseScale = 1;
  private visibleH = 0;
  private breath = { k: 1 };
  private breathTween: Phaser.Tweens.Tween | null = null;
  private hopTween: Phaser.Tweens.Tween | null = null;
  private destroyed = false;
  private lastNaaAt = -Infinity;
  private lastPetSoundAt = -Infinity;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    floorY: number,
    height: number,
  ) {
    this.home = { x, y: floorY, height };
    this.x = x;
    this.y = floorY;
    this.shadow = scene.add.ellipse(x, floorY - 2, 1, 1, 0x4a2f2a, 0.16).setDepth(1);
    this.sprite = scene.add.sprite(x, floorY, ANY_FRAMES.normal).setDepth(2);
    this.applyPose(height / ANY_POSES.awake.contentH);
    this.refreshFrame();
    this.startBreathing();
  }

  isVisible(): boolean {
    return this.sprite.visible;
  }

  setHidden(hidden: boolean): void {
    this.sprite.setVisible(!hidden);
    this.shadow.setVisible(!hidden);
  }

  setExpression(expression: AnyExpression): void {
    this.expression = expression;
    this.refreshFrame();
  }

  setSleeping(sleeping: boolean, bed?: BedSpot): void {
    if (this.sleeping === sleeping) return;
    this.sleeping = sleeping;
    this.mouthOpen = false;
    this.stopEating();
    this.killTween(this.hopTween);
    this.hopTween = null;
    if (sleeping) {
      this.stopBreathing();
      this.x = bed ? bed.x : this.home.x;
      this.y = bed ? bed.y : this.home.y;
      this.applyPose(ANY_SLEEP_HEIGHT / ANY_POSES.sleep.contentH);
    } else {
      this.x = this.home.x;
      this.y = this.home.y;
      this.applyPose(this.home.height / ANY_POSES.awake.contentH);
      this.startBreathing();
    }
    this.refreshFrame();
  }

  playEat(drink: boolean): void {
    if (this.sleeping || this.destroyed || !this.sprite.visible) return;
    this.stopEating();
    const wasOpen = this.mouthOpen;
    this.eating = true;
    this.mouthOpen = false;
    this.sprite.setTexture(ANY_FRAMES.mouth);
    if (!wasOpen) this.playNaa();
    this.later(() => playSfx(this.scene, 'eat', 0.6), EAT_OPEN_MS);
    this.later(() => {
      let flip = false;
      const chew = this.scene.time.addEvent({
        delay: EAT_CHEW_MS,
        repeat: Math.ceil((EAT_TOTAL_MS - EAT_OPEN_MS) / EAT_CHEW_MS),
        callback: () => {
          if (!this.eating) return;
          flip = !flip;
          this.sprite.setTexture(flip ? ANY_FRAMES.eat2 : ANY_FRAMES.eat1);
        },
      });
      this.eatTimers.push(chew);
    }, EAT_OPEN_MS);
    this.later(() => {
      if (drink) playSfx(this.scene, 'drink', 0.6);
      this.stopEating();
    }, EAT_TOTAL_MS);
  }

  openMouth(open: boolean): void {
    if (this.eating || this.sleeping || this.mouthOpen === open) return;
    this.mouthOpen = open;
    if (open) this.playNaa();
    this.refreshFrame();
  }

  refuse(): void {
    if (this.sleeping || this.destroyed || this.eating || !this.sprite.visible) return;
    this.openMouth(true);
    this.later(() => {
      if (!this.eating) this.openMouth(false);
    }, REFUSE_CLOSE_MS);
    this.later(() => {
      if (!this.destroyed) playSfx(this.scene, 'no', 0.6);
    }, REFUSE_NO_DELAY_MS);
  }

  react(): void {
    if (this.sleeping || this.destroyed || !this.sprite.visible) return;
    if (this.scene.time.now - this.lastPetSoundAt >= PET_SOUND_COOLDOWN_MS) {
      this.lastPetSoundAt = this.scene.time.now;
      playSfx(this.scene, Phaser.Math.RND.pick(['pet_1', 'pet_2']), 0.6);
    }
    this.killTween(this.hopTween);
    this.sprite.y = this.y;
    this.hopTween = this.scene.tweens.add({
      targets: this.sprite,
      y: this.y - HOP_PX,
      duration: 180,
      yoyo: true,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.sprite.y = this.y;
        this.hopTween = null;
      },
    });
  }

  mouthWorld(): { x: number; y: number } {
    return { x: this.x, y: this.y - this.visibleH * ANY_MOUTH_OFFSET };
  }

  bounds(): { x: number; y: number; width: number; height: number } {
    const halfW = this.pose.contentW * this.baseScale * 0.5;
    const top = this.y - this.visibleH;
    return { x: this.x - halfW, y: top, width: halfW * 2, height: this.visibleH };
  }

  containsPoint(wx: number, wy: number): boolean {
    if (!this.sprite.visible) return false;
    const b = this.bounds();
    return wx >= b.x && wx <= b.x + b.width && wy >= b.y && wy <= b.y + b.height + 8;
  }

  destroy(): void {
    this.destroyed = true;
    this.eating = false;
    for (const timer of this.eatTimers) timer.remove();
    this.eatTimers = [];
    this.killTween(this.breathTween);
    this.breathTween = null;
    this.killTween(this.hopTween);
    this.hopTween = null;
    this.sprite.destroy();
    this.shadow.destroy();
  }

  private applyPose(scale: number): void {
    this.pose = this.sleeping ? ANY_POSES.sleep : ANY_POSES.awake;
    this.baseScale = scale;
    this.sprite.setOrigin(this.pose.originX, this.pose.originY);
    this.sprite.setPosition(this.x, this.y);
    this.visibleH = this.pose.contentH * scale;
    this.applyScale();
    this.shadow.setPosition(this.x, this.y - 2);
    this.shadow.setScale(this.pose.contentW * scale * 0.86, this.pose.contentW * scale * 0.14);
  }

  private applyScale(): void {
    this.sprite.scaleX = this.baseScale;
    this.sprite.scaleY = this.baseScale * this.breath.k;
  }

  private refreshFrame(): void {
    if (this.destroyed || this.eating) return;
    let key: string;
    if (this.sleeping) key = ANY_FRAMES.sleep;
    else if (this.mouthOpen) key = ANY_FRAMES.mouth;
    else key = ANY_EXPRESSION_FRAMES[this.expression];
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  private startBreathing(): void {
    this.stopBreathing();
    this.breath.k = 1;
    this.applyScale();
    this.breathTween = this.scene.tweens.add({
      targets: this.breath,
      k: BREATH_DEPTH,
      duration: BREATH_MS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.applyScale(),
    });
  }

  private stopBreathing(): void {
    this.killTween(this.breathTween);
    this.breathTween = null;
  }

  private killTween(tween: Phaser.Tweens.Tween | null): void {
    if (tween && tween.parent) tween.remove();
  }

  private playNaa(): void {
    if (this.scene.time.now - this.lastNaaAt < NAA_COOLDOWN_MS) return;
    this.lastNaaAt = this.scene.time.now;
    playSfx(this.scene, 'naa', 0.55);
  }

  private later(fn: () => void, delay: number): void {
    this.eatTimers.push(
      this.scene.time.delayedCall(delay, () => {
        if (!this.destroyed) fn();
      }),
    );
  }

  private stopEating(): void {
    for (const timer of this.eatTimers) timer.remove();
    this.eatTimers = [];
    if (!this.eating) return;
    this.eating = false;
    if (!this.sleeping && !this.destroyed) this.refreshFrame();
  }
}
