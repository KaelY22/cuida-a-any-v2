import Phaser from 'phaser';
import { ANY_FRAMES } from '../entities/Any';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const key of ANY_FRAMES) {
      this.load.image(key, `/assets/any/${key}.webp`);
    }
  }

  create(): void {
    this.scene.start('Room', { roomId: 'sala' });
  }
}
