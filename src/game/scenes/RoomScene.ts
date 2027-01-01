import Phaser from 'phaser';
import { hasForeground } from '../../backdrop';
import { KIND_DEFS } from '../../content/foods';
import { ROOMS, type Room, type RoomId } from '../../content/rooms';
import { WORLD } from '../../content/theme';
import { dayPhase, watchDayPhase, type DayPhase } from '../../core/daynight';
import { on } from '../../core/events';
import { getState, setAsleep, setRoom } from '../../core/state';
import { openPantry } from '../../ui/pantry';
import { openWardrobe } from '../../ui/wardrobe';
import { ensureBackdropTextures, pruneBackdropTextures } from '../backdrop';
import { playSfx } from '../audio';
import { expressionFor } from '../../core/expression';
import { Any, type AnyExpression } from '../entities/Any';
import { Bathroom } from '../systems/bathroom';
import { cameraCenter, fitCamera, screenToWorld } from '../systems/camera';
import { Pan } from '../systems/pan';
import { Petting } from '../systems/petting';
import { FoodPlate } from '../systems/plate';

const HOTSPOT_TOLERANCE = 10;
const FADE_MS = 160;
const FADE_IN_MS = 180;
const FADE_COLOR = { r: 20, g: 16, b: 28 };
const TRANSITION_CLASS = 'is-transitioning';

export class RoomScene extends Phaser.Scene {
  private room!: Room;
  any!: Any;
  private background!: Phaser.GameObjects.Image;
  private foreground: Phaser.GameObjects.Image | null = null;
  private stopDayWatch: (() => void) | null = null;
  private foodPlate: FoodPlate | null = null;
  private bathroom: Bathroom | null = null;
  private pan!: Pan;
  private petting!: Petting;
  private offs: Array<() => void> = [];
  private forcedFace: AnyExpression | null = null;
  private pointerActive = false;
  private transitioning = false;
  private view = { width: 0, height: 0 };

  constructor() {
    super('Room');
  }

