"""Var byggets mappar ligger, räknat ur den här filens plats: aldrig ur var kommandot skrivs, och aldrig en väg till en viss dator."""

from __future__ import annotations

from pathlib import Path

BYGGE = Path(__file__).resolve().parent          # dockan/bygge
CASINO = BYGGE.parents[1]                        # repots rot
MODELLER = BYGGE / "modeller"                    # det som byggs och det bygget läser (inte i Git): docka/, bord/, stol/, meshy/
PERSONER = CASINO / "personen" / "personer"      # personernas mått, en fil per person (personen/ny_dealer.py steg 1)


def slask(uppgift: str) -> Path:
    """Arbetsmappen för en uppgift: <casino>/slask/dockan/<uppgift>/ (rotens AGENTS.md, "Tillfälligt, producerat och radering").

    Skapar mappen när den saknas. Det som ligger där är tillfälligt: slaskens regel tar det som inte har ändrats på tre
    timmar, och verktyget som skrev det gör om det.
    """
    mapp = CASINO / "slask" / "dockan" / uppgift
    mapp.mkdir(parents=True, exist_ok=True)
    return mapp
