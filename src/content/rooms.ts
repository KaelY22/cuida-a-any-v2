export type RoomId = 'sala' | 'cocina' | 'habitacion';

export const ROOM_ORDER: RoomId[] = ['sala', 'cocina', 'habitacion'];

export interface Hotspot {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Room {
  id: RoomId;
  name: string;
  floorY: number;
  any: { x: number; height: number };
  petting: boolean;
  plate?: { x: number; y: number };
  table?: { x: number; y: number; width: number };
  bed?: { x: number; y: number };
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
    floorY: 1285,
    any: { x: 1280, height: 640 },
    petting: false,
    plate: { x: 1280, y: 1079 },
    table: { x: 1280, y: 1300, width: 620 },
    hotspots: [{ id: 'nevera', label: 'Nevera', x: 20, y: 230, width: 460, height: 1150 }],
  },
  habitacion: {
    id: 'habitacion',
    name: 'Habitación',
    floorY: 1290,
    any: { x: 1280, height: 640 },
    petting: false,
    bed: { x: 2170, y: 1010 },
    hotspots: [{ id: 'cama', label: 'Cama', x: 1860, y: 760, width: 700, height: 560 }],
  },
};
