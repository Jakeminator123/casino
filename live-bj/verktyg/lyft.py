# Lifts a deal out of a film into the room, in the form our own figure's moves have: per frame both arms (shoulder,
# elbow, wrist and the hand's 21 points), the head, where he looks and the card, in metres of the lens world.
#   python -I live-bj/verktyg/lyft.py giv live-bj/data live-bj/matt live-bj/data/lyft [--sam <sam.json>] [--fri] [--om]     the deals of each dealer where the left pulls and the right lays: first
#        the middle seat and the outermost seat at the dealer's own left and right (<dealer>-mitten|vanster|hoger-plats-<n>.json, dealer danilo or
#        frasse; vanster is the seat nearest the shoe), then one for each other card place (the first and second card of a seat) the film has a clean
#        deal to (<dealer>-plats-<n>-kort-<m>.json); the field landed says where the card landed and which card place's it is. Seat 1 is nearest the
#        shoe, at the dealer's left, and the seats run clockwise seen from above to seat 7 at his right
#   python -I live-bj/verktyg/lyft.py handbanor live-bj/data live-bj/matt live-bj/data/handbanor.json [--sam <sam.json>]     timed wrist positions for the hole card, reveal, adjustment and collection
#   python -I live-bj/verktyg/lyft.py eget live-bj/data live-bj/matt <ut-mapp> [--sam <sam.json>]     the dealer's own first card, face up, laid by the right hand after a handover: <dealer>-dealern-kort-1.json
#   python -I live-bj/verktyg/lyft.py stilla live-bj/data live-bj/matt <ut-mapp> [--sam <sam.json>]     the waits, chosen by where the hands are: for each anchor both hands lie still in (A1 the rest, A1S the
#        rest while the bets are laid, A1V the wait while the players choose, A2.3 ready at the shoe) the two longest clear times, <dealer>-stilla-<anchor>-<n>.json
#   python -I live-bj/verktyg/lyft.py fonster live-bj/data live-bj/matt <ut-mapp> <name> <from second> <to second> [--sam <sam.json>]     a free window of the film, both hands and no card (a sweep, the
#        way to the shoe or home, a change of rest): <name>.json, which says the anchors and the hands' states it starts and ends in
#        (eget, stilla and fonster read data/segment.json for where the hands are, so verktyg/segment.py dela runs before them. Every mode leaves a lift that is already in the out folder as it
#        is and says so: the doll's moves are built on the lifts. A lifted deal keeps its own deal also where another would be chosen now, and --om lifts that same deal anew (with a new depth,
#        say); remove the lift to have the choice made anew. The four <dealer>-vantan-<n>.json in data/lyft are older waits, the longest by the clock; no mode writes them any more.)
#   python -I live-bj/verktyg/lyft.py huvud live-bj/data live-bj/matt <a folder of lifted pieces>     the head's own turn (without the eyes) into the lifted pieces: fields huvud and hv
#   python -I live-bj/verktyg/lyft.py dockhuvud <a film of our own doll through the live camera> <ut.json>     the doll's head as the face mesh sees it, the dealer's way (the one film this reads, and it is ours)
#        (--fri holds no wrist to a known height, to see with kanda what the depth alone gives; written elsewhere, never to data/lyft)
#   python -I live-bj/verktyg/lyft.py prov <our figure's film measured by mat.py --ensam> <the figure's own numbers per frame> [--sam <sam.json>] [--sam-ben] [--ut <json>]
#   python -I live-bj/verktyg/lyft.py rita <a lifted deal> live-bj/data/uppsattning.json <ut.png>
#   python -I live-bj/verktyg/lyft.py kanda <a folder of lifted pieces> live-bj/data/uppsattning.json [--ut <json>]     the lifts against the table's known points
# prov lifts our own figure's film the same way and says how far the lift lies from the figure's true numbers: that is
# how much a lifted deal can be trusted (on those films: each joint within 4 to 10 cm in median, nearly all of it in
# depth; sideways and in height within 1 to 3 cm). rita draws a lifted deal from above and from the side on the table's
# outline, with no film in it. Reads measurements only, never a film.
#
# --sam gives the depth SAM 3D Body read in key frames of the same film (verktyg/sam_runpod.py las; README, "Djup ur SAM
# 3D Body"): in those frames how much nearer the camera the elbow and the wrist are than the shoulder comes from SAM,
# drawn straight between two of them, and MediaPipe still gives where each joint is seen; giv does so only in a piece SAM
# read through (sam_covers), says which in the field djup, and holds no wrist at the shoe there. giv then also takes the arms'
# lengths from SAM (per dealer, the median over his key frames, with what SAM lacks on our figure added back:
# data/sam-prov/jamforelse.json, benlangder_m.rattelse); prov keeps the figure's own unless --sam-ben. Without --sam the
# lift is the one MediaPipe alone gives.
#
# How one camera gives a room. Every point seen lies somewhere on a line from the camera. The shoulders are put where
# the trunk is taken to sit; an elbow is then where its line is an upper arm's length from the shoulder, and a wrist
# where its line is a forearm's length from the elbow. Each has two such places, a near and a far one; the pair that
# keeps the arm over the table and moves least from frame to frame is taken, for the whole deal at once. The hand's
# points are MediaPipe's own hand in metres, turned into the room and hung on the wrist. The lens world: x to the
# picture's right, y up with the felt at 0, z toward the player, the camera over the origin.
import sys, json, os, glob, math
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from monster import Stretch, smooth, SWAP        # noqa: E402
from stil import Camera, NAMES, EYE_FULL   # noqa: E402

UPPER, FORE = 0.30, 0.26     # metres: a grown man's upper arm and forearm, joint to joint (assumed for the live dealers)
HAND_AT_SHOE, HAND_AT_CARD = 0.10, 0.06   # metres over the felt of the wrist as the fingers take the card on the shoe's front, and as they set a card down on the felt
SMOOTH = 20.0                 # how much a metre of jump between two frames costs against a metre of the arm lying wrong
# A metre off SAM's depth in a frame it read, and between two such frames (at most SAM_GAP apart), against MediaPipe's 1:
# tried on our figure's film from 2 to 200 (README, "Djup ur SAM 3D Body"); from 5 up SAM's own errors start to show.
SAM_KEY, SAM_BETWEEN, SAM_GAP = 5.0, 2.0, 10
SAM_USE = (True, False, True)  # which of nearer SAM gives: the elbow against the shoulder, the wrist against the elbow (not used by lift_arm), the wrist against the shoulder


def on_ray(cam, px, centre, length):
    """The two places on the pixel's line that are this far from the centre (felt coordinates: x, away, up); the nearest
    place on the line twice where the line passes farther off than that."""
    d = cam.rays(np.array([px], float))[0]
    d = d / np.linalg.norm(d)
    origin = np.array([0.0, 0.0, cam.h])
    b = float(d @ (centre - origin))
    c = float((centre - origin) @ (centre - origin)) - length * length
    root = math.sqrt(max(b * b - c, 0.0))
    return [origin + (b - root) * d, origin + (b + root) * d]


def along_ray(cam, px, away):
    """The points on the pixel's line at these distances along the felt (felt coordinates: x, away, up)."""
    d = cam.rays(np.array([px], float))[0]
    return np.array([0.0, 0.0, cam.h]) + (np.asarray(away, float) / d[1])[:, None] * d


def cheapest(price, places):
    """One place per frame out of each frame's row of places: the run that costs least, a step between two frames
    costing SMOOTH for each metre."""
    best, back = price[0], []
    for k in range(1, len(price)):
        step = best[:, None] + SMOOTH * np.linalg.norm(places[k - 1][:, None, :] - places[k][None, :, :], axis=2)
        back.append(step.argmin(axis=0))
        best = step.min(axis=0) + price[k]
    j = int(best.argmin())
    chosen = [j]
    for came in reversed(back):
        j = int(came[j])
        chosen.append(j)
    chosen.reverse()
    return np.array([places[k][chosen[k]] for k in range(len(price))])


def eased(cam, px, points):
    """The chosen places step along their lines, a rung at a time; the distance is evened out over a quarter of a second
    and each point put back on its own line, so that it still lies where it was seen."""
    away = smooth(points[:, 1], 7)
    return np.array([along_ray(cam, px[k], [away[k]])[0] for k in range(len(points))])


def lift_arm(cam, shoulder, elbow_px, wrist_px, upper, fore, edge, nearer, held, trust=None):
    """One arm through a run of frames: the elbows and wrists in felt coordinates. The wrist is placed first, somewhere
    on its line: within the arm's reach of the shoulder, over the felt, at the height it is known to have in the frames
    of held (frame: metres over the felt), and as much nearer the camera than the shoulder as MediaPipe's own body has
    it. Then the elbow on its line, an upper arm from the shoulder and a forearm from the wrist. nearer is, per frame,
    how much nearer the camera MediaPipe has the elbow than the shoulder, the wrist than the elbow and the wrist than the
    shoulder: too rough to place a joint by, but it tells near from far. trust is, per frame and like nearer, what a
    metre off it costs: 1 for MediaPipe's, more where it is SAM's."""
    n = len(shoulder)
    trust = np.ones((n, 3)) if trust is None else trust
    grid = np.arange(0.5, shoulder[:, 1].max() + 0.15, 0.012)
    places, price = [], []
    for k in range(n):
        w = along_ray(cam, wrist_px[k], grid)
        reach = np.linalg.norm(w - shoulder[k], axis=1)
        p = 60 * np.maximum(0, reach - (upper + fore)) + 60 * np.maximum(0, 0.015 - w[:, 2]) + 4 * np.maximum(0, w[:, 2] - 0.30)
        if not np.isnan(nearer[k]).any():
            p += trust[k][2] * np.abs((shoulder[k][1] - w[:, 1]) - nearer[k][2])
        if k in held:
            p += 25 * np.abs(w[:, 2] - held[k])
        places.append(w)
        price.append(p)
    wrist = eased(cam, wrist_px, cheapest(price, places))
    grid = np.arange(shoulder[:, 1].min() - upper - 0.05, shoulder[:, 1].max() + upper + 0.05, 0.012)
    places, price = [], []
    for k in range(n):
        e = along_ray(cam, elbow_px[k], grid)
        over_table = e[:, 1] < edge                               # an elbow over the felt cannot be under it; one behind the edge can hang at his side
        p = 12 * np.abs(np.linalg.norm(e - shoulder[k], axis=1) - upper) + 12 * np.abs(np.linalg.norm(e - wrist[k], axis=1) - fore) + 40 * np.maximum(0, np.where(over_table, 0.02, -0.25) - e[:, 2])
        if not np.isnan(nearer[k]).any():
            p += trust[k][0] * np.abs((shoulder[k][1] - e[:, 1]) - nearer[k][0])
        places.append(e)
        price.append(p)
    return eased(cam, elbow_px, cheapest(price, places)), wrist


OWN_WORD = {'R': 'Right', 'L': 'Left'}   # what MediaPipe names the dealer's right and left hand in the live film (said, verktyg/mat.py)
CURL = 0.08   # the fingertips this share of the hand's length (wrist to middle knuckle) to the palm's side of the knuckles, or more
BACK = 0.15   # and this share behind them: further back than a real hand bends (a flat hand laying a card bends to about -0.14)
JUMP = 0.25   # a hand that bends backward this much more than the hands found two frames around it has turned over, not bent


