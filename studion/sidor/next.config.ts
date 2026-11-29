import type { NextConfig } from "next";
import path from "node:path";

// The studio is a client app against the studio's server (studion/server/server.ts on 127.0.0.1:4319), which owns the
// files, the registers and every write. Built (`npm run build`), the studio is static files in out/ that the server
// hands out under /studio/, so that the studio has one address and one origin. In development (`npm run dev`) it runs
// on its own port and passes everything that is not its own on to the server.
const dev = process.env.NODE_ENV !== "production";
const lab = "http://127.0.0.1:4319";

const nextConfig: NextConfig = {
  basePath: "/studio",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(dev
    ? {
        // Like the lab server, the bare origin leads to the studio.
        async redirects() {
          return [{ source: "/", destination: "/studio/", basePath: false as const, permanent: false }];
        },
        async rewrites() {
          return [
            { source: "/:first((?!studio$|_next$)[^/]+)", destination: `${lab}/:first`, basePath: false as const },
            { source: "/:first((?!studio$|_next$)[^/]+)/:rest*", destination: `${lab}/:first/:rest*`, basePath: false as const },
          ];
        },
      }
    : { output: "export" as const }),
  turbopack: {
    // The whole casino repo, not this folder: the studio imports types and rules from the folders beside studion/
    // (scenen/, domen/, filmen/, personen/), and they import the standard's measures from standarden/.
    root: path.join(__dirname, "..", ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
