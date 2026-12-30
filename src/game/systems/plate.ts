import Phaser from 'phaser';
import { FOOD_LAYOUT, foodImageUrl } from '../../content/assets';
import { FOODS, FOODS_BY_ID, foodTexture, type Food } from '../../content/foods';
import { feedAny } from '../../core/actions/eating';
import { emit } from '../../core/events';
import { EAT_TOTAL_MS } from '../entities/Any';

export const BITE_RADIUS = FOOD_LAYOUT.biteRadius;
const MISSING_TEXTURE = 'food_missing';

let lastFoodId: string = FOODS[0]?.id ?? '';
let activePlate: FoodPlate | null = null;
const warnedMissing = new Set<string>();

function defaultFood(): Food | null {
  const remembered = FOODS_BY_ID.get(lastFoodId);
  if (remembered) return remembered;
  const fallback = FOODS[0] ?? null;
  if (fallback) lastFoodId = fallback.id;
  return fallback;
}

function warnMissingFood(id: string): void {
  if (warnedMissing.has(id)) return;
  warnedMissing.add(id);
  console.warn(`[food] falta el sprite de "${id}" (assets/comida/${id}.webp)`);
}

function ensureMissingTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(MISSING_TEXTURE)) return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fdf3e6';
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#96432a';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#3b2433';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 64, 68);
  }
  scene.textures.addCanvas(MISSING_TEXTURE, canvas);
}

export function setPlateFoodById(id: string): boolean {
  if (!activePlate) return false;
  return activePlate.setFood(id);
}

export class FoodPlate {
  private readonly container: Phaser.GameObjects.Container;
  private readonly food: Phaser.GameObjects.Image;
  private readonly home: { x: number; y: number };
  private foodDef: Food | null;
  private isDragging = false;
  private nearMouth = false;
  private eating = false;
  private grab = { x: 0, y: 0 };
  private returnTween: Phaser.Tweens.Tween | null = null;
  private showTimer: Phaser.Time.TimerEvent | null = null;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
  ) {
    this.home = { x, y };
    this.foodDef = defaultFood();

    this.food = scene.add.image(0, FOOD_LAYOUT.centerY, '__WHITE').setVisible(false);
    this.food.setDisplaySize(FOOD_LAYOUT.size, FOOD_LAYOUT.size);

    this.container = scene.add.container(x, y, [this.food]).setDepth(4);
    activePlate = this;
    if (this.foodDef) this.setFood(this.foodDef.id);
    else this.food.setVisible(false);
  }

  get dragging(): boolean {
    return this.isDragging;
  }

  get currentFood(): Food | null {
    return this.foodDef;
  }

  setFood(id: string): boolean {
    const def = FOODS_BY_ID.get(id);
    if (!def) return false;
    this.foodDef = def;
    lastFoodId = id;
    this.applyFoodTexture(def.id);
    return true;
  }

  containsPoint(wx: number, wy: number): boolean {
    if (this.eating || !this.foodDef) return false;
    const dx = wx - this.container.x;
    const dy = wy - this.container.y;
    return (
      Math.abs(dx) <= FOOD_LAYOUT.hitHalfW && dy >= FOOD_LAYOUT.hitTop && dy <= FOOD_LAYOUT.hitBottom
    );
  }

  beginDrag(wx: number, wy: number): void {
    if (this.eating || !this.foodDef) return;
    this.killReturnTween();
    this.isDragging = true;
    this.grab = { x: this.container.x - wx, y: this.container.y - wy };
  }

  drag(wx: number, wy: number, mouth: { x: number; y: number }): void {
    if (!this.isDragging || !this.foodDef) return;
    this.container.setPosition(wx + this.grab.x, wy + this.grab.y);
    const cx = this.container.x;
    const cy = this.container.y + FOOD_LAYOUT.centerY;
    const near = Phaser.Math.Distance.Between(cx, cy, mouth.x, mouth.y) <= BITE_RADIUS;
    if (near !== this.nearMouth) {
      this.nearMouth = near;
      emit('any:mouth', near);
    }
  }

  endDrag(mouth: { x: number; y: number }): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    const cx = this.container.x;
    const cy = this.container.y + FOOD_LAYOUT.centerY;
    const near =
      this.foodDef !== null && Phaser.Math.Distance.Between(cx, cy, mouth.x, mouth.y) <= BITE_RADIUS;
    if (near && this.foodDef) {
      this.nearMouth = false;
      const result = feedAny(this.foodDef);
      if (result === 'ate') this.hideForEating();
    } else if (this.nearMouth) {
      this.nearMouth = false;
      emit('any:mouth', false);
    }
    this.returnHome();
  }

  cancelDrag(): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.nearMouth) {
      this.nearMouth = false;
      emit('any:mouth', false);
    }
    this.returnHome();
  }

  destroy(): void {
    this.destroyed = true;
    this.clearShowTimer();
    this.killReturnTween();
    if (activePlate === this) activePlate = null;
    this.container.destroy(true);
  }

  private hideForEating(): void {
    this.clearShowTimer();
    this.eating = true;
    this.food.setVisible(false);
    this.showTimer = this.scene.time.delayedCall(EAT_TOTAL_MS, () => {
      this.showTimer = null;
      this.eating = false;
      if (!this.destroyed && this.foodDef) this.food.setVisible(true);
    });
  }

  private clearShowTimer(): void {
    if (this.showTimer) this.showTimer.remove();
    this.showTimer = null;
  }

  private returnHome(): void {
    this.killReturnTween();
    this.returnTween = this.scene.tweens.add({
      targets: this.container,
      x: this.home.x,
      y: this.home.y,
      duration: 260,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.returnTween = null;
      },
    });
  }

  private killReturnTween(): void {
    if (this.returnTween && this.returnTween.parent) this.returnTween.remove();
    this.returnTween = null;
  }

  private applyFoodTexture(id: string): void {
    const key = foodTexture(id);
    if (this.scene.textures.exists(key)) {
      this.showTexture(key);
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (this.destroyed || !img.width) return;
      if (!this.scene.textures.exists(key)) this.scene.textures.addImage(key, img);
      if (this.foodDef?.id === id) this.showTexture(key);
    };
    img.onerror = () => {
      if (this.destroyed) return;
      warnMissingFood(id);
      ensureMissingTexture(this.scene);
      if (this.foodDef?.id === id) this.showTexture(MISSING_TEXTURE);
    };
    img.src = foodImageUrl(id);
  }

  private showTexture(key: string): void {
    this.food.setTexture(key);
    this.food.setDisplaySize(FOOD_LAYOUT.size, FOOD_LAYOUT.size);
    this.food.setVisible(!this.eating && this.foodDef !== null);
  }
}