def curl(world, side):
    """How far the fingertips bend to the palm's side of the knuckles, as a share of the hand's length: above CURL a hand of
    the arm's own side, below -CURL its mirror image (the fingers bent backward), between them flat and undecided. The palm
    is the side the cross of the index and the little finger's knuckles from the wrist points to on a right hand (dockan/kropp/hand-pose.ts axesOf)."""
    p = np.asarray(world, float)
    n, length = np.cross(p[5] - p[0], p[17] - p[0]), np.linalg.norm(p[9] - p[0])
    if np.linalg.norm(n) < 1e-8 or length < 1e-4:
        return 0.0
    n = n / np.linalg.norm(n) * (1 if side == 'R' else -1)
    return float(np.dot(n, p[[8, 12, 16, 20]].mean(axis=0) - p[[5, 9, 13, 17]].mean(axis=0)) / length)


def own_hands(found, side):
    """Per frame the hand MediaPipe found at the arm's wrist, as a 3D hand of that arm, or None. MediaPipe names each hand
    it finds, and where it takes the dealer's right for his left (or the other way) its 3D hand is the other hand's: the
    picture's points are right, but the depth is mirrored, so the fingers bend backward and the palm and the back of the
    hand change places (2026-12-03: most of them Frasse's right in the rest while the bets are laid). Such a hand is left
    out of the lift (and drawn from the good hands around it, fill_left_out): one MediaPipe names as the other hand unless
    its fingers clearly bend toward the palm (CURL), and one it names right whose fingers bend further back than a hand
    can (BACK) or bend backward where the hands around it bend clearly more toward the palm (JUMP: a mirror image between
    real hands). A flat hand that lays the card on the felt, its fingers a little back, is the dealer's own and is kept.
    The hand's points in the picture are kept for everything else (the fingertips at the shoe and the card)."""
    c = [curl(h['world'], side) if h else None for h in found]
    out = []
    for k, hand in enumerate(found):
        if not hand:
            out.append(None)
            continue
        if hand.get('said', OWN_WORD[side]) != OWN_WORD[side]:
            own = c[k] > CURL
        else:
            around = [c[j] for j in (k - 2, k - 1, k + 1, k + 2) if 0 <= j < len(c) and c[j] is not None]
            own = c[k] >= -BACK and not (c[k] < -CURL and around and float(np.median(around)) - c[k] > JUMP)
        out.append(hand if own else None)
    return out


FILL_GAP = 10   # frames: the longest stretch between two good hands that a left-out hand is drawn across


def fill_left_out(out, left_out):
    """A hand left out (own_hands) is drawn from the good hands around it, so that the motion keeps its frames there: on
    its own wrist, each point's step from the wrist drawn straight between the nearest good hands before and after, or
    held from the one good hand where the piece begins or ends, when they are at most FILL_GAP frames apart. Such a hand
    says so (filled). Over a longer gap it stays out, and the count is said. A hand that was not found is not drawn."""
    n, filled, long_gap = len(out), 0, 0
    for side in 'LR':
        good = [k for k in range(n) if out[k][side]['p'] is not None and not left_out[side][k]]
        step = lambda g: np.asarray(out[g][side]['p'], float) - np.asarray(out[g][side]['w'], float)
        for k in range(n):
            if not left_out[side][k]:
                continue
            before = max((g for g in good if g < k), default=None)
            after = min((g for g in good if g > k), default=None)
            near = [g for g in (before, after) if g is not None and abs(g - k) <= FILL_GAP]
            if before is not None and after is not None and after - before - 1 <= FILL_GAP:
                t = (k - before) / (after - before)
                offsets = (1 - t) * step(before) + t * step(after)
            elif len(near) == 1 and (before is None or after is None):
                offsets = step(near[0])
            else:
                long_gap += 1
                continue
            out[k][side]['p'] = np.asarray(out[k][side]['w'], float) + offsets
            out[k][side]['filled'] = True
            filled += 1
    if filled or long_gap:
        print(f'  hands left out (own_hands): {filled} drawn from the good hands around them, {long_gap} in gaps longer than {FILL_GAP} frames left out')


def hand_points(cam, world, wrist):
    """MediaPipe's own hand in metres (x right, y down, z away, in the camera's axes) turned into felt coordinates and hung on the wrist."""
    sin, cos = math.sin(cam.t), math.cos(cam.t)
    d = np.asarray(world, float) - np.asarray(world[0], float)
    return wrist + np.stack([d[:, 0], -d[:, 1] * sin + d[:, 2] * cos, -d[:, 1] * cos - d[:, 2] * sin], axis=1)


def sam_depth(sam_file, cam):
    """SAM 3D Body's answer (verktyg/sam_runpod.py las) per frame, by its time in milliseconds: for each arm the nearer
    of lift_arm (how much nearer the camera, along the felt, the elbow is than the shoulder, the wrist than the elbow and
    the wrist than the shoulder) and the upper arm's and forearm's lengths. SAM's points are in the camera's frame; each
    is put on its own line of sight through this camera at the distance SAM gives, so the camera's tilt and roll are
    this camera's."""
    data = json.load(open(sam_file, encoding='utf-8'))
    names = [n.lower().replace('-', '_') for n in data['keypointNames']]
    out = {}
    for pic in data['pictures']:
        q = np.array(pic['keypoints'], float)
        px = np.stack([cam.cx + cam.f * q[:, 0] / q[:, 2], cam.cy + cam.f * q[:, 1] / q[:, 2]], axis=1)
        felt = np.array([0.0, 0.0, cam.h]) + q[:, 2:3] * cam.rays(px)
        said = {}
        for side, word in (('L', 'left'), ('R', 'right')):
            s, e, w = (felt[names.index(f'{word}_{j}')] for j in ('shoulder', 'elbow', 'wrist'))
            said[side] = {'nearer': np.array([s[1] - e[1], e[1] - w[1], s[1] - w[1]]), 'upper': float(np.linalg.norm(s - e)), 'fore': float(np.linalg.norm(e - w))}
        out[int(round(pic['t'] * 1000))] = said
    return out


def with_sam(nearer, said):
    """nearer and what a metre off it costs, per frame: SAM's in the frames it read (said[k] not None), drawn straight
    between two of them at most SAM_GAP frames apart, MediaPipe's elsewhere. SAM_USE says which of the three are taken."""
    nearer, trust = nearer.copy(), np.ones(nearer.shape)
    use = np.array(SAM_USE, bool)
    keys = [k for k, s in enumerate(said) if s is not None]
    for k0, k1 in zip(keys, keys[1:]):
        if k1 - k0 <= SAM_GAP:
            for k in range(k0 + 1, k1):
                f = (k - k0) / (k1 - k0)
                nearer[k, use], trust[k, use] = ((1 - f) * said[k0]['nearer'] + f * said[k1]['nearer'])[use], SAM_BETWEEN
    for k in keys:
        nearer[k, use], trust[k, use] = said[k]['nearer'][use], SAM_KEY
    return nearer, trust


def sam_bones(sam, spans, correction):
    """The upper arm and forearm, both sides, median over SAM's key frames inside the spans (seconds), with what SAM lacks
    on our figure added back; None where there are too few."""
    said = [v[side] for ms, v in sam.items() if any(a <= ms / 1000 <= b for a, b in spans) for side in 'LR']
    if len(said) < 10:
        return None
    return (float(np.median([s['upper'] for s in said])) + correction.get('overarm', 0.0), float(np.median([s['fore'] for s in said])) + correction.get('underarm', 0.0), len(said) // 2)


def eyes_at_rest(files, faser, dealer):
    """The eyes' own look (degrees sideways and down, as lift() counts them) in the betting phases, where both dealers
    mostly look into the camera (README) and where the head's rest is taken (monster.py): taken away like the head's, so
    that a dealer who looks into the camera is lifted looking into it. MediaPipe scores a dealer's resting eyes as partly
    looking down (Frasse: 18 degrees)."""
    spans = [(s['from'], s['to']) for s in faser['spans'] if s['sign'] in ('place your bets', 'last bets', 'bets accepted')]
    side, down = [], []
    for raw in files.values():
        for f in raw['frames']:
            if f['face'] and (f['t'] < SWAP[0] if dealer == 'A' else f['t'] > SWAP[1]) and any(a <= f['t'] <= b for a, b in spans):
                bl = f['face']['blend']
                side.append(EYE_FULL * ((bl['eyeLookOutLeft'] - bl['eyeLookInLeft']) + (bl['eyeLookInRight'] - bl['eyeLookOutRight'])) / 2)
                down.append(EYE_FULL * (bl['eyeLookDownLeft'] - bl['eyeLookUpLeft']))
    return (float(np.median(side)), float(np.median(down))) if side else (0.0, 0.0)


def lift(cam, raw, a, b, trunk_away, upper, fore, edge, rest_head=(0.0, 0.0), held=None, sam=None, rest_eyes=(0.0, 0.0)):
    """Frames a..b of one measured stretch, lifted. Returns per frame a dict in felt coordinates. held gives, per arm, the
    frames (counted from a) where the wrist's height over the felt is known; sam, SAM's depth by frame time (sam_depth);
    rest_head and rest_eyes, the head's angles and the eyes' look (degrees) when the dealer looks into the camera."""
    held = held or {'L': {}, 'R': {}}
    frames = raw['frames'][a:b + 1]
    read = [sam.get(int(round(f['t'] * 1000))) for f in frames] if sam else None
    pose = np.array([[p[:2] for p in f['pose']['image']] for f in frames])
    pose = np.stack([smooth(pose[:, i], 3) for i in range(pose.shape[1])], axis=1)
    out = [{} for _ in frames]
    arms = {}
    for side, (s, e, w) in (('L', (11, 13, 15)), ('R', (12, 14, 16))):
        on_wall = cam.wall(pose[:, s], trunk_away)
        shoulder = np.stack([on_wall[:, 0], np.full(len(frames), trunk_away), on_wall[:, 1]], axis=1)
        world = np.array([f['pose']['world'] for f in frames])                       # x right, y down, z away, in the camera's axes
        away = -world[:, :, 1] * math.sin(cam.t) + world[:, :, 2] * math.cos(cam.t)   # along the felt
        nearer = np.stack([smooth(away[:, s] - away[:, e], 5), smooth(away[:, e] - away[:, w], 5), smooth(away[:, s] - away[:, w], 5)], axis=1)
        trust = None
        if read:
            nearer, trust = with_sam(nearer, [r[side] if r else None for r in read])
        elbow, wrist = lift_arm(cam, shoulder, pose[:, e], pose[:, w], upper, fore, edge, nearer, held[side], trust)
        arms[side] = (shoulder, elbow, wrist)
    left_out = {'L': [False] * len(frames), 'R': [False] * len(frames)}
    own = {side: own_hands([f['hands'].get(side) for f in frames], side) for side in 'LR'}
    for k, f in enumerate(frames):
        for side in 'LR':
            shoulder, elbow, wrist = arms[side]
            found = f['hands'].get(side)
            hand = own[side][k]
            left_out[side][k] = bool(found) and hand is None
            out[k][side] = {'s': shoulder[k], 'e': elbow[k], 'w': wrist[k], 'p': hand_points(cam, hand['world'], wrist[k]) if hand else None, 'seen': bool(found)}
        eyes = np.mean([f['face']['points'][key] for key in ('eyeR_out', 'eyeR_in', 'eyeL_in', 'eyeL_out')], axis=0) if f['face'] else np.mean([pose[k, 2], pose[k, 5]], axis=0)
        on_wall = cam.wall(np.array([eyes]), trunk_away - 0.02)[0]
        head = np.array([on_wall[0], trunk_away + 0.07, on_wall[1]])       # the head's middle is taken 9 cm behind the eyes
        out[k]['h'] = head
        look = None
        if f['face']:   # where he looks: the head's turn and nod from rest, plus the eyes' own, as a line from the head to the felt or to the camera
            bl = f['face']['blend']
            turn = math.radians(f['face']['turn'][1] - rest_head[1] + EYE_FULL * ((bl['eyeLookOutLeft'] - bl['eyeLookInLeft']) + (bl['eyeLookInRight'] - bl['eyeLookOutRight'])) / 2 - rest_eyes[0])
            down = math.radians(f['face']['turn'][0] - rest_head[0] + EYE_FULL * (bl['eyeLookDownLeft'] - bl['eyeLookUpLeft']) - rest_eyes[1])
            to_camera = np.array([0.0, 0.0, cam.h]) - head
            flat = math.atan2(to_camera[0], -to_camera[1])
            dip = math.atan2(-to_camera[2], math.hypot(to_camera[0], to_camera[1]))
            ang, low = flat + turn, dip + down
            d = np.array([math.sin(ang) * math.cos(low), -math.cos(ang) * math.cos(low), -math.sin(low)])
            reach = head[2] / -d[2] if d[2] < -0.05 else np.linalg.norm(to_camera)
            look = head + d * min(reach, 2.5)
        out[k]['g'] = look
    fill_left_out(out, left_out)
    return out


def to_lens(p):
    return None if p is None else [round(float(p[0]), 4), round(float(p[2]), 4), round(-float(p[1]), 4)]


def face_shapes():
    """The face shapes our own figure has, by ARKit's names: read from the script that builds the figure, not written here."""
    import re
    text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'dockan', 'bygge', 'bygg_docka.py'), encoding='utf-8').read()
    block = text[text.index('ARKIT_KARTA = ['):]
    return re.findall(r"^    \('([A-Za-z]+)',", block[:block.index('\n]')], flags=re.M)


