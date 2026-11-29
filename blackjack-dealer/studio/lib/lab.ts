// The studio's way to the lab server (tools/preview.ts). Everything is asked for by an address from the server's root.

/** A file or route of the lab server: "assets/proofs/x/film.mp4" and "/api/proofs" both name it from the root. */
export const labUrl = (path: string) => "/" + path.replace(/^\/+/, "");