  create(data: { roomId?: RoomId }): void {
    document.documentElement.classList.remove(TRANSITION_CLASS);
    const roomId = data.roomId ?? getState().roomId;
    this.room = ROOMS[roomId] ?? ROOMS.sala;
    setRoom(this.room.id);
    this.transitioning = false;
    this.pointerActive = false;
    this.forcedFace = null;
    this.offs = [];
    this.foreground = null;

    this.background = this.add.image(WORLD.width / 2, WORLD.height / 2, '__WHITE').setDepth(0);
    if (hasForeground(this.room.id)) {
      this.foreground = this.add.image(WORLD.width / 2, WORLD.height / 2, '__WHITE').setDepth(3);
    }
    this.stopDayWatch = watchDayPhase((phase) => this.paintBackdrop(phase));

    fitCamera(this, this.room.floorY);
    this.view = { width: this.scale.width, height: this.scale.height };
    this.any = new Any(this, this.room.any.x, this.room.floorY, this.room.any.height);
    if (getState().asleep) {
      if (this.room.id === 'habitacion') this.any.setSleeping(true, this.room.bed);
      else this.any.setHidden(true);
    }
    this.applyFace();

    this.pan = new Pan(this);
    this.petting = new Petting(this.any, this.room);
    if (this.room.plate) {
      this.foodPlate = new FoodPlate(this, this.room.plate.x, this.room.plate.y);
    }
    if (this.room.id === 'bano' && this.room.bath) {
      this.bathroom = new Bathroom(this, this.any, this.room.bath);
    }

    this.buildHotspots();
    this.wireInput();
    this.wireEvents();

    this.scale.on('resize', this.onResize, this);
    this.cameras.main.fadeIn(FADE_IN_MS, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
    this.events.once('shutdown', this.cleanup, this);
  }

  update(time: number, delta: number): void {
    this.bathroom?.update(time, delta);
  }

  forceFace(expression: AnyExpression | null): void {
    this.forcedFace = expression;
    this.applyFace();
  }

  bubbleCount(): number {
    return this.bathroom?.count() ?? 0;
  }

  plateFood(): string | null {
    return this.foodPlate?.currentFood?.id ?? null;
  }

  cameraState(): { scrollX: number; scrollY: number; zoom: number; width: number; height: number } {
    const cam = this.cameras.main;
    return { scrollX: cam.scrollX, scrollY: cam.scrollY, zoom: cam.zoom, width: this.scale.width, height: this.scale.height };
  }

  private paintBackdrop(phase: DayPhase): void {
    const keys = ensureBackdropTextures(this, this.room.id, phase, getState().background);
    this.background.setTexture(keys.base);
    if (this.foreground && keys.foreground) this.foreground.setTexture(keys.foreground);
    pruneBackdropTextures(this);
  }

  private applyFace(): void {
    if (this.forcedFace) {
      this.any.setExpression(this.forcedFace);
      return;
    }
    this.any.setExpression(expressionFor(getState().stats));
  }

  private onResize(): void {
    const focus = cameraCenter(this, this.view.width, this.view.height);
    fitCamera(this, this.room.floorY, focus);
    this.view = { width: this.scale.width, height: this.scale.height };
  }

  private buildHotspots(): void {
    for (const hotspot of this.room.hotspots) {
      const zone = this.add
        .zone(hotspot.x + hotspot.width / 2, hotspot.y + hotspot.height / 2, hotspot.width, hotspot.height)
        .setInteractive();
      let startX = 0;
      let startY = 0;
      zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        startX = pointer.x;
        startY = pointer.y;
      });
      zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (Phaser.Math.Distance.Between(startX, startY, pointer.x, pointer.y) <= HOTSPOT_TOLERANCE) {
          this.handleHotspot(hotspot.id);
        }
      });
    }
  }

  private handleHotspot(id: string): void {
    if (this.transitioning) return;
    if (id === 'nevera') {
      this.click();
      openPantry();
    } else if (id === 'cama') {
      this.click();
      setAsleep(!getState().asleep);
    } else if (id === 'armario') {
      this.click();
      openWardrobe();
    }
  }

  private click(): void {
    playSfx(this, 'click', 0.5);
  }

  private isInteractive(wx: number, wy: number): boolean {
    if (this.bathroom?.overObject(wx, wy)) return true;
    if (this.foodPlate && !getState().asleep && this.foodPlate.containsPoint(wx, wy)) return true;
    if (this.room.petting && !getState().asleep && this.any.containsPoint(wx, wy)) return true;
    for (const hotspot of this.room.hotspots) {
      if (
        wx >= hotspot.x &&
        wx <= hotspot.x + hotspot.width &&
        wy >= hotspot.y &&
        wy <= hotspot.y + hotspot.height
      ) {
        return true;
      }
    }
    return false;
  }

  private wireInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const world = screenToWorld(this, pointer.x, pointer.y);
      this.pointerActive = true;
      if (this.bathroom?.pointerDown(world.x, world.y)) return;
      if (this.foodPlate && !getState().asleep && this.foodPlate.containsPoint(world.x, world.y)) {
        this.foodPlate.beginDrag(world.x, world.y);
        return;
      }
      if (this.petting.begin(world.x, world.y)) return;
      this.pan.begin(pointer);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const world = screenToWorld(this, pointer.x, pointer.y);
      if (this.bathroom?.isBusy()) {
        this.bathroom.pointerMove(world.x, world.y);
        return;
      }
      const overInteractive =
        this.pointerActive && this.pan.dragging ? false : this.isInteractive(world.x, world.y);
      this.game.canvas.style.cursor = !pointer.wasTouch && overInteractive ? 'pointer' : '';
      if (!this.pointerActive) return;
      if (this.foodPlate?.dragging) {
        this.foodPlate.drag(world.x, world.y, this.any.mouthWorld());
        return;
      }
      this.petting.move(world.x, world.y);
      this.pan.move(pointer);
    });

    const release = (pointer: Phaser.Input.Pointer): void => {
      if (!this.pointerActive) return;
      this.pointerActive = false;
      if (this.bathroom?.isBusy()) {
        const world = screenToWorld(this, pointer.x, pointer.y);
        this.bathroom.pointerUp(world.x, world.y);
        return;
      }
      if (this.foodPlate?.dragging) {
        this.foodPlate.endDrag(this.any.mouthWorld());
        return;
      }
      this.petting.end();
      this.pan.end(pointer);
    };

    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.input.on('gameout', () => {
      if (!this.pointerActive) return;
      this.pointerActive = false;
      this.foodPlate?.cancelDrag();
      this.bathroom?.cancel();
      this.pan.cancel();
      this.petting.cancel();
    });
  }

  private wireEvents(): void {
    this.offs.push(
      on('stats:changed', () => this.applyFace()),
      on('any:ate', (food) => this.any.playEat(KIND_DEFS[food.kind].drink === true)),
      on('any:refused', () => this.any.refuse()),
      on('any:mouth', (open) => this.any.openMouth(open)),
      on('any:petted', () => this.any.react()),
      on('any:slept', (asleep) => {
        if (this.room.id !== 'habitacion') {
          this.any.setSleeping(false);
          this.any.setHidden(asleep);
          return;
        }
        this.any.setSleeping(asleep, this.room.bed);
      }),
      on('room:go', (id) => this.goToRoom(id)),
      on('background:changed', () => this.paintBackdrop(dayPhase())),
    );
  }

  private goToRoom(id: RoomId): void {
    if (this.transitioning || id === this.room.id) return;
    this.transitioning = true;
    document.documentElement.classList.add(TRANSITION_CLASS);
    setRoom(id);
    this.click();
    this.foodPlate?.cancelDrag();
    this.bathroom?.cancel();
    this.pan.cancel();
    this.petting.cancel();
    this.cameras.main.fadeOut(FADE_MS, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({ roomId: id });
    });
  }

  private cleanup(): void {
    document.documentElement.classList.remove(TRANSITION_CLASS);
    this.game.canvas.style.cursor = '';
    this.stopDayWatch?.();
    this.stopDayWatch = null;
    this.scale.off('resize', this.onResize, this);
    this.input.off('pointerdown');
    this.input.off('pointermove');
    this.input.off('pointerup');
    this.input.off('pointerupoutside');
    this.input.off('gameout');
    for (const off of this.offs) off();
    this.offs = [];
    this.pan.cancel();
    this.petting.cancel();
    this.bathroom?.destroy();
    this.bathroom = null;
    this.foodPlate?.destroy();
    this.foodPlate = null;
    this.any.destroy();
  }
}
