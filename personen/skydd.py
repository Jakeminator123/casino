"""Det som skyddar repot när personens verktyg skriver (personen/ny_dealer.py, personen/nyckelbilder.py och
personen/matt-ur-bilder/matt_ur_bilder.py). Bara standardbiblioteket: det går med vilken Python som helst.

  namnet       en person, ett prov och en omgång heter som repots andra register: små bokstäver, siffror och bindestreck,
               först en bokstav eller siffra (som personen/personer.ts PERSON och provmapparna). Ett namn blir då aldrig
               en väg: ../, en enhet eller ett snedstreck stannar innan något skrivs.
  i_mappen     en mapp eller fil som ett verktyg skriver i ligger på verklig plats i sin egen mapp: länkar, junctions och
               .. följs först, som lagret/may-leave.ts prövar det som lämnar datorn. En fil som skrivs över har dessutom
               bara ett namn på disken: med en hård länk skrivs dess andra namn över, och ingen sökväg säger var det ligger.
  skrivlas     skrivlåset för ett register som flera skriver, med samma låsfil och samma regler som lagret/write-lock.ts
               withLock, så att Python och TypeScript utesluter varandra: en skrivtransaktion i en tom SQLite-fil under
               .runtime/locks/, som operativsystemet håller och släpper när transaktionen slutar eller processen dör.
               skriv_over byter ett registers text genom en tillfällig fil, bara medan filen har texten som lästes
               (som replaceText där).
  BARN         det varje program verktygen startar får: stängd indata, och inget eget fönster i Windows när verktyget
               körs utan konsol (utan_fonster).
  GPU-låset    låset för grafikkortet och headless Chrome, samma fil och samma regler som studion/verktyg/se-sidor.ts
               (lockFor, takeLock, pulseLock, releaseLock): ett för alla arbetskopior, i huvudkopians slask eller där
               DEALER_SLASK säger, hållet med puls vid varje steg i arbetet och övertaget efter 20 minuter utan puls.
  anropets_kannetecken  det som står sist i ett betalt anrops namn: sha256 över anropets body och innehållet i filerna
               det skickar, så att två olika anrop aldrig får samma namn i liggaren och samma anrop alltid samma.
Prövas i personen/tester/skrivplatser.test.ts, persondockor.test.ts, underprocesser.test.ts, gpu-laset.test.ts och
anropsnamn.test.ts.
"""
import hashlib, json, os, random, re, shutil, sqlite3, stat, subprocess, sys, time, uuid
from contextlib import contextmanager
from pathlib import Path

CASINO = Path(__file__).resolve().parent.parent
REGISTERNAMN = r'[a-z0-9][a-z0-9-]*'


def _rel(p):
    """En sökväg från repots rot med snedstreck framåt, som verktygen säger dem."""
    try:
        return os.path.relpath(p, CASINO).replace('\\', '/')
    except ValueError:   # (en annan enhet)
        return str(p)


# ------------------------------------------------------------------------------------------------ namnen och platserna

def namnet(vad, namn):
    """namn när det har registrets form (eller inte är givet); annars stannar verktyget och säger det, innan något skrivs."""
    if namn is not None and not re.fullmatch(REGISTERNAMN, namn):
        sys.exit(f'{vad} tar små bokstäver, siffror och bindestreck, först en bokstav eller siffra (till exempel camila-herrera), inte {namn!r}')
    return namn


def i_mappen(mapp, *delar):
    """mapp/delar…, när den på verklig plats ligger inne i mappen (som mappen själv ligger på verklig plats) och, är den en fil
    som finns, bara har ett namn på disken; annars stannar verktyget och säger varför. Ges tillbaka som den skrevs, så att
    sökvägarna i anropen räknas från repots rot som förut."""
    p = Path(mapp, *delar)
    bas, verklig = Path(os.path.realpath(mapp)), Path(os.path.realpath(p))
    if verklig == bas or not verklig.is_relative_to(bas):
        sys.exit(f'{_rel(p)} ligger inte i {_rel(mapp)}/ på disken: den leder till {verklig}. En länk eller junction ut ur mappen '
                 'skrivs aldrig igenom; ta bort länken och lägg en riktig mapp där')
    try:
        st = os.stat(p)
    except FileNotFoundError:
        return p
    if stat.S_ISREG(st.st_mode) and st.st_nlink > 1:
        sys.exit(f'{_rel(p)} har fler än ett namn på disken (en hård länk): att skriva den skulle skriva över det andra namnet '
                 'också, var det än ligger. Ta bort den och lägg en egen kopia där')
    return p


