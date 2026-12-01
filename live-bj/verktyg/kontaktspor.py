"""Mät kortens synliga konturer, färg och fingertoppar i livebilden. Endast tal sparas.

python live-bj/verktyg/kontaktspor.py <live-bj/matt> <video/kalla.mp4> <ut.json>
Tidsfönster och detektor-ID:n nedan väljer observerade händelser för jämförelsen.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

from scen import picture

DATA = Path(__file__).resolve().parents[1] / "data"
TIPPAR = (4, 8, 12, 16, 20)
SEKUNDER = {
    "VAND-EGET": ("danilo", "0127.25", 160.100, 163.417, 1),
    "KORT-IN": ("danilo", "0215.75", 216.983, 222.917, 3),
    "KORT-IN-230": ("danilo", "0215.75", 230.317, 238.483, 3),
    "KORT-IN-FRASSE": ("frasse", "0548.75", 557.750, 563.117, 9),
    "KORT-IN-FRASSE-928": ("frasse", "0900.75", 927.717, 934.383, 12),
}
FARGTIDER = {
    "VAND-EGET": (160.117, 160.750, 161.050, 161.083, 161.217, 161.450, 161.717, 161.783, 161.817, 161.850, 162.183, 162.383, 163.250, 163.283, 163.417),
    "KORT-IN": (217.017, 217.317, 218.217, 219.150, 219.883, 220.283, 220.650, 220.683, 220.717, 220.750, 221.450, 221.550, 221.883, 222.783, 222.850, 222.917),
    "KORT-IN-230": (230.317, 230.817, 231.883, 233.517, 234.717, 235.617, 235.850, 236.317, 237.817, 238.483),
    "KORT-IN-FRASSE": (557.750, 557.817, 559.817, 561.017, 561.417, 562.250, 562.617, 563.017),
    "KORT-IN-FRASSE-928": (927.717, 931.717, 932.183, 932.217, 932.717),
}


def las(path):
    return json.loads(path.read_bytes())


def tips(ruta):
    return {sida: [[round(x, 1), round(y, 1)] for x, y, _ in [h["image"][i] for i in TIPPAR]]
            for sida, kod in (("H", "R"), ("V", "L")) if (h := ruta["hands"].get(kod))}


def avstand(kontur, fingrar):
    """Positivt = utanför; negativt = innanför konturen i bilden, oavsett verkligt djup."""
    q = np.float32(kontur)
    return [round(-cv2.pointPolygonTest(q, tuple(np.float32(p)), True), 1) for p in fingrar]


def farg(hsv, horn):
    q = np.int32(np.rint(horn))
    x, y, w, h = cv2.boundingRect(q)
    if x < 0 or y < 0 or x + w > hsv.shape[1] or y + h > hsv.shape[0]:
        return None
    mask = np.zeros((h, w), np.uint8)
    cv2.fillConvexPoly(mask, q - [x, y], 1)
    hue, sat, value = hsv[y:y + h, x:x + w][mask.astype(bool)].T
    # Samma HSV-gränser som kort.py; råa bildfärger, inga handpixlar bortmaskade.
    vit = (sat <= 69) & (value >= 141)
    rod = (hue >= 166) & (hue <= 178) & (sat >= 60) & (value >= 121)
    bla = (hue >= 95) & (hue <= 135) & (sat >= 41) & (value >= 71)
    return {"ytaPx": int(mask.sum()), "vitPct": round(float(vit.mean()) * 100, 1),
            "rodPct": round(float(rod.mean()) * 100, 1), "blaPct": round(float(bla.mean()) * 100, 1)}


def kort(c):
    return {"id": c["id"], "mittPx": c["mid"], "hornPx": c["corners"], "mFilt": c["m"],
            "sida": "framsida" if c["face"] == "up" else "rygg"}


def bildrutor(namn, source, pose, crop, video, lada):
    _, _, fran, till, steg = SEKUNDER[namn]
    tid = set(FARGTIDER[namn])
    rutor = [r for r in source["frames"] if fran <= r["t"] <= till]
    valda = {min(rutor, key=lambda r: abs(r["t"] - t))["f"] for t in tid}
    out = []
    for i, r in enumerate(rutor):
        bild = r["f"] in valda
        if not bild and i % steg and i != len(rutor) - 1:
            continue
        hsv = None
        if bild:
            video.set(cv2.CAP_PROP_POS_FRAMES, r["f"])
            ok, full = video.read()
            if not ok:
                raise ValueError(f"Källans ruta {r['f']} saknas")
            pic, _ = picture(full, crop)
            hsv = cv2.cvtColor(pic, cv2.COLOR_BGR2HSV)
        hand = tips(pose[r["f"]])
        row = {"f": r["f"], "t": r["t"], "handPx": hand, "kort": []}
        if namn != "VAND-EGET" and hand.get("H"):
            row["tippTillLadaPx"] = min(avstand(lada, hand["H"]))
        for c in r["cards"]:
            if namn == "VAND-EGET" and not(c["id"] in (10, 14, 16) and c["mid"][1] < 680):
                continue
            k = kort(c)
            if namn == "VAND-EGET":
                k["tippavstandPx"] = {s: avstand(c["corners"], p) for s, p in hand.items()}
            if bild:
                k["farg"] = farg(hsv, c["corners"])
            row["kort"].append(k)
        losse = []
        for l in r["loose"]:
            x, y = l["mid"]
            if namn == "VAND-EGET":
                if not (735 <= x <= 955 and 588 <= y <= 670 and l["area"] >= 750):
                    continue
            elif l["area"] < 600:
                continue
            rect = cv2.boxPoints((l["mid"], l["box"][:2], l["box"][2]))
            d = {s: min(avstand(rect, p)) for s, p in hand.items()}
            if not d or min(d.values()) > 25:
                continue
            observation = {"mittPx": l["mid"], "ytaPx": l["area"], "box": l["box"], "tippavstandPx": d}
            if l.get("id") is not None:
                observation["detektorId"] = l["id"]
            if bild:
                observation["farg"] = farg(hsv, rect)
            losse.append(observation)
        if losse:
            row["kandidater"] = losse
        out.append(row)
    return out


def vandspar(rutor):
    tider = [(160.117, 14), (161.050, 14), (161.083, 14), (161.217, 10), (161.450, 10),
             (161.817, 10), (162.183, 10), (162.383, 10), (163.250, 10), (163.417, 10)]
    ankare = []
    for t, id_ in tider:
        ruta = min(rutor, key=lambda r: abs(r["t"] - t))
        k = next(c for c in ruta["kort"] if c["id"] == id_)
        ankare.append({"t": ruta["t"], **k})
    return {
        "fas": {"glidStart": 161.083, "borjarVanda": 161.450, "liggerFramsida": 161.817, "stilla": 162.383,
                "slapper": 163.283, "hand": "V", "narmasteFinger": "langfinger"},
        "gransintervall": {"glidStart": [161.050, 161.083], "borjarVanda": [161.450, 161.817],
                           "planRyggForsvinner": [161.450, 161.483],
                           "liggerFramsida": [161.783, 161.817], "slapper": [163.250, 163.283]},
        "ankarpunkter": ankare,
        "identifiering": "Grannkortet har eget läge till vänster. Detektorn tappar och byter ID vid överlapp. ID14:s rygg och ID10:s landade framsida kopplas genom färg, fingrarnas läge och det kvarvarande grannkortet.",
        "osakerhet": "Tiderna kring vändningen avgränsar sista plana rygg och första plana framsida. Ingen obruten hörn- eller 3D-spårning under upplyftet. Fingeravstånd gäller projektionen. Det fysiska tumgreppet och släppet kan inte ses direkt.",
    }


def insamling(kalldata, bas, grupper, lada, efter):
    start = min(kalldata["frames"], key=lambda r: abs(r["t"] - bas))
    forvalt = {c["id"] for c in start["cards"]}
    platser = []
    for plats, ids in grupper:
        if not set(ids).issubset(forvalt):
            raise ValueError(f"{plats}: kort saknas i basrutan")
        def pa_platsen(c):
            referens = next(k for k in start["cards"] if k["id"] == c["id"])
            return np.linalg.norm(np.array(c["mid"]) - referens["mid"]) < 20
        # Ett ID kan följa bunten vidare. Sista utpekade plats är sista konturen i dess ursprungliga bildläge.
        vill = [(r["t"], c["id"]) for r in kalldata["frames"] if bas <= r["t"] <= efter
                for c in r["cards"] if c["id"] in ids and pa_platsen(c)]
        platser.append({"plats": plats, "id": ids, "antalKonturer": len(ids), "sistVidPlats": max(t for t, _ in vill)})
    return {"basruta": start["f"], "bassekund": start["t"], "antalKonturerIStart": sum(len(ids) for _, ids in grupper),
            "platser": platser, "ladaHornPx": lada, "antalISkymdBunt": None, "fysisktSlapp": None}


def bygg(matt, film):
    call = las(DATA / "kalla.json")
    lada = las(DATA / "scen.json")["things"]["slaskbox"]["outline"]
    video = cv2.VideoCapture(str(film))
    if not video.isOpened():
        raise ValueError("Den lokala källfilmen kunde inte läsas")
    out = {"version": 1, "matt": {"bildPx": [1728, 972], "t": "absoluta sekunder i källfilmen", "f": "källans absoluta bildnummer vid 60 b/s",
           "handPx": "H och V är dealerns egna händer; [tum, pek, lång, ring, lillfinger], MediaPipe-punkt 4,8,12,16,20.",
           "mFilt": "[x åt bildens höger, djup bort från kameran] i meter på filtplanet. Ej kortets läge i luften.",
           "hornPx": "kort.py:s fyra hörn på den modellpassade plana konturen; pixlar från bordsbildens övre vänstra hörn.",
           "kandidater": "Kortfärgad yta nära projicerad fingertopp, inte en identifierad kortkontur. Måtten i box är bredd, höjd och bildvinkel.",
           "tippTillLadaPx": "Minsta tecknade bildavståndet från någon höger fingertopp till lådkonturen, i px. Negativt ligger innanför konturen.",
           "farg": "Andelen vita/röda/blå pixlar i observerat polygonstöd. Endast kontrollrutor. Ingen identifiering utifrån färg ensam."}}
    try:
        for namn, (kalla, slug, a, b, steg) in SEKUNDER.items():
            raw = las(matt / f"kort-{slug}.json")
            hand = {r["f"]: r for r in las(matt / f"rorelse-{slug}.json")["frames"]}
            rutor = bildrutor(namn, raw, hand, call["crop"], video, lada)
            data = {"kalla": kalla, "kortmatning": f"kort-{slug}.json", "handmatning": f"rorelse-{slug}.json",
                    "franSekund": a, "tillSekund": b, "matFps": raw["fps"], "urvalVarNRuta": steg, "rutor": rutor}
            if namn == "VAND-EGET":
                data.update(vandspar(rutor))
            elif namn == "KORT-IN":
                data.update(insamling(raw, 217.017, [("D",[8,9,10,11,12]),("P4",[1,2,3]),("P2",[4,5]),("P1",[6,7])], lada, 220.750))
                # En extra kontur nära P1 syns fram till 220,683 men är inte en trettonde säker kortidentitet.
                sista = max(r["t"] for r in raw["frames"] if 220.600 <= r["t"] <= 220.750 and r["cards"])
                tom = next(r["t"] for r in raw["frames"] if r["t"] > sista and not r["cards"])
                data["fas"] = {"sistaPlats": sista, "filtenTom": tom, "overLadan": [221.550,222.783], "slapper": 222.850, "hand": "H", "barandeFinger": None}
                data["gransintervall"] = {"handUtUrLadkontur": [222.783,222.850]}
                data["extraKontur"] = {"plats": "P1", "id": 14, "sistSedd": sista, "antalNyaKort": None}
                data["osakerhet"] = "Tolv separerbara konturer i basrutan. Extra ID14 syns senare vid P1. Skymda kort kan inte räknas. Konturens försvinnande avgränsar upptagning. Lådan och handen skymmer bunten. slapper avser första kontrollerade hand tydligt utanför lådan."
            elif namn == "KORT-IN-230":
                data["fas"] = {"overLadan": [236.283,236.683], "hand": "H", "fysisktSlapp": None}
                data["antalDetektorkonturer"] = [{"t": t, "antal": len(next(r for r in rutor if r["t"] == t)["kort"])}
                                                 for t in (230.317, 233.517)]
                data["antalSeparataSakraKorthogar"] = None
                data["osakerhet"] = "En röd rektangel tolkad som rygg med ID19 återkommer före 233,683. En vit yta följer handen mot lådan runt 235,617–235,850; varken en helt synlig kortkontur eller kortidentiteten är verifierad där. Konturen saknas däremellan och inuti lådan. Detektorn kan återanvända ID:n. Det verkliga antalet kort i bunten är okänt."
            elif namn == "KORT-IN-FRASSE":
                data["antalKonturer557817"] = len(next(r for r in rutor if r["t"] == 557.817)["kort"])
                data["fas"] = {"overLadan": [562.250,563.017], "hand": "H", "fysisktSlapp": None}
                data["osakerhet"] = "Alternativ sammanhängande insamling. Vid 557,817 syns separerbara konturer, handen når sedan lådan. Ett precist grepp och antalet dolda kort saknar observation."
            else:
                data["avbrott"] = [932.183,932.217]
                data["osakerhet"] = "Höger långfinger hoppar från [1068,779] till [365,534] över en mätruta; fyra synliga kortkonturer före och noll efter. Ingen sammanhängande buntbana till lådan."
            out[namn] = data
    finally:
        video.release()
    return out


def skriv(data, fil):
    # En rad per kontrollruta håller den numeriska utskriften lätt att söka och jämföra.
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    text = text.replace('{"f":', '\n{"f":').replace(',"kalla":', ',\n"kalla":')
    fil.write_bytes((text + "\n").encode("utf-8"))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("matt", type=Path)
    cli.add_argument("film", type=Path)
    cli.add_argument("ut", type=Path)
    args = cli.parse_args()
    skriv(bygg(args.matt, args.film), args.ut)
