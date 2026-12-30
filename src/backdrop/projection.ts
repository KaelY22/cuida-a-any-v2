import { WORLD } from '../content/theme';

export interface Camera {
  focal: number;
  cx: number;
  cy: number;
  eyeY: number;
}

export interface Point2 {
  x: number;
  y: number;
}

export const WORLD_W = WORLD.width;
export const WORLD_H = WORLD.height;

export const BASE_CAMERA: Camera = { focal: 1060, cx: 1280, cy: 600, eyeY: 1.45 };

export function projectX(cam: Camera, x: number, z: number): number {
  return cam.cx + (cam.focal * x) / z;
}

export function projectY(cam: Camera, y: number, z: number): number {
  return cam.cy + (cam.focal * (cam.eyeY - y)) / z;
}

export function project(cam: Camera, x: number, y: number, z: number): Point2 {
  return { x: projectX(cam, x, z), y: projectY(cam, y, z) };
}

export function depthForScreenY(cam: Camera, y: number): number {
  return (cam.focal * cam.eyeY) / (y - cam.cy);
}
