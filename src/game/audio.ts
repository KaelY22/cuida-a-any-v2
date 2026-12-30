import type Phaser from 'phaser';
import { getState } from '../core/state';

export const SFX = {
  click: 'click.ogg',
  naa: 'naa22.mp3',
  eat: 'eat_3.ogg',
  pet_1: 'a7a7e7e7e7e.ogg',
  pet_2: 'a7e7e7e.mp3',
  drink: 'a7777.ogg',
  no: 'no.ogg',
} as const;

export type SfxKey = keyof typeof SFX;

export const SFX_KEYS = Object.keys(SFX) as SfxKey[];

export function sfxUrl(key: SfxKey): string {
  return `${import.meta.env.BASE_URL}assets/audio/${SFX[key]}`;
}

export function playSfx(scene: Phaser.Scene, key: SfxKey, volume = 0.6): void {
  const { muted, volume: master } = getState().settings;
  if (muted) return;
  const level = Math.max(0, Math.min(1, volume * master));
  if (level <= 0) return;
  scene.sound.play(key, { volume: level });
}
