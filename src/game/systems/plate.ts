import Phaser from 'phaser';
import { FOODS_BY_ID, foodTexture, type Food } from '../../content/foods';
import { feedAny } from '../../core/actions/eating';
import { emit } from '../../core/events';
import { EAT_TOTAL_MS } from '../entities/Any';

export const BITE_RADIUS = 100;
const DEFAULT_FOOD_ID = 'agua';
const FOOD_SIZE = 145;
const FOOD_CENTER_Y = -55;
const HIT_HALF_W = 88;
const HIT_TOP = -120;
const HIT_BOTTOM = 45;

let lastFoodId: string = DEFAULT_FOOD_ID;
let activePlate: FoodPlate | null = null;

export function currentPlateFoodId(): string {
  return lastFoodId;
}

export function setPlateFoodById(id: string): boolean {
  if (!activePlate) return false;
  return activePlate.setFood(id);
}

export class FoodPlate {
  private readonly container: Phaser.GameObjects.Container;
  private readonly food: Phaser.GameObjects.Image;
  private readonly home: { x: number; y: number };
  private foodDef: Food;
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
    this.foodDef = FOODS_BY_ID.get(lastFoodId) ?? (FOODS_BY_ID.get(DEFAULT_FOOD_ID) as Food);

    this.food = scene.add.image(0, FOOD_CENTER_Y, '__WHITE').setVisible(false);
    this.food.setDisplaySize(FOOD_SIZE, FOOD_SIZE);

    this.container = scene.add.container(x, y, [this.food]).setDepth(4);
    activePlate = this;
    this.setFood(this.foodDef.id);
  }

  get dragging(): boolean {
    return this.isDragging;
  }

  get currentFood(): Food {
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
    if (this.eating) return false;
    const dx = wx - this.container.x;
    const dy = wy - this.container.y;
    return Math.abs(dx) <= HIT_HALF_W && dy >= HIT_TOP && dy <= HIT_BOTTOM;
  }

  beginDrag(wx: number, wy: number): void {
    if (this.eating) return;
    this.killReturnTween();
    this.isDragging = true;
    this.grab = { x: this.container.x - wx, y: this.container.y - wy };
  }

  drag(wx: number, wy: number, mouth: { x: number; y: number }): void {
    if (!this.isDragging) return;
    this.container.setPosition(wx + this.grab.x, wy + this.grab.y);
    const cx = this.container.x;
    const cy = this.container.y + FOOD_CENTER_Y;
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
    const cy = this.container.y + FOOD_CENTER_Y;
    const near = Phaser.Math.Distance.Between(cx, cy, mouth.x, mouth.y) <= BITE_RADIUS;
    if (this.nearMouth) {
      this.nearMouth = false;
      emit('any:mouth', false);
    }
    if (near) {
      const result = feedAny(this.foodDef);
      if (result === 'ate') this.hideForEating();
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
      if (!this.destroyed) this.food.setVisible(true);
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
      if (this.foodDef.id === id) this.showTexture(key);
    };
    img.src = `${import.meta.env.BASE_URL}assets/comida/${id}.webp`;
  }

  private showTexture(key: string): void {
    this.food.setTexture(key);
    this.food.setDisplaySize(FOOD_SIZE, FOOD_SIZE);
    this.food.setVisible(!this.eating);
  }
}
