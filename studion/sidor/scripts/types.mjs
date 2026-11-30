// Check the studio and its imported files (npm run types, and first in every build: scripts/build.mjs). An optional list
// restricts which studio files are reported. Project, compiler and imported-file errors always fail the check.
// The pages use the route types Next writes (LayoutProps, PageProps: .next/types and next-env.d.ts), so they are written
// first with `next typegen`, which builds nothing. Until 2026-11-30 the check failed before the studio's first build
// ("Cannot find name 'LayoutProps'"), and a checkout without a build could not be checked at all.
// Run by itself, the check takes the build lock first (scripts/lock.mjs): it writes .next/types anew, which a build in
// the same folder reads. A build runs check() itself, under the lock it already holds.
import {spawnSync} from 'node:child_process';
import {rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {isAbsolute, relative, resolve, sep} from 'node:path';
import {takeBuildLock} from './lock.mjs';

function contains(directory, file) {
  const name = relative(directory, file);
  return !isAbsolute(name) && name !== '..' && !name.startsWith('..' + sep);
}

/** Next's route types, written anew: those of a page that is gone would fail the check ("Cannot find module '../../../app/<sida>/page.js'"). */
function routeTypes(require) {
  rmSync(resolve('.next/types'), {recursive: true, force: true});
  const run = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'typegen'], {encoding: 'utf8', windowsHide: true});
  if (run.status === 0) return true;
  console.error(`Nexts typer för sidorna kunde inte skrivas (next typegen, ${run.error?.message ?? `kod ${run.status ?? run.signal}`}).`);
  if ((run.stderr || run.stdout || '').trim()) console.error((run.stderr || run.stdout).trim());
  return false;
}

/** The check, in the folder it runs in (the studio's); scopes: the studio files whose errors are reported. 0 when it passes. */
export function check(scopes) {
  const require = createRequire(import.meta.url);
  let compiler;
  try {
    compiler = require.resolve('typescript/bin/tsc');
  } catch (error) {
    console.error(`TypeScript-kompilatorn kunde inte hittas. ${error.message}`);
    return 1;
  }
  if (!routeTypes(require)) return 1;

  const run = spawnSync(process.execPath, [compiler, '--noEmit', '--pretty', 'false'], {encoding: 'utf8', windowsHide: true});
  if (run.error || run.signal || run.status === null) {
    const reason = run.error?.message ?? (run.signal ? `signal ${run.signal}` : 'slutstatus saknas');
    console.error(`TypeScript-kontrollen avbröts (${reason}).`);
    return 1;
  }

  const output = [run.stdout, run.stderr].filter(Boolean).join('\n');
  const studioRoot = process.cwd();
  scopes = scopes.map((scope) => resolve(studioRoot, scope));
  const own = [], project = [], external = [];
  let others = 0;
  for (const line of output.split(/\r?\n/)) {
    const location = /^(.*)\(\d+,\d+\): error TS\d+:/.exec(line);
    if (!location) {
      if (/^error TS\d+:/.test(line)) project.push(line);
      continue;
    }
    const file = resolve(studioRoot, location[1]);
    if (!contains(studioRoot, file)) external.push(line);
    else if (!scopes.length || scopes.some((scope) => contains(scope, file))) own.push(line);
    else others++;
  }

  if (run.status !== 0 && !own.length && !project.length && !others && !external.length) {
    console.error(`TypeScript-kontrollen avslutades med kod ${run.status} utan läsbara fel från kompilatorn.`);
    if (output.trim()) console.error(output.trim());
    return 1;
  }
  for (const line of project) console.error(line);
  for (const line of own) console.log(line);
  for (const line of external) console.log(line);
  console.log(`${own.length} fel i ${scopes.length ? 'dina filer' : 'studions filer'}. ${others} i andra studiofiler. ${external.length} fel i importerade filer utanför studion.`);
  return own.length || project.length || external.length ? 1 : 0;
}

if (import.meta.main) {
  await takeBuildLock();
  process.exitCode = check(process.argv.slice(2));
}
