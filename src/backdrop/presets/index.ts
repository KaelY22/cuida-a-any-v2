import type { RoomId } from '../../content/rooms';
import type { PhaseStyle } from '../lighting';
import type { ShellSpec } from '../shells';
import { drawSalaShellDecor, drawSalaFloor, drawSalaFurniture } from './sala';
import { drawCocinaShellDecor, drawCocinaFloor, drawCocinaFurniture, drawCocinaForeground } from './cocina';
import { drawHabitacionShellDecor, drawHabitacionFloor, drawHabitacionFurniture } from './habitacion';
import { drawBanoShellDecor, drawBanoFloor, drawBanoFurniture } from './bano';

export interface RoomArt {
  shellDecor: (ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle) => void;
  floor: (ctx: CanvasRenderingContext2D, cam: ShellSpec['camera'], style: PhaseStyle) => void;
  furniture: (ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle) => void;
  foreground?: (ctx: CanvasRenderingContext2D, spec: ShellSpec, style: PhaseStyle) => void;
}

export const ROOM_ART: Partial<Record<RoomId, RoomArt>> = {
  sala: {
    shellDecor: drawSalaShellDecor,
    floor: drawSalaFloor,
    furniture: drawSalaFurniture,
  },
  cocina: {
    shellDecor: drawCocinaShellDecor,
    floor: drawCocinaFloor,
    furniture: drawCocinaFurniture,
    foreground: drawCocinaForeground,
  },
  habitacion: {
    shellDecor: drawHabitacionShellDecor,
    floor: drawHabitacionFloor,
    furniture: drawHabitacionFurniture,
  },
  bano: {
    shellDecor: drawBanoShellDecor,
    floor: drawBanoFloor,
    furniture: drawBanoFurniture,
  },
};
