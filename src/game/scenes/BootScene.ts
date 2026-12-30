import Phaser from 'phaser';
import { ANY_FRAME_KEYS, SHOWER_ASSET, SOAP_ASSET, anyUrl } from '../../content/assets';
import { getState } from '../../core/state';
import { finishLoader, setLoaderProgress } from '../../ui/loader';
import { SFX_KEYS, sfxUrl } from '../audio';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.on('progress', (value: number) => setLoaderProgress(value));
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn(`[assets] no se pudo cargar ${file.key} (${file.url})`);
    });
    for (const key of ANY_FRAME_KEYS) {
      this.load.image(key, anyUrl(key));
    }
    this.load.image(SOAP_ASSET.key, SOAP_ASSET.url);
    this.load.image(SHOWER_ASSET.key, SHOWER_ASSET.url);
    for (const key of SFX_KEYS) {
      this.load.audio(key, sfxUrl(key));
    }
  }

  create(): void {
    finishLoader();
    this.scene.start('Room', { roomId: getState().roomId });
  }
}
