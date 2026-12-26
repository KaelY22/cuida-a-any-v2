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
  plate?: boolean;
  bed?: { x: number; y: number };
  hotspots: Hotspot[];
}

export const ROOMS: Record<RoomId, Room> = {
  sala: {
    id: 'sala',
    name: 'Sala',
    floorY: 1000,
    any: { x: 1280, height: 640 },
    petting: true,
    hotspots: [],
  },
  cocina: {
    id: 'cocina',
    name: 'Cocina',
    floorY: 1000,
    any: { x: 1150, height: 640 },
    petting: false,
    plate: true,
    hotspots: [{ id: 'nevera', label: 'Nevera', x: 1880, y: 360, width: 300, height: 640 }],
  },
  habitacion: {
    id: 'habitacion',
    name: 'Habitación',
    floorY: 1000,
    any: { x: 1280, height: 640 },
    petting: false,
    bed: { x: 2060, y: 930 },
    hotspots: [{ id: 'cama', label: 'Cama', x: 1780, y: 800, width: 560, height: 220 }],
  },
};
