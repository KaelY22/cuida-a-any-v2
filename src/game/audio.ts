export const SFX = {
  eat_1: 'eat_1.ogg',
  eat_2: 'eat_2.ogg',
  hu2u1: 'hu2u1.ogg',
  hu2u2: 'hu2u2.ogg',
  squish: 'squish.mp3',
  rinse: 'water_splash.ogg',
  click: 'click.ogg',
} as const;

export type SfxKey = keyof typeof SFX;

export const SFX_KEYS = Object.keys(SFX) as SfxKey[];

export function sfxUrl(key: SfxKey): string {
  return `${import.meta.env.BASE_URL}assets/audio/${SFX[key]}`;
}
