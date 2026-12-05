// Karta: hur mycket av spelet en dealer har på film (filmen/spelsteg.ts), räknat nerifrån och upp: ett steg har film eller
// inte, och varje rörelse i schemat, ankare, kortplats, spelares plats och stadium är helt, delvis eller saknas efter stegen
// som hör dit. Vägarna i studion/server/server.ts:
//   GET /api/tackning                    dealrarna: var och en som har en docka eller ett filmregister, med dockan och
//                                        kamerorna det finns ett register från (antalet klipp i grundklassen och hela spelet)
//   GET /api/tackning/<person>           täckningen för en dealer utan film: varje steg dockan kan göra, utan film
//   GET /api/tackning/<person>/<kamera>  täckningen ur personens filmregister från kameran
// Läser bara, där servern står (process.cwd()). Provet: studion/tester/tackning-routes.test.ts.
import {stat} from 'node:fs/promises';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import {PERSONDOCKOR} from '../../dockan/kropp/persondockor.ts';
import {lasDealrar, lasTackning} from '../../filmen/spelsteg.ts';
import {registretsFil} from '../../lagret/filmregister.ts';
import {KLIPP_MAPP} from './adresser.ts';

const BAS = '/api/tackning';
const json = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}).end(JSON.stringify(body)); };
const finnsFil = (fil: string) => stat(fil).then(s => s.isFile(), () => false);

/** Täckningens vägar; true när adressen var en av dem. */
export async function handleTackning(req: IncomingMessage, res: ServerResponse, url: URL, rot = process.cwd()): Promise<boolean> {
  if (url.pathname !== BAS && !url.pathname.startsWith(`${BAS}/`)) return false;
  if (req.method !== 'GET') { res.writeHead(405, {Allow: 'GET'}).end(); return true; }
  try {
    if (url.pathname === BAS) { json(res, 200, {dealrar: await lasDealrar(rot)}); return true; }
    let delar: string[];
    try { delar = url.pathname.slice(BAS.length + 1).split('/').map(decodeURIComponent); } catch { json(res, 400, {error: 'Adressen går inte att läsa.'}); return true; }
    if (delar.length > 2) { json(res, 404, {error: 'Den vägen finns inte.'}); return true; }
    const [person, kamera = null] = delar;
    if (!KLIPP_MAPP.test(person) || (kamera !== null && !KLIPP_MAPP.test(kamera))) { json(res, 400, {error: 'Person och kamera skrivs med små bokstäver, siffror och bindestreck.'}); return true; }
    if (kamera !== null && !await finnsFil(path.join(rot, registretsFil(person, kamera)))) { json(res, 404, {error: `Det finns inget filmregister för ${person} från ${kamera}.`}); return true; }
    if (kamera === null && !Object.values(PERSONDOCKOR).some(d => d.person === person)) { json(res, 404, {error: `${person} har ingen docka.`}); return true; }
    json(res, 200, await lasTackning(person, kamera, rot));
  } catch (error) { json(res, 500, {error: (error as Error).message}); }
  return true;
}
