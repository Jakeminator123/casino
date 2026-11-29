# Follows the card and both hands through one deal, frame by frame in the film's full 60 frames a second: the card also
# while it is in the hand and in the air (its four corners in the picture, which of them show, and its pose in the room:
# middle, long side, the face's normal, height over the felt, how sure, and whether it bends), the 21 points of each
# hand, which fingers touch the card and where, and the moments of the deal (the left at the shoe, the card out of the
# mouth, the handover, the turn, the card at its place, pushed, let go, the left hand's way back).
#   python -I live-bj/verktyg/spar.py mat <dealer>-plats-<n>-kort-<m> <första ruta> <sista ruta> [--om-hander]
#   python -I live-bj/verktyg/spar.py rita <dealer>-plats-<n>-kort-<m>
# mat reads the film straight through from the start of the clean stretch the deal lies in (data/kalla.json) and writes
# data/spar/<namn>.json (numbers only); the hands are measured once with MediaPipe into matt/spar-<namn>-hander.json and
# read from there the next time (--om-hander measures them again). rita draws the result over the film's frames into
# rutor/spar/<namn>/: one sheet per transition (1-ur-skon.png, 2-handbytet.png, 3-vandningen.png, 4-nedlaggningen.png),
# every frame enlarged three times round the hands, and the whole deal at an eighth of the speed
# (hela-given-langsamt.mp4). The frames are the film's own (60 a second, f = round(second * 60)), as in matt/. <dealer>
# is danilo or frasse; seat 1 is nearest the shoe at the dealer's left, clockwise seen from above to seat 7, as in
# matt/kort-*.json. Needs data/scen.json, matt/bord-<era>.png and matt/kort-<start>.json
# (verktyg/scen.py and verktyg/kort.py). Everything that shows the film stays in rutor/ and matt/, outside Git.
#
# How. The camera is known (data/scen.json) and the card is a stiff rectangle of 63.5 x 88.9 mm, so a pose in the room
# (middle and turn, six numbers) gives its outline in the picture. Per frame the picture is sorted into classes: card
# (the back's colour or white, against the empty table matt/bord-<era>.png; Danilo's red back by a hue just below the
# skin's, Frasse's pale blue back before white), hand (the hull of MediaPipe's 21 points, grown), sleeve and cuff
# (MediaPipe's arm), the other cards on the felt (kort.py), and the rest. A pose is scored by how much of its inside is
# card (a hand in front of it costs little, felt costs much), how much of the card pixels nearby it explains, how sharp
# the step from the card's edge to what is outside is, and whether the side the colour shows (back or face) is the one
# turned to the camera; it may not go under the felt; in the air it must lie within a few cm of a hand's grip (thumb and
# index tips in the room, from the lifted deal in data/lyft/ that covers the frames). The deal is cut in three: (1) from
# the first frame a back shows outside the shoe's mouth the card is followed lying on the felt (place and turn, three
# numbers) for as long as that fits about as well as a free pose; (2) from where kort.py has it lying still it is
# followed back the same way; (3) in the frames between, the card is in the air: per frame up to twelve different poses
# that fit (from the frame before, turned about each of its edges, from the corners of the card blob solved for the pose
# with cv2.solvePnP IPPE, and from a wide search over every turn along the sight lines through the blob), and then the
# path through them that fits best and changes least (a Viterbi pass). That stretch is smoothed lightly (1.2 frames,
# weighted by how sure each frame is); frames where too little shows are drawn between their neighbours (status
# inskjuten). One camera cannot tell how steep a card stands when it faces the camera (from square to the sight line to
# 30 degrees off it looks nearly the same), so a card on edge has its tilt to within some 20 degrees. A finger touches
# the card when its tip is within 6 picture pixels of the card's outline; over or under is told by whether the card or
# the skin shows at the tip. The bend is the largest gap between a visible edge of the card blob and the straight edge
# of the fitted card, in mm. The film is a 60-frame screen recording of a stream of about 25 pictures a second: every
# second or third frame repeats the one before (marked upprepad), so the timing is good to about 0.04 s.
# Metres are those of data/scen.json: x to the picture's right (the dealer's left), y away from the camera (toward the
# dealer), z up from the felt. The face's normal points out of the card's face (the side with the value).
import sys, os, json, math, glob
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from scen import picture, rotation, CARD, ERAS   # noqa: E402

cv2.setNumThreads(3)
W, L = CARD
FPS = 60.0
FELT, BACK, WHITE, HAND, SLEEVE, OTHER, UNKNOWN = range(7)
FINGER_TIPS = {'tumme': 4, 'pekfinger': 8, 'långfinger': 12, 'ringfinger': 16, 'lillfinger': 20}
FINGERS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]]
CONTACT_PX = 6.0


def path(*p):
    return os.path.join(ROOT, *p)


# ---- the camera and the card ------------------------------------------------------------------------------------------

class Camera:
    def __init__(self, scen):
        c = scen['camera']
        self.f, (self.cx, self.cy) = c['focalPx'], c['principalPoint']
        self.R = rotation(math.radians(c['tiltDeg']), math.radians(c['rollDeg']))   # rows: the camera's axes in felt metres
        self.pos = np.array([0, 0, c['heightM']])
        self.K = np.array([[self.f, 0, self.cx], [0, self.f, self.cy], [0, 0, 1.0]])
        self.H = np.array(c['feltToPixel'])

    def project(self, P):
        Pc = (np.asarray(P, float) - self.pos) @ self.R.T
        z = np.maximum(Pc[..., 2], 1e-3)
        return np.stack([self.cx + self.f * Pc[..., 0] / z, self.cy + self.f * Pc[..., 1] / z], -1)

    def ray_on_plane(self, uv, C, n):
        """Where the sight line through picture point uv meets the plane through C with normal n."""
        d = self.R.T @ np.array([(uv[0] - self.cx) / self.f, (uv[1] - self.cy) / self.f, 1.0])
        den = float(d @ n)
        if abs(den) < 1e-6:
            return None
        s = float((C - self.pos) @ n) / den
        return self.pos + s * d if s > 0 else None

    def to_felt(self, uv):
        return cv2.perspectiveTransform(np.asarray(uv, np.float64).reshape(-1, 1, 2), np.linalg.inv(self.H)).reshape(-1, 2)


def rodrigues(w):
    """n x 3 rotation vectors -> n x 3 x 3."""
    w = np.atleast_2d(w)
    th = np.linalg.norm(w, axis=1)[:, None, None]
    k = w / np.maximum(th[:, :, 0], 1e-12)
    K = np.zeros((len(w), 3, 3))
    K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -k[:, 2], k[:, 1], k[:, 2], -k[:, 0], -k[:, 1], k[:, 0]
    return np.eye(3)[None] + np.sin(th) * K + (1 - np.cos(th)) * K @ K