def faces(raw, a, b, shapes):
    """Per frame the face's shapes as MediaPipe scores them, 0 to 1, for the shapes our figure has; null where the face
    was not found. Evened over three frames, a tenth of a second, to take the flutter off; not the blinks, which are no
    longer than that themselves."""
    frames = raw['frames'][a:b + 1]
    table = np.array([[f['face']['blend'].get(s, np.nan) if f['face'] else np.nan for s in shapes] for f in frames], float)
    even = smooth(table, 3)
    for j, s in enumerate(shapes):
        if s.startswith('eyeBlink'):
            even[:, j] = table[:, j]
    return [None if np.isnan(table[k]).all() else {s: round(float(even[k, j]), 3) for j, s in enumerate(shapes) if not np.isnan(even[k, j])} for k in range(len(frames))]


GAZE_NOTE = ('g is counted from the live table\'s camera (data/scen.json): the line from the head to it, turned by the head\'s and the eyes\' own turn from how they are in the betting '
             'phases, where both dealers mostly look into the camera. blick says where the gaze ends: kameran (within 20 degrees of the line to the camera; in the waits the dealers look 8 to 18 degrees '
             'over it, likely at a screen above it), skon, plats <n>, egna korten, bordet or annat; blick_grader is its angle from the line to the camera.')
FACE_NOTE = ('a is the face per frame: the shapes our own figure has, by ARKit\'s names, as MediaPipe\'s Face Landmarker scores them, 0 to 1 (null where the face was not found); evened over a tenth of a second, the blinks left as they are. '
             'Left and right are the dealer\'s own. It is the expression that is carried, not the face\'s form. data/stil-*.json, face, says which shapes carry something on a face this small and which are flutter.')


def prov(folder, truth_file, sam_file=None, sam_lengths=False, out=None):
    """Our own figure's film lifted like a live deal, against the figure's true numbers."""
    from docka import live_camera
    cam, _ = live_camera()
    truth = json.load(open(truth_file, encoding='utf-8'))
    raw = json.load(open(sorted(glob.glob(os.path.join(folder, 'rorelse-*.json')))[0], encoding='utf-8'))
    n = min(len(raw['frames']), len(truth['frames']))
    real = {s: {j: np.array([[f[s][j][0], -f[s][j][2], f[s][j][1]] for f in truth['frames'][:n]]) for j in 'sew'} for s in 'LR'}   # felt coordinates
    away = float(np.mean([real[s]['s'][:, 1].mean() for s in 'LR']))
    upper = float(np.mean([np.linalg.norm(real[s]['s'] - real[s]['e'], axis=1).mean() for s in 'LR']))
    fore = float(np.mean([np.linalg.norm(real[s]['e'] - real[s]['w'], axis=1).mean() for s in 'LR']))
    held = {'L': {k: HAND_AT_SHOE for k in range(max(truth['leavesShoe'] - 3, 0), truth['leavesShoe'] + 1)}, 'R': {k: HAND_AT_CARD for k in range(truth['rests'] - 1, min(truth['rests'] + 3, n))}}
    sam = sam_depth(sam_file, cam) if sam_file else None
    lengths = 'the figure\'s own'
    if sam and sam_lengths:
        upper, fore, _ = sam_bones(sam, [(0.0, 1e9)], {})
        lengths = 'SAM\'s, uncorrected'
    got = lift(cam, raw, 0, n - 1, away, upper, fore, edge=-truth['hip'][2] - 0.15, held=held, sam=sam)
    print(f'trunk {away:.3f} m from the camera, upper arm {upper:.3f}, forearm {fore:.3f} ({lengths}); held: the left wrist {HAND_AT_SHOE} m up as the card leaves the shoe, the right {HAND_AT_CARD} m up as the card comes to rest '
          f"(the figure's true heights there: {real['L']['w'][truth['leavesShoe'], 2]:.3f} and {real['R']['w'][truth['rests'], 2]:.3f})"
          + (f'; SAM\'s depth in {sum(1 for f in raw["frames"][:n] if int(round(f["t"] * 1000)) in sam)} of {n} frames' if sam else ''))
    result = {}
    for s in 'LR':
        for j, name in (('s', 'shoulder'), ('e', 'elbow'), ('w', 'wrist')):
            mine = np.array([g[s][j] for g in got])
            err = mine - real[s][j]
            dist = np.linalg.norm(err, axis=1)
            true_speed = np.linalg.norm(np.diff(real[s][j], axis=0), axis=1) * raw['fps']
            my_speed = np.linalg.norm(np.diff(smooth(mine, 5), axis=0), axis=1) * raw['fps']
            cm = lambda v: round(float(v) * 100, 1)
            result[f'{s} {name}'] = {'median': cm(np.median(dist)), 'worst_tenth': cm(np.percentile(dist, 90)), 'sideways': cm(np.median(np.abs(err[:, 0]))), 'depth': cm(np.median(np.abs(err[:, 1]))),
                                     'depth_worst_tenth': cm(np.percentile(np.abs(err[:, 1]), 90)), 'height': cm(np.median(np.abs(err[:, 2]))), 'top_speed_true': round(float(true_speed.max()), 2), 'top_speed_lifted': round(float(my_speed.max()), 2)}
            print(f"{s} {name:8s} off by median {np.median(dist) * 100:5.1f} cm, worst tenth {np.percentile(dist, 90) * 100:5.1f} cm; sideways {np.median(np.abs(err[:, 0])) * 100:4.1f}, in depth {np.median(np.abs(err[:, 1])) * 100:4.1f}, "
                  f"in height {np.median(np.abs(err[:, 2])) * 100:4.1f} cm; top speed true {true_speed.max():.2f} lifted {my_speed.max():.2f} m/s; path true {true_speed.sum() / raw['fps']:.2f} lifted {my_speed.sum() / raw['fps']:.2f} m")
    if out:
        with open(out, 'w', encoding='utf-8') as f:
            json.dump({'about': 'lyft.py prov: our figure\'s film lifted like a live deal, against its own numbers; cm in felt coordinates (sideways, depth along the felt, height). '
                                f'Arms {lengths}; SAM\'s depth from {os.path.basename(sam_file) if sam_file else "nowhere (MediaPipe alone)"}.', 'upper': round(upper, 3), 'fore': round(fore, 3), 'joints': result}, f, indent=1)


def kanda(lift_dir, setup_file, out=None):
    """The lifted pieces against what is known of the live table (data/uppsattning.json), in cm of the lens world
    (sideways x, height y, depth z): the left hand's grip (between the thumb's and the index finger's tips) where the card
    leaves the shoe against the grip at the shoe's front; the right hand's grip where the card comes to rest against the
    card's own middle as the card's track saw it lie; in the waits, how high the grips are over the felt they lie on; and
    how often a wrist is under the felt."""
    setup = json.load(open(setup_file, encoding='utf-8'))
    grip = lambda hand: np.mean([hand['p'][4], hand['p'][8]], axis=0) if hand['p'] else np.array(hand['w'])
    cm = lambda v: [round(float(x) * 100, 1) for x in v]
    result = {}
    for name in sorted(glob.glob(os.path.join(lift_dir, '*.json'))):
        piece = json.load(open(name, encoding='utf-8'))
        frames, row = piece['frames'], {}
        low = [f[s]['w'][1] for f in frames for s in 'LR']
        row['handled_under_filten_andel'] = round(sum(1 for v in low if v < -0.005) / len(low), 3)
        if piece.get('kind') == 'waiting':
            heights = [grip(f[s])[1] for f in frames for s in 'LR' if f[s]['p']]
            row['greppets_hojd_cm'] = round(float(np.median(heights)) * 100, 1)
        elif piece.get('kind') == 'window':   # a window has no card: how high each grip is at its start and end, and at its highest
            for s, word in (('R', 'hoger'), ('L', 'vanster')):
                up = [grip(f[s])[1] for f in frames if f[s]['p']]
                row[f'greppets_hojd_{word}_cm'] = [round(float(v) * 100, 1) for v in (up[0], max(up), up[-1])] if up else None
        else:
            k = piece['leavesShoe']
            row['vid_skon_cm'] = cm(grip(frames[k]['L']) - np.array(setup['dealer'][piece['dealer']]['left_hand_at_the_shoe']['grip_at_the_front']))
            seen = next((f for f in frames[max(0, piece['rests'] - 3):] if f['card']['seen']), None)
            if seen:
                row['vid_kortet_cm'] = cm(grip(frames[piece['rests']]['R']) - np.array(seen['card']['c']))
        result[os.path.basename(name)] = row
    for name, row in result.items():
        print(name, json.dumps(row))
    if out:
        with open(out, 'w', encoding='utf-8') as f:
            json.dump({'about': kanda.__doc__.strip().replace('\n    ', ' '), 'pieces': result}, f, indent=1)
    return result


