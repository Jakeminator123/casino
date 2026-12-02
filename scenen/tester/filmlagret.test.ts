// Skyddar: kontraktet mellan dealerns film och scenen. En film landar efter sin andel av bilden, inte efter sina bildpunkter:
// en punkt i scenen hamnar i filmen där livebordets kamera ser den (geometri.ts filmPixel), så att en film på 1280 × 720 av
// kamerans bild står där en på 1728 × 972 står (händerna på filten, kroppen vid bordskanten), och en film av en annan form
// sägs. Spellistan (scenen/spellista.ts) läses tolerant, ett klipp sägs i vanliga ord med sin notation, och en skarv visar
// sitt ankare en gång. En skarv tas när den sista rutan har stått en ruta i filmens egen takt.
//   node --test scenen/tester/filmlagret.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {STANDARD} from '../../standarden/standard.ts';
import {filmPixel, filmToScene, setupCamera, setupSpots, solveCamera} from '../geometri.ts';
import {CUE_AT, PREPARE_AT, filmShare, frameAtTime, joinDue, placeFilmCamera, sameShape} from '../film.ts';
import {FIL, KLIPP_NAMN, UTSKUREN, klippetsRad, lasSpellista, skarvar, vadKlippetVisar} from '../spellista.ts';

const camera = setupCamera(STANDARD), W = camera.frame.width, H = camera.frame.height;

test('a scene point lands on the film where the live table\'s camera sees it, as a share of the picture: a 1280 × 720 film lands as a 1728 × 972 one', () => {
  assert.deepEqual([W, H], [1728, 972], 'the live table\'s picture');
  const filmVP = new T.Matrix4(), cam = new T.PerspectiveCamera(40, 1, 0.05, 200), solved = placeFilmCamera(cam, filmVP, camera);
  assert.equal(solved.edgeDistance, solveCamera(camera).edgeDistance);
  const edgeZ = -solved.edgeDistance;
  // the felt: every card place (the table layer, where the hands lay the cards), and the dealer's upright plane at the edge
  // (the body): pixels of the picture above the edge row, put in the scene by geometri.ts and seen again through the matrix
  const felt = setupSpots(STANDARD, camera).map(s => [s.x, 0, edgeZ + s.s]);
  const body = [[200, 120], [864, 300], [1500, 500], [864, Math.floor(camera.edgeRow) - 2]].map(([x, y]) => filmToScene(camera, x, y));
  assert.ok(body.every(p => Math.abs(p[2] - edgeZ) < 1e-9), 'above the edge row a pixel lies on the upright plane at the edge');
  let worst = 0;
  for (const p of [...felt, ...body]) {
    const px = filmPixel(camera, p as [number, number, number])!, share = filmShare(filmVP, p)!;
    // the share across from the picture's left edge, and down from its top edge, of the camera's pixel (pixel centres at whole numbers)
    worst = Math.max(worst, Math.abs(share.u - (px.x + 0.5) / W) * W, Math.abs(1 - share.v - (px.y + 0.5) / H) * H);
    // the same point in a 1280 × 720 film of the same picture: its own pixel is the camera's scaled about the picture's edges
    for (const [w, h] of [[1280, 720], [1920, 1080], [W, H]]) {
      const own = {x: share.u * w - 0.5, y: (1 - share.v) * h - 0.5};
      assert.ok(Math.abs(own.x - ((px.x + 0.5) * w / W - 0.5)) < 1e-3 && Math.abs(own.y - ((px.y + 0.5) * h / H - 0.5)) < 1e-3, `${w}×${h} at ${p.map(v => v.toFixed(3))}`);
    }
  }
  assert.ok(worst < 1e-3, `the film layers and the camera's pixels part by ${worst.toFixed(5)} px at most`);
  // the film's shape: 1280 × 720 and 1920 × 1080 are the camera's picture at another size; 4:3 or 9:16 would be stretched
  for (const [w, h, same] of [[1280, 720, true], [1920, 1080, true], [1728, 972, true], [1280, 721, true], [1280, 960, false], [720, 1280, false], [0, 0, false]] as const)
    assert.equal(sameShape(w, h, camera.frame), same, `${w}×${h}`);
});