# ------------------------------------------------------------------------------------------------ skrivlåset

TALAMOD_S = 15.0     # s: ett lås som inte fås inom så lång tid vägras, och inget skrivs (write-lock.ts PATIENCE)
RATTVIST_S = 0.025   # s: en process som just släppt ett lås väntar så länge innan den tar det igen (FAIR)
UPPTAGEN = 5         # SQLITE_BUSY: en annan anslutning håller skrivlåset
_slappt = {}         # när den här processen sist släppte varje lås (time.monotonic)


def lasfilen(rot, register):
    """Låsfilen för register (dess sökväg från roten, som dockan/kropp/persondockor.ts), där write-lock.ts lockFile har den."""
    return Path(rot, '.runtime', 'locks', re.sub(r'[\\/]', '--', register) + '.sqlite')


def _skadad(fil):
    """En låsfil skrivs aldrig i: en med innehåll, eller en mapp i dess ställe, är skadad. En ny är tom och förblir så."""
    try:
        st = os.stat(fil)
    except OSError:
        return False
    return stat.S_ISDIR(st.st_mode) or st.st_size > 0


@contextmanager
def skrivlas(rot, register):
    """Det som görs i blocket görs medan den här utcheckningen (rot) håller skrivlåset på register, som write-lock.ts withLock:
    i varje process och i båda språken. Låset är inte återinträdande; det som väntar säger det en gång."""
    fil = lasfilen(rot, register)
    fil.parent.mkdir(parents=True, exist_ok=True)
    sedan = time.monotonic() - _slappt.get(str(fil), float('-inf'))
    if sedan < RATTVIST_S:   # (turen till den som väntar)
        time.sleep(RATTVIST_S - sedan)
    db, lagad, borjan, sagt = None, False, time.monotonic(), False
    try:
        while True:
            try:
                if db is None:
                    db = sqlite3.connect(str(fil), timeout=0, isolation_level=None)
                db.execute('BEGIN IMMEDIATE')
                break
            except sqlite3.OperationalError as fel:
                if db is not None and ((getattr(fel, 'sqlite_errorcode', 0) or 0) & 0xff == UPPTAGEN or 'locked' in str(fel)):
                    if time.monotonic() - borjan > TALAMOD_S:
                        sys.exit(f'{register} skrivs av någon annan just nu. Försök igen.')
                    if not sagt:
                        print(f'väntar på skrivlåset för {register}', flush=True)
                        sagt = True
                    time.sleep(0.003 + random.random() * 0.007)
                    continue
                # (ingen annan skrivare: en skadad låsfil tas bort och görs om, en gång, så att ingen skrivning blir omöjlig för gott)
                if db is not None:
                    db.close()
                    db = None
                if lagad or not _skadad(fil):
                    raise
                shutil.rmtree(fil) if fil.is_dir() else fil.unlink()
                lagad = True
        try:
            yield
        finally:
            try:
                db.execute('ROLLBACK')
            finally:
                _slappt[str(fil)] = time.monotonic()
    finally:
        if db is not None:
            db.close()


def _texten(fil):
    """Filens text som den läses (som Path.read_text), eller None när filen inte finns."""
    try:
        return Path(fil).read_text(encoding='utf-8')
    except FileNotFoundError:
        return None


