"""En ordnad runda spelas sammanhängande. Filmbeställningens klipp tas ur dess bildrutor."""
import hashlib
import json
import re
import shutil
import subprocess

from skydd import BARN, i_mappen


def personankare(val):
    bilder = {}
    for v in val:
        namn, fil = v.split('=', 1) if '=' in v else ('A1', v)
        if namn not in ('A1', 'A1V', 'A1S', 'A2.3') or namn in bilder or not fil:
            raise SystemExit('--rundankare tar en bild per ställning. Välj A1, A1V, A1S eller A2.3 följt av =<fil>.')
        bilder[namn] = fil
    return bilder


def las_plan(repo, docka, kort, lage, bilder):
    cmd = ['node', 'personen/rundfilm.ts', docka, kort, lage]
    cmd.extend(bilder.values())
    svar = subprocess.run(cmd, cwd=repo, capture_output=True, encoding='utf8', **BARN)
    if svar.returncode:
        raise SystemExit(svar.stderr.strip())
    return json.loads(svar.stdout)


def spela(repo, argument):
    svar = subprocess.run(['node', 'dockan/verktyg/titta.ts', *argument], cwd=repo,
                          capture_output=True, encoding='utf8', **BARN)
    if svar.returncode:
        raise SystemExit(svar.stderr.strip() or svar.stdout.strip())
    filer = re.findall(r'"fil":\s*"(dockan/inspelningar/[^"]+?\.mp4)"', svar.stdout)
    if not filer:
        raise SystemExit('Editorn gav ingen inspelning av rundan.')
    return [repo / f for f in filer]


def rutor(fil):
    svar = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                           'stream=nb_frames', '-of', 'csv=p=0', str(fil)], capture_output=True, text=True, check=True, **BARN)
    return int(svar.stdout.strip())


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, args)], check=True, **BARN)


def bildhash(fil, nr):
    svar = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(fil), '-vf', f'select=eq(n\\,{nr})', '-frames:v', '1',
                           '-an', '-f', 'framehash', '-hash', 'sha256', '-'], capture_output=True, text=True, check=True, **BARN)
    return next(rad.rsplit(',', 1)[1].strip() for rad in svar.stdout.splitlines() if rad.startswith('0,'))