def rita(lift_file, setup_file, out):
    """A lifted deal seen from above and from the side, on the table's own outline: no film in it."""
    import cv2
    deal, setup = json.load(open(lift_file, encoding='utf-8')), json.load(open(setup_file, encoding='utf-8'))
    scale, w, top_h, side_h = 900, 1500, 800, 330
    pic = np.full((top_h + side_h, w, 3), 26, np.uint8)
    top = lambda p: (int(w / 2 + p[0] * scale), int(60 + (p[2] + 1.85) * scale))          # x (the dealer's left) to the picture's right, the dealer at the top, the player at the bottom
    side = lambda p: (int(120 + (p[2] + 1.85) * scale * 1.4), int(top_h + side_h - 40 - p[1] * scale * 1.4))   # the dealer at the picture's left, up is up
    line = lambda pts, colour, width=1, closed=False, view=top: cv2.polylines(pic, [np.array([view(p) for p in pts], np.int32).reshape(-1, 1, 2)], closed, colour, width, cv2.LINE_AA)
    line(setup['felt']['outline'], (150, 60, 110), 2, True)
    line(setup['shoe']['foot'], (255, 255, 0), 2, True)
    line(setup['shoe']['front_plate']['corners'], (255, 255, 0), 1, True)
    line(setup['box_for_used_cards']['foot'], (255, 255, 0), 2, True)
    for name, place in setup['card_places'].items():
        if name != 'how' and 'card_1' in place:
            cv2.drawMarker(pic, top(place['card_1']['middle']), (120, 120, 120), cv2.MARKER_TILTED_CROSS, 14, 1, cv2.LINE_AA)
    cv2.line(pic, side([0, 0, -1.85]), side([0, 0, -0.75]), (150, 60, 110), 2, cv2.LINE_AA)                    # the felt, from the side
    cv2.line(pic, side([0, 0, setup['felt']['dealers_edge_z']]), side([0, -0.06, setup['felt']['dealers_edge_z']]), (150, 60, 110), 2, cv2.LINE_AA)
    frames, with_card = deal['frames'], 'leavesShoe' in deal
    for hand, colour in (('L', (255, 170, 60)), ('R', (90, 230, 90))):
        for view in (top, side):
            line([f[hand]['w'] for f in frames], colour, 2, view=view)
            line([f[hand]['e'] for f in frames], tuple(int(c * 0.55) for c in colour), 1, view=view)
        for k in ((0, deal['leavesShoe'], deal['rests'], len(frames) - 1) if with_card else (0, len(frames) // 2, len(frames) - 1)):
            f = frames[k]
            for view in (top, side):
                cv2.line(pic, view(f[hand]['s']), view(f[hand]['e']), (200, 200, 200), 1, cv2.LINE_AA)
                cv2.line(pic, view(f[hand]['e']), view(f[hand]['w']), (200, 200, 200), 1, cv2.LINE_AA)
                cv2.circle(pic, view(f[hand]['w']), 6, colour, -1, cv2.LINE_AA)
            cv2.putText(pic, str(k), (top(f[hand]['w'])[0] + 8, top(f[hand]['w'])[1] - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.5, colour, 1, cv2.LINE_AA)
    seen = [f['card']['c'] for f in frames if f['card'] and f['card']['seen']]
    if seen:
        cv2.drawMarker(pic, top(seen[-1]), (0, 220, 255), cv2.MARKER_SQUARE, 18, 2, cv2.LINE_AA)
    what = (f"{deal['to']}: {deal['frameCount']} rutor, kortet ur skon i ruta {deal['leavesShoe']}, ligger i ruta {deal['rests']}" if with_card
            else f"{deal['kind']}, {deal['film_seconds'][0]}-{deal['film_seconds'][1]} s: {deal['frameCount']} rutor, inget kort")
    for k, (text, colour) in enumerate(((f"{deal['dealer']}, {what}", (230, 230, 230)),
                                        ('Uppifran (dealern upptill) och fran sidan (dealern till vanster i bilden). Vanster handled bla, hoger gron, armbagar morkare; kortets landning gul ruta.', (170, 170, 170)))):
        cv2.putText(pic, text, (16, 26 + 24 * k), cv2.FONT_HERSHEY_SIMPLEX, 0.58, colour, 1, cv2.LINE_AA)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    cv2.imwrite(out, pic)
    print(out)


def evened_angles(ang, median=9, mean=15):
    """Head angles per frame (nod, turn, tilt; NaN where no face) evened the way huvud evens the dealer's: gaps drawn
    straight between their neighbours, a median over `median` frames (odd), then a mean over `mean` (odd; 9 and 15 as huvud)."""
    ang = np.array(ang, float)
    k = np.arange(len(ang))
    for j in range(3):
        ok = ~np.isnan(ang[:, j])
        ang[:, j] = np.interp(k, k[ok], ang[ok, j]) if ok.any() else 0.0
        h = max(median, mean) // 2
        pad = np.pad(ang[:, j], h, mode="edge")
        med = np.array([np.median(pad[i + h - median // 2:i + h + median // 2 + 1]) for i in range(len(ang))])
        ang[:, j] = np.convolve(np.pad(med, mean // 2, mode="edge"), np.ones(mean) / mean, mode="valid")
    return ang


def dockhuvud(film, out):
    """The head of our doll in a film of it through the live camera, as the face mesh sees it: MediaPipe face_landmarker
    and its facial transformation matrix decomposed into nod, turn and tilt (degrees), as verktyg/mat.py measures the
    dealer, per frame raw and evened as huvud evens his absolute angles (median 5, mean 7). For lyft-kolla.ts --ansikte: what the face in the picture does,
    beside the dealer's own head. The doll's head is looked for in the picture's upper middle, where the live camera has it."""
    import cv2
    import mediapipe as mp
    from mediapipe.tasks.python import vision, BaseOptions
    models = os.environ.get('DEALER_MODELS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'python', 'models')
    opt = vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=os.path.join(models, 'face_landmarker.task')), running_mode=vision.RunningMode.IMAGE,
                                       num_faces=1, output_facial_transformation_matrixes=True)
    cap, raw = cv2.VideoCapture(film), []
    with vision.FaceLandmarker.create_from_options(opt) as fm:
        while True:
            ok, pic = cap.read()
            if not ok:
                break
            h, w = pic.shape[:2]
            side = int(h * 0.45)
            x0 = (w - side) // 2
            crop = np.ascontiguousarray(cv2.cvtColor(pic[0:side, x0:x0 + side], cv2.COLOR_BGR2RGB))
            r = fm.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=crop))
            if r.face_landmarks:
                m = np.array(r.facial_transformation_matrixes[0])[:3, :3]
                raw.append([round(float(a), 2) for a in cv2.RQDecomp3x3(m / np.cbrt(abs(np.linalg.det(m)) or 1.0))[0]])
            else:
                raw.append(None)
    found = sum(1 for x in raw if x)
    ev = evened_angles([x if x else [np.nan] * 3 for x in raw], 5, 7) if found else np.zeros((len(raw), 3))
    with open(out, 'w', encoding='utf-8') as f:
        json.dump({'about': dockhuvud.__doc__.split('\n')[0] + ' (verktyg/lyft.py dockhuvud). raw and evened: nod (down +), turn, tilt in degrees per frame, as the face mesh gives them (not from rest).',
                   'film': os.path.basename(film), 'found': found, 'raw': raw, 'evened': [[round(float(v), 2) for v in a] for a in ev]}, f, separators=(',', ':'))
    print(f'{out}: the face found in {found} of {len(raw)} frames')


def huvudrutor(frames, observed, rest, cam):
    """Head direction and gaze in the film's lens coordinates. Missing faces remain distinguishable in a."""
    relative = evened_angles([np.array(f['face']['turn'], float) - rest if f['face'] else [np.nan] * 3 for f in observed])
    absolute = evened_angles([np.array(f['face']['turn'], float) if f['face'] else [np.nan] * 3 for f in observed], 5, 7)
    for frame, (nod, turn, tilt), angles in zip(frames, relative, absolute):
        frame['ansikte'] = [round(float(v), 1) for v in angles]
        frame['huvud'] = [round(float(v), 1) for v in (nod, turn, tilt)]
        if frame['h'] is None:
            frame['hv'] = None
            continue
        head = np.array([frame['h'][0], -frame['h'][2], frame['h'][1]])
        ray = np.array([0.0, 0.0, cam.h]) - head
        yaw = math.atan2(ray[0], -ray[1]) + math.radians(turn)
        pitch = math.atan2(-ray[2], math.hypot(ray[0], ray[1])) + math.radians(nod)
        frame['hv'] = to_lens(head + np.array([math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), -math.sin(pitch)]))


def huvud(data_dir, measures, lift_dir):
    """The head's own turn, without the eyes, into the lifted pieces already in lift_dir (nothing else in them changes): per
    frame 'huvud', the nod (down +), turn and tilt in degrees from the head's rest (the betting phases, where the dealer looks
    into the camera; data/monster.json), and 'hv', the point one metre out the head faces (counted as g is, from the head's
    turn and nod alone; g also has the eyes' own look). Evened hard: a median over 9 frames, then a mean over 15 (half a
    second), since the head's angles in a face of about 135 pixels flutter; frames without a face are drawn straight
    between their neighbours. A doll's head follows this, and its eyes carry the rest of the gaze."""
    read = lambda name: json.load(open(os.path.join(data_dir, name), encoding='utf-8'))
    cam, pattern = Camera(read('scen.json')['camera']), read('monster.json')
    files = [json.load(open(n, encoding='utf-8')) for n in glob.glob(os.path.join(measures, 'rorelse-*.json'))]
    dealer_of = {kalla: dealer for dealer, kalla in NAMES.items()}
    for name in sorted(glob.glob(os.path.join(lift_dir, '*.json'))):
        lf = json.load(open(name, encoding='utf-8'))
        rest = np.array(pattern['dealers'][dealer_of[lf['dealer']]]['rest']['head'], float)
        t0, t1 = lf['film_seconds']
        raw = next(r for r in files if r['frames'][0]['t'] - 1e-3 <= t0 and t1 <= r['frames'][-1]['t'] + 1e-3)
        ts = np.array([f['t'] for f in raw['frames']])
        near = [raw['frames'][int(np.argmin(np.abs(ts - fr['t'])))] for fr in lf['frames']]
        huvudrutor(lf['frames'], near, rest, cam)
        lf['huvud_note'] = huvud.__doc__.split('\n')[0] + ' (verktyg/lyft.py huvud): huvud is nod, turn, tilt in degrees from rest, hv the point the head faces, ansikte the face mesh own nod, turn, tilt toward the camera (not from rest, evened lightly).'
        with open(name, 'w', encoding='utf-8') as f:
            json.dump(lf, f, separators=(',', ':'))
        ang = np.array([fr['huvud'] for fr in lf['frames']], float)
        print(f"{name}: the head's own angles in {len(ang)} frames; nod {ang[:, 0].min():.1f} to {ang[:, 0].max():.1f}, turn {ang[:, 1].min():.1f} to {ang[:, 1].max():.1f} degrees")


ON_FELT = 0.04                 # metres over the felt of the wrist of a hand lying on the felt
ZOOMED = (25.25, 41.0)         # the stretches (by their start, data/kalla.json) the streamer zoomed in 0.6 to 2 % without verktyg/ram.py seeing it (README, known errors): no wait is lifted from them
STILL_SECONDS = (3.0, 8.0)     # a wait is lifted where both hands are still at least this long, and no more than this of it (its middle)
STILL_EACH = 2                 # how many waits per dealer and anchor, the longest first
HOLDS = ('VILA', 'VANTA', 'STOPP')   # the pieces of data/segment.json where a hand is still
# The anchors of the motion schema (dockan/rorelsekatalog.json) by the states of the right and the left hand; in the
# bets Danilo rests the left hand before him and Frasse toward the shoe, and both are the rest during the bets.
ANCHORS = {('H1', 'V1'): 'A1', ('H1S', 'V1'): 'A1S', ('H1S', 'V1S'): 'A1S', ('H1', 'V1S'): 'A1V', ('H1', 'V2.3'): 'A2.3'}
ANCHOR_WORDS = {'A1': 'the rest, both hands on the felt before him', 'A1S': 'the rest while the bets are laid, the right hand out toward the box for used cards',
                'A1V': 'the wait while the players choose, the left hand toward the shoe', 'A2.3': 'ready at the shoe, the left hand at its front'}


class Setting:
    """What every lift out of the live film needs: the camera, the table, the measurements per frame, and per dealer
    where the trunk sits, the head and the eyes at rest and the arms' lengths."""

    def __init__(self, data_dir, measures, out_dir, sam_file, free, redo):
        self.read = lambda name: json.load(open(os.path.join(data_dir, name), encoding='utf-8'))
        # free: no wrist held to a known height (what the depth alone gives, for lyft.py kanda; never into data/lyft). redo: a lift that is already there is lifted anew
        self.data_dir, self.out_dir, self.free, self.redo = data_dir, out_dir, free, redo
        self.scene, self.pieces, self.pattern, self.setup = self.read('scen.json'), self.read('rorelser.json'), self.read('monster.json'), self.read('uppsattning.json')
        self.cards_landed, self.phases = self.read('givar.json')['cards'], self.read('faser.json')
        self.cam = Camera(self.scene['camera'])
        self.edge = self.scene['table']['dealerEdgeM']
        self.sam = sam_depth(sam_file, self.cam) if sam_file else None
        self.correction = self.read(os.path.join('sam-prov', 'jamforelse.json'))['benlangder_m']['rattelse'] if self.sam else {}
        self.sam_note = (' The elbows\' and wrists\' depth is SAM 3D Body\'s, read on this computer in key frames (verktyg/sam_runpod.py; README, "Djup ur SAM 3D Body") '
                         'and drawn straight between them; MediaPipe gives where each joint is seen.') if self.sam else ''
        self.files, self.cards = {}, {}
        for name in glob.glob(os.path.join(measures, 'rorelse-*.json')):
            raw = json.load(open(name, encoding='utf-8'))
            self.files[(raw['from'], raw['to'])] = raw
        for name in glob.glob(os.path.join(measures, 'kort-*.json')):
            raw = json.load(open(name, encoding='utf-8'))
            self.cards[raw['from']] = raw
        os.makedirs(out_dir, exist_ok=True)
        self.shapes = face_shapes()
        self.look = lambda frames: [dict(f, **dict(zip(('blick', 'blick_grader'), where_looks(f['h'], f['g'], self.cam.h, self.setup)))) for f in frames]
        self._dealers, self._hands = {}, {}

    def stretch(self, t0, t1):
        """The measured stretch that holds these seconds, and the seconds of its frames."""
        raw = next((r for (a, b), r in self.files.items() if a - 1e-6 <= t0 and t1 <= b + 1e-6), None)
        if raw is None:
            sys.exit(f'lyft.py: no clean stretch of the film holds {t0}-{t1} s (data/kalla.json)')
        return raw, np.array([f['t'] for f in raw['frames']])

    def dealer(self, dealer, kalla):
        """Where this dealer's trunk sits, his head and eyes at rest and his arms."""
        if kalla not in self._dealers:
            trunk = self.setup['dealer'][kalla]['trunk']
            rest_eyes = eyes_at_rest(self.files, self.phases, dealer)
            print(f'{kalla}: the eyes at rest look {rest_eyes[0]:.1f} degrees out and {rest_eyes[1]:.1f} down; taken away from the gaze')
            upper, fore, arms = UPPER, FORE, f'an upper arm of {UPPER} m and a forearm of {FORE} m (assumed)'
            armar = {'overarm': UPPER, 'underarm': FORE, 'kalla': 'antaget: en vuxen mans'}
            measured_arms = sam_bones(self.sam, [(p['from'], p['to_t']) for p in self.pieces['styles'][kalla]['pieces']], self.correction) if self.sam else None
            if measured_arms:
                upper, fore, count = measured_arms
                arms = f'an upper arm of {upper:.3f} m and a forearm of {fore:.3f} m (SAM 3D Body\'s median over {count} key frames, with what it lacks on our own figure added)'
                armar = {'overarm': round(upper, 3), 'underarm': round(fore, 3), 'kalla': f'skattat: SAM 3D Body, median över {count} nyckelrutor, med det SAM saknar på vår docka lagt till (data/sam-prov/jamforelse.json, benlangder_m.rattelse)',
                         'mannens': [0.279, 0.272]}
                print(f'{kalla}: arms {upper:.3f} and {fore:.3f} m from SAM')
            self._dealers[kalla] = {'behind': trunk['behind_edge_estimated'] or trunk['behind_edge_assumed'], 'rest_head': self.pattern['dealers'][dealer]['rest']['head'], 'rest_eyes': rest_eyes,
                                    'upper': upper, 'fore': fore, 'arms': arms, 'armar': armar}
        return self._dealers[kalla]

    def hands(self, kalla):
        if kalla not in self._hands:
            self._hands[kalla] = Hands(self.read('segment.json'), kalla)
        return self._hands[kalla]


DEPTH_SAM = 'SAM 3D Body: armbågarnas och handledernas djup mot axeln i nyckelrutorna (data/sam-prov/livebordet-sam.json), rakt emellan; MediaPipe ger var lederna syns'
DEPTH_MP = 'MediaPipe: dess egen kropps djup avgör nära och fjärran längs synlinjen; armarnas längder håller'
HIP_NOTE = 'assumed: 0.47 m under the shoulders\' middle; the hips are hidden behind the table'


class Hands:
    """Where each of a dealer's hands is through the film, as data/segment.json has it (verktyg/segment.py dela): the
    pieces per hand with the state at their start and end, and every time both hands are still at once."""

    def __init__(self, segment, kalla):
        key = next(k for k, v in segment['dealrar'].items() if v['dealer'] == kalla)
        self.tracks = {'R': segment['stycken'][key]['hoger'], 'L': segment['stycken'][key]['vanster']}
        self.windows = segment['dealrar'][key]['bada_stilla_fonster']

    def still(self, side, t):
        """The state the hand lies still in at second t; None while it is on its way."""
        return next((p.get('fran_lage') for p in self.tracks[side] if p['kat'] in HOLDS and p['fran_s'] - 0.02 <= t <= p['till_s'] + 0.02), None)

    def state(self, side, t, ends=False):
        """The state at second t: the one the hand lies still in, else the one its move comes from (or, ends, goes to)."""
        on_its_way = next((p for p in self.tracks[side] if p['fran_s'] <= t <= p['till_s']), None)
        return self.still(side, t) or (on_its_way.get('till_lage' if ends else 'fran_lage') if on_its_way else None)

    def stand(self, t, ends=False):
        """Both hands' states at second t in the schema's words, and the anchor they make (None where they make none)."""
        r, l = self.state('R', t, ends), self.state('L', t, ends)
        return {'ankare': ANCHORS.get((r, l)), 'lagen': {'hoger': r, 'vanster': l}}

    def held(self, times):
        """Per arm the frames (by index into times) where the wrist's height is known: where the hand lies still in a state on the felt, at a card or at the shoe."""
        return {side: {k: h for k, h in ((k, wrist_height(self.still(side, t))) for k, t in enumerate(times)) if h is not None} for side in 'LR'}


def wrist_height(state):
    """Metres over the felt of the wrist of a hand lying still in this state: on the felt in the rests (1), at a card it
    laid (3), at the shoe's front (the left's 2.3); None in the air (the handover, the box, at his body) or unknown."""
    if state is None:
        return None
    if state[1:] in ('1', '1S'):
        return ON_FELT
    if state == 'V2.3':
        return HAND_AT_SHOE
    return HAND_AT_CARD if state[1] == '3' else None


def arms_and_head(g, when, expression, card):
    """One lifted frame in the lens world, in the fields our own figure's moves have."""
    return {'t': when, 'R': {j: to_lens(g['R'][j]) for j in 'sew'} | {'p': [to_lens(q) for q in g['R']['p']] if g['R']['p'] is not None else None},
            'L': {j: to_lens(g['L'][j]) for j in 'sew'} | {'p': [to_lens(q) for q in g['L']['p']] if g['L']['p'] is not None else None},
            'h': to_lens(g['h']), 'g': to_lens(g['g']), 'a': expression, 'card': card}


def hip_of(frames):
    shoulders = np.mean([[f['R']['s'], f['L']['s']] for f in frames], axis=(0, 1))
    return [round(float(shoulders[0]), 4), round(float(shoulders[1]) - 0.47, 4), round(float(shoulders[2]), 4)]


def lift_hands(S, kalla, D, t0, t1, held=None):
    """Seconds t0..t1 of the film lifted with no card: both arms, the hands, the head, the gaze and the face. held gives
    the frames where a wrist's height is known; without it, the frames where data/segment.json has the hand lying still.
    Returns the frames, whether SAM gave the depth, the stretch's rate and what was held (per arm, frame: metres)."""
    raw, t = S.stretch(t0, t1)
    a, b = int(np.searchsorted(t, t0 - 1e-6)), min(int(np.searchsorted(t, t1 - 1e-6)), len(t) - 1)
    if any(f['pose'] is None for f in raw['frames'][a:b + 1]):
        return None, None, raw['fps'], None
    if held is None:
        held = S.hands(kalla).held(t[a:b + 1])
    if S.free:
        held = {'L': {}, 'R': {}}
    use = S.sam if S.sam and sam_covers(S.sam, raw['frames'][a:b + 1]) else None
    got = lift(S.cam, raw, a, b, S.edge + D['behind'], D['upper'], D['fore'], S.edge, D['rest_head'], held, use, D['rest_eyes'])
    expression = faces(raw, a, b, S.shapes)
    return S.look([arms_and_head(g, round(float(t[a + k]), 3), expression[k], None) for k, g in enumerate(got)]), use, raw['fps'], held


def held_note(held, frames):
    """In words what a lift held: per hand how many of the frames, and at which heights."""
    said = []
    for side, word in (('R', 'right'), ('L', 'left')):
        heights = sorted(set(held[side].values()))
        said.append(f'the {word} wrist in no frame' if not heights else f"the {word} wrist {' or '.join(f'{h} m' for h in heights)} over the felt in {len(held[side])} of {frames} frames")
    return 'Held where the hand lies still (data/segment.json): ' + ', '.join(said) + '; elsewhere the depth alone places it.'


def write_lift(S, name, result, said):
    path = os.path.join(S.out_dir, name)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(result, f, separators=(',', ':'))
    print(f'{path}: {said}')


def kept(S, name, field=None, now=None):
    """Whether a lift of this name is already in the out folder and stands as it is (no --om): a lift is a chosen piece of
    the film that the doll's moves are built on, so a new run adds to them and replaces none. Says so, and where `field`
    of the lift is no longer what would be chosen `now`."""
    path = os.path.join(S.out_dir, name)
    if S.redo or not os.path.exists(path):
        return False
    was = json.load(open(path, encoding='utf-8'))
    print(f"{path}: stands as it is ({was['film_seconds'][0]:.2f}-{was['film_seconds'][1]:.2f} s)"
          + (f'; what is chosen now is another, {now[0]:.2f}-{now[1]:.2f} s (--om lifts it anew)' if field and was.get(field) != now else ''))
    return True


def stilla(S):
    """The waits, chosen by where the hands are: for each dealer and each anchor both hands lie still in (ANCHORS), the
    longest clear times in data/segment.json (bada_stilla_fonster), outside the zoomed stretches."""
    for dealer, kalla in NAMES.items():
        D, hands = S.dealer(dealer, kalla), S.hands(kalla)
        for anchor in dict.fromkeys(ANCHORS.values()):
            pairs = [f'{r} + {l}' for (r, l), a in ANCHORS.items() if a == anchor]
            every = [w for w in hands.windows if w['par'] in pairs]
            zoomed = [w for w in every if S.stretch(w['fran_s'], w['till_s'])[0]['from'] in ZOOMED]
            fit = sorted((w for w in every if w not in zoomed and w['sek'] >= STILL_SECONDS[0]), key=lambda w: -w['sek'])
            print(f"{kalla} {anchor}: {len(every)} clear times with both hands still ({sum(w['sek'] for w in every):.1f} s), {len(zoomed)} of them in the zoomed stretches, {len(fit)} of {STILL_SECONDS[0]} s or more outside them"
                  + (': ' + ', '.join(f"{w['fran_s']:.2f}-{w['till_s']:.2f}" for w in fit[:6]) if fit else ''))
            number = 0
            for w in fit:
                if number == STILL_EACH:
                    break
                # (a sixth of a second in from each end, where a hand has just stopped or is about to go, and the middle of a long one)
                t0, t1 = w['fran_s'] + 0.15, w['till_s'] - 0.15
                if t1 - t0 > STILL_SECONDS[1]:
                    t0, t1 = (t0 + t1 - STILL_SECONDS[1]) / 2, (t0 + t1 + STILL_SECONDS[1]) / 2
                r, l = w['par'].split(' + ')
                name = f"{kalla}-stilla-{anchor.lower().replace('.', '')}-{number + 1}.json"
                if kept(S, name, 'stilla_s', [w['fran_s'], w['till_s']]):
                    number += 1
                    continue
                heights = {'R': wrist_height(r), 'L': wrist_height(l)}
                raw, t = S.stretch(t0, t1)
                count = min(int(np.searchsorted(t, t1 - 1e-6)), len(t) - 1) - int(np.searchsorted(t, t0 - 1e-6)) + 1
                frames, use, fps, held = lift_hands(S, kalla, D, t0, t1, {side: {k: h for k in range(count)} if h is not None else {} for side, h in heights.items()})
                if frames is None:
                    continue
                number += 1
                found = {side: sum(1 for f in frames if f[side]['p']) for side in 'LR'}
                result = {'about': f'A wait by the real dealer {kalla.capitalize()} in {anchor} ({ANCHOR_WORDS[anchor]}): both hands lying still, the right in {r} and the left in {l} (data/segment.json), lifted out of the live table\'s film by '
                                   'verktyg/lyft.py stilla into the lens world of data/uppsattning.json. The same fields as the lifted deals, without a card. '
                                   + ('No wrist is held to a height.' if S.free else f"The right wrist is held {heights['R']} m over the felt and the left {heights['L']} m (the hand on the felt {ON_FELT}, at the shoe's front {HAND_AT_SHOE}: assumed).")
                                   + (f" The arms are held to {D['arms']}." + (S.sam_note if use else ' The depth is MediaPipe\'s: SAM has not read this piece.') if S.sam else '') + ' ' + GAZE_NOTE + ' ' + FACE_NOTE,
                          'dealer': kalla, 'kind': 'waiting', 'ankare': anchor, 'lagen': {'hoger': r, 'vanster': l}, 'handleder_m': {'hoger': heights['R'], 'vanster': heights['L']}, 'djup': DEPTH_SAM if use else DEPTH_MP, 'armar': D['armar'],
                          'stilla_s': [w['fran_s'], w['till_s']], 'sma_rorelser': w['sma_rorelser'], 'film_seconds': [frames[0]['t'], frames[-1]['t']], 'fps': fps, 'frameCount': len(frames),
                          'hip': hip_of(frames), 'hip_note': HIP_NOTE, 'frames': frames}
                write_lift(S, name, result,
                           f"{len(frames)} frames, {frames[0]['t']:.2f}-{frames[-1]['t']:.2f} s of the still {w['fran_s']:.2f}-{w['till_s']:.2f}, {r} + {l}, hands found R {found['R']} L {found['L']}, face found in {sum(1 for f in frames if f['a'])}")


def kontrollerad_hand(cam, frames, kontroll):
    """Följ RGB-handens synliga bildpunkter och behåll modellens uppskattade djup."""
    side = kontroll['sida']
    tider = {f['t']: f for f in frames}
    for r in kontroll['rutor']:
        if r['t'] not in tider:
            continue
        h = tider[r['t']][side]
        hand = r['hand']
        if not hand:
            h['p'] = None
            continue
        w = [h['w'][0], -h['w'][2], h['w'][1]]
        djup = hand_points(cam, hand['world'], w)[:, 1]
        bild = np.array(hand['bildPx'])
        # Lyftets handled är armens ankare. Behåll knogarnas inbördes lägen
        # på originalbilden även om kropps- och handdetektorn skiljer några pixlar.
        xy = bild + (np.array(r['kroppshandledPx']) - bild[0])
        stralar = cam.rays(xy)
        p = np.array([0, 0, cam.h]) + stralar * (djup / stralar[:, 1])[:, None]
        p += np.asarray(w) - p[0]
        h['p'] = [to_lens(q) for q in p]


def fonster(S, name, t0, t1):
    """A free window of the film, both hands and no card: a sweep, a way between two rests, the way home."""
    dealer, kalla = next((d, k) for d, k in NAMES.items() if (t0 < SWAP[0]) == (d == 'A'))
    if not (t1 < SWAP[0] or t0 > SWAP[1]):
        sys.exit(f'lyft.py fonster: {t0}-{t1} s runs into the change of dealers ({SWAP[0]}-{SWAP[1]} s)')
    if kept(S, f'{name}.json'):
        return
    D, hands = S.dealer(dealer, kalla), S.hands(kalla)
    frames, use, fps, held = lift_hands(S, kalla, D, t0, t1)
    if frames is None:
        sys.exit(f'lyft.py fonster: the body was not found in every frame of {t0}-{t1} s')
    kontrollfil = os.path.join(S.data_dir, 'handkontroll', name + '.json')
    if os.path.isfile(kontrollfil):
        with open(kontrollfil, encoding='utf-8') as f:
            kontroll = json.load(f)
        kontrollerad_hand(S.cam, frames, kontroll)
    start, end = hands.stand(frames[0]['t']), hands.stand(frames[-1]['t'], ends=True)
    moves = {word: [{'kat': p['kat'], 'fran_s': p['fran_s'], 'till_s': p['till_s'], 'fran_lage': p.get('fran_lage'), 'till_lage': p.get('till_lage')} for p in hands.tracks[side]
                    if p['kat'] not in HOLDS and p['till_s'] > frames[0]['t'] and p['fran_s'] < frames[-1]['t']] for side, word in (('R', 'hoger'), ('L', 'vanster'))}
    said = lambda stand: f"{stand['ankare'] or 'no anchor'} (the right hand in {stand['lagen']['hoger']}, the left in {stand['lagen']['vanster']})"
    found = {side: sum(1 for f in frames if f[side]['p']) for side in 'LR'}
    # How far each wrist goes from where it began, and how far from there it ends (the lens world; the depth is an estimate).
    goes = {}
    for side, word in (('R', 'hoger'), ('L', 'vanster')):
        away = np.linalg.norm(np.array([f[side]['w'] for f in frames]) - np.array(frames[0][side]['w']), axis=1)
        goes[word] = {'langst_m': round(float(away.max()), 3), 'vid_s': frames[int(away.argmax())]['t'], 'slutar_m': round(float(away[-1]), 3)}
    # A window is meant to hold no card. The card's own track says whether one came, went or was moved meanwhile: the
    # hands' pieces alone do not (a deal whose card was not tied to a hand is cut as a way home and something else).
    cards = cards_changed(S, frames[0]['t'], frames[-1]['t'])
    busy = cards is not None and any(cards[k] for k in ('kom', 'forsvann', 'flyttades'))
    if busy:
        print(f"lyft.py fonster: mind that the card's own track saw cards change in {name}: {len(cards['kom'])} came, {len(cards['forsvann'])} went, {len(cards['flyttades'])} were moved; the hands are not empty all through")
    result = {'about': f'A window of the live table\'s film, {frames[0]["t"]}-{frames[-1]["t"]} s, with the real dealer {kalla.capitalize()}: both hands and no card, from {said(start)} to {said(end)} as data/segment.json has the hands; '
                       'lifted by verktyg/lyft.py fonster into the lens world of data/uppsattning.json. The same fields as the lifted deals, without a card; rorelser lists what each hand does in it (the pieces of data/segment.json), '
                       'handleder_gar how far each wrist goes from where it began and how far from there it ends, and kort what the card\'s own track saw happen on the felt meanwhile'
                       + (' (cards changed: the hands are not empty all through). ' if busy else ' (nothing: the hands are empty). ' if cards is not None else ' (the stretch has no card track). ')
                       + ('No wrist is held to a height.' if S.free else held_note(held, len(frames)))
                       + (f" The arms are held to {D['arms']}." + (S.sam_note if use else ' The depth is MediaPipe\'s: SAM has not read this piece.') if S.sam else '') + ' ' + GAZE_NOTE + ' ' + FACE_NOTE,
              'dealer': kalla, 'kind': 'window', 'fran': start, 'till': end, 'rorelser': moves, 'handleder_gar': goes, 'kort': cards, 'hallna_rutor': {'hoger': len(held['R']), 'vanster': len(held['L'])}, 'djup': DEPTH_SAM if use else DEPTH_MP, 'armar': D['armar'],
              'film_seconds': [frames[0]['t'], frames[-1]['t']], 'fps': fps, 'frameCount': len(frames), 'hip': hip_of(frames), 'hip_note': HIP_NOTE, 'frames': frames}
    if os.path.isfile(kontrollfil):
        result['handkontroll'] = {'sida': kontroll['sida'], 'fil': f'handkontroll/{name}.json',
                                 'synligaSekunder': [r['t'] for r in kontroll['rutor'] if r['hand']]}
    write_lift(S, f'{name}.json', result, f"{len(frames)} frames, {frames[0]['t']:.2f}-{frames[-1]['t']:.2f} s, from {said(start)} to {said(end)}; the wrists go R {goes['hoger']['langst_m']} L {goes['vanster']['langst_m']} m and end R {goes['hoger']['slutar_m']} L {goes['vanster']['slutar_m']} m from where they began; "
                                              f"wrists held in R {len(held['R'])} L {len(held['L'])} frames, hands found R {found['R']} L {found['L']}; cards " + ('changed' if busy else 'unchanged' if cards is not None else 'not tracked'))


def cards_changed(S, t0, t1):
    """What the card's own track (matt/kort-*.json) saw happen on the felt between two seconds, inside them only: the cards
    that came (seen in two frames or more, and not lying in the first third of a second), that went (lying then, and not
    in the last third of a second: a hand lying over a card there reads as one that went) or were moved more than 2 cm;
    their middles in the lens world. None where the stretch has no card track."""
    raw, _ = S.stretch(t0, t1)
    track = S.cards.get(raw['from'])
    if not track:
        return None

    def lying(a, b, most=True):
        frames = [f for f in track['frames'] if a - 1e-6 <= f['t'] <= b + 1e-6]
        seen = {}
        for f in frames:
            for c in f['cards']:
                seen.setdefault(c['id'], []).append(c['m'])
        return {i: np.median(m, axis=0) for i, m in seen.items() if (len(m) * 2 >= len(frames) if most else len(m) >= 2)}
    before, after, ever = lying(t0, t0 + 0.33), lying(t1 - 0.33, t1), lying(t0, t1, most=False)
    lens = lambda m: [round(float(m[0]), 4), 0.0, round(-float(m[1]), 4)]
    return {'kom': [lens(m) for i, m in ever.items() if i not in before], 'forsvann': [lens(m) for i, m in before.items() if i not in after],
            'flyttades': [lens(m) for i, m in after.items() if i in before and np.linalg.norm(m - before[i]) > 0.02]}


def clean_deals(S, kalla):
    """The deals to lift from: a card out of the shoe that the left hand pulled and the right laid, seen by the card's own
    track all the way (out of the mouth before it lies), measured cleanly, with the left hand's way to the shoe."""
    return [p for p in S.pieces['styles'][kalla]['pieces'] if p['kind'] == 'card from the shoe' and p['clean'] and p['card'] and p['hands'] == 'left pulls, right lays' and p['parts']['to_shoe_s']
            and p['card']['lies_still'] > p['card']['out_of_the_mouth']]


def apart(S, p, target):
    """How far the right hand's grip is from the card place `target` when the card comes to rest: the deal where the hand really set it down."""
    r = S.stretch(p['from'], p['to_t'])[0]
    f = min(r['frames'], key=lambda f: abs(f['t'] - p['card']['lies_still']))
    if 'R' not in f['hands']:
        return 9.0
    grip = S.cam.plane(np.array([np.mean([f['hands']['R']['image'][4][:2], f['hands']['R']['image'][8][:2]], axis=0)]), 0.0)[0]
    return float(np.hypot(grip[0] - target[0], -grip[1] - target[2]))


def choose(S, group, target):
    """The deal of the usual length (within 0.6 s of the group's median) where the hand really set the card down at `target`."""
    typical = float(np.median([p['seconds'] for p in group]))
    usual = [p for p in group if abs(p['seconds'] - typical) < 0.6] or group
    return min(usual, key=lambda p: apart(S, p, target))


def lift_deal(S, kalla, D, name, piece, target):
    """One deal lifted and written as `name`: from a fifth of a second before the left hand sets off for the shoe until
    the right hand is home (or 0.6 s after the card lies). target is the middle of the card place it is a deal to. A lift
    of this name that is already there keeps its own deal (same_deal): it stands as it is, and --om lifts that deal anew."""
    path = os.path.join(S.out_dir, name)
    if os.path.exists(path):
        held = same_deal(S, kalla, path)
        if held is None:
            print(f'{path}: stands as it is; its deal is no longer a piece of data/rorelser.json, so it cannot be lifted anew')
            return
        if held is not piece:
            print(f"{path}: keeps its own deal ({held['from']:.2f}-{held['to_t']:.2f} s); the deal chosen now would be another ({piece['from']:.2f}-{piece['to_t']:.2f} s: remove the lift to have that one)")
        piece = held
    if kept(S, name):
        return
    raw, t = S.stretch(piece['from'], piece['to_t'])
    home = piece['parts']['right_home_s'] or 0.6
    a, b = int(np.searchsorted(t, piece['from'] - 0.2)), min(int(np.searchsorted(t, piece['to_t'] + home + 0.3)), len(t) - 1)
    if any(f['pose'] is None for f in raw['frames'][a:b + 1]):
        return
    seat = piece['to'].split()[1] if piece['to'].startswith('seat') else None
    at = lambda second: int(np.argmin(np.abs(t[a:b + 1] - second)))
    out_k, rest_k = at(piece['card']['out_of_the_mouth']), at(piece['card']['lies_still'])
    # (the wrists held: the right at the card's height where it comes to rest; the left at the shoe's assumed height
    # where the card leaves it, only where SAM gives no depth, since the shoe is being measured anew)
    use = S.sam if S.sam and sam_covers(S.sam, raw['frames'][a:b + 1]) else None
    held = {'L': {}, 'R': {}} if S.free else {'L': {} if use else {k: HAND_AT_SHOE for k in range(max(out_k - 3, 0), out_k + 1)}, 'R': {k: HAND_AT_CARD for k in range(max(rest_k - 1, 0), min(rest_k + 3, b - a + 1))}}
    got = lift(S.cam, raw, a, b, S.edge + D['behind'], D['upper'], D['fore'], S.edge, D['rest_head'], held, use, D['rest_eyes'])
    expression = faces(raw, a, b, S.shapes)
    track = S.cards.get(raw['from'])
    shown = {}
    if track:   # the card where the card's own track saw it lying or moving on the felt: at a seat the first one near the card place, at the dealer's own place (where his cards lie side by side) the one nearest where this card landed
        spot = target if seat else (landed_at(S.cards_landed, piece) or target)
        for f in track['frames']:
            near = [c for c in f['cards'] if abs(c['m'][0] - spot[0]) < 0.12 and abs(-c['m'][1] - spot[2]) < 0.12]
            if near:
                shown.setdefault(round(f['t'], 3), near[0] if seat else min(near, key=lambda c: math.hypot(c['m'][0] - spot[0], -c['m'][1] - spot[2])))
    frames = []
    for k, g in enumerate(got):
        when = round(float(t[a + k]), 3)
        holder = 'L' if when < piece['card']['out_of_the_mouth'] + piece['parts']['back_s'] else 'R'
        grip = g[holder]['p']
        c = shown.get(when) if when >= piece['card']['lies_still'] - 0.1 else None
        if c is not None:
            turn = math.radians(c['turnM'])
            card = {'c': [round(c['m'][0], 4), 0.0005, round(-c['m'][1], 4)], 'l': [round(math.sin(turn), 4), 0, round(math.cos(turn), 4)], 'n': [0, 1 if c['face'] == 'up' else -1, 0], 'seen': True}
        elif when < piece['card']['out_of_the_mouth']:
            card = {'c': S.setup['dealer'][kalla]['left_hand_at_the_shoe']['grip_at_the_front'], 'l': None, 'n': None, 'seen': False}
        else:
            card = {'c': to_lens(np.mean([grip[4], grip[8]], axis=0)) if grip is not None else to_lens(g[holder]['w']), 'l': None, 'n': None, 'seen': False}
        frames.append(arms_and_head(g, when, expression[k], card))
    frames = S.look(frames)
    index = lambda second: int(np.argmin([abs(f['t'] - second) for f in frames]))
    result = {'about': f'A deal by the real dealer {kalla.capitalize()}, lifted out of the live table\'s film by verktyg/lyft.py into the lens world of data/uppsattning.json (metres: x to the picture\'s right, y up with the felt at 0, '
                       'z toward the player). The same fields as our own figure\'s moves: per frame R and L (the dealer\'s own right and left) with s shoulder, e elbow, w wrist and p the hand\'s 21 points in MediaPipe\'s order '
                       '(null where the hand was not found), h the head\'s middle, g the point he looks at (null where the face was not found), card with its middle c, its long side l and its normal n. '
                       'The card is seen only where it lies on the felt (seen true); before that c is the grip of the hand taken to hold it and l and n are null. '
                       f"One camera gives no depth: the shoulders are put {D['behind']} m behind the felt\'s edge (estimated), the arms are held to {D['arms']}, and the hip is assumed."
                       + ((S.sam_note + ' The left wrist is not held at the shoe.') if use else (' The depth is MediaPipe\'s: SAM has not read this piece.' if S.sam else '')) + ' '
                       'verktyg/lyft.py prov says how far such a lift lies from the truth on our own figure\'s film. ' + GAZE_NOTE + ' ' + FACE_NOTE,
              'dealer': kalla, 'djup': DEPTH_SAM if use else DEPTH_MP, 'armar': D['armar'], 'to': piece['to'], 'seat_note': 'seats are 1 to 7 from the shoe at the dealer\'s left (the picture\'s right), clockwise seen from above','film_seconds': [frames[0]['t'], frames[-1]['t']], 'fps': raw['fps'], 'frameCount': len(frames),
              'leavesShoe': index(piece['card']['out_of_the_mouth']), 'rests': index(piece['card']['lies_still']), 'hands': piece['hands'],
              'landed': landed_note(S.setup, S.cards_landed, piece),
              'hip': hip_of(frames), 'hip_note': HIP_NOTE,
              'frames': frames}
    if seat is None:   # a card to the dealer himself: where the hands are at its start and end, and whether the right hand lay still before and after it
        hands = S.hands(kalla)
        result = {k: v for k, v in result.items() if k != 'frames'} | {
            'fran': hands.stand(frames[0]['t']), 'till': hands.stand(frames[-1]['t'], ends=True),
            'hogern': {'direkt_fran_kortet_fore': piece['right_straight_from_the_card_before'], 'direkt_till_nasta_kort': piece['right_straight_on_to_the_next_card'],
                       'om': 'data/rorelser.json: om högern kom rakt från kortet före utan att ligga stilla (lyftet börjar då medan den lägger det kortet), och om den gick rakt vidare till nästa kort (lyftet slutar då på väg dit)'},
            'frames': frames}
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(result, f, separators=(',', ':'))
    wrists = np.array([f['R']['w'] for f in frames])
    print(f"{path}: {len(frames)} frames, {frames[0]['t']:.2f}-{frames[-1]['t']:.2f} s, card out at frame {result['leavesShoe']}, lies at {result['rests']}; right wrist height {wrists[:, 1].min():.3f}-{wrists[:, 1].max():.3f} m, "
          f"hands found L {sum(1 for f in frames if f['L']['p'])} R {sum(1 for f in frames if f['R']['p'])}, card seen in {sum(1 for f in frames if f['card']['seen'])}")


def stands(S, name):
    """Of a lifted deal already in the out folder: the card place it holds, (seat, card), or True where its card landed at
    no card place; None where there is no such lift."""
    path = os.path.join(S.out_dir, name)
    if not os.path.exists(path):
        return None
    was = json.load(open(path, encoding='utf-8'))
    return (int(was['to'].split()[1]), was['landed']['card']) if was.get('landed') and was['landed']['card'] else True


def same_deal(S, kalla, path):
    """The piece of data/rorelser.json a lifted deal holds: the card to the same place that lies still in the lift's frame
    `rests`; None where there is none. Which deal is best changes as the pieces are cut anew; a lift keeps its own."""
    was = json.load(open(path, encoding='utf-8'))
    lies = was['frames'][was['rests']]['t']
    return next((p for p in S.pieces['styles'][kalla]['pieces'] if p['kind'] == 'card from the shoe' and p['card'] and p['to'] == was['to'] and abs(p['card']['lies_still'] - lies) < 0.05), None)


def giv(S):
    """The deals to the seats. The three lifted first (the middle seat, and the two outermost seats), then a deal for each
    card place the film has a clean deal to (CARD_PLACES: the first and second card of each seat), unless one of the three
    already is that card place's: the card is the one whose place it landed nearest (card_landed)."""
    for dealer, kalla in NAMES.items():
        D = S.dealer(dealer, kalla)
        deals = [p for p in clean_deals(S, kalla) if p['to'].startswith('seat')]
        seats = sorted({int(p['to'].split()[1]) for p in deals})
        if not seats:
            continue
        wanted = {'mitten': min(seats, key=lambda s: abs(s - 4)), 'vanster': min(seats), 'hoger': max(seats)}   # the dealer's own sides: the lowest seat is nearest the shoe, at his left
        chosen = [(f'{kalla}-{label}-plats-{seat}.json', choose(S, [p for p in deals if p['to'] == f'seat {seat}'], piece_target(S.setup, f'seat {seat}'))) for label, seat in wanted.items()]
        # (the card places the three hold: of a lift that is already there, the one its own file names, not the one of the deal chosen now)
        lifted = {stands(S, name) or card_landed(S.setup, S.cards_landed, p) for name, p in chosen} - {None, True}
        by_place = {}
        for p in deals:
            got = card_landed(S.setup, S.cards_landed, p)
            if got and got not in lifted:
                by_place.setdefault(got, []).append(p)
        for (seat, order), group in sorted(by_place.items()):
            chosen.append((f'{kalla}-plats-{seat}-kort-{order}.json', choose(S, group, S.setup['card_places'][f'seat {seat}'][f'card_{order}']['middle'])))
        for name, piece in chosen:
            lift_deal(S, kalla, D, name, piece, piece_target(S.setup, piece['to']))


def eget(S):
    """The dealer's own first card, face up: the left hand pulls it and the right lays it at his own place after a
    handover (his hidden card, laid by the left hand alone, is no such deal). One per dealer, <dealer>-dealern-kort-1."""
    for dealer, kalla in NAMES.items():
        D = S.dealer(dealer, kalla)
        every = [p for p in clean_deals(S, kalla) if p['to'] == 'himself']
        deals = [p for p in every if card_landed(S.setup, S.cards_landed, p) == ('himself', 1)]
        print(f"{kalla}: {len(every)} clean cards to himself laid by the right hand, {len(deals)} of them at his first card's place: " + ', '.join(
            f"{p['from']:.2f}-{p['to_t']:.2f}" + (' (the right hand straight from the card before)' if p['right_straight_from_the_card_before'] else '') for p in deals))
        if deals:
            target = piece_target(S.setup, 'himself')
            lift_deal(S, kalla, D, f'{kalla}-dealern-kort-1.json', choose(S, deals, target), target)


def handbanor(S, target):
    """Keep the full measured skeleton alongside the wrist paths used for the card contacts."""
    windows = {
        'GIV-DOLT': ('A', 69.80, 70.40),
        'VAND-EGET': ('A', 160.10, 163.917),
        'KORT-IN': ('A', 216.983, 222.917),
        'RATTA': ('B', 822.25, 822.517),
    }
    motions = {}
    for action, (dealer, start, end) in windows.items():
        source = NAMES[dealer]
        d = S.dealer(dealer, source)
        frames, sam, fps, _ = lift_hands(S, source, d, start, end)
        if not frames:
            raise ValueError(f'{action}: no complete body track at {start}–{end} s')
        first = frames[0]['t']
        raw, tider = S.stretch(start, end)
        a = int(np.searchsorted(tider, start - 1e-6))
        huvudrutor(frames, raw['frames'][a:a + len(frames)], np.array(d['rest_head']), S.cam)
        namn = 'lyft/handmoment/' + action.lower() + '.json'
        fil = os.path.join(os.path.dirname(target), *namn.split('/'))
        os.makedirs(os.path.dirname(fil), exist_ok=True)
        with open(fil, 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'dealer': source, 'kind': action, 'film_seconds': [first, frames[-1]['t']],
                       'fps': fps, 'frameCount': len(frames), 'sam': bool(sam), 'frames': frames},
                      f, separators=(',', ':'), allow_nan=False)
            f.write('\n')
        points = [{'t': round(f['t'] - first, 4), 'R': f['R']['w'], 'L': f['L']['w']} for f in frames]
        motions[action] = {'kalla': source, 'franSekund': first, 'tillSekund': frames[-1]['t'], 'punkter': points,
                           'kroppslyft': 'live-bj/data/' + namn}
    with open(target, 'w', encoding='utf-8', newline='\n') as output:
        json.dump(motions, output, ensure_ascii=False, separators=(',', ':'))
        output.write('\n')
    print(f'{target}: ' + ', '.join(f'{k} {len(v["punkter"])} rutor' for k, v in motions.items()))


def main():
    option = lambda name: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None
    mode = sys.argv[1]
    if mode == 'dockhuvud':
        return dockhuvud(sys.argv[2], sys.argv[3])
    if mode == 'huvud':
        return huvud(sys.argv[2], sys.argv[3], sys.argv[4])
    if mode == 'prov':
        return prov(sys.argv[2], sys.argv[3], option('--sam'), '--sam-ben' in sys.argv, option('--ut'))
    if mode == 'rita':
        return rita(sys.argv[2], sys.argv[3], sys.argv[4])
    if mode == 'kanda':
        return kanda(sys.argv[2], sys.argv[3], option('--ut'))
    if mode not in ('giv', 'eget', 'stilla', 'fonster', 'handbanor'):
        sys.exit(f'lyft.py: no mode {mode} (the usage stands first in the file)')
    out_dir = (os.path.dirname(sys.argv[4]) or '.') if mode == 'handbanor' else sys.argv[4]
    S = Setting(sys.argv[2], sys.argv[3], out_dir, option('--sam'), '--fri' in sys.argv, '--om' in sys.argv)
    if mode == 'handbanor':
        return handbanor(S, sys.argv[4])
    if mode == 'giv':
        return giv(S)
    if mode == 'eget':
        return eget(S)
    if mode == 'stilla':
        return stilla(S)
    return fonster(S, sys.argv[5], float(sys.argv[6]), float(sys.argv[7]))


def piece_target(setup, place):
    """The middle of the first card's place at `place`: 'seat <n>' or 'himself'."""
    return setup['card_places'][place]['card_1']['middle']


CARD_PLACES = (1, 2)   # the cards of a seat a deal is lifted to: the first and the second
NEAR_PLACE = 0.06      # metres: a card that landed farther than this from every card place of its seat is no card place's


def landed_at(cards_landed, piece):
    """Where the card of a deal landed on the felt (data/givar.json: the last card that landed at the deal's place within its
    seconds), in the lens world; None where givar.json has none."""
    place = 'dealer' if piece['to'] == 'himself' else 'seat' + piece['to'].split()[1]
    got = [c for c in cards_landed if piece['from'] - 0.05 <= c['landed'] <= piece['to_t'] + 0.05 and c['to']['place'] == place]
    return [got[-1]['to']['m'][0], 0.0, -got[-1]['to']['m'][1]] if got else None


def card_landed(setup, cards_landed, piece):
    """(seat, card) for the card place of the deal's seat (CARD_PLACES) its card landed nearest, within NEAR_PLACE; else None.
    The seat is its number, or 'himself' for the dealer's own place. The film does not say which card of the seat a deal
    gives: where it landed does."""
    at, seat = landed_at(cards_landed, piece), int(piece['to'].split()[1]) if piece['to'].startswith('seat') else piece['to']
    places = {k: setup['card_places'].get(piece['to'], {}).get(f'card_{k}') for k in CARD_PLACES}
    near = sorted((math.hypot(at[0] - v['middle'][0], at[2] - v['middle'][2]), k) for k, v in places.items() if v) if at else []
    return (seat, near[0][1]) if near and near[0][0] <= NEAR_PLACE else None


def landed_note(setup, cards_landed, piece):
    """The field landed of a lifted deal: where its card landed, and how far that is from each card place of its seat."""
    at = landed_at(cards_landed, piece)
    if at is None:
        return None
    places = {k: v for k, v in setup['card_places'].get(piece['to'], {}).items() if isinstance(v, dict)}
    got = card_landed(setup, cards_landed, piece)
    return {'at': [round(at[0], 4), 0.0, round(at[2], 4)], 'card': got[1] if got else None,
            'from_places_m': {k: round(math.hypot(at[0] - v['middle'][0], at[2] - v['middle'][2]), 3) for k, v in sorted(places.items())},
            'note': f'data/givar.json: where the card landed; card is the card place of the seat (1 or 2) it landed nearest, within {NEAR_PLACE} m, else null'}


def sam_covers(sam, frames):
    """Whether SAM read a piece through: a key frame within five frames of each end and none more than SAM_GAP apart.
    A piece it read only partly is lifted by MediaPipe alone, so that each piece has one depth."""
    keys = [k for k, f in enumerate(frames) if int(round(f['t'] * 1000)) in sam]
    return bool(keys) and keys[0] <= 5 and keys[-1] >= len(frames) - 6 and all(b - a <= SAM_GAP for a, b in zip(keys, keys[1:]))


NEAR_CAMERA = 20.0   # degrees: a gaze this near the line to the camera is marked as at the camera


def where_looks(h, g, cam_h, setup):
    """Where a lifted gaze ends, in words, and its angle (degrees) from the line to the live table's camera: 'kameran'
    within NEAR_CAMERA of it; on the felt 'skon' (within 15 cm of where the card is drawn), 'plats <n>' or 'egna korten'
    (within 12 cm of that place's first card) or 'bordet'; 'annat' for the rest (over the felt, away from the camera)."""
    if h is None or g is None:
        return None, None
    h, g = np.array(h), np.array(g)
    a, c = g - h, np.array([0.0, cam_h, 0.0]) - h
    deg = math.degrees(math.acos(float(np.clip(a @ c / np.linalg.norm(a) / np.linalg.norm(c), -1, 1))))
    if deg <= NEAR_CAMERA:
        return 'kameran', round(deg, 1)
    if g[1] > 0.02:
        return 'annat', round(deg, 1)
    flat = lambda p: math.hypot(g[0] - p[0], g[2] - p[2])
    if flat(setup['shoe']['card_when_drawn']['middle']) < 0.15:
        return 'skon', round(deg, 1)
    places = [(flat(v['card_1']['middle']), 'egna korten' if k == 'himself' else 'plats ' + k.split()[1]) for k, v in setup['card_places'].items() if isinstance(v, dict) and 'card_1' in v]
    near = min(places) if places else (9, '')
    return (near[1] if near[0] < 0.12 else 'bordet'), round(deg, 1)


if __name__ == '__main__':
    main()
