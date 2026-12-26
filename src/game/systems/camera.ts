import type Phaser from 'phaser';
import { WORLD } from '../../content/theme';

export function fitCamera(scene: Phaser.Scene): void {
  const cam = scene.cameras.main;
  const { width, height } = scene.scale;
  const zoom = Math.max(width / WORLD.width, height / WORLD.height);
  cam.setZoom(zoom);
  cam.centerOn(WORLD.width / 2, WORLD.height / 2);
}

export function worldToScreen(scene: Phaser.Scene, x: number, y: number): { x: number; y: number } {
  const cam = scene.cameras.main;
  const z = cam.zoom;
  const w = scene.scale.width;
  const h = scene.scale.height;
  return { x: (x - cam.scrollX - w / 2) * z + w / 2, y: (y - cam.scrollY - h / 2) * z + h / 2 };
}

export function screenToWorld(scene: Phaser.Scene, x: number, y: number): { x: number; y: number } {
  const cam = scene.cameras.main;
  const z = cam.zoom;
  const w = scene.scale.width;
  const h = scene.scale.height;
  return { x: (x - w / 2) / z + cam.scrollX + w / 2, y: (y - h / 2) / z + cam.scrollY + h / 2 };
}
