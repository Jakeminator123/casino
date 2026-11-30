# Cuts everything the two dealers do into pieces and sorts the pieces into kinds: a card out of the shoe to a seat or
# to himself (with its parts: to the shoe, the grip, back, the handover, out, home), cards into the box for used cards,
# waiting, and the rest grouped by what the hands do. One catalogue per measured dealer (Danilo, Frasse), to be the list
# of moves to draw.
#   python -I live-bj/verktyg/rorelser.py live-bj/data live-bj/matt
# Reads data/monster.json (every hand move), faser.json, scen.json and the measurements per frame; never the film.
# Writes data/rorelser.json. Built on the hands, the places on the table and the game's signs. What needs the card
# itself (which side is up, the turning of his own card) is left open until the card's track is laid beside it.
#
# Where a hand is: the point between its thumb tip and index tip, laid on the felt in metres, against the shoe's
# mouth, the box, the seats' marks and the table's arc (data/scen.json). Seats are numbered 1 to 7 from the shoe: seat 1
# nearest it, at the dealer's left (the picture's right), clockwise seen from above to seat 7 at his right; scen.json
# seatsUiM lists them in that order.
import sys, json, os, glob, math
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from monster import Stretch, smooth, runs, stats, sign_at, SWAP   # noqa: E402
from stil import Camera, NAMES                                    # noqa: E402
from segment import LAY_NEAR                                      # noqa: E402

OWN, PLAYERS = 0.33, 0.36       # metres from the arc's centre: nearer than OWN is in front of the dealer, beyond PLAYERS the players' cards
STILL = 1.5                     # seconds both hands lie still before it is called waiting
NO_REST = 0.25                  # seconds: a hand that sets off again sooner than this has not lain still between
CLEARLY = 0.05                  # metres: at his own place the right hand laid the card only if it came this much nearer it than the left (in the film 0.04 or less where the left laid it, 0.07 or more where the right did)
FILM_FPS = 60


