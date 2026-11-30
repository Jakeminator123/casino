// Ingången till hela casino-repot: startar studion (servern studion/server/server.ts på http://127.0.0.1:4319) och
// visar dess startsida i webbläsaren, i den flik som redan är öppen om det finns en. Studion är navet: därifrån nås
// filmerna, dockans editor, avatarerna, måtten och livebordet. Verkstaden med en egen server (dockans editor) startar
// studion själv första gången dess sida öppnas, och stoppar den när den själv stoppas.
//   node start.ts          startar studion om den inte går och visar startsidan (det STARTA studion.cmd gör)
//   node start.ts stoppa   stoppar studion och de verkstäder den har startat
//   node start.ts status   säger om studion går
// Första gången på en ny dator installeras paketen och studion byggs (några minuter). Ingen sökväg till en viss dator:
// mapparna hittas från den här filens plats.
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {nodeProblem} from './studion/server/node-version.ts';

const CASINO = import.meta.dirname;
const word = (process.argv[2] ?? '').toLowerCase();

// The Node of package.json engines, the same check the server makes (studion/server/node-version.ts).
const wrongNode = nodeProblem();
if (wrongNode) { console.error(wrongNode); process.exit(1); }

/**
 * Studions server, körd med repots rot som arbetsmapp, med sin utskrift i det här fönstret. windowsHide: körs start.ts
 * av ett program utan eget fönster får servern och npm ingen svart ruta var (utskriften kommer hit ändå).
 */
const tool = (...args: string[]) => spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'studion/server/server.ts', ...args], {cwd: CASINO, stdio: 'inherit', windowsHide: true}).status ?? 1;

if (word === 'stoppa' || word === 'stop') process.exit(tool('--stop'));
if (word === 'status') process.exit(tool('--status'));
if (word) { console.error(`Okänt ord: ${word}. Skriv node start.ts, node start.ts stoppa eller node start.ts status.`); process.exit(1); }

// three.js and the repo's other packages, installed once at the root, where every folder finds them (the studio's own
// are installed by the server's first start).
if (!existsSync(path.join(CASINO, 'node_modules'))) {
  console.log('Installerar paketen (en gång).');
  // npm is a .cmd on Windows and runs only through the shell there; the words are fixed.
  const r = process.platform === 'win32' ? spawnSync('npm ci', {cwd: CASINO, stdio: 'inherit', shell: true, windowsHide: true}) : spawnSync('npm', ['ci'], {cwd: CASINO, stdio: 'inherit'});
  if (r.status !== 0) { console.error('npm ci misslyckades i repots rot.'); process.exit(1); }
}
process.exit(tool('--open', '/studio/'));
