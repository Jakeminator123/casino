import type { Docka, Post, Schema } from "./schemat.ts";

/** En uppställning består av identiteter, även när bara exempelvis kort 4 är kvar. */
export function valdaBordskort(docka: Docka, val: string | null): string[] {
  const valda = new Set((val ?? "D.C1,D.C2,P7.C1,P7.C2").split(","));
  return docka.platser.filter(p => valda.has(p.id)).map(p => p.id);
}

export function insamlingslank(schema: Schema, docka: string, kort: readonly string[]): string | null {
  const post = schema.poster.find(p => p.docka === docka && p.rorelse === "KORT-IN" && p.slag === "lyft" && p.oppna);
  if (!post?.oppna) return null;
  const adress = new URL(post.oppna, "http://localhost");
  adress.searchParams.set("bordskort", kort.join(","));
  return adress.pathname + adress.search;
}

export function vidKort(post: Post, kort: string): boolean {
  return post.plats === kort || (!!post.spelarplats && post.spelarplats === kort.split(".")[0]);
}

export function sammaBordskort(inspelade: readonly string[] | undefined, valda: readonly string[]): boolean {
  return inspelade !== undefined && inspelade.length === valda.length && valda.every(kort => inspelade.includes(kort));
}
