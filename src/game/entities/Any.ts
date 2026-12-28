import Phaser from 'phaser';
import type { Stats } from '../../content/stats';
import { worldToScreen } from '../systems/camera';

export const ANY_FRAMES = [
  'any_normal',
  'any_aburrida',
  'any_enojada',
  'any_triste',
  'any_enferma',
  'any_somnolienta',
  'any_boca_abierta',
  'any_comiendo_frame1',
  'any_comiendo_frame2',
  'any_durmiendo',
] as const;

export type AnyFrame = (typeof ANY_FRAMES)[number];

export type AnyExpression =
  | 'normal'
  | 'aburrida'
  | 'enojada'
  | 'triste'
  | 'enferma'
  | 'somnolienta';

export interface Pose {
  originX: number;
  originY: number;
  contentW: number;
  contentH: number;
}

const POSES: Record<'awake' | 'sleep', Pose> = {
  awake: { originX: 317.5 / 640, originY: 636 / 640, contentW: 348, contentH: 624 },
  sleep: { originX: 208 / 475, originY: 475 / 475, contentW: 394, contentH: 403 },
};

export const MOUTH_OFFSET = 0.62;
export const SLEEP_HEIGHT = 375;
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

export function expressionFor(stats: Stats): AnyExpression {
  if (stats.salud < 30) return 'enferma';
  if (stats.sueno < 20) return 'somnolienta';
  if (stats.hambre < 30 || stats.sed < 30) return 'enojada';
  if (stats.felicidad < 20) return 'triste';
  if (stats.felicidad < 40) return 'aburrida';
  return 'normal';
}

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
  private pose: Pose = POSES.awake;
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
    this.sprite = scene.add.sprite(x, floorY, 'any_normal').setDepth(2);
    this.applyPose(height / POSES.awake.contentH);
    this.refreshFrame();
    this.startBreathing();
  }

  isSleeping(): boolean {
    return this.sleeping;
  }

  isVisible(): boolean {
    return this.sprite.visible;
  }

  setHidden(hidden: boolean): void {
    this.sprite.setVisible(!hidden);
    this.shadow.setVisible(!hidden);
  }

  getExpression(): AnyExpression {
    return this.expression;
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
      this.applyPose(SLEEP_HEIGHT / POSES.sleep.contentH);
    } else {
      this.x = this.home.x;
      this.y = this.home.y;
      this.applyPose(this.home.height / POSES.awake.contentH);
      this.startBreathing();
    }
    this.refreshFrame();
  }

  playEat(drink: boolean): void {
    if (this.sleeping) return;
    this.stopEating();
    const wasOpen = this.mouthOpen;
    this.eating = true;
    this.mouthOpen = false;
    this.sprite.setTexture('any_boca_abierta');
    if (!wasOpen) this.playNaa();
    this.later(() => this.scene.sound.play('eat', { volume: 0.6 }), EAT_OPEN_MS);
    this.later(() => {
      let flip = false;
      const chew = this.scene.time.addEvent({
        delay: EAT_CHEW_MS,
        repeat: Math.ceil((EAT_TOTAL_MS - EAT_OPEN_MS) / EAT_CHEW_MS),
        callback: () => {
          if (!this.eating) return;
          flip = !flip;
          this.sprite.setTexture(flip ? 'any_comiendo_frame2' : 'any_comiendo_frame1');
        },
      });
      this.eatTimers.push(chew);
    }, EAT_OPEN_MS);
    this.later(() => {
      if (drink) this.scene.sound.play('drink', { volume: 0.6 });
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
    if (this.sleeping || this.destroyed || this.eating) return;
    this.openMouth(true);
    this.later(() => {
      if (!this.eating) this.openMouth(false);
    }, REFUSE_CLOSE_MS);
    this.later(() => {
      if (!this.destroyed) this.scene.sound.play('no', { volume: 0.6 });
    }, REFUSE_NO_DELAY_MS);
  }

  react(): void {
    if (this.sleeping || this.destroyed) return;
    if (this.scene.time.now - this.lastPetSoundAt >= PET_SOUND_COOLDOWN_MS) {
      this.lastPetSoundAt = this.scene.time.now;
      this.scene.sound.play(Phaser.Math.RND.pick(['pet_1', 'pet_2']), { volume: 0.6 });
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
    return { x: this.x, y: this.y - this.visibleH * MOUTH_OFFSET };
  }

  mouthScreen(): { x: number; y: number } {
    const mouth = this.mouthWorld();
    return worldToScreen(this.scene, mouth.x, mouth.y);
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
    this.eatTimers = [];
    this.killTween(this.breathTween);
    this.breathTween = null;
    this.killTween(this.hopTween);
    this.hopTween = null;
    this.sprite.destroy();
    this.shadow.destroy();
  }

  private applyPose(scale: number): void {
    this.pose = this.sleeping ? POSES.sleep : POSES.awake;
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
    if (this.sleeping) key = 'any_durmiendo';
    else if (this.mouthOpen) key = 'any_boca_abierta';
    else key = `any_${this.expression}`;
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
    this.scene.sound.play('naa', { volume: 0.55 });
  }

  private later(fn: () => void, delay: number): void {
    this.eatTimers.push(this.scene.time.delayedCall(delay, fn));
  }

  private stopEating(): void {
    for (const timer of this.eatTimers) timer.remove();
    this.eatTimers = [];
    if (!this.eating) return;
    this.eating = false;
    if (!this.sleeping && !this.destroyed) this.refreshFrame();
  }
}
