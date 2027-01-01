import { describe, expect, it } from 'vitest';
import {
  AtrapaGame,
  ROUND_MS,
  START_LIVES,
  multiplierFor,
  scorePayout,
  type Rng,
} from '../src/core/minigame/atrapa';

function seq(values: number[]): Rng {
  let index = 0;
  return () => {
    const value = values[index % values.length] ?? 0.5;
    index += 1;
    return value;
  };
}

function runRound(game: AtrapaGame, catcher: number): void {
  for (let index = 0; index < 700 && game.playing; index += 1) {
    game.setCatcher(catcher);
    game.update(50);
  }
}

describe('atrapa pure logic', () => {
  it('starts fresh with full time, lives and no score', () => {
    const game = new AtrapaGame(seq([0.5]));
    const snapshot = game.state();
    expect(snapshot.status).toBe('playing');
    expect(snapshot.timeLeftMs).toBe(ROUND_MS);
    expect(snapshot.score).toBe(0);
    expect(snapshot.combo).toBe(0);
    expect(snapshot.multiplier).toBe(1);
    expect(snapshot.lives).toBe(START_LIVES);
    expect(snapshot.catcherX).toBe(0.5);
    expect(snapshot.items).toEqual([]);
    expect(snapshot.lastCatch).toBeNull();
    expect(snapshot.lastHit).toBeNull();
  });

  it('clamps the catcher and nudges it', () => {
    const game = new AtrapaGame(seq([0.5]));
    game.setCatcher(-2);
    expect(game.state().catcherX).toBe(0);
    game.setCatcher(9);
    expect(game.state().catcherX).toBe(1);
    game.setCatcher(0.5);
    game.nudge(-0.2);
    expect(game.state().catcherX).toBeCloseTo(0.3);
    game.nudge(0.4);
    expect(game.state().catcherX).toBeCloseTo(0.7);
  });

  it('computes multipliers and payout', () => {
    expect(multiplierFor(0)).toBe(1);
    expect(multiplierFor(4)).toBe(1);
    expect(multiplierFor(5)).toBe(2);
    expect(multiplierFor(9)).toBe(2);
    expect(multiplierFor(10)).toBe(3);
    expect(multiplierFor(50)).toBe(3);
    expect(scorePayout(0)).toBe(0);
    expect(scorePayout(3)).toBe(0);
    expect(scorePayout(4)).toBe(1);
    expect(scorePayout(39)).toBe(9);
    expect(scorePayout(-8)).toBe(0);
  });

  it('spawns good items at the catcher and scores with combo multipliers', () => {
    const game = new AtrapaGame(seq([0.5]));
    runRound(game, 0.5);
    const result = game.finish();
    expect(result.reason).toBe('time');
    expect(result.hits).toBe(0);
    expect(result.missed).toBe(0);
    expect(result.caught).toBeGreaterThan(10);
    let expected = 0;
    for (let index = 1; index <= result.caught; index += 1) expected += multiplierFor(index);
    expect(result.score).toBe(expected);
    expect(result.coins).toBe(scorePayout(expected));
    const snapshot = game.state();
    expect(snapshot.timeLeftMs).toBe(0);
    expect(snapshot.items).toEqual([]);
    expect(snapshot.combo).toBe(result.caught);
    expect(snapshot.multiplier).toBe(3);
  });

  it('loses a life per bad item and ends at zero lives', () => {
    const game = new AtrapaGame(seq([0.02, 0.5, 0.5, 0.5]));
    runRound(game, 0.5);
    const result = game.finish();
    expect(result.reason).toBe('lives');
    expect(result.hits).toBe(START_LIVES);
    expect(result.score).toBe(0);
    expect(result.coins).toBe(0);
    expect(game.state().lives).toBe(0);
    expect(game.update(50)).toBeUndefined();
  });

  it('misses good items that fall past the catcher and resets the combo', () => {
    const game = new AtrapaGame(seq([0.95]));
    runRound(game, 0.05);
    const result = game.finish();
    expect(result.reason).toBe('time');
    expect(result.caught).toBe(0);
    expect(result.score).toBe(0);
    expect(result.missed).toBeGreaterThan(0);
    expect(game.state().combo).toBe(0);
  });

  it('gold items score triple', () => {
    const game = new AtrapaGame(seq([0.16, 0.5, 0.5, 0.25]));
    for (let index = 0; index < 140; index += 1) {
      game.setCatcher(0.5);
      game.update(50);
    }
    const result = game.finish();
    expect(result.hits).toBe(0);
    expect(result.caught).toBeGreaterThan(5);
    let expected = 0;
    for (let index = 1; index <= result.caught; index += 1) expected += 3 * multiplierFor(index);
    expect(result.score).toBe(expected);
    expect(result.coins).toBe(scorePayout(expected));
    expect(game.state().lastCatch?.kind).toBe('gold');
  });

  it('is deterministic for a fixed random source', () => {
    const run = (): ReturnType<AtrapaGame['finish']> => {
      const game = new AtrapaGame(seq([0.3, 0.4, 0.6, 0.2, 0.8, 0.5]));
      runRound(game, 0.4);
      return game.finish();
    };
    expect(run()).toEqual(run());
  });

  it('ignores non-positive dt and caps huge dt', () => {
    const game = new AtrapaGame(seq([0.5]));
    game.update(0);
    game.update(-20);
    expect(game.state().elapsedMs).toBe(0);
    game.update(5000);
    expect(game.state().elapsedMs).toBe(50);
  });

  it('ignores updates after finish and keeps the first result', () => {
    const game = new AtrapaGame(seq([0.5]));
    game.update(50);
    const first = game.finish('time');
    game.update(50);
    expect(game.finish('lives')).toBe(first);
    expect(game.state().elapsedMs).toBe(50);
  });
});
