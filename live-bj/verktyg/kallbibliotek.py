"""Bygg hela filmens mätta kroppsspår en gång per sammanhängande stycke. Segmenten delar på samma rutor."""
import argparse
import bisect
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lyft
import numpy as np


def skriv(fil, innehall):
    fil.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=fil.parent, delete=False, mode='w', encoding='utf-8', newline='\n') as f:
        try:
            json.dump(innehall, f, separators=(',', ':'), ensure_ascii=False, allow_nan=False)
            f.write('\n')
        except BaseException:
            f.close()
            os.unlink(f.name)
            raise
    os.replace(f.name, fil)


def kroppsspar(S, raw, start, end, dealer):
    kalla = lyft.NAMES[dealer]
    d = S.dealer(dealer, kalla)
    filmed = raw['frames'][start:end + 1]
    tider = [f['t'] for f in filmed]
    held = S.hands(kalla).held(tider)
    # lift använder SAM i de nyckelrutor som finns och i korta mellanrum. Övrigt djup kommer från MediaPipe.
    got = lyft.lift(S.cam, raw, start, end, S.edge + d['behind'], d['upper'], d['fore'], S.edge,
                    d['rest_head'], held, S.sam, d['rest_eyes'])
    expressions = lyft.faces(raw, start, end, S.shapes)
    frames = [lyft.arms_and_head(g, round(t, 3), a, None) for g, t, a in zip(got, tider, expressions)]
    lyft.huvudrutor(frames, filmed, np.array(d['rest_head']), S.cam)
    sam_tider = [f['t'] for f in filmed if S.sam and round(f['t'] * 1000) in S.sam]
    return {'dealer': kalla, 'kind': 'kallsegment', 'fps': raw['fps'], 'frameCount': len(frames),
            'film_seconds': [frames[0]['t'], frames[-1]['t']], 'samSekunder': sam_tider, 'frames': frames}


def bygg(data, matt, ut, sam):
    S = lyft.Setting(str(data), str(matt), str(ut), str(sam) if sam else None, False, False)
    if not S.files:
        raise ValueError('Hittade inga lokala MediaPipe-spår i ' + str(matt))
    kallor = S.read('segment.json')['stycken']
    lista = []
    for kod, hander in kallor.items():
        for rader in hander.values():
            for p in rader:
                lista.append({'id': p['id'], 'kalla': lyft.NAMES[kod], 'hand': p['hand'], 'kat': p['kat'],
                              'franSekund': p['fran_s'], 'tillSekund': p['till_s'], 'saker': p['saker'],
                              'syns': p.get('syns'), **{k: p[k] for k in ('plats', 'kort') if k in p},
                              'spelbar': False, 'orsak': 'Ett fullständigt kroppsspår saknas för intervallet.'})
    for raw in sorted(S.files.values(), key=lambda r: r['from']):
        filmed = raw['frames']
        i = 0
        while i < len(filmed):
            start = i
            while i < len(filmed) and filmed[i]['pose'] is not None and not lyft.SWAP[0] <= filmed[i]['t'] < lyft.SWAP[1]:
                i += 1
            if i - start >= 2:
                dealer = 'A' if filmed[start]['t'] < lyft.SWAP[0] else 'B'
                spar = kroppsspar(S, raw, start, i - 1, dealer)
                frames = spar['frames']
                tider = [f['t'] for f in frames]
                # Ett innehållsnamn låter befintliga läsare köra färdigt tills hela nya registret är klart.
                data_id = hashlib.sha256(json.dumps(spar, separators=(',', ':'), allow_nan=False).encode()).hexdigest()[:20]
                fil = 'spar-' + data_id + '.json'
                if not (ut / fil).exists():
                    skriv(ut / fil, spar)
                for p in lista:
                    if p['kalla'] != spar['dealer'] or p['franSekund'] < tider[0] - 0.002 or p['tillSekund'] > tider[-1] + 0.002:
                        continue
                    a = bisect.bisect_left(tider, p['franSekund'] - 0.002)
                    b = bisect.bisect_right(tider, p['tillSekund'] + 0.002)
                    if b - a < 2:
                        continue
                    p.update(spelbar=True, spar=fil, franRuta=a, slutExklusiv=b)
                    del p['orsak']
                print(spar['dealer'], tider[0], tider[-1], len(frames), flush=True)
            i += 1
    skriv(ut / 'index.json', {'version': 1, 'segment': lista})
    print(f'{sum(p["spelbar"] for p in lista)} av {len(lista)} filmsegment kan återspelas.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('data', type=Path)
    parser.add_argument('matt', type=Path)
    parser.add_argument('ut', type=Path)
    parser.add_argument('--sam', type=Path)
    args = parser.parse_args()
    bygg(args.data, args.matt, args.ut, args.sam)
