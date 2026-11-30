// One build of the studio at a time, and no type check beside it. Several builders work in the studio at once and each
// wants to see its page; two builds in the same folder at the same moment destroy each other, and the type check
// (scripts/types.mjs) writes Next's route types anew in .next/types, which a build reads. Whoever takes the lock owns the
// lock directory (.next-build.lock in the folder it runs in) until its process exits. A second caller waits its turn.
// Only an identified owner that has exited permits automatic recovery.
import {randomUUID} from 'node:crypto';
import {lstatSync, mkdirSync, readdirSync, rmdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

function release(lock, entry) {
  try { unlinkSync(join(lock, entry)); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  // Only the caller that removed this exact owner can remove the now-empty directory.
  rmdirSync(lock);
}

function recover(lock) {
  let entries;
  try {
    if (!lstatSync(lock).isDirectory()) return false;
    entries = readdirSync(lock);
  } catch (error) { if (error.code === 'ENOENT') return true; throw error; }
  const entry = entries.length === 1 ? entries[0] : '';
  const pid = /^owner-([1-9]\d*)-[0-9a-f-]{36}$/i.exec(entry)?.[1];
  if (!pid || !lstatSync(lock, {throwIfNoEntry: false})?.isDirectory()) return false;
  try { process.kill(Number(pid), 0); }
  catch (error) {
    if (error.code !== 'ESRCH') return false;
    release(lock, entry);
    return true;
  }
  return false;
}

/** Waits for the lock and holds it until this process exits. */
export async function takeBuildLock() {
  const lock = resolve('.next-build.lock'), owner = `owner-${process.pid}-${randomUUID()}`;
  for (let waiting = false; ;) {
    try { mkdirSync(lock); break; }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
    if (recover(lock)) continue;
    if (!waiting) console.log('Bygglåset är upptaget eller saknar verifierbar ägare. Väntar på min tur.');
    waiting = true;
    await wait(2000);
  }
  try { writeFileSync(join(lock, owner), '', {flag: 'wx'}); }
  catch (error) { rmdirSync(lock); throw error; }
  process.once('exit', () => release(lock, owner));
}