def rot_angle(Ra, Rb):
    c = (np.trace(Ra.T @ Rb) - 1) / 2
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def to_quat(R):
    q = np.empty(4)
    t = np.trace(R)
    if t > 0:
        s = math.sqrt(t + 1) * 2
        q[:] = [0.25 * s, (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s]
    else:
        i = int(np.argmax(np.diag(R)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = math.sqrt(1 + R[i, i] - R[j, j] - R[k, k]) * 2
        q[0] = (R[k, j] - R[j, k]) / s
        q[1 + i] = 0.25 * s
        q[1 + j] = (R[j, i] + R[i, j]) / s
        q[1 + k] = (R[k, i] + R[i, k]) / s
    return q / np.linalg.norm(q)


def from_quat(q):
    w, x, y, z = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def slerp(q0, q1, s):
    if q0 @ q1 < 0:
        q1 = -q1
    d = min(1.0, float(q0 @ q1))
    th = math.acos(d)
    if th < 1e-6:
        return q0
    return (math.sin((1 - s) * th) * q0 + math.sin(s * th) * q1) / math.sin(th)


CORNERS = np.array([[-W / 2, -L / 2], [W / 2, -L / 2], [W / 2, L / 2], [-W / 2, L / 2]])   # the card's own x along its short side, y along its long side


def _samples():
    gx, gy = np.meshgrid(np.linspace(-W / 2 + 0.005, W / 2 - 0.005, 7), np.linspace(-L / 2 + 0.005, L / 2 - 0.005, 9))
    inner = np.column_stack([gx.ravel(), gy.ravel()])
    e_in, e_out, ring = [], [], []
    for k in range(4):
        a, b = CORNERS[k], CORNERS[(k + 1) % 4]
        t = np.linspace(0.1, 0.9, 9)[:, None]
        line = a + (b - a) * t
        n = np.array([(b - a)[1], -(b - a)[0]])
        n = n / np.linalg.norm(n)
        if n @ (line.mean(0)) < 0:
            n = -n
        e_in.append(line - n * 0.0015)
        e_out.append(line + n * 0.0025)
        ring.append(line + n * 0.006)
    return inner, np.vstack(e_in), np.vstack(e_out), np.vstack(ring)


INNER, EDGE_IN, EDGE_OUT, RING = _samples()
ALL = np.vstack([INNER, EDGE_IN, EDGE_OUT, RING, CORNERS])
NI, NE = len(INNER), len(EDGE_IN)


def world(C, R, local):
    """Poses (n x 3, n x 3 x 3) and card points (m x 2) -> n x m x 3."""
    return C[:, None, :] + local[None, :, 0, None] * R[:, None, :, 0] + local[None, :, 1, None] * R[:, None, :, 1]


# ---- the classes of one picture ----------------------------------------------------------------------------------------

class Frame:
    """One frame cut to the deal's box: the picture, the classes, the brightness and the card blob points."""
    def __init__(self, pic, bg, box, era, hands, pose, others, shoe, beyond=None):
        x0, y0, x1, y1 = box
        self.off = np.array([x0, y0], float)
        roi, ref = pic[y0:y1, x0:x1], bg[y0:y1, x0:x1]
        self.roi = roi
        hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
        hsv_ref = cv2.cvtColor(ref, cv2.COLOR_BGR2HSV)
        diff = cv2.absdiff(roi, ref).astype(np.int16).sum(2)
        fg = diff > 40
        white = cv2.inRange(hsv, (0, 0, 150), (180, 75, 255)) > 0
        bg_white = cv2.inRange(hsv_ref, (0, 0, 120), (180, 90, 255)) > 0
        if era == 'A':      # red back: hue 158-176 and bright; skin lies at 175-5 and the felt has the back's hue but is dark
            back = cv2.inRange(hsv, (158, 70, 100), (176, 255, 255)) > 0
        else:               # pale blue back (it would pass for white); blurred over the purple felt it turns violet
            back = (cv2.inRange(hsv, (95, 28, 70), (138, 255, 255)) > 0) | (cv2.inRange(hsv, (139, 30, 85), (160, 150, 255)) > 0)
        shape = roi.shape[:2]
        cls = np.full(shape, FELT, np.uint8)
        cls[fg & ~white & ~back] = UNKNOWN          # something not card coloured that is not the empty table (skin, shadow, blur)
        cls[white & (fg | ~bg_white)] = WHITE
        cls[white & bg_white & ~fg] = UNKNOWN       # the felt's white print: a white card over it does not show
        cls[fg & back] = BACK
        sleeve = np.zeros(shape, np.uint8)
        if pose:
            for a, b, wid in ((11, 13, 0.55), (12, 14, 0.55), (13, 15, 0.5), (14, 16, 0.5)):
                A, B = np.array(pose[a][:2]) - self.off, np.array(pose[b][:2]) - self.off
                n = np.linalg.norm(B - A)
                if n < 1:
                    continue
                t = int(max(12, wid * n))
                if b in (15, 16):
                    B = A + (B - A) * (1.0 - min(10 / n, 0.3))
                cv2.line(sleeve, tuple(np.int32(A)), tuple(np.int32(B)), 1, t)
        self.hand_masks = {}
        handm = np.zeros(shape, np.uint8)
        for side, pts in hands.items():
            if pts is None:
                continue
            p = np.float32(np.array(pts, float)[:, :2] - self.off)
            m = np.zeros(shape, np.uint8)
            cv2.fillConvexPoly(m, np.int32(cv2.convexHull(p)).reshape(-1, 2), 1)
            for chain in FINGERS:
                for a, b in zip(chain, chain[1:]):
                    cv2.line(m, tuple(np.int32(p[a])), tuple(np.int32(p[b])), 1, 9)
            m = cv2.dilate(m, np.ones((7, 7), np.uint8))
            # the white cuff and the forearm behind the wrist, toward the body's elbow: sleeve, never card
            if pose:
                el = np.array(pose[13 if side == 'L' else 14][:2]) - self.off
                wr = p[0]
                d = el - wr
                nd = np.linalg.norm(d)
                if nd > 1:
                    u = d / nd
                    cv2.line(sleeve, tuple(np.int32(wr + u * 6)), tuple(np.int32(wr + d * 0.6)), 1, 30)
            self.hand_masks[side] = m.astype(bool)
            handm |= m
        handb = handm.astype(bool)
        # the hand's hull: what is not card coloured there is hand (it may hide the card)
        cls[handb & (cls != WHITE) & (cls != BACK)] = HAND
        sl = sleeve.astype(bool) & ~(handb & (cls == BACK))
        cls[sl] = SLEEVE
        if others is not None:
            cls[others & (cls != HAND)] = OTHER
        if shoe is not None:
            cls[shoe] = UNKNOWN
        if beyond is not None:      # beyond the felt (the rail, the white shirt, the game's sign): white says nothing there
            cls[beyond & (cls == WHITE)] = UNKNOWN
        self.cls = cls
        self.lum = cv2.GaussianBlur(cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY), (3, 3), 0).astype(np.float32)
        self.small = cv2.resize(self.lum, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
        self.card = (cls == BACK) | (cls == WHITE)
        clean = cv2.morphologyEx(self.card.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n_, lab, stats, _ = cv2.connectedComponentsWithStats(clean, connectivity=8)
        keep = np.zeros(n_, bool)
        keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 60      # specks along the hands' edges (blur) are not card
        self.clean = keep[lab]
        self.handb = handb

    def at(self, uv):
        p = np.round(uv - self.off).astype(np.int32)
        h, w = self.cls.shape
        ok = (p[..., 0] >= 0) & (p[..., 1] >= 0) & (p[..., 0] < w) & (p[..., 1] < h)
        c = np.full(p.shape[:-1], UNKNOWN, np.uint8)
        lum = np.zeros(p.shape[:-1], np.float32)
        c[ok] = self.cls[p[..., 1][ok], p[..., 0][ok]]
        lum[ok] = self.lum[p[..., 1][ok], p[..., 0][ok]]
        return c, lum, ok


IN_WEIGHT = np.array([-1.0, 1.0, 1.0, -0.12, -0.12, -0.6, 0.0])    # felt, back, white, hand, sleeve, other card, unknown


def dist_to_card(C, R, p):
    """Distance from a point (3) to each card rectangle (n poses)."""
    rel = p[None] - C
    lx = np.clip(np.einsum('nj,nj->n', rel, R[:, :, 0]), -W / 2, W / 2)
    ly = np.clip(np.einsum('nj,nj->n', rel, R[:, :, 1]), -L / 2, L / 2)
    q = C + lx[:, None] * R[:, :, 0] + ly[:, None] * R[:, :, 1]
    return np.linalg.norm(p[None] - q, axis=1)


def score_poses(cam, fr, C, R, blob, prior=None):
    """Scores of n poses (n x 3, n x 3 x 3) on one frame, and the parts: (score, inner card share, coverage, edge, side).
    prior: the pose expected (C, R and how far it may be off, sc metres and sr degrees) and the grips of the hands in the
    room (thumb and index tips, from the lift): a card in the air lies within a few cm of a grip."""
    P = world(C, R, ALL)
    uv = cam.project(P)
    cls, lum, ok = fr.at(uv)
    ci = cls[:, :NI]
    inner = IN_WEIGHT[ci].mean(1)
    card_share = ((ci == BACK) | (ci == WHITE)).mean(1)
    nb, nw = (ci == BACK).sum(1), (ci == WHITE).sum(1)
    # the side the camera sees
    facing = np.einsum('nj,nj->n', R[:, :, 2], cam.pos[None] - C)       # > 0: the face is turned to the camera
    side_pen = np.where((nb > nw + 3) & (facing > 0), 0.6, 0.0) + np.where((nw > nb + 3) & (facing < 0), 0.6, 0.0)
    # the step from card to felt along the edges, where neither side is a hand
    a, b = NI, NI + NE
    li, lo = lum[:, a:b], lum[:, b:b + NE]
    clo = cls[:, b:b + NE]
    cli = cls[:, a:b]
    good = ((cli == BACK) | (cli == WHITE)) & (clo != BACK) & (clo != WHITE) & (clo != SLEEVE)
    step = np.clip((li - lo) / 50.0, -0.5, 1.0)
    edge = np.where(good.sum(1) > 0, (step * good).sum(1) / np.maximum(good.sum(1), 1), 0.0) * np.minimum(good.sum(1) / 12.0, 1.0)
    cr = cls[:, b + NE:b + 2 * NE]
    ring = np.where((cr == BACK) | (cr == WHITE), -1.0, np.where(cr == FELT, 0.2, 0.0)).mean(1)
    # coverage: the share of the card blob's points that fall inside the outline
    corners = uv[:, -4:]
    if blob is not None and len(blob):
        inside = np.ones((len(C), len(blob)), bool)
        for k in range(4):
            p0, p1 = corners[:, k], corners[:, (k + 1) % 4]
            cross = (p1[:, None, 0] - p0[:, None, 0]) * (blob[None, :, 1] - p0[:, None, 1]) - (p1[:, None, 1] - p0[:, None, 1]) * (blob[None, :, 0] - p0[:, None, 0])
            sgn = np.sign(((corners[:, 1, 0] - corners[:, 0, 0]) * (corners[:, 2, 1] - corners[:, 0, 1]) - (corners[:, 1, 1] - corners[:, 0, 1]) * (corners[:, 2, 0] - corners[:, 0, 0])))
            inside &= cross * sgn[:, None] >= 0
        cover = inside.mean(1)
    else:
        cover = np.zeros(len(C))
    zmin = P[:, -4:, 2].min(1)
    below = np.clip(-zmin - 0.002, 0, None) * 200.0
    s = 1.0 * inner + 0.7 * cover + 0.6 * edge + 0.4 * ring - side_pen - below
    if prior is not None and prior.get('side'):
        s = s - np.where(np.sign(facing) != prior['side'], 2.0, 0.0)
    if prior is not None:
        if prior.get('C') is not None:
            dc = np.linalg.norm(C - prior['C'], axis=1) / prior['sc']
            tr = np.einsum('nij,ij->n', R, prior['R'])
            ang = np.degrees(np.arccos(np.clip((tr - 1) / 2, -1, 1))) / prior['sr']
            s = s - 0.12 * np.minimum(dc ** 2 + ang ** 2, 9.0)
        grips = prior.get('grips') or []
        if grips:
            d = np.min([dist_to_card(C, R, g) for g in grips], axis=0)
            air = zmin > 0.008
            s = s - np.where(air, 0.15 * np.minimum(np.clip((d - 0.035) / 0.03, 0, None) ** 2, 9.0), 0.0)
    return s, card_share, cover, edge, np.sign(facing)


def flat_rects(cam, mask, off):
    """Cards lying on the felt that fit the right-angled corners of the card blobs' outlines (as kort.py finds them)."""
    out = []
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    for c in cs:
        if cv2.contourArea(c) < 150:
            continue
        m = cam.to_felt(c.reshape(-1, 2).astype(float) + off)
        poly = cv2.approxPolyDP((m * 10000).astype(np.int32).reshape(-1, 1, 2), 30, True).reshape(-1, 2) / 10000.0
        n = len(poly)
        if n < 3:
            continue
        area = cv2.contourArea((poly * 10000).astype(np.float32), oriented=True)
        for i in range(n):
            v, a, b = poly[i], poly[i - 1], poly[(i + 1) % n]
            da, db = a - v, b - v
            la, lb = np.linalg.norm(da), np.linalg.norm(db)
            if la < 0.012 or lb < 0.012:
                continue
            ua, ub = da / la, db / lb
            if abs(float(ua @ ub)) > 0.34:
                continue
            cross = ua[0] * ub[1] - ua[1] * ub[0]
            if (cross > 0) == (area > 0):
                continue
            bis = (ua + ub) / np.linalg.norm(ua + ub)
            perp = np.array([-bis[1], bis[0]])
            sg = 1 if perp @ ua > 0 else -1
            d1 = (bis + perp * sg) / math.sqrt(2)
            d2 = (bis - perp * sg) / math.sqrt(2)
            for s1, s2 in ((W, L), (L, W)):
                mid = v + d1 * s1 / 2 + d2 * s2 / 2
                ex = d1 if s1 == W else d2
                for up in (True, False):
                    out.append(flat_pose(mid[0], mid[1], ex, up))
    return out


def flat_search(cam, fr, C0, R0, blob, prior, rng, reach=0.024, turn=12.0, iters=10, pop=40):
    """A card lying on the felt (three numbers: place and turn), searched near a pose; the side up is kept."""
    up = R0[2, 2] > 0
    ex = R0[:2, 0] / max(np.linalg.norm(R0[:2, 0]), 1e-9)
    best = (C0[:2].copy(), math.atan2(ex[1], ex[0]))
    mk = lambda xy, a: flat_pose(xy[0], xy[1], np.array([math.cos(a), math.sin(a)]), up)
    c, r = mk(*best)
    bs = score_poses(cam, fr, c[None], r[None], blob, prior)[0][0]
    sx, sa = reach / 2, math.radians(turn) / 2
    for _ in range(iters):
        xy = best[0][None] + rng.normal(0, sx, (pop, 2))
        aa = best[1] + rng.normal(0, sa, pop)
        cs, rs = zip(*[mk(xy[k], aa[k]) for k in range(pop)])
        s = score_poses(cam, fr, np.array(cs), np.array(rs), blob, prior)[0]
        i = int(np.argmax(s))
        if s[i] > bs:
            bs, best = s[i], (xy[i], aa[i])
        else:
            sx *= 0.7
            sa *= 0.7
    c, r = mk(*best)
    return c, r, bs


def search(cam, fr, C0, R0, blob, prior, iters=14, pop=48, sc=0.008, sr=8.0, rng=None):
    rng = rng or np.random.default_rng(1)
    best_C, best_R = C0.copy(), R0.copy()
    best = score_poses(cam, fr, best_C[None], best_R[None], blob, prior)[0][0]
    sig_c, sig_r = sc, math.radians(sr)
    for _ in range(iters):
        dC = rng.normal(0, sig_c, (pop, 3))
        dR = rodrigues(rng.normal(0, sig_r, (pop, 3)))
        C = best_C[None] + dC
        R = dR @ best_R[None]
        s = score_poses(cam, fr, C, R, blob, prior)[0]
        i = int(np.argmax(s))
        if s[i] > best:
            best, best_C, best_R = s[i], C[i], R[i]
        else:
            sig_c *= 0.7
            sig_r *= 0.7
    return best_C, best_R, best


def flat_pose(x, y, ex, face_up=True):
    """A card lying on the felt with its short side along ex (unit, 2-d)."""
    exv = np.array([ex[0], ex[1], 0.0])
    ez = np.array([0, 0, 1.0]) if face_up else np.array([0, 0, -1.0])
    ey = np.cross(ez, exv)
    return np.array([x, y, 0.0]), np.column_stack([exv, ey, ez])


def pnp_candidates(cam, quad):
    """Poses whose corners fall on a picture quad (4 x 2), every way round, both solutions of each."""
    out = []
    obj = np.array([[c[0], c[1], 0.0] for c in CORNERS], np.float64)
    for rev in (False, True):
        q = quad[::-1] if rev else quad
        for k in range(4):
            img = np.roll(q, k, axis=0).astype(np.float64)
            try:
                n, rvecs, tvecs, _ = cv2.solvePnPGeneric(obj, img, cam.K, None, flags=cv2.SOLVEPNP_IPPE)
            except cv2.error:
                continue
            for rv, tv in zip(rvecs, tvecs):
                Rcl = cv2.Rodrigues(rv)[0]
                Rw = cam.R.T @ Rcl
                Cw = cam.R.T @ tv.ravel() + cam.pos
                if Cw[2] < -0.01 or Cw[2] > 0.35:
                    continue
                out.append((Cw, Rw))
    return out


def blob_quads(mask, off):
    """Four-cornered outlines of the bigger card blobs, in picture pixels."""
    quads = []
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in cs:
        if cv2.contourArea(c) < 250:
            continue
        hull = cv2.convexHull(c)
        for eps in (0.02, 0.04, 0.06, 0.09):
            ap = cv2.approxPolyDP(hull, eps * cv2.arcLength(hull, True), True)
            if len(ap) == 4:
                quads.append(ap.reshape(4, 2).astype(float) + off)
                break
        rect = cv2.boxPoints(cv2.minAreaRect(c))
        quads.append(rect + off)
    return quads


# ---- reading the film and the hands --------------------------------------------------------------------------------

def frames_of(first, last):
    """(frame, table picture) for the frames first..last, read straight from the start of their clean stretch."""
    src = json.load(open(path('data', 'kalla.json'), encoding='utf-8'))
    fps = src['fps']
    run = next(r for r in src['runs'] if r['from'] * fps - 1 <= first and last <= r['to'] * fps + 1)
    cap = cv2.VideoCapture(path('video', 'kalla.mp4'))
    start = round(run['from'] * fps)
    cap.set(cv2.CAP_PROP_POS_FRAMES, start)
    for i in range(start, last + 1):
        if i < first:
            cap.grab()
            continue
        ok, full = cap.read()
        if not ok:
            break
        yield i, picture(full, src['crop'])[0]
    cap.release()


def measure_hands(first, last):
    """MediaPipe's body and both hands in every frame, as verktyg/mat.py finds them, then each hand again in a tight square
    round it (the hand is small in the picture; the tight square gives the fingers more pixels)."""
    import mediapipe as mp
    from mediapipe.tasks.python import vision, BaseOptions
    models = os.environ.get('DEALER_MODELS') or os.path.join(ROOT, '..', 'blackjack-dealer', 'tools', 'python', 'models')
    opt = lambda name: BaseOptions(model_asset_path=os.path.join(models, name))
    behind = [(0.0, 0.0, 0.324, 0.355), (0.747, 0.0, 1.0, 0.34)]
    img = lambda bgr: mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)))
    pose_opt = vision.PoseLandmarkerOptions(base_options=opt('pose_landmarker_heavy.task'), running_mode=vision.RunningMode.VIDEO, num_poses=1)
    hand_opt = vision.HandLandmarkerOptions(base_options=opt('hand_landmarker.task'), running_mode=vision.RunningMode.IMAGE, num_hands=2,
                                            min_hand_detection_confidence=0.3, min_hand_presence_confidence=0.3)
    out = []
    with vision.PoseLandmarker.create_from_options(pose_opt) as pm, vision.HandLandmarker.create_from_options(hand_opt) as hm:
        for f, pic in frames_of(first, last):
            h, w = pic.shape[:2]
            alone = pic.copy()
            for a, b, c, d in behind:
                alone[int(b * h):int(d * h), int(a * w):int(c * w)] = (40, 20, 50)
            pr = pm.detect_for_video(img(alone), int((f - first) * 1000 / FPS))
            entry = {'f': f, 'pose': None, 'L': None, 'R': None}
            if pr.pose_landmarks:
                pts = pr.pose_landmarks[0]
                pose = [[round(q.x * w, 1), round(q.y * h, 1)] for q in pts]
                entry['pose'] = pose
                found = []

                def detect(cx, cy, side, scale_to=None):
                    side = int(min(side, w, h))
                    x0 = int(min(max(cx - side / 2, 0), w - side))
                    y0 = int(min(max(cy - side / 2, 0), h - side))
                    crop = alone[y0:y0 + side, x0:x0 + side]
                    k = 1.0
                    if scale_to and side < scale_to:
                        k = scale_to / side
                        crop = cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
                    r = hm.detect(img(crop))
                    return [[[round(x0 + q.x * side, 1), round(y0 + q.y * side, 1)] for q in hp] for hp in r.hand_landmarks]

                for wi in (15, 16):
                    for hp in detect(pose[wi][0], pose[wi][1], 0.19 * w):
                        if all(math.dist(hp[0], o[0]) > 0.012 * w or math.dist(hp[9], o[9]) > 0.012 * w for o in found):
                            found.append(hp)
                wl, wr = pose[15], pose[16]
                reach = 0.19 * w * 0.6
                best = None
                for li in [None] + list(range(len(found))):
                    for ri in [None] + list(range(len(found))):
                        if li is not None and li == ri:
                            continue
                        dl = math.dist(found[li][0], wl) if li is not None else reach
                        dr = math.dist(found[ri][0], wr) if ri is not None else reach
                        if dl > reach or dr > reach:
                            continue
                        if best is None or dl + dr < best[0]:
                            best = (dl + dr, li, ri)
                if best:
                    for side, i in (('L', best[1]), ('R', best[2])):
                        if i is None:
                            continue
                        hp = np.array(found[i])
                        size = max(np.ptp(hp[:, 0]), np.ptp(hp[:, 1]))
                        again = detect(hp[:, 0].mean(), hp[:, 1].mean(), max(2.4 * size, 110), scale_to=256)
                        again = [a for a in again if math.dist(a[9], hp[9]) < 0.6 * size]
                        entry[side] = min(again, key=lambda a: math.dist(a[9], hp[9])) if again else found[i]
                        entry[side + 'tight'] = bool(again)
            out.append(entry)
            if f % 30 == 0:
                print(f'  händer {f}: L {"ja" if entry["L"] else "nej"}, R {"ja" if entry["R"] else "nej"}', flush=True)
    return out


def fill_hand_gaps(hands, longest=4):
    """Short gaps in a hand (up to 4 frames) filled in straight between the frames on either side; marked."""
    for side in ('L', 'R'):
        seen = [i for i, e in enumerate(hands) if e[side] is not None and not e.get(side + 'filled')]
        for a, b in zip(seen, seen[1:]):
            if 1 < b - a <= longest + 1:
                A, B = np.array(hands[a][side]), np.array(hands[b][side])
                for i in range(a + 1, b):
                    s = (i - a) / (b - a)
                    hands[i][side] = np.round(A + (B - A) * s, 1).tolist()
                    hands[i][side + 'filled'] = True
    return hands


# ---- the deal --------------------------------------------------------------------------------------------------------

def parse_name(name):
    style, rest = name.split('-plats-')
    seat, card = rest.split('-kort-')
    return style, int(seat), int(card)


def our_card(scen, first, last, seat):
    """The card kort.py saw land on the seat inside the frames, and its corners when it first lay still."""
    t0, t1 = first / FPS, last / FPS
    best = None
    for name in glob.glob(path('matt', 'kort-*.json')):
        d = json.load(open(name, encoding='utf-8'))
        if not (d['from'] <= t0 <= d['to']):
            continue
        for c in d['cards']:
            if c['rest'] and c['rest']['place'] == f'seat{seat}' and t0 <= c['rest']['t'] <= t1 + 0.3:
                if best is None or c['rest']['t'] < best[1]['rest']['t']:
                    best = (d, c)
    if best is None:
        raise SystemExit(f'kort.py saw no card land on seat {seat} between frame {first} and {last}')
    d, c = best
    rest_frames = [e for e in d['frames'] if any(k['id'] == c['id'] and k['state'] == 'still' for k in e['cards'])]
    e = min(rest_frames, key=lambda e: abs(e['t'] - c['rest']['t']))
    k = next(k for k in e['cards'] if k['id'] == c['id'])
    return d, c, np.array(k['corners'], float), e['f']


def pose_from_felt_corners(cam, corners_px, face_up):
    m = cam.to_felt(corners_px)
    C = m.mean(0)
    ex = m[1] - m[0]
    ex = ex / np.linalg.norm(ex)
    # kort.py's corners: 0->1 the short side, 1->2 the long side; make the face's normal up for a card face up
    Cw, Rw = flat_pose(C[0], C[1], ex, face_up)
    ey_px = m[2] - m[1]
    if Rw[:2, 1] @ ey_px < 0:   # keep the card's own y along kort.py's 1->2
        Rw[:, 1] *= -1
        Rw[:, 0] *= -1
    return Cw, Rw


def beyond_felt(scen, box, shape):
    m = np.ones(shape, np.uint8)
    cv2.fillPoly(m, [np.int32(np.array(scen['table']['feltOutlinePx']) - box[:2])], 0)
    return m.astype(bool)


def other_cards_mask(kdata, f, our_id, box, shape):
    """The cards kort.py saw on the felt near this frame other than ours: those lying still, and those on their way to
    another place (the card dealt just before may still slide while ours comes out of the shoe)."""
    frames = kdata['frames']
    e = min(frames, key=lambda e: abs(e['f'] - f))
    elsewhere = {c['id'] for c in kdata['cards'] if c['rest'] and c['id'] != our_id}
    m = np.zeros(shape, np.uint8)
    for k in e['cards']:
        if k['id'] == our_id or (k['state'] != 'still' and k['id'] not in elsewhere):
            continue
        cv2.fillConvexPoly(m, np.int32(np.array(k['corners']) - [box[0], box[1]]), 1)
    return cv2.dilate(m, np.ones((7, 7), np.uint8)).astype(bool)


def hinged(C, R):
    """The card turned about each of its four edges (as when one edge is held and the card is raised or laid down), and
    about the upright through its middle."""
    out = []
    P = world(C[None], R[None], CORNERS)[0]
    for k in range(4):
        a, b = P[k], P[(k + 1) % 4]
        axis = (b - a) / np.linalg.norm(b - a)
        for deg in (-95, -70, -45, -20, 20, 45, 70, 95):
            Q = rodrigues(axis[None] * math.radians(deg))[0]
            out.append(((C - a) @ Q.T + a, Q @ R))
    for deg in (-40, -20, 20, 40):
        Q = rodrigues(np.array([[0, 0, math.radians(deg)]]))[0]
        out.append((C, Q @ R))
    return out


def corners_seen(cam, fr, C, R):
    """Per corner whether the card shows just inside it (a little toward the middle)."""
    px = cam.project(world(C[None], R[None], CORNERS)[0])
    cls, _, _ = fr.at(px + (px.mean(0) - px) * 0.08)
    return cls


def judge(cam, fr, C, R, blob):
    sc, share, cover, edge, _ = [float(v[0]) for v in score_poses(cam, fr, C[None], R[None], blob, None)]
    cc = corners_seen(cam, fr, C, R)
    nc = int(((cc == BACK) | (cc == WHITE)).sum())
    if share >= 0.45 and edge >= 0.2 and nc >= 3 and cover >= 0.5:
        q = 'sedd'
    elif share >= 0.25 and nc >= 2:
        q = 'osäker'
    else:
        q = 'inte'
    return {'score': sc, 'share': share, 'cover': cover, 'edge': edge, 'corners': nc, 'quality': q}


def wide_search(cam, fr, blob, prior, rng, n=12000, keep=8):
    """Poses along the sight lines through the card blob (heights 0-15 cm, every turn), the best few settled."""
    mid, spread = blob.mean(0), blob.std(0) + 4
    h = rng.uniform(0, 0.15, n)
    uv = mid[None] + rng.normal(0, 1, (n, 2)) * spread[None]
    d = (np.column_stack([(uv[:, 0] - cam.cx) / cam.f, (uv[:, 1] - cam.cy) / cam.f, np.ones(n)])) @ cam.R     # sight lines in felt metres
    s_ = (h - cam.pos[2]) / np.where(np.abs(d[:, 2]) < 1e-6, -1e-6, d[:, 2])
    C = cam.pos[None] + s_[:, None] * d
    q = rng.normal(size=(n, 4))
    q /= np.linalg.norm(q, axis=1)[:, None]
    w, x, y, z = q.T
    R = np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                  np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                  np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], 1)
    s = score_poses(cam, fr, C, R, blob, prior)[0]
    out = []
    for j in np.argsort(-s)[:keep]:
        out.append(search(cam, fr, C[j], R[j], blob, prior, rng=rng, iters=16))
    return out


