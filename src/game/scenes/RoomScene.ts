import Phaser from 'phaser';
import { ROOMS, type Room, type RoomId } from '../../content/rooms';
import { backdropClassName, watchDayPhase, type DayPhase } from '../../core/daynight';
import { on } from '../../core/events';
import { getState, setAsleep, setRoom } from '../../core/state';
import { openPantry } from '../../ui/pantry';
import { openWardrobe } from '../../ui/wardrobe';
import { Any, expressionFor, type AnyExpression } from '../entities/Any';
import { Bathroom } from '../systems/bathroom';
import { fitCamera, screenToWorld } from '../systems/camera';
import { Pan } from '../systems/pan';
import { Petting } from '../systems/petting';
import { FoodPlate } from '../systems/plate';

const HOTSPOT_TOLERANCE = 10;
const TABLE_SOURCE_W = 1400;
const TABLE_SOURCE_H = 682;
const FADE_MS = 160;
const FADE_IN_MS = 180;
const FADE_COLOR = { r: 20, g: 16, b: 28 };

export class RoomScene extends Phaser.Scene {
  private room!: Room;
  any!: Any;
  private backdrop: HTMLElement | null = null;
  private stopDayWatch: (() => void) | null = null;
  private foodPlate: FoodPlate | null = null;
  private bathroom: Bathroom | null = null;
  private pan!: Pan;
  private petting!: Petting;
  private offs: Array<() => void> = [];
  private forcedFace: AnyExpression | null = null;
  private pointerActive = false;
  private lastBackdropTransform = '';
  private transitioning = false;

  constructor() {
    super('Room');
  }

  create(data: { roomId?: RoomId }): void {
    const roomId = data.roomId ?? getState().roomId;
    this.room = ROOMS[roomId];
    setRoom(this.room.id);
    this.transitioning = false;
    this.forcedFace = null;
    this.lastBackdropTransform = '';
    this.offs = [];

    this.backdrop = document.getElementById('room-bg');
    this.stopDayWatch = watchDayPhase((phase) => this.paintBackdrop(phase));

    fitCamera(this);
    this.any = new Any(this, this.room.any.x, this.room.floorY, this.room.any.height);
    if (this.room.table) {
      const table = this.room.table;
      this.add.ellipse(table.x, table.y - 8, table.width * 0.76, table.width * 0.12, 0x3a2418, 0.16).setDepth(1);
      this.add
        .image(table.x, table.y, 'table')
        .setOrigin(0.5, 1)
        .setDisplaySize(table.width, (table.width * TABLE_SOURCE_H) / TABLE_SOURCE_W)
        .setDepth(3);
    }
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
    this.syncBackdrop();

    this.scale.on('resize', this.onResize, this);
    this.cameras.main.fadeIn(FADE_IN_MS, FADE_COLOR.r, FADE_COLOR.g, FADE_COLOR.b);
    this.events.once('shutdown', this.cleanup, this);
  }

  update(time: number, delta: number): void {
    this.syncBackdrop();
    this.bathroom?.update(time, delta);
  }

  forceFace(expression: AnyExpression | null): void {
    this.forcedFace = expression;
    this.applyFace();
  }

  private paintBackdrop(phase: DayPhase): void {
    if (!this.backdrop) return;
    this.backdrop.className = backdropClassName(this.room.id, phase);
  }

  private applyFace(): void {
    if (this.forcedFace) {
      this.any.setExpression(this.forcedFace);
      return;
    }
    this.any.setExpression(expressionFor(getState().stats));
  }

  private onResize(): void {
    fitCamera(this);
    this.syncBackdrop();
  }

  private syncBackdrop(): void {
    if (!this.backdrop) return;
    const cam = this.cameras.main;
    const z = cam.zoom;
    const w = this.scale.width;
    const h = this.scale.height;
    const tx = w / 2 - z * (cam.scrollX + w / 2);
    const ty = h / 2 - z * (cam.scrollY + h / 2);
    const transform = `translate(${tx}px, ${ty}px) scale(${z})`;
    if (transform === this.lastBackdropTransform) return;
    this.lastBackdropTransform = transform;
    this.backdrop.style.transform = transform;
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
    this.sound.play('click', { volume: 0.5 });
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
      const overInteractive = this.any.containsPoint(world.x, world.y) || this.bathroom?.overObject(world.x, world.y) === true;
      this.game.canvas.style.cursor = !pointer.wasTouch && overInteractive ? 'pointer' : '';
      if (!this.pointerActive) return;
      if (this.foodPlate?.dragging) {
        this.foodPlate.drag(world.x, world.y, this.any.mouthWorld());
        return;
      }
      this.petting.move(world.x, world.y);
      this.pan.move(pointer);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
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
    });
  }

  private wireEvents(): void {
    this.offs.push(
      on('stats:changed', () => this.applyFace()),
      on('any:ate', () => this.any.playEat()),
      on('any:full', () => this.any.mouthOnly()),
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
    );
  }

  private goToRoom(id: RoomId): void {
    if (this.transitioning || id === this.room.id) return;
    this.transitioning = true;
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
    this.game.canvas.style.cursor = '';
    this.stopDayWatch?.();
    this.stopDayWatch = null;
    this.scale.off('resize', this.onResize, this);
    this.input.off('pointerdown');
    this.input.off('pointermove');
    this.input.off('pointerup');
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