def skriv_over(fil, text, forut):
    """Skriver text över fil genom en tillfällig fil som byter plats med den, bara medan filen ännu har texten forut (som den
    lästes under skrivlåset; None: ingen fil), som write-lock.ts replaceText: en ändring för hand tar inget lås, och skrivs
    aldrig över utan att det sägs. En läsare ser aldrig filen halvskriven, och en hård länk eller länk till filen skrivs
    aldrig igenom; bytet prövas igen medan en läsare i Windows håller filen. Radslutet är \\n, som filerna har i Git."""
    fil = Path(fil)
    fil.parent.mkdir(parents=True, exist_ok=True)
    tillfallig = fil.with_name(f'.{uuid.uuid4()}.tmp')
    with open(tillfallig, 'x', encoding='utf-8', newline='\n') as f:
        f.write(text)
    for forsok in range(5):
        if _texten(fil) != forut:
            tillfallig.unlink(missing_ok=True)
            sys.exit(f'{_rel(fil)} ändrades av någon annan medan den skrevs (för hand, utan skrivlåset): inget skrevs. Kör igen.')
        try:
            os.replace(tillfallig, fil)
            return
        except PermissionError:
            if forsok == 4:
                tillfallig.unlink(missing_ok=True)
                raise
            time.sleep(0.05 * (forsok + 1))


# ------------------------------------------------------------------------------------------------ fönstren i Windows

def utan_fonster():
    """Det subprocess ska få så att ett program verktyget startar (node, ffmpeg, Blender, SAM) aldrig öppnar ett eget
    fönster i Windows: {'creationflags': CREATE_NO_WINDOW} när den här processen saknar konsol, annars inget. En process utan
    konsol (startad lösgjord, som Nodes spawn med detached, eller ur ett fönsterprogram) ger varje konsolprogram den startar
    en ny konsol med ett synligt fönster; med en konsol delar barnet den, och syns där det syntes förut (Ctrl+C når det
    också). Utskriften går dit den gick förut i båda fallen: till den här processens utskrift, som barnet ärver när
    indata är given (BARN)."""
    if os.name != 'nt':
        return {}
    import ctypes
    lista = (ctypes.c_uint32 * 1)()
    har_konsol = ctypes.windll.kernel32.GetConsoleProcessList(lista, 1) > 0
    return {} if har_konsol else {'creationflags': subprocess.CREATE_NO_WINDOW}


# Det varje program verktygen startar får (subprocess.run(..., **BARN)): stängd indata (ffmpeg läser annars tangenter ur den
# indata det ärver, och ett program som väntar på indata hänger), och inget eget fönster i Windows (utan_fonster). Med
# indata given ärver barnet också den här processens utskrift och felutskrift, också utan konsol.
BARN = {'stdin': subprocess.DEVNULL, **utan_fonster()}


# ------------------------------------------------------------------------------------------------ anropens namn

def filens_sha256(fil):
    """En fils innehåll som sha256, i hex."""
    h = hashlib.sha256()
    with open(fil, 'rb') as f:
        for bit in iter(lambda: f.read(1 << 20), b''):
            h.update(bit)
    return h.hexdigest()


def _filerna(v):
    """Sökvägarna i body:s "$file:<sökväg>", i den ordning de står i body med nycklarna i ordning (som json.dumps sort_keys)."""
    if isinstance(v, dict):
        for k in sorted(v):
            yield from _filerna(v[k])
    elif isinstance(v, list):
        for x in v:
            yield from _filerna(x)
    elif isinstance(v, str) and v.startswith('$file:'):
        yield v[len('$file:'):]


def anropets_kannetecken(body, rot=CASINO, gors=lambda sokvag: False):
    """Ett betalt anrops kännetecken, tio tecken hex: sha256 över anropets body (JSON med nycklarna i ordning) och innehållet
    i varje fil det skickar ("$file:<sökväg>" från rot), i den ordning de står där. Det står sist i anropets namn. Liggaren
    (filmen/runway-api.ts) tar ett namn en enda gång: två olika anrop, till exempel samma film i 720p och i 1080p, får då
    aldrig samma namn, och samma anrop alltid samma, så att ett som redan är lagt aldrig läggs igen.
    En fil som ett annat betalt anrop gör (gors(sökvägen) säger ja: till exempel ankarbilden en film går genom) räknas bara
    med sin sökväg, som står i body: den finns inte när anropet skrivs första gången, och namnet får inte bytas för att den
    har kommit när anropet skrivs om. Så räknas också en fil som inte finns. Som personen/rundfilm.py räknade först."""
    h = hashlib.sha256(json.dumps(body, sort_keys=True).encode())
    for sokvag in _filerna(body):
        f = Path(rot, sokvag)
        if not gors(sokvag) and f.is_file():
            h.update(bytes.fromhex(filens_sha256(f)))
    return h.hexdigest()[:10]


