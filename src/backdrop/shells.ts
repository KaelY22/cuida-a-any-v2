import { BASE_CAMERA, type Camera } from './projection';

export interface WindowSpec {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  mullions: number[];
  frame: number;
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
  id: string;
  width: number;
  height: number;
  depth: number;
  camera: Camera;
  window: WindowSpec;
  curtains: [CurtainSpec, CurtainSpec];
  lamp: LampSpec;
  cove: number;
  baseboard: number;
}

export const BASE_SHELL: Omit<ShellSpec, 'id' | 'window' | 'curtains' | 'lamp'> = {
  width: 6.4,
  height: 2.8,
  depth: 6.2,
  camera: BASE_CAMERA,
  cove: 0.09,
  baseboard: 0.14,
};

export const SALA_SHELL: ShellSpec = {
  ...BASE_SHELL,
  id: 'sala',
  window: { x1: -1.85, x2: 1.85, y1: 0.12, y2: 2.58, mullions: [-0.617, 0.617], frame: 0.05 },
  curtains: [
    { from: -3.18, to: -1.38, top: 2.76, bottom: 0.015, folds: 7 },
    { from: 1.38, to: 3.18, top: 2.76, bottom: 0.015, folds: 7 },
  ],
  lamp: { x: 0, z: 4.0, radius: 0.34 },
};
