export type RoomId = 'sala' | 'cocina' | 'habitacion' | 'bano';

export const ROOM_ORDER: RoomId[] = ['sala', 'cocina', 'habitacion', 'bano'];

export interface Hotspot {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BathSpots {
  soap: { x: number; y: number };
  shower: { x: number; y: number };
}

export interface Room {
  id: RoomId;
  name: string;
  floorY: number;
  any: { x: number; height: number };
  petting: boolean;
  plate?: { x: number; y: number };
  bed?: { x: number; y: number };
  bath?: BathSpots;
  hotspots: Hotspot[];
}

export const ROOMS: Record<RoomId, Room> = {
  sala: {
    id: 'sala',
    name: 'Sala',
    floorY: 1270,
    any: { x: 1280, height: 640 },
    petting: true,
    hotspots: [],
  },
  cocina: {
    id: 'cocina',
    name: 'Cocina',
    floorY: 1298,
    any: { x: 1280, height: 640 },
    petting: false,
    plate: { x: 1280, y: 1190 },
    hotspots: [{ id: 'nevera', label: 'Nevera', x: 1625, y: 510, width: 270, height: 400 }],
  },
  habitacion: {
    id: 'habitacion',
    name: 'Habitación',
    floorY: 1290,
    any: { x: 1280, height: 640 },
    petting: false,
    bed: { x: 1920, y: 870 },
    hotspots: [
      { id: 'armario', label: 'Armario', x: 640, y: 450, width: 380, height: 460 },
      { id: 'cama', label: 'Cama', x: 1535, y: 690, width: 735, height: 370 },
    ],
  },
  bano: {
    id: 'bano',
    name: 'Baño',
    floorY: 1290,
    any: { x: 1280, height: 640 },
    petting: false,
    bath: {
      soap: { x: 1035, y: 1288 },
      shower: { x: 1530, y: 1288 },
    },
    hotspots: [],
  },
};