def blob_near(fr, centre, radius, rng, n=260):
    yy, xx = np.mgrid[0:fr.card.shape[0], 0:fr.card.shape[1]]
    local = fr.clean & (np.hypot(xx + fr.off[0] - centre[0], yy + fr.off[1] - centre[1]) < radius)
    ys, xs = np.nonzero(local)
    blob = np.column_stack([xs, ys]).astype(float) + fr.off
    if len(blob) > n:
        blob = blob[rng.choice(len(blob), n, replace=False)]
    return local, blob


def side_seen(fr, local):
    """+1 when the card blob shows the face (white), -1 when it shows the back's pattern, 0 when it is not clear. The
    back has a white border, so white must clearly outweigh the pattern."""
    nb = int((local & (fr.cls == BACK)).sum())
    nw = int((local & (fr.cls == WHITE)).sum())
    if nb + nw < 60:
        return 0
    if nw > 1.5 * nb:
        return 1
    if nb > 1.5 * nw:
        return -1
    return 0


def flat_phase(cam, frames, order, pose, grips_of, rng):
    """The card lying or sliding on the felt, frame after frame in the given order from a known pose, until it no longer
    lies there (the flat fit worse than a free one, or too little of it shows, two frames running)."""
    res = {}
    C, R = pose
    vel = np.zeros(2)
    misses = 0
    for i in order:
        fr = frames[i]
        pc = cam.project(C + np.r_[vel, 0])
        local, blob = blob_near(fr, pc, 70, rng)
        prior = {'C': C + np.r_[vel, 0], 'R': R, 'sc': 0.03, 'sr': 30.0, 'grips': grips_of(i)}
        c1, r1, s1 = flat_search(cam, fr, C + np.r_[vel, 0], R, blob, prior, rng)
        c2, r2, s2 = search(cam, fr, c1, r1, blob, prior, rng=rng)
        j = judge(cam, fr, c1, r1, blob)
        flat_ok = j['share'] >= 0.2 and j['cover'] >= 0.3 and s1 >= s2 - 0.12
        if not flat_ok:
            misses += 1
            if misses >= 2:
                for k in list(res)[-1:]:
                    if res[k].get('miss'):
                        del res[k]
                break
            j['miss'] = True
        else:
            misses = 0
            vel = 0.5 * vel + 0.5 * (c1[:2] - C[:2])
            C, R = c1, r1
        j.update({'C': c1, 'R': r1, 'flat': True, 'total': float(s1)})
        res[i] = j
    return {k: v for k, v in res.items() if not v.get('miss')}


