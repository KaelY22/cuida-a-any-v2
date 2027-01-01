import type Phaser from 'phaser';
import { drawBackdrop, drawForeground, hasForeground } from '../backdrop';
import type { RoomId } from '../content/rooms';
import { WORLD } from '../content/theme';
import { DEFAULT_THEME_ID } from '../content/themes';
import type { DayPhase } from '../core/daynight';

export interface BackdropTextures {
  base: string;
  foreground: string | null;
}

const PREFIX = 'bd-';

let active: string[] = [];

function paint(run: (canvas: HTMLCanvasElement) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  run(canvas);
  return canvas;
}

function themeKey(themeId?: string | null): string {
  return themeId && themeId !== DEFAULT_THEME_ID ? themeId : 'base';
}

export function ensureBackdropTextures(
  scene: Phaser.Scene,
  roomId: RoomId,
  phase: DayPhase,
  themeId?: string | null,
): BackdropTextures {
  const theme = themeKey(themeId);
  const base = `${PREFIX}${theme}-${roomId}-${phase}`;
  if (!scene.textures.exists(base)) {
    scene.textures.addCanvas(base, paint((canvas) => drawBackdrop(canvas, roomId, phase, themeId)));
  }
  let foreground: string | null = null;
  if (hasForeground(roomId)) {
    foreground = `${base}-fg`;
    if (!scene.textures.exists(foreground)) {
      scene.textures.addCanvas(foreground, paint((canvas) => drawForeground(canvas, roomId, phase, themeId)));
    }
  }
  active = foreground ? [base, foreground] : [base];
  return { base, foreground };
}

export function pruneBackdropTextures(scene: Phaser.Scene): void {
  for (const key of scene.textures.getTextureKeys()) {
    if (key.startsWith(PREFIX) && !active.includes(key)) scene.textures.remove(key);
  }
}