def ruta_med_korten(personbild, tomt, bord, ut):
    """Lägg bara förändrade bordspixlar ur samma kamera över personens tomma A1."""
    import cv2
    import numpy as np
    p, fore, efter = [cv2.imread(str(f)) for f in (personbild, tomt, bord)]
    if any(im is None for im in (p, fore, efter)):
        raise SystemExit('En ankarbild gick inte att läsa.')
    h, w = fore.shape[:2]
    if abs(p.shape[1] / p.shape[0] - w / h) > 0.015 or fore.shape != efter.shape:
        raise SystemExit('Personens tomma A1 ska vara från den valda kameran, i samma bildförhållande som dockans film.')
    skillnad = np.max(np.abs(efter.astype(np.int16) - fore.astype(np.int16)), axis=2)
    n, grupper, matt, _ = cv2.connectedComponentsWithStats((skillnad > 22).astype(np.uint8))
    # Avkodade kort och kortbunten i slasken bildar sammanhängande ytor, små färgskillnader i videons bakgrund faller bort.
    mask = np.zeros((h, w), np.uint8)
    for k in range(1, n):
        if matt[k, cv2.CC_STAT_AREA] >= 12:
            konturer, _ = cv2.findContours((grupper == k).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            cv2.drawContours(mask, konturer, -1, 255, cv2.FILLED)
    sz = (p.shape[1], p.shape[0])
    alfa = cv2.resize(cv2.GaussianBlur(mask, (3, 3), 0.45), sz).astype(float) / 255
    # Bordet och bakgrunden i personens nyckelbild är gröna. En hand eller skjortärm framför rekvisitan
    # behåller personbildens egna pixlar, även om den framställda handen avviker något från dockans.
    b, g, r = cv2.split(p.astype(float))
    alfa *= (g > r * 1.18) & (g > b * 1.12)
    alfa = alfa[:, :, None]
    kort = cv2.resize(efter, sz, interpolation=cv2.INTER_LANCZOS4)
    bild = np.rint(alfa * kort + (1 - alfa) * p).astype(np.uint8)
    if not cv2.imwrite(str(ut), bild):
        raise SystemExit(f'Kunde inte spara {ut}.')


def forbered(repo, ut, plan, kamera, upplosning, ankarbilder, pris):
    rot = i_mappen(ut, f'runda-{plan["kortval"]}-{plan["lage"]}-{kamera}')
    rot.mkdir(parents=True, exist_ok=True)
    fil = lambda namn: i_mappen(rot, namn)
    skriv = lambda p, v: p.write_text(json.dumps(v, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    rel = lambda f: f.relative_to(repo).as_posix()
    args = ['--docka', plan['docka'], '--kamera', kamera, '--sekvens', plan['filer'], '--liv', 'av',
            '--utseende', 'nyckel', '--rygg', 'rod', '--utan', 'stol']
    stycken = plan['stycken']
    byten = [0, *[s['till'] for s in stycken]]
    if ankarbilder:
        # Samma laddade kortställning, kamera och version av fingerrörelserna för personbilder och helfilm.
        kod = ("(async()=>{const e=window.editor,svar=[], prefix=" + json.dumps(f"rundbord-{plan['kortval']}-{plan['lage']}-")
               + ";const ruta=async(f,namn)=>svar.push(...await e.spelaIn([" + json.dumps(kamera)
               + "],0,e.state().delar.length-1,{rutor:[f,f],namn:prefix+namn}));"
               + "e.visa('docka',false);try{e.visa('slask',false);await ruta(0,'utan-slask');e.visa('slask',true);"
               + "for(const f of " + json.dumps(byten) + "){await ruta(f,f)}}"
               + "finally{e.visa('docka',true);e.visa('slask',true)}return svar})()")
        args += ['--kor', kod]
    spelade = spela(repo, [*args, '--spela-in', 'hela'])
    bilder, hela = spelade[:-1], spelade[-1]
    inspelning = fil(plan['docka'] + '.mp4')
    shutil.copyfile(hela, inspelning)
    shutil.copyfile(hela.with_suffix('.tagning.json'), fil(inspelning.stem + '.tagning.json'))
    if rutor(inspelning) != stycken[-1]['till'] + 1:
        raise SystemExit('Editorns inspelning och rundans angivna rutor skiljer sig.')
    fps = plan['fps']
    typer = {0: 'A1', **{s['till']:s['tillAnkare'] for s in stycken}}
    if ankarbilder:
        if len(bilder) != len(byten) + 1:
            raise SystemExit('Editorn gav inte en mellanbild per filmankare.')
        ffmpeg('-i', bilder[0], '-frames:v', '1', fil('bord-utan-slask.png'))
        for tid, bild in zip(byten, bilder[1:]):
            ffmpeg('-i', bild, '-frames:v', '1', fil(f'bord-{tid}.png'))
            if typer[tid] in ankarbilder:
                ruta_med_korten(repo / ankarbilder[typer[tid]], fil('bord-utan-slask.png'), fil(f'bord-{tid}.png'), fil(f'person-{tid}.png'))
    referenser = []
    for i, s in enumerate(stycken, 1):
        a, b = s['fran'], s['till']
        ref = fil(f'referens-{i}.mp4')
        filter = f'trim=start_frame={a}:end_frame={b+1},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop={s["stillaEfter"]}'
        bredd = 1920 if upplosning == '1080p' else 1280
        # Samma YUV-pixlar ska lämna det förra klippet och börja det nästa. Skarv och utfylld vila kodas som I-bilder
        # med samma kvantisering som en films första bild, oberoende av bilderna runtomkring.
        ffmpeg('-i', inspelning, '-vf', filter + f',scale={bredd}:-2:flags=lanczos', '-an', '-c:v', 'libx264', '-qp', '15',
               '-x264-params', 'aq-mode=0:mbtree=0:scenecut=0:ipratio=1', '-force_key_frames', f'expr:gte(n,{b-a})',
               '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ref)
        if rutor(ref) != fps * s['sekunder']:
            raise SystemExit(f'Referens {i} har fel antal rutor.')
        val = {**s, 'referens':rel(ref), 'forstaBildSha256':bildhash(ref, 0), 'sistaBildSha256':bildhash(ref, fps * s['sekunder'] - 1)}
        if referenser and val['forstaBildSha256'] != referenser[-1]['sistaBildSha256']:
            raise SystemExit(f'Skarven vid ruta {a} är olika i de avkodade referensfilmerna.')
        saknas = sorted({typer[a], typer[b]} - ankarbilder.keys())
        if saknas:
            val['saknadePersonankare'] = saknas
        else:
            a1, a2 = fil(f'person-{a}.png'), fil(f'person-{b}.png')
            body = {'model':'kling_4', 'ratio':'auto_' + upplosning, 'duration':s['sekunder'],
                    'promptImage':[{'position':'first','uri':'$file:' + rel(a1)}, {'position':'last','uri':'$file:' + rel(a2)}],
                    'referenceVideos':[{'uri':'$file:' + rel(ref)}],
                    'promptText':'Locked camera, one continuous shot. Match the precise card, finger, arm and head movements and timing of the reference video. Keep the identity, face, clothes, felt and card shoe of the first frame throughout. Every card already on the table stays in its position until touched or collected. End in the exact resting pose and table state of the last frame. No cuts, speech or music.'}
            h = hashlib.sha256(json.dumps(body, sort_keys=True).encode())
            for f in (a1, a2, ref):
                with f.open('rb') as innehall:
                    h.update(hashlib.file_digest(innehall, 'sha256').digest())
            name = f'{plan["docka"]}-runda-{plan["kortval"]}-{plan["lage"]}-{kamera}-{i}-{h.hexdigest()[:10]}'
            kostnad = pris(body, s['sekunder'])
            order = fil(f'anrop-{i}.json')
            skriv(order, {'name':name, 'endpoint':'/v1/image_to_video','what':f'{plan["docka"]}, runda {plan["kortval"]}, {kamera}, rutorna {a}–{b} från {typer[a]} till {typer[b]}.',
                          'body':body,'expectCredits':kostnad,'inputSeconds':s['sekunder']})
            subprocess.run(['node','filmen/runway-api.ts','preview',rel(order)], cwd=repo, check=True, **BARN)
            val.update(anrop=rel(order), krediter=kostnad, ankare=[rel(a1), rel(a2)])
        referenser.append(val)
    skriv(fil('rundfilm.json'), {**plan, 'kamera':kamera, 'inspelning':rel(inspelning), 'stycken':referenser})
    print(f'{rel(rot)}: {plan["kort"]} kort, {len(stycken)} klipp, {plan["sekunder"]:.2f} s, A1 till A1.')
    saknas = sorted({v for s in referenser for v in s.get('saknadePersonankare', [])})
    if saknas:
        print('För återstående beställningsfiler behövs --rundankare med personbild från samma kamera i ' + ', '.join(saknas) + '.')

