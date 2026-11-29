"use client";

// Avatarer (/avatarer/): the persons (lib/avatars.ts). One card per person, her three pictures first, then her name and
// one line on how far a new dealer of her has come; once she is begun, the steps as marks and her measures out of the
// pictures. A picture that is not on this computer is an empty frame with its word. Nothing here starts a step.
import { Check, RotateCw, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Page } from "../shell";
import { Button, Card, EmptyState, ErrorState, Skeleton, cn } from "../ui";
import { begun, getPersons, measureLine, personName, pictureUrl, PICTURES, stateLine, STEPS, type Person, type Picture } from "../../lib/avatars.ts";

function PersonPicture({ person, kind, word }: { person: Person; kind: Picture; word: string }) {
  const [missing, setMissing] = useState(false);
  const there = !!person.pictures[kind] && !missing;
  return (
    <div className="relative aspect-[3/4] overflow-hidden bg-well">
      {there ? (
        <img src={pictureUrl(person.name, kind)} alt={`${personName(person.name)}, ${word.toLowerCase()}`} loading="lazy" decoding="async" draggable={false} onError={() => setMissing(true)} className="size-full object-cover" />
      ) : (
        <div className="grid size-full place-items-center px-2 text-center text-2xs text-faint">{word} saknas</div>
      )}
    </div>
  );
}

function PersonCard({ person }: { person: Person }) {
  const measures = measureLine(person);
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="grid grid-cols-3 gap-px bg-line">
        {PICTURES.map((p) => <PersonPicture key={p.kind} person={person} kind={p.kind} word={p.word} />)}
      </div>
      <div className="flex flex-col gap-2 p-3">
        <div>
          <h2 className="font-display text-md font-semibold text-ink">{personName(person.name)}</h2>
          <p className="text-xs text-dim">{stateLine(person)}</p>
        </div>
        {begun(person) ? (
          <ul className="flex flex-wrap gap-x-3 gap-y-1">
            {STEPS.map(({ step, word }) => (
              <li key={step} className={cn("flex items-center gap-1 text-2xs", person.steps[step] ? "text-godkand" : "text-faint")}>
                {person.steps[step] ? <Check className="size-3" aria-label="finns" /> : <span aria-label="saknas" className="size-1.5 rounded-full bg-line-strong" />}
                {word}
              </li>
            ))}
          </ul>
        ) : null}
        {measures ? <p className="text-2xs tabular-nums text-soft">{measures}</p> : null}
      </div>
    </Card>
  );
}

export function AvatarsView() {
  const [persons, setPersons] = useState<Person[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    getPersons().then((p) => { if (live) { setPersons(p); setError(null); } }).catch((e: Error) => { if (live) setError(e); });
    return () => { live = false; };
  }, [round]);
  const again = () => setRound((n) => n + 1);
  return (
    <Page
      title="Avatarer"
      status={persons ? <span>{persons.length} {persons.length === 1 ? "person" : "personer"}</span> : error ? null : <span>läser personerna …</span>}
      actions={<Button size="sm" variant="quiet" icon={<RotateCw />} onClick={again} title="Läs personerna igen">Läs om</Button>}
    >
      {error ? <ErrorState title="Personerna gick inte att läsa" error={error} onRetry={again} />
        : !persons ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[9/5] rounded-lg" />)}</div>
        : !persons.length ? <EmptyState icon={<Users />} title="Inga personer än">Tre bilder av en person räcker för att börja: ett porträtt, en helfigur och en halvfigur.</EmptyState>
        : <div key={round} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{persons.map((p) => <PersonCard key={p.name} person={p} />)}</div>}
    </Page>
  );
}
