import type { Room } from '../../content/rooms';
import { petAny } from '../../core/actions/petting';
import { getState } from '../../core/state';
import type { Any } from '../entities/Any';

export const TAP_TOLERANCE = 10;

export class Petting {
  private down = false;

  constructor(
    private readonly any: Any,
    private readonly room: Room,
  ) {}

  begin(wx: number, wy: number): boolean {
    this.down = this.room.petting && !getState().asleep && this.any.containsPoint(wx, wy);
    return this.down;
  }

  end(wx: number, wy: number, distance: number): void {
    if (!this.down) return;
    this.down = false;
    if (distance <= TAP_TOLERANCE && this.any.containsPoint(wx, wy)) petAny();
  }

  cancel(): void {
    this.down = false;
  }
}