# ------------------------------------------------------------------------------------------------ låset för grafikkortet

GPU_LAS = 'gpu-och-headless.lock'
TYST_S = 20 * 60   # s: ett lås utan puls så länge tas över; dess körning dog eller hänger (se-sidor.ts STALE_MS)


def huvudkopian(kopia):
    """Utcheckningen som varje arbetskopia av ett repo delar: huvudkopian. En arbetskopias .git är en fil som pekar ut dess
    egen mapp i huvudkopians .git (gitdir: <huvud>/.git/worktrees/<namn>), vars fil commondir leder till den .git (det
    git rev-parse --git-common-dir svarar), läst här utan git, som se-sidor.ts mainCheckout. Huvudkopian, och en mapp som
    inte är någon utcheckning, är sig själv."""
    kopia = Path(kopia)
    try:
        git = kopia / '.git'
        if git.is_dir():
            return kopia
        gitdir = os.path.normpath(os.path.join(kopia, re.search(r'^gitdir:\s*(.+)$', git.read_text(encoding='utf-8'), re.M).group(1).strip()))
        gemensam = Path(os.path.normpath(os.path.join(gitdir, Path(gitdir, 'commondir').read_text(encoding='utf-8').strip())))
        return gemensam.parent if gemensam.name == '.git' else kopia
    except (OSError, AttributeError):
        return kopia


def gpu_laset(kopia, miljo=None):
    """Låsfilen för en utcheckning, som se-sidor.ts lockFor: i huvudkopians slask (slask/studion/), samma fil för varje
    arbetskopia; där DEALER_SLASK flyttar slasken, där."""
    miljo = os.environ if miljo is None else miljo
    if miljo.get('DEALER_SLASK'):
        return Path(os.path.abspath(miljo['DEALER_SLASK'])) / GPU_LAS
    return huvudkopian(kopia) / 'slask' / 'studion' / GPU_LAS


def _raden(fil):
    try:
        return Path(fil).read_text(encoding='utf-8').strip()
    except OSError:
        return ''


def ta_gpu_laset(fil, rad, vanta_s=TYST_S, sag=lambda r: print(r, flush=True)):
    """Tar låset (som se-sidor.ts takeLock): väntar medan en annan körning har det, högst vanta_s, och tar över ett som inte
    har fått någon puls på TYST_S. False när det ännu var upptaget vid slutet, och dess rad är sagd."""
    fil = Path(fil)
    fil.parent.mkdir(parents=True, exist_ok=True)
    slut, forsta = time.time() + vanta_s, True
    while True:
        try:
            tid = fil.stat().st_mtime
        except FileNotFoundError:
            tid = None
        lage = 'ledigt' if tid is None else 'tyst' if time.time() - tid > TYST_S else 'hallet'
        if lage != 'hallet':
            try:
                with open(fil, 'x' if lage == 'ledigt' else 'w', encoding='utf-8') as f:
                    f.write(rad + '\n')
            except FileExistsError:
                forsta = False
                continue
            if _raden(fil) == rad:
                os.utime(fil)   # (dess första puls)
                return True
        elif time.time() >= slut:
            sag(f'LÅST: {_raden(fil)}')
            return False
        elif forsta:
            sag(f'väntar på låset: {_raden(fil)}')
        forsta = False
        time.sleep(5)


def puls(fil, rad):
    """Den som har låset ger det sin puls vid ett steg i arbetet (som se-sidor.ts pulseLock): det räknas som hållet i TYST_S
    till från den. False när låset inte längre är den här körningens (en annan har tagit över det, eller filen är borta):
    körningen ska då stanna, eftersom en annan kan arbeta."""
    try:
        if Path(fil).read_text(encoding='utf-8').strip() != rad:
            return False
        os.utime(fil)
        return True
    except OSError:
        return False


def slapp(fil, rad):
    """Tar bort låset bara om det ännu har den här körningens rad (se-sidor.ts releaseLock)."""
    try:
        if Path(fil).read_text(encoding='utf-8').strip() != rad:
            return False
        Path(fil).unlink()
        return True
    except OSError:
        return False
