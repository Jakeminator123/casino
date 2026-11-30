// Vilken Node studion går på. Ett intervall: rotens package.json engines.node (studion/sidor/package.json säger samma, och
// provet studion/tester/node-version.test.ts håller dem lika). En kontroll: nodeProblem, som start.ts och servern gör
// innan något annat. Intervallet är det som är prövat (Volta håller 24.22.3 i repot); under 24.2 säger Node inte
// import.meta.main, så servern skulle inte starta alls, och under 22.18 läser Node inte TypeScript utan flagga.
// Före 2026-11-30 frågade start.ts bara efter huvudversionen, så 24.0 och 25 släpptes igenom.
import {readFileSync} from 'node:fs';
import path from 'node:path';

/** The interval in the root's package.json engines.node, as npm reads it: ">=24.22.3 <25". */
export const NODE_RANGE: string = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../package.json'), 'utf8')).engines.node;

const numbers = (version: string) => { const n = version.trim().replace(/^v/, '').split('.').map(Number); return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0]; };
const compare = (a: string, b: string) => { const x = numbers(a), y = numbers(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

/** Whether a version lies in an interval written as npm writes the simple ones: comparators with a space between (">=24.22.3 <25"). */
export function nodeFits(version: string, range: string = NODE_RANGE): boolean {
  if (!/^v?\d+\.\d+\.\d+$/.test(version.trim())) return false;
  return range.trim().split(/\s+/).every(part => {
    const m = /^(>=|<=|>|<|=)?v?(\d+(?:\.\d+){0,2})$/.exec(part);
    if (!m) throw Error(`Intervallet för Node går inte att läsa: ${range}`);
    const c = compare(version, m[2]);
    return m[1] === '>=' ? c >= 0 : m[1] === '<=' ? c <= 0 : m[1] === '>' ? c > 0 : m[1] === '<' ? c < 0 : c === 0;
  });
}

/** What to tell one who runs the studio on a Node outside the interval, or null. */
export function nodeProblem(version: string = process.versions.node, range: string = NODE_RANGE): string | null {
  return nodeFits(version, range) ? null : `Studion behöver Node ${range} (den här datorn har ${version}). Installera Node 24 från nodejs.org, eller Volta, som väljer rätt version i repot själv.`;
}