def air_phase(cam, frames, idx, start, end, grips_of, rng, K=12):
    """The card in the air between two known poses (start: the last frame lying before, end: the first frame lying
    after; either may be None). Per frame up to K different poses that fit (from the frame before, turned about an edge,
    from the blob's outline and from a wide search), then the path through them that fits best and moves least (a
    Viterbi pass: the fit of each pose minus the cost of each change, 2.5 cm and 25 degrees a frame cost 1)."""
    cands = []
    prev = [start] if start is not None else []
    for n, i in enumerate(idx):
        fr = frames[i]
        ref = prev[0] if prev else end
        pc = cam.project(ref[0]) if ref is not None else np.array(fr.cls.shape[::-1]) / 2 + fr.off
        local, blob = blob_near(fr, pc, 110, rng)
        side = side_seen(fr, local)
        prior = {'grips': grips_of(i), 'side': side}
        pool = []
        for c0, r0 in prev[:3]:
            pool.append(search(cam, fr, c0, r0, blob, prior, rng=rng))
            for c1, r1 in hinged(c0, r0):
                pool.append((c1, r1, None))
        for q in blob_quads(local, fr.off):
            for c1, r1 in pnp_candidates(cam, q):
                pool.append((c1, r1, None))
        raw = [p for p in pool if p[2] is None]
        if raw:
            Cs = np.array([p[0] for p in raw])
            Rs = np.array([p[1] for p in raw])
            s = score_poses(cam, fr, Cs, Rs, blob, prior)[0]
            for j in np.argsort(-s)[:6]:
                pool.append(search(cam, fr, Cs[j], Rs[j], blob, prior, rng=rng))
        if len(blob) >= 30:
            pool += wide_search(cam, fr, blob, prior, rng, n=10000, keep=6)
        pool = sorted([p for p in pool if p[2] is not None], key=lambda p: -p[2])
        kept = []
        for c1, r1, s1 in pool:
            if all(np.linalg.norm(c1 - k[0]) > 0.01 or rot_angle(r1, k[1]) > 10 for k in kept):
                kept.append((c1, r1, s1))
            if len(kept) >= K:
                break
        if not kept:          # nothing to go on in this frame: keep the poses of the frame before (or the known ends)
            for c0, r0 in (prev or [p for p in (start, end) if p is not None]):
                kept.append((c0, r0, float(score_poses(cam, fr, c0[None], r0[None], blob, prior)[0][0])))
        cands.append((kept, blob, side))
        prev = [(k[0], k[1]) for k in kept]
    # the path
    n = len(idx)
    cost = lambda a, b: (np.linalg.norm(a[0] - b[0]) / 0.025) ** 2 + (rot_angle(a[1], b[1]) / 25.0) ** 2
    W_ = 0.15
    score = [np.array([k[2] for k in cands[t][0]]) for t in range(n)]
    acc = [score[0] - (np.array([W_ * cost(start, k) for k in cands[0][0]]) if start is not None else 0)]
    back = []
    for t in range(1, n):
        A, B = cands[t - 1][0], cands[t][0]
        M = np.array([[W_ * cost(a, b) for a in A] for b in B])        # len(B) x len(A)
        tot = acc[-1][None, :] - M
        j = np.argmax(tot, axis=1)
        back.append(j)
        acc.append(score[t] + tot[np.arange(len(B)), j])
    last = acc[-1] - (np.array([W_ * cost(k, end) for k in cands[-1][0]]) if end is not None else 0)
    path = [int(np.argmax(last))]
    for t in range(n - 2, -1, -1):
        path.append(int(back[t][path[-1]]))
    path = path[::-1]
    res = {}
    for t, i in enumerate(idx):
        kept, blob, side = cands[t]
        c1, r1, s1 = kept[path[t]]
        j = judge(cam, frames[i], c1, r1, blob)
        j.update({'C': c1, 'R': r1, 'flat': False, 'total': float(s1), 'side_colour': side})
        res[i] = j
    return res


def outside_shoe(cam, sko, C, R):
    px = cam.project(world(C[None], R[None], CORNERS)[0])
    return sum(cv2.pointPolygonTest(np.float32(sko), (float(u), float(v)), False) < 0 for u, v in px)


