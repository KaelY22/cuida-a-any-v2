import { ROOMS, type RoomId } from '../content/rooms';
import { BASE_CAMERA, type Camera } from './projection';

export interface WindowSpec {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  mullions: number[];
  frame: number;
  view?: 'hills' | 'garden';
}

export interface CurtainSpec {
  from: number;
  to: number;
  top: number;
  bottom: number;
  folds: number;
}

export interface LampSpec {
  x: number;
  z: number;
  radius: number;
}

export interface ShellSpec {
  id: RoomId;
  width: number;
  height: number;
  depth: number;
  camera: Camera;
  window: WindowSpec;
  curtains: CurtainSpec[];
  lamp: LampSpec;
  cove: number;
  baseboard: number;
  floorKind?: 'wood' | 'tile';
}

const Z_ANY = 2.29;
const LAMP: LampSpec = { x: 0, z: 4.0, radius: 0.34 };

function cameraFor(floorY: number): Camera {
  return { ...BASE_CAMERA, cy: Math.round(floorY - (BASE_CAMERA.focal * BASE_CAMERA.eyeY) / Z_ANY) };
}

function shellFor(
  id: RoomId,
  window: WindowSpec,
  curtains: CurtainSpec[],
  lamp: LampSpec = LAMP,
): ShellSpec {
  return {
    id,
    width: 6.4,
    height: 2.8,
    depth: 6.2,
    camera: cameraFor(ROOMS[id].floorY),
    window,
    curtains,
    lamp,
    cove: 0.09,
    baseboard: 0.14,
  };
}

export const ROOM_SHELLS: Record<RoomId, ShellSpec> = {
  sala: shellFor(
    'sala',
    { x1: -1.35, x2: 1.35, y1: 0.95, y2: 2.42, mullions: [0], frame: 0.055 },
    [
      { from: -1.64, to: -1.3, top: 2.56, bottom: 0.02, folds: 3 },
      { from: 1.3, to: 1.64, top: 2.56, bottom: 0.02, folds: 3 },
    ],
  ),
  cocina: {
    ...shellFor(
      'cocina',
      { x1: -1.35, x2: 0.05, y1: 1.44, y2: 2.52, mullions: [-0.65], frame: 0.05, view: 'garden' },
      [],
      { x: 2.2, z: 3.2, radius: 0.28 },
    ),
    floorKind: 'tile',
  },
  habitacion: shellFor(
    'habitacion',
    { x1: -1.7, x2: -0.3, y1: 1.02, y2: 2.38, mullions: [-1.0], frame: 0.05 },
    [
      { from: -2.14, to: -1.66, top: 2.5, bottom: 0.02, folds: 4 },
      { from: -0.34, to: 0.14, top: 2.5, bottom: 0.02, folds: 4 },
    ],
  ),
  vestidor: shellFor('vestidor', { x1: 0.45, x2: 1.85, y1: 1.05, y2: 2.4, mullions: [1.15], frame: 0.05 }, []),
  bano: shellFor('bano', { x1: -0.45, x2: 0.75, y1: 1.3, y2: 2.4, mullions: [0.15], frame: 0.045 }, []),
};
