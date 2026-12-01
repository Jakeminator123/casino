/** Hand- och huvudsegment som täcker samma händelse kan ha olika gränser.
 * Dessa hela filmfönster har kontrollerats även mot korten. */
export const KALLMOMENT = {
  'VAND-EGET': {fil: 'vand-eget', hand: 'V', kalla: 'Danilo'},
  'KORT-IN': {fil: 'kort-in', hand: 'H', kalla: 'Danilo'},
} as const;
export const arKallmoment = (id: string): id is keyof typeof KALLMOMENT => Object.hasOwn(KALLMOMENT, id);
export const giltigtKallsegment = (id: string) => arKallmoment(id) || /^[AB]-(H|V|huvud)-[1-9]\d*$/.test(id);