test('a frame is read from its time in an MP4 (whole microseconds) and in a WebM (whole milliseconds), and a playing clock stays in its frame', () => {
  for (const fps of [24, 25, 30, 60]) for (let k = 0; k < 200; k++) {
    assert.equal(frameAtTime(Math.round(k / fps * 1e3) / 1e3, fps), k, `WebM, ${fps} fps, frame ${k}`);
    assert.equal(frameAtTime(Math.round(k / fps * 1e6) / 1e6, fps), k, `MP4, ${fps} fps, frame ${k}`);
    assert.equal(frameAtTime((k + 0.5) / fps, fps), k, `the middle of frame ${k}, where a seek lands`);
    assert.equal(frameAtTime((k + 0.95) / fps, fps), k, `a clock just before frame ${k + 1}`);
  }
});

test('a join comes in the drawn picture that is seen nearest the end of the last frame, one frame of the film\'s own rate after it was shown', () => {
  const screen = 1000 / 60, F = 1000 / 24;
  // the last frame was seen at 1000 ms: the next part's first frame should be seen at 1000 + F; a picture drawn at t is seen at t + screen
  const first = [...Array(12).keys()].map(k => 990 + k * screen).find(t => joinDue(1000, 24, 1, t, screen))!;
  assert.ok(Math.abs(first + screen - (1000 + F)) <= screen / 2, `the join is seen at ${(first + screen).toFixed(1)} ms, the end of the last frame at ${(1000 + F).toFixed(1)}`);
  assert.equal(joinDue(1000, 24, 1, first - screen, screen), false, 'not a picture earlier');
  // timed from the frame before the last: two frames
  const second = [...Array(12).keys()].map(k => 990 + k * screen).find(t => joinDue(1000, 24, 2, t, screen))!;
  assert.ok(Math.abs(second + screen - (1000 + 2 * F)) <= screen / 2);
  assert.ok(CUE_AT > 0 && CUE_AT < 0.25, 'a part waits just past the start of its first frame');
  assert.ok(PREPARE_AT > 0.2 && PREPARE_AT < 0.6, 'the next parts are made ready away from both joins of the part on screen');
});

test('a playlist is read tolerantly: only the clips\' files are needed, none leads out of its folder, and what is missing is said', () => {
  const full = lasSpellista({person: 'viktor-berg', namn: 'Öppningsgiv till sju spelare', kamera: 'plats4', efterarbete: 'utskuren', fps: 24, bild: [1280, 720],
    delar: [{fil: 'runda16-008.utskuren-1.webm', skrivs: 'GIV A2M>A3P4C1', fran: 'A2M', till: 'A3P4C1', rutor: 19, rad: 'runda16-008'}]});
  assert.deepEqual(full, {person: 'viktor-berg', namn: 'Öppningsgiv till sju spelare', kamera: 'plats4', efterarbete: UTSKUREN, fps: 24, bild: [1280, 720], fel: [],
    delar: [{fil: 'runda16-008.utskuren-1.webm', skrivs: 'GIV A2M>A3P4C1', fran: 'A2M', till: 'A3P4C1', rutor: 19, rad: 'runda16-008'}]});
  const bare = lasSpellista({delar: [{fil: 'a.webm'}, {fil: 'b.mp4', rutor: 0, skrivs: 3}]});
  assert.deepEqual(bare.delar.map(d => [d.fil, d.rutor, d.skrivs]), [['a.webm', null, null], ['b.mp4', null, null]]);
  assert.deepEqual([bare.namn, bare.efterarbete, bare.fps, bare.bild, bare.fel], [null, null, null, null, []], 'no variant: not the cut-out one the scene plays');
  const bad = lasSpellista({fps: 'snabb', delar: [{fil: '../a.webm'}, {fil: 'mapp/a.webm'}, {fil: '.a.webm'}, {fil: 'a.mov'}, {fil: '..\\a.webm'}, {fil: '/etc/a.webm'}, {fil: 'A.webm'}, {}, null, {fil: 'ok.webm'}]});
  assert.deepEqual(bad.delar.map(d => d.fil), ['ok.webm']);
  assert.equal(bad.fel.length, 10); assert.equal(bad.fel[0], 'bildtakten är inget tal');
  assert.deepEqual(bad.fel.slice(1, 3), ['klipp 1 pekar utanför sin mapp eller på något som inte är en film', 'klipp 2 pekar utanför sin mapp eller på något som inte är en film']);
  assert.deepEqual(bad.fel.slice(8), ['klipp 8 har ingen fil', 'klipp 9 har ingen fil']);
  for (const json of [null, 'x', [], 3, {}]) assert.ok(lasSpellista(json).fel.length, JSON.stringify(json));
  assert.deepEqual(lasSpellista({delar: []}).fel, ['klippen saknas']);
  // the same rule as the server's: a clip is a film named in small letters; the playlist itself is the third ending
  assert.ok(FIL.test('runda16-008.utskuren-1.webm') && KLIPP_NAMN.test('runda16-008.utskuren-1.webm') && KLIPP_NAMN.test('oppning.spellista.json') && !FIL.test('oppning.spellista.json'));
});