def main():
    data_dir, measures = sys.argv[1], sys.argv[2]
    read = lambda name: json.load(open(os.path.join(data_dir, name), encoding='utf-8'))
    spans, pattern, scene = read('faser.json')['spans'], read('monster.json'), read('scen.json')
    cards = [c for c in read('givar.json')['cards'] if c['from'] == 'sko' and c.get('left') is not None] if os.path.exists(os.path.join(data_dir, 'givar.json')) else []
    taken = set()   # the cards of data/givar.json already given to a piece
    cam = Camera(scene['camera'])
    mouth = np.mean(scene['things']['sko']['footMetres'][:2], axis=0)   # the middle of the shoe's front, where the card is taken (what scen.json calls the mouth is a clear piece before the shoe)
    box = np.mean(scene['things']['slaskbox']['footMetres'], axis=0)
    centre = np.array(scene['table']['arc']['centreM'])
    edge = scene['table']['dealerEdgeM']
    seats = [math.degrees(math.atan2(x - centre[0], centre[1] - y)) for x, y in scene['seatsUiM']]

    def place(p, hand):
        """The name of the place on the table where a point on the felt lies. Only the left hand goes to the shoe: the
        cards of the seats at the dealer's far left lie a hand's breadth from the shoe's mouth, and the right hand lays them."""
        if np.isnan(p).any():
            return None
        if hand == 'L' and np.linalg.norm(p - mouth) < 0.16:
            return 'shoe'
        if np.linalg.norm(p - box) < 0.22 or (p[0] < -0.42 and p[1] > 1.3):
            return 'box'
        r = float(np.linalg.norm(p - centre))
        if p[1] > edge + 0.03:   # it cannot lie on the felt behind the felt's edge: the hand is lifted, and where over the table is not known
            return 'lifted'
        if r >= PLAYERS:
            angle = math.degrees(math.atan2(p[0] - centre[0], centre[1] - p[1]))   # (plus toward the dealer's left, the shoe's side)
            if hand == 'L' and angle > max(seats) + 12:   # past the seat nearest the shoe, whatever the list's order
                return 'shoe'
            return f'seat {1 + int(np.argmin([abs(angle - s) for s in seats]))}'
        if abs(p[0]) <= 0.16:
            return 'own cards'
        return 'toward the shoe' if p[0] > 0 else 'toward the box'

    stretches = []
    for name in sorted(glob.glob(os.path.join(measures, 'rorelse-*.json'))):
        raw = json.load(open(name, encoding='utf-8'))
        st = Stretch(raw)
        st.grip, st.speed = {}, {}
        for s, w, e in (('L', 15, 13), ('R', 16, 14)):
            wrist, elbow = smooth(st.pose[:, w], 5), smooth(st.pose[:, e], 5)
            tips = np.array([np.mean([f['hands'][s]['image'][4][:2], f['hands'][s]['image'][8][:2]], axis=0) if s in f['hands'] else [np.nan, np.nan] for f in raw['frames']])
            along = (wrist - elbow) / (np.linalg.norm(wrist - elbow, axis=1, keepdims=True) + 1e-9)
            guess = wrist + along * 0.33 * np.nanmedian(st.width)          # where the fingers are when the hand itself was not found: a hand's length past the wrist
            st.grip[s] = cam.plane(np.where(np.isnan(tips), guess, tips), 0.0)
            st.speed[s] = np.concatenate([[0], np.linalg.norm(np.diff(wrist, axis=0), axis=1) * st.fps / np.nanmedian(st.width)])
        st.signs = np.array([sign_at(spans, t) for t in st.t])
        st.found = (st.hand['L']['found'].astype(float) + st.hand['R']['found'].astype(float)) / 2
        stretches.append(st)
    where = lambda t: next((st for st in stretches if st.t[0] - 1e-6 <= t <= st.t[-1] + 1e-6), None)
    index = lambda st, t: int(np.clip(np.searchsorted(st.t, t - 1e-6), 0, len(st.t) - 1))

    def at(hand, t):
        st = where(t)
        if st is None:
            return None
        k = index(st, t)
        return place(np.nanmedian(st.grip[hand][max(k - 1, 0):k + 2], axis=0), hand)

    def clean(t0, t1):
        """Clean enough to measure: the body found all through, the hands in at least four frames of five, and not at a stretch's very end."""
        st = where(t0)
        if st is None or where(t1) is not st:
            return False
        a, b = index(st, t0), index(st, t1)
        return bool(a > 3 and b < len(st.t) - 4 and not np.isnan(st.pose[a:b + 1, 15:17]).any() and st.found[a:b + 1].mean() >= 0.8)

    def laid_by(card, pulled):
        """The hand that laid a card, L or R, and how near the card's place each grip came on the card's way (metres).
        The hand is the one whose grip is nearest where the card comes to rest as it does (from a quarter of a second
        before to a tenth after), within LAY_NEAR: segment.py's test; None where neither is, or the stretch is not
        measured. At the dealer's own place that is not enough: his two cards lie side by side and both hands lie
        within reach of either, the right one resting at his first card while the left lays the hidden one beside it.
        There the left hand laid it alone where its own pull from the shoe (ending at `pulled`) stops at the card,
        within LAY_NEAR of its place, and the right hand never came clearly nearer it (CLEARLY)."""
        st = where(card['landed'])
        if st is None or where(card['left']) is not st:
            return None, None
        spot = np.array(card['to']['m'])
        apart = lambda hand, t0, t1: np.linalg.norm(st.grip[hand][index(st, t0):index(st, t1) + 1] - spot, axis=1)
        least = lambda d: None if np.isnan(d).all() else float(np.nanmin(d))
        lying = {hand: least(apart(hand, card['landed'] - 0.25, card['landed'] + 0.1)) for hand in 'LR'}
        way = {hand: least(apart(hand, card['left'], card['landed'] + 0.1)) for hand in 'LR'}
        near = {hand: d for hand, d in lying.items() if d is not None}
        hand = min(near, key=near.get) if near else None
        hand = hand if hand is not None and near[hand] <= LAY_NEAR else None
        stops = least(apart('L', pulled, pulled))
        if hand == 'R' and stops is not None and stops <= LAY_NEAR and way['L'] is not None and way['L'] - way['R'] <= CLEARLY:
            hand = 'L'
        return hand, {h: None if d is None else round(d, 3) for h, d in way.items()}

    frame = lambda t: int(round(t * FILM_FPS))
    result ={'about': 'Everything the measured dealers do, cut into pieces and sorted into kinds, written by verktyg/rorelser.py. One catalogue per measured dealer (data/stil-<dealer>.json: danilo, frasse). '
                       'from and to are seconds of the film, from_frame and to_frame its frames (60 a second). L and R are the dealer\'s own left and right; seats are 1 to 7 from the shoe at the dealer\'s left (the picture\'s right), clockwise seen from above. '
                       'Places: shoe, box (for used cards), own cards (in front of him), toward the shoe and toward the box (the felt beside his own cards), seat N (the players\' cards), behind the edge (off the felt, at his body). '
                       'clean says whether the piece is measured well enough to draw from. Built on the hands, not the card: which side of a card is up, and the turning of his own card, are not told apart here. '
                       'Kinds: card from the shoe to a seat and to himself, where to told by the card\'s own track (data/givar.json, target_from: the card) where it was seen leaving the shoe, else by the hands; '
                       'card from the shoe, where to not seen (neither the card nor a laying by the right hand was found); hands says whether the left hand did it alone or the right hand laid it, '
                       'and hands_from how that was told: the card (the hand at the card as it comes to rest; at his own place, where both hands lie within reach, the left alone if its pull from the shoe stops at the card and the right never came clearly nearer) '
                       'or the hands (the right hand setting off for a seat as the left comes in, where the card says nothing); grips_from_the_card_m is how near the card\'s place each grip came on the card\'s way; '
                       'right_straight_from_the_card_before and right_straight_on_to_the_next_card say that the right hand did not lie still between two cards (its way home from the one is the laying of the next), '
                       'so right_home_s is then no way home and lay_s holds the way from the card before; '
                       'a card to himself laid by the right hand lies face up (his first card, and each one more), one laid by the left hand alone is his hidden card, or that card back from its trip to the shoe before it is turned; '
                       'cards into the box (the right hand lifted to the box\'s opening); waiting (both hands still 1.5 s or more); '
                       'the other kinds are named after where the hands go and are not yet checked by eye.',
              'styles': {}}
    for dealer, kalla in NAMES.items():
        d = pattern['dealers'][dealer]
        moves = [dict(m) for m in d['events']['hand_moves']]
        for m in moves:
            m['start'], m['end'] = at(m['hand'], m['from_t']), at(m['hand'], m['to_t'])
        shoe_zone = d['shoe']['zone']
        if '--visa' in sys.argv:   # the moves of a stretch of seconds, with the places they were given: for checking against the film
            a, b = float(sys.argv[sys.argv.index('--visa') + 1]), float(sys.argv[sys.argv.index('--visa') + 2])
            for m in moves:
                if a <= m['from_t'] <= b:
                    st = where(m['from_t'])
                    g0, g1 = st.grip[m['hand']][index(st, m['from_t'])], st.grip[m['hand']][index(st, m['to_t'])]
                    print(f"{m['from_t']:8.2f}-{m['to_t']:8.2f} {m['hand']} {m['seconds']:.2f} s len {m['length']:.2f}  {m['start']} {np.round(g0, 2).tolist()} -> {m['end']} {np.round(g1, 2).tolist()}  wrist {m['from']} -> {m['to']}")
        used = set()
        went_home = {}   # the right hand's move home after a card (by id): the piece of that card
        pieces = []

        # A card out of the shoe: the left hand's pull is the anchor.
        for bi, back in enumerate(moves):
            if back['hand'] != 'L' or back.get('from_zone') != shoe_zone:
                continue
            ti = next((i for i in range(bi - 1, -1, -1) if moves[i]['hand'] == 'L'), None)
            reach = moves[ti] if ti is not None and moves[ti].get('to_zone') == shoe_zone and back['from_t'] - moves[ti]['to_t'] < 3 else None
            # Where the card went is the card's own word where data/givar.json saw it leave the shoe as the left hand pulled
            # (the card is out of the mouth about a tenth of a second after the wrist sets off); else the hands' word.
            near = [c for c in cards if id(c) not in taken and -0.5 <= c['left'] - back['from_t'] <= 0.7]
            card = min(near, key=lambda c: abs(c['left'] - back['from_t'] - 0.1)) if near else None
            # Who laid it. The card's own word first: the hand at the card as it comes to rest (laid_by). The hands' word
            # where the card says nothing: the right hand lays it if it sets off for a seat as the left hand comes in.
            # That move alone misses the card the right hand lays on its way straight from the card before (the move
            # then began at that card's seat, and is already the last card's way home) and every card to the dealer
            # himself, which ends at no seat.
            handed_i = next((i for i, n in enumerate(moves) if n['hand'] == 'R' and id(n) not in used and back['to_t'] - 0.3 <= n['from_t'] <= back['to_t'] + 0.4 and n['end'] and n['end'].startswith('seat')
                             and not (n['start'] or '').startswith('seat')), None)
            who, grips = laid_by(card, back['to_t']) if card is not None and card['landed'] - back['from_t'] < 4 else (None, None)
            carry_i, told = (None, 'the card') if who == 'L' else (handed_i, 'the card' if who == 'R' else 'the hands')
            if who == 'R' and carry_i is None:   # the right hand's move that ends where the card comes to rest, whatever it began as
                ending = [i for i, n in enumerate(moves) if n['hand'] == 'R' and n['to_t'] >= back['from_t'] and n['from_t'] <= card['landed'] + 0.1 and abs(n['to_t'] - card['landed']) <= 0.6]
                carry_i = min(ending, key=lambda i: abs(moves[i]['to_t'] - card['landed'])) if ending else None
            if who == 'R' or carry_i is not None:
                carry, by = (moves[carry_i] if carry_i is not None else None), 'left pulls, right lays'
            else:
                carry, by = back, 'left alone'
            # Whether the right hand came straight from the card before, without lying still between: its way home from
            # that card is this card's laying, or ends (at the handover) as this card's laying begins.
            before = None
            if carry is not None and carry is not back:
                last = next((moves[i] for i in range(carry_i - 1, -1, -1) if moves[i]['hand'] == 'R'), None)
                before = went_home.get(id(carry)) or (went_home.get(id(last)) if last is not None and carry['from_t'] - last['to_t'] < NO_REST else None)
            start = reach['from_t'] if reach else back['from_t']
            end = carry['to_t'] if carry is not None else back['to_t']
            home = None
            if carry is not None and carry is not back:
                home = next((n for n in moves[carry_i + 1:] if n['hand'] == 'R' and n['from_t'] - carry['to_t'] < 2.5), None)
            if card is not None:
                taken.add(id(card))
                target = 'himself' if card['to']['place'] == 'dealer' else 'seat ' + card['to']['place'][4:]
                if card['landed'] - back['from_t'] < 4:
                    end = max(end, card['landed'])   # the piece lasts until the card lies still
            else:
                target = carry['end'] if carry['end'] and carry['end'].startswith('seat') else 'not seen'
            piece = {'kind': 'card from the shoe', 'to': target, 'hands': by, 'hands_from': told, 'grips_from_the_card_m': grips, 'right_straight_from_the_card_before': before is not None, 'right_straight_on_to_the_next_card': False,
                     'target_from': 'the card' if card is not None else 'the hands',
                     'card': None if card is None else {'out_of_the_mouth': card['left'], 'lies_still': card['landed'], 'seconds': card['duration'], 'turned_on_the_way': card['turned'], 'face': card['face']}, 'from': round(start, 3), 'to_t': round(end, 3), 'from_frame': frame(start), 'to_frame': frame(end),
                     'seconds': round(end - start, 3), 'begins': 'left hand already at the shoe' if reach is None else f"left hand at {reach['start'] or 'unknown'}", 'sign': back['sign'],
                     'parts': {'to_shoe_s': reach['seconds'] if reach else None, 'at_shoe_s': round(back['from_t'] - reach['to_t'], 3) if reach else None, 'back_s': back['seconds'],
                               'right_sets_off_after_left_arrives_s': round(carry['from_t'] - back['to_t'], 3) if carry is not None and carry is not back else None,
                               'lay_s': carry['seconds'] if carry is not None and carry is not back else None, 'lay_length': carry['length'] if carry is not None and carry is not back else None,
                               'hand_stays_at_card_s': carry['stay'] if carry is not None else None,
                               'right_home_s': home['seconds'] if home else None, 'right_home_to': home['end'] if home else None},
                     'clean': clean(start, end)}
            pieces.append(piece)
            if before is not None:
                before['right_straight_on_to_the_next_card'] = True
            if home is not None:
                went_home[id(home)] = piece
            used.update(id(x) for x in (reach, back, carry, home) if x is not None)

        # Cards into the box: the right hand lifted to the box's opening.
        rest = [m for m in moves if id(m) not in used]
        groups, current = [], []
        for m in rest:   # what is left, in bursts: a new burst after half a second without a move
            if current and m['from_t'] - max(x['to_t'] for x in current) > 0.5:
                groups.append(current)
                current = []
            current.append(m)
        if current:
            groups.append(current)
        for g in groups:
            t0, t1 = g[0]['from_t'], max(x['to_t'] for x in g)
            if where(t0) is None or where(t1) is not where(t0):
                continue
            visited = []
            for m in g:
                for p in (m['start'], m['end']):
                    if p and (not visited or visited[-1] != f"{m['hand']} {p}"):
                        visited.append(f"{m['hand']} {p}")
            ends = [m['end'] for m in g if m['end']]
            seats_touched = sorted({p for m in g for p in (m['start'], m['end']) if p and p.startswith('seat')})
            into_box = any(m['hand'] == 'R' and m['end'] == 'box' and m['to'][1] < 510 for m in g)
            longest = max(m['length'] for m in g)
            if into_box:
                kind = 'cards into the box'
            elif len(seats_touched) >= 3:
                kind = 'a sweep over several seats'
            elif seats_touched and 'own cards' in ends:
                kind = 'between a seat and his own cards'
            elif seats_touched:
                kind = 'a reach to a seat and back' if longest >= 0.6 else 'a small move at a seat'
            elif 'own cards' in ends or any(m['start'] == 'own cards' for m in g):
                kind = 'at his own cards'
            elif any(p in ('box',) for p in ends):
                kind = 'the right hand out to the box side'
            elif longest < 0.6:
                kind = 'a small shift of the hands'
            else:
                kind = 'other'
            pieces.append({'kind': kind, 'from': round(t0, 3), 'to_t': round(t1, 3), 'from_frame': frame(t0), 'to_frame': frame(t1), 'seconds': round(t1 - t0, 3), 'hands': ''.join(sorted({m['hand'] for m in g})),
                           'moves': len(g), 'path': visited[:12], 'sign': g[0]['sign'], 'clean': clean(t0, t1)})

        # Waiting: both hands still.
        inside = (lambda t: t < SWAP[0]) if dealer == 'A' else (lambda t: t > SWAP[1])
        for st in stretches:
            own = np.array([inside(t) for t in st.t])
            for a, b in runs((st.speed['L'] < 0.15) & (st.speed['R'] < 0.15) & own):
                if (b - a) / st.fps < STILL:
                    continue
                t0, t1 = float(st.t[a]), float(st.t[b - 1])
                pieces.append({'kind': 'waiting', 'from': round(t0, 3), 'to_t': round(t1, 3), 'from_frame': frame(t0), 'to_frame': frame(t1), 'seconds': round(t1 - t0, 3),
                               'left_at': at('L', (t0 + t1) / 2), 'right_at': at('R', (t0 + t1) / 2), 'sign': st.signs[(a + b) // 2], 'clean': clean(t0, t1)})
        pieces.sort(key=lambda p: p['from'])

        kinds = {}
        for p in pieces:
            key = p['kind'] if p['kind'] != 'card from the shoe' else {'himself': 'card from the shoe to himself', 'not seen': 'card from the shoe, where to not seen'}.get(p['to'], 'card from the shoe to a seat')
            kinds.setdefault(key, []).append(p)
        summary = {}
        for key, ps in sorted(kinds.items(), key=lambda kv: -len(kv[1])):
            entry = {'count': len(ps), 'clean': sum(1 for p in ps if p['clean']), 'seconds': stats([p['seconds'] for p in ps])}
            if key.startswith('card from the shoe'):
                entry['by'] = {h: sum(1 for p in ps if p['hands'] == h) for h in sorted({p['hands'] for p in ps})}
                entry['by_told_by'] = {h: sum(1 for p in ps if p['hands_from'] == h) for h in sorted({p['hands_from'] for p in ps})}
                entry['right_straight_from_the_card_before'] = sum(1 for p in ps if p['right_straight_from_the_card_before'])
                entry['parts'] = {part: stats([p['parts'][part] for p in ps if isinstance(p['parts'][part], (int, float))]) for part in ('to_shoe_s', 'at_shoe_s', 'back_s', 'right_sets_off_after_left_arrives_s', 'lay_s', 'lay_length', 'hand_stays_at_card_s', 'right_home_s')}
                entry['begins'] = {b: sum(1 for p in ps if p['begins'] == b) for b in sorted({p['begins'] for p in ps})}
                seen = [p['card'] for p in ps if p['card']]
                entry['told_by_the_card'] = len(seen)
                if seen:
                    entry['card'] = {'out_of_the_mouth_to_lying_still_s': stats([c['seconds'] for c in seen if c['seconds'] and c['seconds'] > 0.3]), 'turned_on_the_way_share': round(sum(1 for c in seen if c['turned_on_the_way']) / len(seen), 3),
                                     'lies_face_down_share': round(sum(1 for c in seen if c['face'] == 'down') / len(seen), 3)}
                if key.endswith('to a seat'):
                    entry['per_seat'] = {s: {'count': len(q), 'seconds': stats([p['seconds'] for p in q]), 'lay_s': stats([p['parts']['lay_s'] for p in q if p['parts']['lay_s']])}
                                         for s in sorted({p['to'] for p in ps}) for q in [[p for p in ps if p['to'] == s]]}
            if key == 'waiting':
                entry['hands_at'] = {k: v for k, v in sorted(((f"L {p['left_at']} | R {p['right_at']}", sum(1 for q in ps if q['left_at'] == p['left_at'] and q['right_at'] == p['right_at'])) for p in ps), key=lambda kv: -kv[1])}
            summary[key] = entry
        result['styles'][kalla] = {'measured_seconds': d['seconds'], 'kinds': summary, 'pieces': pieces}
        print(f'{kalla}: {len(pieces)} pieces;', {k: (v['count'], v['seconds']['median'] if v['seconds'] else None) for k, v in summary.items()})
    with open(os.path.join(data_dir, 'rorelser.json'), 'w', encoding='utf-8') as f:
        json.dump(result, f, separators=(',', ':'))


if __name__ == '__main__':
    main()
