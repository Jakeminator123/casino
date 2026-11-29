"""Projektroten (mappen som gemensamt/ ligger i), dess arbetsmapp i slasken och var nycklarna får stå."""

from __future__ import annotations

from pathlib import Path

ROT = Path(__file__).resolve().parent.parent


def slask(uppgift: str, root=None) -> Path:
    """Arbetsmappen för en uppgift: <casino>/slask/avatar-auto-pipeline/<uppgift>/ (casino/AGENTS.md, "Tillfälligt och producerat").

    Skapar mappen när den saknas. Det som ligger där är tillfälligt: slaskens regel tar det som inte har ändrats på tre
    timmar, och verktyget som skrev det gör om det.
    """
    root = Path(root) if root is not None else ROT
    mapp = root.parent / "slask" / root.name / uppgift
    mapp.mkdir(parents=True, exist_ok=True)
    return mapp


def env_candidates(root=None) -> list[Path]:
    root = Path(root) if root is not None else ROT
    return [
        root / ".env",
        root / ".env.local",
        root.parent / ".env",
        root.parent / ".env.local",
    ]
