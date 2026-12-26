export type RoomId = 'sala';

export const ROOM_ORDER: RoomId[] = ['sala'];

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
};
