import Phaser from 'phaser';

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

const FEET_ORIGIN_Y = 636 / 640;

export class Any {
  readonly sprite: Phaser.GameObjects.Sprite;
  private expression: AnyExpression = 'normal';

  constructor(scene: Phaser.Scene, x: number, floorY: number, height: number) {
    const scale = height / 640;
    scene.add.ellipse(x, floorY - 2, 300 * scale, 54 * scale, 0x4a2f2a, 0.16).setDepth(1);
    this.sprite = scene.add.sprite(x, floorY, 'any_normal').setOrigin(0.5, FEET_ORIGIN_Y).setDepth(2);
    this.sprite.setScale(scale);
    this.startBreathing();
  }

  setExpression(expression: AnyExpression): void {
    this.expression = expression;
    this.sprite.setTexture(`any_${expression}`);
  }

  getExpression(): AnyExpression {
    return this.expression;
  }

  private startBreathing(): void {
    this.sprite.scene.tweens.add({
      targets: this.sprite,
      scaleY: { from: this.sprite.scaleY, to: this.sprite.scaleY * 0.985 },
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