test('a clip in plain Swedish with its notation, for the heads-up line', () => {
  const words = (skrivs: string | null, fran: string | null = null, till: string | null = null) => vadKlippetVisar({skrivs, fran, till});
  assert.equal(words('GIV A2M>A3P4C1'), 'Kort 1 till plats 4');
  assert.equal(words(null, 'A2M', 'A3P7C2'), 'Kort 2 till plats 7');
  assert.equal(words('GIV A2M>A3DC2'), 'Kort 2 till dealern');
  assert.equal(words('GIV A2.3>A2M'), 'Från skon till handbytet');
  assert.equal(words('TILLBAKA A3P4C1>A2.3'), 'Från plats 4 till skon');
  assert.equal(words('TILLBAKA A3P4C1>A2M'), 'Från plats 4 till handbytet');
  assert.equal(words('VILA A1>A1'), 'Vila');
  assert.equal(words('INSATSER A1S>A1S'), 'Vilan under insatserna');
  assert.equal(words('VILA A1>A2.3'), 'Från vilan till skon');
  assert.equal(words('AVSLUT A1>A4D'), 'Dealerns kort tas upp');
  assert.equal(words('AVSLUT A4D>A4P4'), 'Korten tas upp vid plats 4');
  assert.equal(words('GIV A2.3>A2M>A3P4C1'), 'Kort 1 till plats 4', 'a chain: where it ends');
  assert.equal(words('SPELARENS TUR P4 A1V>A1V'), 'Väntan medan spelarna väljer');
  assert.equal(words('NÅGOT X1>X2'), null); assert.equal(words(null), null);
  assert.equal(klippetsRad({skrivs: 'GIV A2M>A3P4C1', fran: null, till: null}, 2, 12), 'Kort 1 till plats 4 · GIV A2M>A3P4C1');
  assert.equal(klippetsRad({skrivs: null, fran: null, till: null}, 2, 12), 'Klipp 2 av 12');
  assert.equal(klippetsRad({skrivs: 'NÅGOT X1>X2', fran: null, till: null}, 3, 12), 'Klipp 3 av 12 · NÅGOT X1>X2');
});

test('a join shows its anchor once: a clip that starts in the anchor the one before it ends in leaves its first frame out', () => {
  const d = (skrivs: string | null, rutor: number | null = 19, fran: string | null = null, till: string | null = null) => ({skrivs, fran, till, rutor});
  assert.deepEqual(skarvar([d('GIV A2.3>A2M'), d('GIV A2M>A3P4C1'), d('TILLBAKA A3P4C1>A2.3'), d('GIV A2.3>A2M')]), [0, 1, 1, 1]);
  assert.deepEqual(skarvar([d('GIV A2M>A3P4C1'), d('GIV A2M>A3P5C1')]), [0, 0], 'starts somewhere else: whole');
  assert.deepEqual(skarvar([d(null, 19, 'A2.3', 'A2M'), d(null, 19, 'A2M', 'A3P4C1')]), [0, 1], 'from the fields as well as the notation');
  assert.deepEqual(skarvar([d('GIV A2.3>A2M'), d(null), d('GIV A2M>A3P4C1')]), [0, 0, 0], 'anchors not written: whole');
  assert.deepEqual(skarvar([d('GIV A2.3>A2M'), d('GIV A2M>A3P4C1', 1)]), [0, 0], 'a clip of one frame is never emptied');
});
