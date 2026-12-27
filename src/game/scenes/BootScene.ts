import Phaser from 'phaser';
import { ANY_FRAMES } from '../entities/Any';
import { getState } from '../../core/state';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const key of ANY_FRAMES) {
      this.load.image(key, `${import.meta.env.BASE_URL}assets/any/${key}.webp`);
    }
    this.load.image('table', `${import.meta.env.BASE_URL}assets/backgrounds/table.webp`);
    this.load.image('soap', `${import.meta.env.BASE_URL}assets/temp/jabon.webp`);
    this.load.image('shower', `${import.meta.env.BASE_URL}assets/temp/regadera.webp`);
  }

  create(): void {
    this.scene.start('Room', { roomId: getState().roomId });
  }
}
