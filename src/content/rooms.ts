export type RoomId = 'sala' | 'cocina' | 'habitacion' | 'vestidor' | 'bano';

export const ROOM_ORDER: RoomId[] = ['sala', 'cocina', 'habitacion', 'vestidor', 'bano'];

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
  table?: { x: number; y: number; width: number };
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
    plate: { x: 1280, y: 1089 },
    table: { x: 1280, y: 1310, width: 620 },
    hotspots: [{ id: 'nevera', label: 'Nevera', x: 1695, y: 55, width: 425, height: 1185 }],
  },
  habitacion: {
    id: 'habitacion',
    name: 'Habitación',
    floorY: 1290,
    any: { x: 1280, height: 640 },
    petting: false,
    bed: { x: 2220, y: 1220 },
    hotspots: [{ id: 'cama', label: 'Cama', x: 1870, y: 640, width: 670, height: 650 }],
  },
  vestidor: {
    id: 'vestidor',
    name: 'Vestidor',
    floorY: 1300,
    any: { x: 1120, height: 640 },
    petting: false,
    hotspots: [{ id: 'armario', label: 'Armario', x: 1310, y: 60, width: 995, height: 1140 }],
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
