import { photoModelRoot } from "./photoModelRoot";
import { resolvePhotoModelUrl } from "./resolvePhotoModelUrl";

/** Resolve executable modules only on the page's HTTP(S) origin. */
export function photoRuntimeUrl(
  models: string,
  filename: "PhotoWorker.js" | "PhotoHairWorker-v1.js",
  page: string = location.href,
  base: string = globalThis.document?.baseURI ?? page,
): URL {
  const url: URL | null = resolvePhotoModelUrl(
    photoModelRoot(models, base),
    filename,
    page,
  );
  if (!url || (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.search || url.hash || url.username || url.password)
    throw new Error("Invalid photo model directory");
  return url;
}
