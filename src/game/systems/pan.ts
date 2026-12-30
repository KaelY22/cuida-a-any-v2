import Phaser from 'phaser';
import { WORLD } from '../../content/theme';

const INERTIA_MS = 220;
const INERTIA_DURATION = 300;
const STALE_MS = 120;

export class Pan {
  private active = false;
  private startX = 0;
  private startScrollX = 0;
  private lastX = 0;
  private lastT = 0;
  private vx = 0;
  private tween: Phaser.Tweens.Tween | null = null;

  constructor(private readonly scene: Phaser.Scene) {}

  get dragging(): boolean {
    return this.active;
  }

  begin(pointer: Phaser.Input.Pointer): void {
    this.tween?.remove();
    this.tween = null;
    const cam = this.scene.cameras.main;
    this.active = true;
    this.startX = pointer.x;
    this.lastX = pointer.x;
    this.lastT = performance.now();
    this.vx = 0;
    this.startScrollX = cam.scrollX;
  }

  move(pointer: Phaser.Input.Pointer): void {
    if (!this.active) return;
    const cam = this.scene.cameras.main;
    const z = cam.zoom;
    cam.setScroll(this.clampX(this.startScrollX - (pointer.x - this.startX) / z), cam.scrollY);
    const now = performance.now();
    const dt = Math.max(now - this.lastT, 1);
    this.vx = (pointer.x - this.lastX) / dt;
    this.lastX = pointer.x;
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
    const target = this.clampX(cam.scrollX - (vx / z) * INERTIA_MS);
    if (Math.abs(target - cam.scrollX) < 0.5) return;
    this.tween = this.scene.tweens.add({
      targets: cam,
      scrollX: target,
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

  private clampX(x: number): number {
    const cam = this.scene.cameras.main;
    const z = cam.zoom;
    const w = this.scene.scale.width;
    const minX = w / (2 * z) - w / 2;
    const maxX = WORLD.width - w / 2 - w / (2 * z);
    return maxX >= minX ? Phaser.Math.Clamp(x, minX, maxX) : WORLD.width / 2 - w / 2;
  }
}
