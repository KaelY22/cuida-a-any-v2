import Phaser from 'phaser';
import { WORLD } from '../../content/theme';

const INERTIA_MS = 220;
const INERTIA_DURATION = 300;
const STALE_MS = 120;

interface Scroll {
  x: number;
  y: number;
}

export class Pan {
  private active = false;
  private startX = 0;
  private startY = 0;
  private startScroll: Scroll = { x: 0, y: 0 };
  private lastX = 0;
  private lastY = 0;
  private lastT = 0;
  private vx = 0;
  private vy = 0;
  private tween: Phaser.Tweens.Tween | null = null;

  constructor(private readonly scene: Phaser.Scene) {}

  get dragging(): boolean {
    return this.active;
  }

  begin(pointer: Phaser.Input.Pointer): void {
    if (!pointer.wasTouch) return;
    this.tween?.remove();
    this.tween = null;
    const cam = this.scene.cameras.main;
    this.active = true;
    this.startX = pointer.x;
    this.startY = pointer.y;
    this.lastX = pointer.x;
    this.lastY = pointer.y;
    this.lastT = performance.now();
    this.vx = 0;
    this.vy = 0;
    this.startScroll = { x: cam.scrollX, y: cam.scrollY };
  }

  move(pointer: Phaser.Input.Pointer): void {
    if (!this.active) return;
    const cam = this.scene.cameras.main;
    const z = cam.zoom;
    const target = this.clamp(
      this.startScroll.x - (pointer.x - this.startX) / z,
      this.startScroll.y - (pointer.y - this.startY) / z,
    );
    cam.setScroll(target.x, target.y);
    const now = performance.now();
    const dt = Math.max(now - this.lastT, 1);
    this.vx = (pointer.x - this.lastX) / dt;
    this.vy = (pointer.y - this.lastY) / dt;
    this.lastX = pointer.x;
    this.lastY = pointer.y;
    this.lastT = now;
  }

  end(pointer: Phaser.Input.Pointer): void {
    void pointer;
    if (!this.active) return;
    this.active = false;
    const cam = this.scene.cameras.main;
    const z = cam.zoom;
    const stale = performance.now() - this.lastT > STALE_MS;
    const vx = stale ? 0 : this.vx;
    const vy = stale ? 0 : this.vy;
    const target = this.clamp(cam.scrollX - (vx / z) * INERTIA_MS, cam.scrollY - (vy / z) * INERTIA_MS);
    if (Math.abs(target.x - cam.scrollX) < 0.5 && Math.abs(target.y - cam.scrollY) < 0.5) return;
    this.tween = this.scene.tweens.add({
      targets: cam,
      scrollX: target.x,
      scrollY: target.y,
      duration: INERTIA_DURATION,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tween = null;
      },
    });
  }

  cancel(): void {
    this.active = false;
    this.tween?.remove();
    this.tween = null;
  }

  private clamp(x: number, y: number): Scroll {
    const cam = this.scene.cameras.main;
    const z = cam.zoom;
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    const minX = w / (2 * z) - w / 2;
    const maxX = WORLD.width - w / 2 - w / (2 * z);
    const minY = h / (2 * z) - h / 2;
    const maxY = WORLD.height - h / 2 - h / (2 * z);
    return {
      x: maxX >= minX ? Phaser.Math.Clamp(x, minX, maxX) : WORLD.width / 2 - w / 2,
      y: maxY >= minY ? Phaser.Math.Clamp(y, minY, maxY) : WORLD.height / 2 - h / 2,
    };
  }
}
