export const ANY_FRAMES = {
  normal: 'any_normal',
  aburrida: 'any_aburrida',
  enojada: 'any_enojada',
  triste: 'any_triste',
  enferma: 'any_enferma',
  somnolienta: 'any_somnolienta',
  mouth: 'any_boca_abierta',
  eat1: 'any_comiendo_frame1',
  eat2: 'any_comiendo_frame2',
  sleep: 'any_durmiendo',
} as const;

export type AnyFrame = (typeof ANY_FRAMES)[keyof typeof ANY_FRAMES];

export const ANY_FRAME_KEYS: AnyFrame[] = Object.values(ANY_FRAMES);

export type AnyExpression = 'normal' | 'aburrida' | 'enojada' | 'triste' | 'enferma' | 'somnolienta';

export const ANY_EXPRESSION_FRAMES: Record<AnyExpression, AnyFrame> = {
  normal: ANY_FRAMES.normal,
  aburrida: ANY_FRAMES.aburrida,
  enojada: ANY_FRAMES.enojada,
  triste: ANY_FRAMES.triste,
  enferma: ANY_FRAMES.enferma,
  somnolienta: ANY_FRAMES.somnolienta,
};

export interface Pose {
  originX: number;
  originY: number;
  contentW: number;
  contentH: number;
}

export const ANY_POSES: Record<'awake' | 'sleep', Pose> = {
  awake: { originX: 317.5 / 640, originY: 636 / 640, contentW: 348, contentH: 624 },
  sleep: { originX: 208 / 475, originY: 475 / 475, contentW: 394, contentH: 403 },
};

export const ANY_MOUTH_OFFSET = 0.62;
export const ANY_SLEEP_HEIGHT = 375;

export interface BathAsset {
  key: string;
  url: string;
  width: number;
  height: number;
  half: { x: number; y: number };
  offsetY: number;
}

export const SOAP_ASSET: BathAsset = {
  key: 'soap',
  url: `${import.meta.env.BASE_URL}assets/bath/jabon.webp`,
  width: 160,
  height: 131,
  half: { x: 68, y: 60 },
  offsetY: -66,
};

export const SHOWER_ASSET: BathAsset = {
  key: 'shower',
  url: `${import.meta.env.BASE_URL}assets/bath/regadera.webp`,
  width: 138,
  height: 220,
  half: { x: 62, y: 100 },
  offsetY: -110,
};

export const SHOWER_HEAD = { x: 18, y: -142 };

export const FOOD_LAYOUT = {
  size: 145,
  centerY: -55,
  hitHalfW: 88,
  hitTop: -120,
  hitBottom: 45,
  biteRadius: 100,
};

export function anyUrl(key: AnyFrame): string {
  return `${import.meta.env.BASE_URL}assets/any/${key}.webp`;
}

export function foodImageUrl(id: string): string {
  return `${import.meta.env.BASE_URL}assets/comida/${id}.webp`;
}
