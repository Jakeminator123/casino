// The studio's way to the lab server (studion/server/server.ts). Everything is asked for by an address from the server's root.

/** A file or route of the lab server: "domen/prov/x/film.mp4" and "/api/proofs" both name it from the root. */
export const labUrl = (path: string) => "/" + path.replace(/^\/+/, "");