def find_start(cam, scen, frames, rng, grips_of):
    """The first frame where the card lies or slides out of the shoe: a card blob within 150 px of the mouth showing the
    back (every card leaves the shoe face down), fitted with three or four corners outside the shoe, back up, its
    lowest corner within 3 cm of the felt and its middle within 15 cm of the mouth, and seen well."""
    sko = np.array(scen['things']['sko']['outline'], float)
    mouth = np.array(scen['things']['sko']['mouth'], float).mean(0)
    mouth_m = cam.to_felt([mouth])[0]
    for i, fr in enumerate(frames):
        yy, xx = np.mgrid[0:fr.card.shape[0], 0:fr.card.shape[1]]
        local = fr.clean & (np.hypot(xx + fr.off[0] - mouth[0], yy + fr.off[1] - mouth[1]) < 150)
        if local.sum() < 300 or side_seen(fr, local) != -1:
            continue
        ys, xs = np.nonzero(local)
        blob = np.column_stack([xs, ys]).astype(float) + fr.off
        if len(blob) > 260:
            blob = blob[rng.choice(len(blob), 260, replace=False)]
        prior = {'grips': grips_of(i), 'side': -1}
        best = None
        rects = flat_rects(cam, local, fr.off)
        if rects:
            Cs = np.array([c for c, _ in rects])
            Rs = np.array([r for _, r in rects])
            s = score_poses(cam, fr, Cs, Rs, blob, prior)[0]
            for j in np.argsort(-s)[:4]:
                c1, r1, s1 = flat_search(cam, fr, Cs[j], Rs[j], blob, prior, rng)
                if best is None or s1 > best[2]:
                    best = (c1, r1, s1)
        cands = []
        for q in blob_quads(local, fr.off):
            cands += pnp_candidates(cam, q)
        if cands:
            Cs = np.array([c for c, _ in cands])
            Rs = np.array([r for _, r in cands])
            s = score_poses(cam, fr, Cs, Rs, blob, prior)[0]
            for j in np.argsort(-s)[:3]:
                c1, r1, s1 = search(cam, fr, Cs[j], Rs[j], blob, prior, rng=rng)
                if best is None or s1 > best[2] + 0.04:
                    best = (c1, r1, s1)
        if best is None:
            continue
        c1, r1, _ = best
        j = judge(cam, fr, c1, r1, blob)
        low = world(c1[None], r1[None], CORNERS)[0][:, 2].min()
        # (the left's fingers lie on it and its far end is still under the shoe's front: a third of it showing is enough)
        if (j['share'] >= 0.3 and j['cover'] >= 0.6 and j['edge'] >= 0.5 and low < 0.03 and outside_shoe(cam, sko, c1, r1) >= 2
                and r1[2, 2] < -0.5 and np.linalg.norm(c1[:2] - mouth_m) < 0.15):
            return i, (c1, r1)
    return None, None


def smooth_path(poses, weights, sigma=1.2):
    """Positions and turns per frame, the unseen ones filled in between their neighbours, then a light weighted smoothing."""
    n = len(poses)
    C = np.array([p[0] for p in poses])
    Q = np.array([to_quat(p[1]) for p in poses])
    for i in range(1, n):
        if Q[i] @ Q[i - 1] < 0:
            Q[i] = -Q[i]
    w = np.asarray(weights, float)
    seen = np.nonzero(w > 0)[0]
    if len(seen) == 0:
        return C, [from_quat(q) for q in Q]
    for i in range(n):
        if w[i] > 0:
            continue
        a = seen[seen < i]
        b = seen[seen > i]
        if len(a) and len(b):
            a, b = a[-1], b[0]
            s = (i - a) / (b - a)
            C[i] = C[a] + (C[b] - C[a]) * s
            Q[i] = slerp(Q[a], Q[b], s)
        elif len(a):
            C[i], Q[i] = C[a[-1]], Q[a[-1]]
        else:
            C[i], Q[i] = C[b[0]], Q[b[0]]
    for i in range(1, n):
        if Q[i] @ Q[i - 1] < 0:
            Q[i] = -Q[i]
    ww = np.maximum(w, 0.05)
    Cs, Qs = C.copy(), Q.copy()
    k = np.arange(-4, 5)
    g = np.exp(-0.5 * (k / sigma) ** 2)
    for i in range(n):
        idx = np.clip(i + k, 0, n - 1)
        wt = g * ww[idx]
        Cs[i] = (C[idx] * wt[:, None]).sum(0) / wt.sum()
        q = (Q[idx] * wt[:, None]).sum(0)
        Qs[i] = q / np.linalg.norm(q)
    Rs = [from_quat(q) for q in Qs]
    return Cs, Rs


def main_measure(args):
    name, first, last = args[0], int(args[1]), int(args[2])
    again = '--om-hander' in args
    style, seat, cardno = parse_name(name)
    scen = json.load(open(path('data', 'scen.json'), encoding='utf-8'))
    cam = Camera(scen)
    era = next(e for e, a, b in ERAS if a <= first / FPS < b)
    bg = cv2.imread(path(scen['emptyTable'][era]['file']))
    kdata, kcard, rest_corners, rest_f = our_card(scen, first, last, seat)
    print(f'{name}: ruta {first}-{last} ({first / FPS:.3f}-{last / FPS:.3f} s), era {era}, kortet är kort.py:s nr {kcard["id"]} som ligger still från ruta {rest_f}')
    hand_file = path('matt', f'spar-{name}-hander.json')
    if again or not os.path.exists(hand_file):
        hands = measure_hands(first, last)
        json.dump({'about': 'MediaPipe pose and hands per frame for verktyg/spar.py, picture pixels of the table picture', 'first': first, 'last': last, 'frames': hands},
                  open(hand_file, 'w', encoding='utf-8'), separators=(',', ':'))
    hd = json.load(open(hand_file, encoding='utf-8'))
    if hd['first'] > first or hd['last'] < last:
        raise SystemExit(f'{hand_file} covers {hd["first"]}-{hd["last"]}; run again with --om-hander')
    hands = fill_hand_gaps([e for e in hd['frames'] if first <= e['f'] <= last])
    # the box the deal happens in: the shoe, the card's place and the hands, with room
    sko = np.array(scen['things']['sko']['outline'], float)
    xs = [sko[:, 0].min(), sko[:, 0].max(), rest_corners[:, 0].min(), rest_corners[:, 0].max()]
    ys = [sko[:, 1].min(), rest_corners[:, 1].max()]
    for e in hands:
        for s in 'LR':
            if e[s]:
                p = np.array(e[s])
                xs += [p[:, 0].min(), p[:, 0].max()]
                ys += [p[:, 1].min(), p[:, 1].max()]
    # (not above 430: the game's sign "DEALING" and the dealer's body lie there; a card held up stays below)
    box = [int(max(0, min(xs) - 60)), int(max(430, min(ys) - 60)), int(min(1728, max(xs) + 60)), int(min(972, max(ys) + 60))]
    shape = (box[3] - box[1], box[2] - box[0])
    shoe = np.zeros(shape, np.uint8)
    cv2.fillPoly(shoe, [np.int32(sko - box[:2])], 1)
    shoe = cv2.dilate(shoe, np.ones((9, 9), np.uint8)).astype(bool)
    beyond = beyond_felt(scen, box, shape)
    print(f'  rutan i bilden {box}; läser filmen')
    frames = []
    for (f, pic), e in zip(frames_of(first, last), hands):
        assert f == e['f']
        hh = {'L': e['L'], 'R': e['R']}
        frames.append(Frame(pic, bg, box, era, hh, e['pose'], other_cards_mask(kdata, f, kcard['id'], box, shape), shoe, beyond))
    n = len(frames)
    rng = np.random.default_rng(7)
    lifted, lift_name = lift_hands(style, first, last)
    grips = lift_grips(lifted)
    grips_of = lambda i: grips.get(first + i, [])
    print(f'  händerna i rummet ur lyftet: {lift_name or "nej (inget lyft täcker given)"}')
    # the start: the first frame where a whole card shows outside the shoe near its mouth, low over the felt; tracked
    # forward from there to where kort.py has it lying still
    end_i = min(max(rest_f - first, 0), n - 1)
    fwd_start, start_pose = find_start(cam, scen, frames, rng, grips_of)
    # 1. lying on the felt from the shoe on (the left slides it), forward from where it shows outside the shoe
    slide = flat_phase(cam, frames, list(range(fwd_start, end_i + 1)), start_pose, grips_of, rng) if fwd_start is not None else {}
    # 2. lying at the place: backward from where kort.py has it still, and forward from there to the end
    end_pose = pose_from_felt_corners(cam, rest_corners, kcard['rest']['face'] == 'up')
    lo = (max(slide) + 1) if slide else (fwd_start or 0)
    laid = flat_phase(cam, frames, list(range(end_i, lo - 1, -1)), end_pose, grips_of, rng)
    laid.update(flat_phase(cam, frames, list(range(end_i, n)), end_pose, grips_of, rng))
    # 3. in the air between them
    a = max(slide) + 1 if slide else lo
    b = min(laid) - 1 if laid else end_i
    air = {}
    if b >= a:
        start = (slide[a - 1]['C'], slide[a - 1]['R']) if slide else None
        endp = (laid[b + 1]['C'], laid[b + 1]['R']) if laid else None
        air = air_phase(cam, frames, list(range(a, b + 1)), start, endp, grips_of, rng)
    print(f'  ur skon i ruta {first + fwd_start if fwd_start is not None else "-"}; plant från skon till ruta {first + a - 1}, '
          f'i luften {first + a}-{first + b}, plant på platsen från ruta {first + b + 1}')
    chosen = []
    for i in range(n):
        chosen.append(slide.get(i) or air.get(i) or laid.get(i))
    if '--visa' in args:
        for i in range(n):
            r = chosen[i]
            if r:
                P = world(r['C'][None], r['R'][None], CORNERS)[0]
                print(f"  {first + i} {r['quality']:7s} del {r['share']:.2f} täck {r['cover']:.2f} kant {r['edge']:.2f} hörn {r['corners']} "
                      f"{'plant' if r['flat'] else '     '} z {r['C'][2] * 100:5.1f} lut {math.degrees(math.acos(max(-1, min(1, r['R'][2, 2])))):5.0f} "
                      f"färg {r.get('side_colour', '')}")
    out_i = fwd_start
    write(name, style, seat, cardno, first, last, cam, scen, frames, hands, chosen, out_i, end_i, kcard, rest_f, lifted, lift_name)


