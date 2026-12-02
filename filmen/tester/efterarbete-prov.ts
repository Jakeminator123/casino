// Delat av testerna för efterarbetena i filmen/efterarbete/ (tom-slask.test.ts, utan-liggande-kort.test.ts): Python-kod som
// prövar att ett efterarbetes gor inte lämnar någon fil när en film inte går att läsa eller har fel antal rutor.
/**
 * Prov på gor: små påhittade filmer (grönt, 64 x 36, 24 rutor/s) i en tillfällig mapp, en rad med rutorna 0–4 ur ett
 * original "o", och vad som finns kvar efteråt. prov(gor, klipp, original, rad) ger {fel, svar, finns, rutor, halv};
 * lamna_prov() lämnar en färdig fil med fel antal rutor; cli(verktyg) kör kommandot med ett klipp som inte går att läsa
 * och en riktig rad ur registret: [slutkod skild från 0, utfilen finns]. Modulen utan-liggande-kort heter ulk.
 */
export const FEL_PROV = String.raw`
import atexit, os, shutil, subprocess, tempfile, pathlib
D = pathlib.Path(tempfile.mkdtemp())
atexit.register(shutil.rmtree, D, True)
def film(n):
    f = D / f'film-{n}-{len(list(D.iterdir()))}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-f', 'lavfi', '-i', 'color=c=0x02AC32:s=64x36:r=24', '-frames:v', str(n),
                    '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-y', str(f)], check=True, stdin=subprocess.DEVNULL)
    return f
def skrap():
    f = D / 'skrap.mp4'; f.write_bytes(os.urandom(5000)); return f
def rad(lage):
    return {'slag': 'klipp', 'id': 'o/01', 'original': 'o', 'rutor': [0, 4], 'fps': 24, 'skrivs': 'REDO A1>A2.3',
            'fore': {'paFilten': [], **lage}, 'efter': {'paFilten': [], **lage}}
def prov(gor, klipp, original, r):
    ut = D / f'ut-{len(list(D.iterdir()))}.mp4'
    rader = [{'slag': 'original', 'id': 'o', 'fil': str(original)}, r]
    try:
        svar, fel = gor(klipp, original, r, ut, rader=rader), None
    except Exception as e:
        svar, fel = None, str(e)[:200]
    n = ulk.rakna(ut)[0] if ut.exists() else None
    return {'fel': fel, 'svar': svar, 'finns': ut.exists(), 'rutor': n, 'halv': any('.halv' in p.name for p in D.iterdir())}
def lamna_prov():
    tmp, ut = D / 'l.halv.mp4', D / 'l.mp4'
    tmp.write_bytes(film(3).read_bytes())
    try:
        ulk.lamna(tmp, ut, 5); kastade = False
    except Exception:
        kastade = True
    return [kastade, tmp.exists(), ut.exists()]
def cli(verktyg):
    reg = json.loads((pathlib.Path(verktyg).parents[2] / 'filmen/bibliotek/viktor-berg/plats4.json').read_text(encoding='utf-8'))
    r = next(x for x in reg['rader'] if x.get('slag') == 'klipp')
    ut = D / 'cli.mp4'
    p = subprocess.run([sys.executable, verktyg, 'gor', '--klipp', str(skrap()), '--original', str(film(10)), '--rad', json.dumps(r),
                        '--ut', str(ut)], capture_output=True, stdin=subprocess.DEVNULL)
    return [p.returncode != 0, ut.exists() or any('.halv' in x.name for x in D.iterdir())]
`;
