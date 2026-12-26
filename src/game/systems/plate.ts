import Phaser from 'phaser';
import { FOODS_BY_ID, foodTexture, type Food } from '../../content/foods';
import { feedAny } from '../../core/actions/eating';
import { emit } from '../../core/events';

export const BITE_RADIUS = 230;
export const PLATE_OFFSET_Y = 138;
const DEFAULT_FOOD_ID = 'agua';
const FOOD_SIZE = 210;
const PLATE_W = 340;
const PLATE_H = 100;
const FOOD_CENTER_Y = -40;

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
  private grab = { x: 0, y: 0 };
  private returnTween: Phaser.Tweens.Tween | null = null;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
  ) {
    this.home = { x, y };
    this.foodDef = FOODS_BY_ID.get(lastFoodId) ?? (FOODS_BY_ID.get(DEFAULT_FOOD_ID) as Food);

    const plate = scene.add.graphics();
    plate.fillStyle(0x3a2a20, 0.14);
    plate.fillEllipse(0, 26, PLATE_W, PLATE_H * 0.78);
    plate.fillStyle(0xf6ead9, 1);
    plate.fillEllipse(0, 0, PLATE_W, PLATE_H);
    plate.fillStyle(0xe7d2ba, 1);
    plate.fillEllipse(0, 2, PLATE_W * 0.74, PLATE_H * 0.66);

    this.food = scene.add.image(0, FOOD_CENTER_Y, '__WHITE').setVisible(false);
    this.food.setDisplaySize(FOOD_SIZE, FOOD_SIZE);

    this.container = scene.add.container(x, y, [plate, this.food]).setDepth(3);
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
    const dx = wx - this.container.x;
    const dy = wy - this.container.y;
    return Math.abs(dx) <= PLATE_W / 2 - 20 && dy >= -110 && dy <= 70;
  }

  beginDrag(wx: number, wy: number): void {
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
    if (near) feedAny(this.foodDef);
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
    this.killReturnTween();
    if (activePlate === this) activePlate = null;
    this.container.destroy(true);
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
    this.food.setVisible(true);
  }
}
