import type Phaser from 'phaser';
import { WORLD } from '../../content/theme';

export const FLOOR_FOCUS_PAD = 28;

export interface CameraFocus {
  x: number;
  y: number;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

export function fitCamera(scene: Phaser.Scene, floorY: number, focus?: CameraFocus): void {
  const cam = scene.cameras.main;
  const { width, height } = scene.scale;
  const zoom = Math.max(width / WORLD.width, height / WORLD.height);
  cam.setZoom(zoom);
  const halfW = width / (2 * zoom);
  const halfH = height / (2 * zoom);
  const centerX = clamp(focus ? focus.x : WORLD.width / 2, halfW, WORLD.width - halfW);
  const floorCenter = floorY + FLOOR_FOCUS_PAD - halfH;
  const centerY = clamp(focus ? focus.y : floorCenter, halfH, WORLD.height - halfH);
  cam.centerOn(centerX, centerY);
}

export function cameraCenter(scene: Phaser.Scene, width: number, height: number): CameraFocus {
  const cam = scene.cameras.main;
  return { x: cam.scrollX + width / 2, y: cam.scrollY + height / 2 };
}

export function screenToWorld(scene: Phaser.Scene, x: number, y: number): { x: number; y: number } {
  const cam = scene.cameras.main;
  const z = cam.zoom;
  const w = scene.scale.width;
  const h = scene.scale.height;
  return { x: (x - w / 2) / z + cam.scrollX + w / 2, y: (y - h / 2) / z + cam.scrollY + h / 2 };
}
