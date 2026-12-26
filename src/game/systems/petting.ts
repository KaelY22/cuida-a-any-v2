import type { Room } from '../../content/rooms';
import { petAny } from '../../core/actions/petting';
import { getState } from '../../core/state';
import type { Any } from '../entities/Any';

const STROKE_DISTANCE = 130;

export class Petting {
  private down = false;
  private lastX = 0;
  private lastY = 0;
  private travel = 0;

  constructor(
    private readonly any: Any,
    private readonly room: Room,
  ) {}

  begin(wx: number, wy: number): boolean {
    this.down = this.room.petting && !getState().asleep && this.any.containsPoint(wx, wy);
    this.lastX = wx;
    this.lastY = wy;
    this.travel = 0;
    return this.down;
  }

  move(wx: number, wy: number): void {
    if (!this.down) return;
    const dx = wx - this.lastX;
    const dy = wy - this.lastY;
    this.lastX = wx;
    this.lastY = wy;
    if (!this.any.containsPoint(wx, wy)) {
      this.travel = 0;
      return;
    }
    this.travel += Math.hypot(dx, dy);
    while (this.travel >= STROKE_DISTANCE) {
      this.travel -= STROKE_DISTANCE;
      petAny();
    }
  }

  end(): void {
    this.down = false;
    this.travel = 0;
  }

  cancel(): void {
    this.end();
  }
}