def lift_hands(style, first, last):
    """Per frame both hands in the room from the lifted deal that covers the frames (data/lyft/, 30 a second, drawn
    straight to 60), in the felt's metres: the wrist and the grip (the middle of the thumb's and the index finger's
    tips). Returns ({frame: {'L': {'w', 'g'}, 'R': ...}}, the lift's file name) or ({}, None)."""
    best = None
    for name in glob.glob(path('data', 'lyft', f'{style}-*.json')):
        d = json.load(open(name, encoding='utf-8'))
        a, b = d.get('film_seconds', [0, 0])
        cover = min(b, last / FPS) - max(a, first / FPS)
        if cover > 0 and (best is None or cover > best[0]):
            best = (cover, d, os.path.basename(name))
    if best is None or best[0] < 0.6 * (last - first) / FPS:
        return {}, None
    d = best[1]
    ts = np.array([fr['t'] for fr in d['frames']])
    felt = lambda p: np.array([p[0], -p[2], p[1]])     # the lift's lens world (x, up, toward the camera) to the felt's metres
    out = {}
    for f in range(first, last + 1):
        t = f / FPS
        if t < ts[0] or t > ts[-1]:
            continue
        j = int(np.clip(np.searchsorted(ts, t) - 1, 0, len(ts) - 2))
        s = (t - ts[j]) / max(ts[j + 1] - ts[j], 1e-6)
        row = {}
        for side in 'LR':
            A, B = d['frames'][j][side], d['frames'][j + 1][side]
            item = {}
            if A.get('w') and B.get('w'):
                item['w'] = felt(np.array(A['w']) * (1 - s) + np.array(B['w']) * s)
            if A.get('p') and B.get('p'):
                g = [(np.array(A['p'][k]) * (1 - s) + np.array(B['p'][k]) * s) for k in (4, 8)]
                item['g'] = felt((g[0] + g[1]) / 2)
            row[side] = item
        out[f] = row
    return out, best[2]


def lift_grips(lifted):
    return {f: [v['g'] for v in row.values() if 'g' in v] for f, row in lifted.items()}


# ---- what it means -------------------------------------------------------------------------------------------------

def contacts(cam, fr, hands, C, R, side_seen):
    """Which fingertips touch the card, and where: over (the camera's side of the card), under, or at an edge."""
    out = []
    corners_px = cam.project(world(C[None], R[None], CORNERS)[0])
    poly = np.float32(corners_px)
    n = R[:, 2]
    for hand in ('L', 'R'):
        pts = hands.get(hand)
        if pts is None:
            continue
        for finger, k in FINGER_TIPS.items():
            uv = np.array(pts[k][:2], float)
            d = cv2.pointPolygonTest(poly, (float(uv[0]), float(uv[1])), True)
            if d < -CONTACT_PX:
                continue
            P = cam.ray_on_plane(uv, C, n)
            local = None
            if P is not None:
                rel = P - C
                local = np.array([rel @ R[:, 0], rel @ R[:, 1]])
            cls, _, _ = fr.at(uv[None])
            c = int(cls[0])
            if d > 4:   # well inside the outline: the card or the skin shows at the tip
                where = 'under' if c in (BACK, WHITE) else 'ovan'
            else:
                where = 'kant'
            touched = None
            if where == 'ovan':
                touched = side_seen
            elif where == 'under':
                touched = {'rygg': 'framsida', 'framsida': 'rygg'}.get(side_seen)
            item = {'hand': hand, 'finger': finger, 'var': where, 'sida': touched}
            if local is not None:
                lx, ly = local
                item['på_kortet_mm'] = [round(lx * 1000, 1), round(ly * 1000, 1)]
                item['kant'] = edge_name(C, R, lx, ly)
            out.append(item)
    return out


def edge_name(C, R, lx, ly):
    """The edge or corner of the card nearest to a point on it (card's own metres), named from the dealer's body: the edge
    toward the dealer, toward the players, toward his left (the shoe) or his right; up and down when the card stands."""
    dx, dy = W / 2 - abs(lx), L / 2 - abs(ly)
    names = []
    for axis, sgn, near in ((0, np.sign(lx) or 1, dx), (1, np.sign(ly) or 1, dy)):
        if near > 0.012:
            continue
        out = R[:, axis] * sgn            # the outward direction of that edge in felt metres
        kind = 'långkant' if axis == 0 else 'kortkant'
        if abs(out[2]) > 0.7:
            way = 'övre' if out[2] > 0 else 'nedre'
        elif abs(out[1]) >= abs(out[0]):
            way = 'mot dealern' if out[1] > 0 else 'mot spelarna'
        else:
            way = 'mot dealerns vänster' if out[0] > 0 else 'mot dealerns höger'
        names.append(f'{kind} {way}')
    if not names:
        return 'mitt på'
    return ' / '.join(names) if len(names) == 1 else 'hörnet ' + ' och '.join(names)


def bend_mm(cam, fr, C, R):
    """The largest gap (mm) between the card blob's outline and a visible straight edge of the fitted card, with its sign
    (+ bulging out of the outline). Only edges with felt outside them and no hand near count."""
    P = world(C[None], R[None], CORNERS)[0]
    px = cam.project(P)
    mm_per_px = W * 1000 / max(np.linalg.norm(px[1] - px[0]), 1)
    best = None
    for k in range(4):
        a, b = px[k], px[(k + 1) % 4]
        L_ = np.linalg.norm(b - a)
        if L_ < 20:
            continue
        t = (b - a) / L_
        nrm = np.array([t[1], -t[0]])
        if nrm @ (px.mean(0) - a) > 0:
            nrm = -nrm
        gaps = []
        for s in np.linspace(0.2, 0.8, 7):
            p = a + (b - a) * s
            prof = p[None] + nrm[None] * np.arange(-8, 9)[:, None]
            cls, _, ok = fr.at(prof)
            if (cls == HAND).any() or (cls == SLEEVE).any() or (cls == UNKNOWN).any() or not ok.all():
                gaps = None
                break
            card = (cls == BACK) | (cls == WHITE)
            if card[-1] or not card[0]:
                gaps = None
                break
            j = int(np.argmin(card)) - 8      # first non-card step outward from 8 px inside
            gaps.append(j)
        if gaps is None or len(gaps) < 7:
            continue
        g = np.array(gaps, float)
        g = g - np.linspace(g[0], g[-1], len(g))     # take away a straight shift or tilt of the edge
        dev = g[np.argmax(np.abs(g))]
        if best is None or abs(dev) > abs(best):
            best = dev
    return None if best is None else round(float(best) * mm_per_px, 1)


