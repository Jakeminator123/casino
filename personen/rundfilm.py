"""En ordnad runda spelas sammanhängande. Filmbeställningens klipp tas ur dess bildrutor.

Rundan spelas in två gånger i samma tagning: i rörelsens 30 bilder/s (inspelningen, som planens rutor räknas i och som
personbilderna tas ur) och i filmmodellens 24 (sändfilmen, som referensfilmerna skärs ur: standarden/README.md, Bildtakt,
filmen; i 30 följde Kling 4 dockan ruta för ruta, och vart fjärde steg blev dubbelt så långt)."""
import json
import re
import shutil
import subprocess

from skydd import BARN, anropets_kannetecken, i_mappen

REF_FPS = 24   # referensfilmens bilder per sekund, filmmodellens (som personen/ny_dealer.py REF_FPS)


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
    spelade = spela(repo, [*args, *(['--kor', kod] if ankarbilder else []), '--spela-in', 'hela'])
    bilder, hela = spelade[:-1], spelade[-1]
    inspelning = fil(plan['docka'] + '.mp4')
    shutil.copyfile(hela, inspelning)
    shutil.copyfile(hela.with_suffix('.tagning.json'), fil(inspelning.stem + '.tagning.json'))
    if rutor(inspelning) != stycken[-1]['till'] + 1:
        raise SystemExit('Editorns inspelning och rundans angivna rutor skiljer sig.')
    # Samma tagning i 24 bilder/s (titta.ts --bildtakt): rutorna jämnt från första till sista, båda exakta. Inspelningens ruta
    # r är sändfilmens närmaste, i_sand(r), högst en halv ruta i 24 ifrån.
    sandfilm = fil(plan['docka'] + f'-{REF_FPS}.mp4')
    shutil.copyfile(spela(repo, [*args, '--spela-in', 'hela', '--bildtakt', str(REF_FPS)])[-1], sandfilm)
    sista = stycken[-1]['till']
    N = max(1, round(sista * REF_FPS / plan['fps']))
    if rutor(sandfilm) != N + 1:
        raise SystemExit(f'Sändfilmen har {rutor(sandfilm)} rutor, väntade {N + 1}.')
    i_sand = lambda r: round(r * N / sista)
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
        ga, gb = i_sand(a), i_sand(b)          # (styckets rutor i sändfilmen)
        stilla = REF_FPS * s['sekunder'] - (gb - ga + 1)
        if stilla < 0:
            raise SystemExit(f'Referens {i} blir {gb - ga + 1} rutor i {REF_FPS} bilder/s, längre än {s["sekunder"]} s.')
        ref = fil(f'referens-{i}.mp4')
        filter = f'trim=start_frame={ga}:end_frame={gb+1},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop={stilla}'
        bredd = 1920 if upplosning == '1080p' else 1280
        # Samma YUV-pixlar ska lämna det förra klippet och börja det nästa. Skarv och utfylld vila kodas som I-bilder
        # med samma kvantisering som en films första bild, oberoende av bilderna runtomkring.
        ffmpeg('-i', sandfilm, '-vf', filter + f',scale={bredd}:-2:flags=lanczos', '-r', REF_FPS, '-an', '-c:v', 'libx264', '-qp', '15',
               '-x264-params', 'aq-mode=0:mbtree=0:scenecut=0:ipratio=1', '-force_key_frames', f'expr:gte(n,{gb-ga})',
               '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ref)
        if rutor(ref) != REF_FPS * s['sekunder']:
            raise SystemExit(f'Referens {i} har fel antal rutor.')
        val = {**s, 'referens':rel(ref), 'referensFps':REF_FPS, 'referensRutor':[ga, gb], 'referensStillaEfter':stilla,
               'forstaBildSha256':bildhash(ref, 0), 'sistaBildSha256':bildhash(ref, REF_FPS * s['sekunder'] - 1)}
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
            # (kännetecknet: body och innehållet i personbilderna och referensfilmen, skydd.py anropets_kannetecken)
            name = f'{plan["docka"]}-runda-{plan["kortval"]}-{plan["lage"]}-{kamera}-{i}-{anropets_kannetecken(body, repo)}'
            kostnad = pris(body, s['sekunder'])
            order = fil(f'anrop-{i}.json')
            skriv(order, {'name':name, 'endpoint':'/v1/image_to_video','what':f'{plan["docka"]}, runda {plan["kortval"]}, {kamera}, rutorna {a}–{b} från {typer[a]} till {typer[b]}.',
                          'body':body,'expectCredits':kostnad,'inputSeconds':s['sekunder']})
            subprocess.run(['node','filmen/runway-api.ts','preview',rel(order)], cwd=repo, check=True, **BARN)
            val.update(anrop=rel(order), krediter=kostnad, ankare=[rel(a1), rel(a2)])
        referenser.append(val)
    skriv(fil('rundfilm.json'), {**plan, 'kamera':kamera, 'inspelning':rel(inspelning), 'sandfilm':rel(sandfilm), 'referensFps':REF_FPS, 'stycken':referenser})
    print(f'{rel(rot)}: {plan["kort"]} kort, {len(stycken)} klipp, {plan["sekunder"]:.2f} s, A1 till A1.')
    saknas = sorted({v for s in referenser for v in s.get('saknadePersonankare', [])})
    if saknas:
        print('För återstående beställningsfiler behövs --rundankare med personbild från samma kamera i ' + ', '.join(saknas) + '.')

