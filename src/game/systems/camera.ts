import type Phaser from 'phaser';
import { WORLD } from '../../content/theme';

export function fitCamera(scene: Phaser.Scene): void {
  const cam = scene.cameras.main;
  const { width, height } = scene.scale;
  const zoom = Math.max(width / WORLD.width, height / WORLD.height);
  cam.setZoom(zoom);
  cam.centerOn(WORLD.width / 2, WORLD.height / 2);
}