def write(name, style, seat, cardno, first, last, cam, scen, frames, hands, chosen, out_i, end_i, kcard, rest_f, lifted, lift_name):
    n = len(frames)
    weights = []
    for i in range(n):
        r = chosen[i]
        if r is None or (out_i is not None and i < out_i):
            weights.append(0)
        elif r['flat']:
            weights.append(1.0)
            r['quality'] = 'sedd' if r['share'] >= 0.45 else 'osäker'
        else:
            # in the air the pose is the joint path's: partly hidden cards count when a good part of them shows
            if r['quality'] == 'inte' and r['share'] >= 0.4 and r['cover'] >= 0.4:
                r['quality'] = 'osäker'
            weights.append({'sedd': 1.0, 'osäker': 0.6, 'inte': 0.0}[r['quality']])
    start = out_i if out_i is not None else 0
    Cs = np.full((n, 3), np.nan)
    Rs = [None] * n
    for i in range(start, n):
        r = chosen[i] or chosen[end_i]
        Cs[i], Rs[i] = r['C'], r['R']
    # the stretches in the air are smoothed by themselves, held at the poses lying on either side; lying stays exact
    i = start
    while i < n:
        if chosen[i] and chosen[i]['flat']:
            i += 1
            continue
        a = i
        while i < n and not (chosen[i] and chosen[i]['flat']):
            i += 1
        b = i - 1
        lo, hi = max(a - 1, start), min(b + 1, n - 1)
        poses = [(Cs[k], Rs[k]) for k in range(lo, hi + 1)]
        ws = [1.0 if (k < a or k > b) else weights[k] for k in range(lo, hi + 1)]
        c2, r2 = smooth_path(poses, ws)
        for k in range(a, b + 1):
            Cs[k], Rs[k] = c2[k - lo], r2[k - lo]
    # no corner under the felt
    for i in range(start, n):
        P = world(Cs[i][None], Rs[i][None], CORNERS)[0]
        if P[:, 2].min() < 0:
            Cs[i] = Cs[i] + [0, 0, -P[:, 2].min()]
    rows = []
    for i in range(n):
        f = first + i
        e = hands[i]
        row = {'f': f, 't': round(f / FPS, 3)}
        r = chosen[i]
        fr = frames[i]
        if i and np.abs(fr.small - frames[i - 1].small).mean() < 0.6:
            row['upprepad'] = True      # the screen recording shows the same picture as the frame before
        if i < start:
            row['kort'] = {'status': 'i skon'}
        else:
            C, R = Cs[i], Rs[i]
            P = world(C[None], R[None], CORNERS)[0]
            px = cam.project(P)
            facing = float(R[:, 2] @ (cam.pos - C))
            side = 'framsida' if facing > 0 else 'rygg'
            cls, _, ok = fr.at(px + (px.mean(0) - px) * 0.06)
            vis = []
            for k in range(4):
                c = int(cls[k])
                vis.append('syns' if c in (BACK, WHITE) else 'skymd av handen' if c == HAND else 'skymd av ärmen' if c == SLEEVE else 'oklart')
            q = 'inskjuten' if weights[i] == 0 else r['quality']
            flat = bool(r and r['flat'] and weights[i] > 0)
            tilt = math.degrees(math.acos(max(-1, min(1, R[2, 2]))))      # the face's normal from straight up
            ey = R[:, 1]
            card = {'status': 'ligger plant' if flat else 'i luften' if P[:, 2].min() > 0.004 else 'nära filten',
                    'säkerhet': q, 'synligt': round(r['share'], 2) if r else 0.0,
                    'hörn_px': np.round(px, 1).tolist(), 'hörn': vis,
                    'mitt_m': np.round(C, 4).tolist(), 'långsida': np.round(ey, 3).tolist(), 'normal': np.round(R[:, 2], 3).tolist(),
                    'höjd_cm': round(float(C[2]) * 100, 1), 'lägsta_hörn_cm': round(float(P[:, 2].min()) * 100, 1), 'högsta_hörn_cm': round(float(P[:, 2].max()) * 100, 1),
                    'lutning_grader': round(tilt, 1), 'mot_kameran': side}
            if q == 'sedd':
                b = bend_mm(cam, fr, C, R)
                if b is not None:
                    card['böj_mm'] = b
            row['kort'] = card
            row['kontakt'] = contacts(cam, fr, {'L': e['L'], 'R': e['R']}, C, R, side)
            held = sorted({c['hand'] for c in row['kontakt']})
            row['håller'] = {('L',): 'vänster', ('R',): 'höger', ('L', 'R'): 'båda'}.get(tuple(held))
        for s in 'LR':
            row[s] = None if e[s] is None else [round(v, 1) for p in e[s] for v in p[:2]]
            if e.get(s + 'filled'):
                row[s + '_inskjuten'] = True
        lf = lifted.get(f, {})
        for s in 'LR':
            w = lf.get(s, {}).get('w')
            if w is not None:
                row[s + '_handled_m'] = np.round(w, 3).tolist()
        rows.append(row)
    events = find_events(cam, scen, rows, first, out_i, start, Cs, Rs, name)
    q = [r['kort'].get('säkerhet') for r in rows if 'säkerhet' in r['kort']]
    doc = {'about': 'En giv följd ruta för ruta i filmens 60 rutor i sekunden av verktyg/spar.py: kortet (också i handen och i luften), båda händernas 21 punkter, '
                    'fingrarna mot kortet och givens händelser. f är filmens ruta (round(sekund * 60)), t sekunden. Bildpunkter är bordsbildens (data/kalla.json, crop). '
                    'Meter som i data/scen.json: x åt bildens höger (dealerns vänster), y bort från kameran (mot dealern), z upp från filten. kort.normal pekar ut ur '
                    'framsidan (sidan med valören); lutning_grader är normalens vinkel från rakt upp (0 framsidan upp plant, 180 ryggen upp plant, 90 på högkant). '
                    'långsida är kortets långsida som enhetsvektor. hörn_px är kortets fyra hörn i bilden i kortets egen ordning, hörn säger om vart och ett syns. '
                    'säkerhet: sedd (minst 45 % av kortet syns och konturen stämmer), osäker (20-45 %), inskjuten (för lite syns: läget är draget mellan rutorna '
                    'före och efter). böj_mm är största avståndet mellan en synlig kant och en rak kant i rutor där kortet är sett (+ buktar ut); upplösningen är cirka '
                    '1,5 mm per bildpunkt. L och R är dealerns egen vänster- och högerhand, 21 punkter (x, y i bildpunkter efter varandra, MediaPipes ordning: 0 '
                    'handleden, 4 tummens topp, 8 pekfingrets, 12 långfingrets, 16 ringfingrets, 20 lillfingrets); *_inskjuten när en lucka på högst fyra rutor är '
                    'dragen rakt. kontakt: fingertoppar inom 6 bildpunkter från kortets kontur, var = ovan (fingret syns över kortet: på kamerans sida), under '
                    '(kortet skymmer fingret) eller kant; sida = vilken sida av kortet fingret rör; kant = närmaste kant eller hörn räknat från dealerns kropp. '
                    'L_handled_m och R_handled_m är handleden i rummet ur lyftet (data/lyft/, fältet lyft; 30 i sekunden, dragen rakt till 60; djupet ur SAM 3D '
                    'Body eller armens längd, några cm osäkert). upprepad: rutan visar samma bild som rutan före (filmen är en skärminspelning i 60 '
                    'rutor i sekunden av en sändning med ungefär 25 bilder i sekunden, så varannan till var tredje ruta upprepas). Plats 1 är närmast skon, '
                    'vid dealerns vänster (bildens höger), och platserna går medurs sett uppifrån till plats 7.',
           'lyft': lift_name,
           'namn': name, 'stil': style, 'docka': style, 'plats': seat, 'kort': cardno,
           'rutor': [first, last], 'sekunder': [round(first / FPS, 3), round(last / FPS, 3)], 'fps': FPS,
           'kortet_mm': [W * 1000, L * 1000], 'kort_py_id': kcard['id'], 'ligger_still_ruta': rest_f,
           'antal': {'rutor': len(rows), 'egna_bilder': sum(1 for r in rows if not r.get('upprepad')),
                     'i_skon': sum(1 for r in rows if r['kort'].get('status') == 'i skon'),
                     'sedd': q.count('sedd'), 'osäker': q.count('osäker'), 'inskjuten': q.count('inskjuten'),
                     'vänster_hand_mätt': sum(1 for r in rows if r['L'] and not r.get('L_inskjuten')),
                     'höger_hand_mätt': sum(1 for r in rows if r['R'] and not r.get('R_inskjuten'))},
           'händelser': events, 'rutor_per_ruta': rows}
    os.makedirs(path('data', 'spar'), exist_ok=True)
    out = path('data', 'spar', f'{name}.json')
    with open(out, 'w', encoding='utf-8') as fh:
        head = {k: v for k, v in doc.items() if k != 'rutor_per_ruta'}
        txt = json.dumps(head, ensure_ascii=False, indent=1)[:-2]
        fh.write(txt + ',\n "rutor_per_ruta": [\n')
        fh.write(',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows))
        fh.write('\n ]\n}\n')
    print(out, doc['antal'])
    for k, v in events.items():
        print(f'  {k}: {v}')


def find_events(cam, scen, rows, first, out_i, start, Cs, Rs, name):
    n = len(rows)
    ev = {}
    t = lambda i: {'ruta': first + i, 'sekund': round((first + i) / FPS, 3)}
    sko = np.float32(scen['things']['sko']['outline'])
    plate = np.float32(scen['things']['sko']['front_plate'])
    # the left at the shoe: the left's index or middle fingertip on the shoe's front (grown 12 px)
    def at_shoe(i):
        L_ = rows[i]['L']
        if not L_:
            return False
        p = np.array(L_).reshape(21, 2)
        return any(cv2.pointPolygonTest(plate, (float(p[k][0]), float(p[k][1])), True) > -12 for k in (4, 8, 12))
    shoe_frames = [i for i in range(n) if at_shoe(i)]
    if shoe_frames:
        ev['vänstern_når_skon'] = t(shoe_frames[0])
    if out_i is not None:
        ev['kortet_ur_mynningen'] = t(out_i)
    # flat on the felt before the handover, near the shoe
    flat = [i for i in range(start, n) if rows[i]['kort'].get('status') == 'ligger plant']
    holds = {i: rows[i].get('håller') for i in range(n)}
    r_touch = [i for i in range(n) if holds.get(i) in ('höger', 'båda')]
    l_touch = [i for i in range(n) if holds.get(i) in ('vänster', 'båda')]
    hand_start = r_touch[0] if r_touch else None
    if hand_start is not None:
        ev['handbytet_börjar'] = {**t(hand_start), 'vad': 'högerns första fingertopp vid kortet'}
        after = [i for i in l_touch if i >= hand_start]
        # the left lets go: the last frame of the first unbroken run of left contact from the handover on
        if after:
            j = after[0]
            while j + 1 in l_touch:
                j += 1
            ev['handbytet_slutar'] = {**t(j + 1), 'vad': 'vänsterns sista fingertopp lämnar kortet'}
    pre = [i for i in flat if hand_start is None or i < hand_start]
    if pre:
        runs = np.split(np.array(pre), np.nonzero(np.diff(pre) > 1)[0] + 1)
        ev['kortet_plant_framför_skon'] = [{'från': t(int(r[0])), 'till': t(int(r[-1])), 'rutor': len(r),
                                             'väg_cm': round(float(np.linalg.norm(Cs[r[-1]][:2] - Cs[r[0]][:2])) * 100, 1)} for r in runs if len(r) >= 2]
    # the card in the air: when it leaves the felt, how high and how steep it goes
    air = [i for i in range(start, n) if rows[i]['kort'].get('status') != 'ligger plant']
    tilt = np.array([rows[i]['kort'].get('lutning_grader', np.nan) for i in range(n)])
    if air:
        a, b = air[0], air[-1]
        hi = max(range(a, b + 1), key=lambda i: rows[i]['kort']['högsta_hörn_cm'])
        seen = [rows[i]['kort']['säkerhet'] for i in range(a, b + 1)]
        ev['kortet_i_luften'] = {'från': t(a), 'till': t(b), 'rutor': b - a + 1, 'högsta_hörn_cm': rows[hi]['kort']['högsta_hörn_cm'], 'högst_i': t(hi),
                                 'högsta_mitt_cm': max(rows[i]['kort']['höjd_cm'] for i in range(a, b + 1)),
                                 'sedda_rutor': seen.count('sedd'), 'osäkra_rutor': seen.count('osäker'), 'inskjutna_rutor': seen.count('inskjuten')}
        # standing: the face's normal within 30 degrees of level, back to the camera before the turn
        up = [i for i in range(a, b + 1) if 60 <= tilt[i] <= 120 and rows[i]['kort']['mot_kameran'] == 'rygg']
        if up:
            ev['kortet_på_högkant_ryggen_mot_kameran'] = {'från': t(up[0]), 'till': t(up[-1]), 'rutor': len(up),
                                                          'brantast_grader': round(float(min(tilt[i] for i in up)), 0)}
    # the turn: the face's normal goes from down (tilt > 120: the back up or toward the camera) to up (tilt < 60)
    downs = [i for i in range(start, n) if tilt[i] > 120]
    ups = [i for i in range(start, n) if tilt[i] < 60]
    a = None
    for i in downs:
        if any(u > i for u in ups):
            a = i
    if a is not None:
        b = [u for u in ups if u > a][0]
        a0 = max([i for i in range(start, a + 1) if tilt[i] > 150] or [a])     # the last frame lying back up before it
        b0 = min([i for i in range(b, n) if tilt[i] < 15] or [b])             # the first frame face up after it
        mid = a + int(np.argmin(np.abs(tilt[a:b + 1] - 90)))
        Rrel = Rs[b0] @ Rs[a0].T
        rv = cv2.Rodrigues(Rrel)[0].ravel()
        ang = float(np.linalg.norm(rv))
        axis = rv / max(ang, 1e-9)
        la, lb = abs(axis @ Rs[a0][:, 0]), abs(axis @ Rs[a0][:, 1])
        about = 'kortets långsida' if lb > la else 'kortets kortsida'
        seen = [rows[i]['kort']['säkerhet'] for i in range(a, b + 1)]
        ev['vändningen'] = {'ryggen_upp_sist': t(a0), 'förbi_120_grader': t(a), 'under_60_grader': t(b), 'framsidan_upp': t(b0),
                            'rutor_120_till_60': b - a, 'på_högkant': t(mid),
                            'höjd_mitt_på_högkant_cm': round(float(Cs[mid][2]) * 100, 1),
                            'vridning_grader': round(math.degrees(ang), 0), 'axel_m': np.round(axis, 2).tolist(), 'axeln_längs': about,
                            'sedda_rutor': seen.count('sedd'), 'osäkra_rutor': seen.count('osäker'), 'inskjutna_rutor': seen.count('inskjuten'),
                            'vem_håller': sorted({rows[i].get('håller') or '-' for i in range(a, b + 1)})}
    # at the place: the card's middle within 3 cm of where it ends; lying down; pushed while the right touches it
    end = Cs[n - 1]
    at_place = [i for i in range(start, n) if np.linalg.norm(Cs[i][:2] - end[:2]) < 0.03]
    if at_place:
        a = at_place[0]
        ev['kortet_når_platsen'] = t(a)
        lifted_ = [i for i in air if rows[i]['kort'].get('status') == 'i luften']
        after_air = (lifted_[-1] + 1) if lifted_ else a
        lay = [i for i in range(after_air, n) if rows[i]['kort'].get('status') == 'ligger plant' and rows[i]['kort'].get('säkerhet') == 'sedd']
        if lay:
            down = lay[0]
            ev['kortet_ligger_på_platsen'] = t(down)
            touched = [i for i in range(down, n) if rows[i].get('håller') in ('höger', 'båda') and rows[i]['kort'].get('status') == 'ligger plant']
            if touched:
                last = touched[-1]
                ev['skjuts_på_filten'] = {'från': t(down), 'till': t(last), 'rutor': last - down,
                                          'cm': round(float(np.linalg.norm(Cs[last][:2] - Cs[down][:2])) * 100, 1),
                                          'vriden_grader': round(rot_angle(Rs[down], Rs[last]), 1)}
    if r_touch:
        j = r_touch[-1]
        ev['högern_släpper'] = t(min(j + 1, n - 1))
    # the left hand after the handover: its wrist in the room from the lift (height over the felt, speed), and when it is
    # at the shoe again
    if 'handbytet_slutar' in ev:
        a = ev['handbytet_slutar']['ruta'] - first
        ws = [(i, np.array(rows[i]['L_handled_m'])) for i in range(a, n) if rows[i].get('L_handled_m')]
        back_at = next((i for i in range(a, n) if at_shoe(i)), None)
        item = {'tillbaka_vid_skon': t(back_at) if back_at is not None else None}
        if len(ws) > 3:
            hs = [w[2] for _, w in ws]
            sp = [float(np.linalg.norm(w2 - w1) * FPS) for (_, w1), (_, w2) in zip(ws[:-1], ws[1:])]
            stop = back_at if back_at is not None else ws[-1][0]
            on_way = [w[2] for i, w in ws if i <= stop]
            item.update({'handledens_höjd_på_vägen_cm': [round(min(on_way) * 100, 1), round(max(on_way) * 100, 1)] if on_way else None,
                         'handledens_största_fart_m_s': round(max(sp), 2), 'väg_till_skon_s': round((stop - a) / FPS, 3)})
            still = next((ws[k][0] for k in range(len(sp) - 5) if all(s < 0.08 for s in sp[k:k + 5])), None)
            item['stilla'] = t(still) if still is not None else None
        ev['vänstern_efter_bytet'] = item
    return ev


# ---- drawing ---------------------------------------------------------------------------------------------------------

def main_draw(args):
    name = args[0]
    doc = json.load(open(path('data', 'spar', f'{name}.json'), encoding='utf-8'))
    rows = doc['rutor_per_ruta']
    first, last = doc['rutor']
    out_dir = path('rutor', 'spar', name)
    os.makedirs(out_dir, exist_ok=True)
    zoom = 3
    win = (300, 200)          # the box round the hands, in the table picture's pixels, before the zoom
    # the box follows the hand that has the card (both in the handover) and the card where it is seen, smoothed
    centres = []
    for r in rows:
        pts = []
        card = r['kort']
        if card.get('hörn_px') and card.get('säkerhet') in ('sedd', 'osäker'):
            pts.append(np.mean(card['hörn_px'], 0))
        holder = {'vänster': 'L', 'höger': 'R', 'båda': 'LR'}.get(r.get('håller') or '', 'LR')
        for s in holder:
            if r[s]:
                pts.append(np.array(r[s]).reshape(21, 2).mean(0))
        centres.append(np.mean(pts, 0) if pts else None)
    last_c = next(c for c in centres if c is not None)
    for i, c in enumerate(centres):
        if c is None:
            centres[i] = last_c
        last_c = centres[i]
    cen = np.array(centres)
    k = np.exp(-0.5 * (np.arange(-12, 13) / 5.0) ** 2)
    cen = np.column_stack([np.convolve(np.pad(cen[:, j], 12, mode='edge'), k / k.sum(), 'valid') for j in range(2)])
    ev = doc['händelser']
    labels = {}
    for key, v in ev.items():
        if isinstance(v, dict) and 'ruta' in v:
            labels.setdefault(v['ruta'], []).append(key.replace('_', ' '))
        elif isinstance(v, dict):
            for kk, vv in v.items():
                if isinstance(vv, dict) and 'ruta' in vv:
                    labels.setdefault(vv['ruta'], []).append(f'{key.replace("_", " ")}: {kk}')
    tiles = {}
    for (f, pic), r, c in zip(frames_of(first, last), rows, cen):
        tiles[f] = draw_frame(pic, r, c, win, zoom, labels.get(f, []))
    # the slow film: every frame shown 8 times as long (7.5 frames a second)
    import subprocess
    h, w = next(iter(tiles.values())).shape[:2]
    film = os.path.join(out_dir, 'hela-given-langsamt.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '7.5', '-i', '-',
                          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-r', '30', film], stdin=subprocess.PIPE)
    for f in sorted(tiles):
        p.stdin.write(tiles[f].tobytes())
    p.stdin.close()
    p.wait()
    print(film)
    # the sheets
    def span(a, b):
        return [f for f in range(max(first, a), min(last, b) + 1)]
    g = lambda key, sub=None: (ev.get(key) or {}).get(sub, {}).get('ruta') if sub else (ev.get(key) or {}).get('ruta')
    sheets = []
    a = g('vänstern_når_skon') or first
    b = g('kortet_ur_mynningen') or a + 20
    sheets.append(('1-ur-skon.png', span(a - 4, b + 14)))
    a, b = g('handbytet_börjar'), g('handbytet_slutar')
    if a and b:
        sheets.append(('2-handbytet.png', span(a - 6, b + 6)))
    if ev.get('vändningen'):
        a, b = g('vändningen', 'ryggen_upp_sist'), g('vändningen', 'framsidan_upp')
        sheets.append(('3-vandningen.png', span(a - 2, b + 2)))
    a = g('kortet_når_platsen')
    b = g('högern_släpper')
    if a and b:
        sheets.append(('4-nedlaggningen.png', span(a - 6, b + 6)))
    for fname, fs in sheets:
        if not fs:
            continue
        step = 1 if len(fs) <= 40 else 2
        fs = fs[::step]
        cols = 5
        imgs = [cv2.resize(tiles[f], None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA) for f in fs]
        th, tw = imgs[0].shape[:2]
        rows_n = (len(imgs) + cols - 1) // cols
        sheet = np.zeros((rows_n * th, cols * tw, 3), np.uint8)
        for j, im in enumerate(imgs):
            sheet[(j // cols) * th:(j // cols + 1) * th, (j % cols) * tw:(j % cols + 1) * tw] = im
        cv2.imwrite(os.path.join(out_dir, fname), sheet, [cv2.IMWRITE_PNG_COMPRESSION, 6])
        print(os.path.join(out_dir, fname), f'{len(fs)} rutor{" (varannan)" if step == 2 else ""}')


def draw_frame(pic, r, centre, win, zoom, labels):
    ww, wh = win
    x0 = int(round(min(max(centre[0] - ww / 2, 0), pic.shape[1] - ww)))
    y0 = int(round(min(max(centre[1] - wh / 2, 0), pic.shape[0] - wh)))
    img = cv2.resize(pic[y0:y0 + wh, x0:x0 + ww], None, fx=zoom, fy=zoom, interpolation=cv2.INTER_CUBIC)
    P = lambda q: (int(round((q[0] - x0) * zoom * 4)), int(round((q[1] - y0) * zoom * 4)))
    card = r['kort']
    if card.get('hörn_px'):
        q = card['hörn_px']
        col = {'sedd': (0, 255, 0), 'osäker': (0, 220, 255), 'inskjuten': (160, 160, 160)}[card['säkerhet']]
        pts = np.array([P(p) for p in q], np.int32)
        cv2.polylines(img, [pts], True, col, 2, cv2.LINE_AA, shift=2)
        # the long side's first edge (corner 0 -> 1 is a short side; mark corner 0)
        for k, p in enumerate(q):
            shown = card['hörn'][k] == 'syns'
            cv2.circle(img, P(p), 5 * 4, col, -1 if shown else 2, cv2.LINE_AA, shift=2)
    for side, colour in (('L', (255, 160, 0)), ('R', (0, 140, 255))):
        if not r[side]:
            continue
        p = np.array(r[side]).reshape(21, 2)
        for chain in FINGERS:
            for a, b in zip(chain, chain[1:]):
                cv2.line(img, P(p[a]), P(p[b]), colour, 1, cv2.LINE_AA, shift=2)
        for k in range(21):
            cv2.circle(img, P(p[k]), 2 * 4, colour, -1, cv2.LINE_AA, shift=2)
    for c in r.get('kontakt', []):
        p = np.array(r[c['hand']]).reshape(21, 2)[FINGER_TIPS[c['finger']]]
        cv2.circle(img, P(p), 7 * 4, (255, 0, 255), 2, cv2.LINE_AA, shift=2)
    H, Wd = img.shape[:2]
    cv2.rectangle(img, (0, H - 58), (Wd, H), (0, 0, 0), -1)
    line1 = f"ruta {r['f']}  {r['t']:.3f} s"
    if card.get('hörn_px'):
        line1 += f"   kortet {card['säkerhet']}, {card['mot_kameran']} mot kameran, lutning {card['lutning_grader']:.0f}°, höjd {card['höjd_cm']:.1f} cm"
    else:
        line1 += '   kortet i skon'
    line2 = f"håller: {r.get('håller') or '-'}"
    if r.get('kontakt'):
        line2 += '  (' + ', '.join(f"{c['hand']} {c['finger']} {c['var']}" for c in r['kontakt']) + ')'
    put(img, line1, (8, H - 36))
    put(img, line2, (8, H - 10))
    for k, lab in enumerate(labels):
        put(img, lab, (8, 26 + 26 * k), (0, 255, 255))
    return img


def put(img, text, org, colour=(255, 255, 255)):
    # cv2's fonts have no å, ä, ö: write them as a, a, o with a mark is ugly; draw through a plain replacement
    t = text.replace('å', 'a').replace('ä', 'a').replace('ö', 'o').replace('Å', 'A').replace('Ä', 'A').replace('Ö', 'O').replace('°', ' gr')
    cv2.putText(img, t, org, cv2.FONT_HERSHEY_SIMPLEX, 0.62, (0, 0, 0), 4, cv2.LINE_AA)
    cv2.putText(img, t, org, cv2.FONT_HERSHEY_SIMPLEX, 0.62, colour, 1, cv2.LINE_AA)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'mat':
        main_measure(a[1:])
    elif a and a[0] == 'rita':
        main_draw(a[1:])
    else:
        print(__doc__ or open(__file__, encoding='utf-8').read().split('import')[0])
