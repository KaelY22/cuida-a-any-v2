import Phaser from 'phaser';
import { ROOMS, type Room, type RoomId } from '../../content/rooms';
import { Any } from '../entities/Any';
import { fitCamera } from '../systems/camera';

export class RoomScene extends Phaser.Scene {
  private room!: Room;
  any!: Any;
  private backdrop: HTMLElement | null = null;

  constructor() {
    super('Room');
  }

  create(data: { roomId?: RoomId }): void {
    const roomId = data.roomId ?? 'sala';
    this.room = ROOMS[roomId];

    this.backdrop = document.getElementById('room-bg');
    if (this.backdrop) this.backdrop.className = `room-bg room-bg--${this.room.id}`;

    fitCamera(this);
    this.any = new Any(this, this.room.any.x, this.room.floorY, this.room.any.height);

    this.syncBackdrop();
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));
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
    this.backdrop.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
  }
}
