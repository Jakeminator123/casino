export type Livsdel = 'andning' | 'huvud' | 'hand' | 'kropp' | 'blinkning';
export const LIVSDELAR: Livsdel[] = ['andning', 'huvud', 'hand', 'kropp', 'blinkning'];

/** Nya uppspelningar har alla diskreta rörelser. Adressen kan välja en delmängd eller stänga av dem. */
export function valdaLivsdelar(liv: string | null): Livsdel[] {
  if (liv === null) return [...LIVSDELAR];
  const val = liv.split(',').map(d => d.trim());
  return LIVSDELAR.filter(d => val.includes(d));
}
