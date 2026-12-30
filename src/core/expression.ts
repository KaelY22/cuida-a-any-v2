import type { AnyExpression } from '../content/assets';
import type { Stats } from '../content/stats';

export function expressionFor(stats: Stats): AnyExpression {
  if (stats.salud < 30) return 'enferma';
  if (stats.sueno < 20) return 'somnolienta';
  if (stats.hambre < 30 || stats.sed < 30) return 'enojada';
  if (stats.felicidad < 20) return 'triste';
  if (stats.felicidad < 40) return 'aburrida';
  return 'normal';
}
