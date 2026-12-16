/**
 * Locate a model file under the models root, on the page's own origin only.
 *
 * @param models The models root, such as `/models/photo`, resolved against `base`.
 * @param path The file's path under the root.
 * @param base The worker's own URL, whose origin every file must share.
 * @returns The file's URL, or null when it would leave that origin.
 */
export function resolvePhotoModelUrl(
  models: string,
  path: string,
  base: string,
): URL | null {
  const origin: string = new URL(base).origin;
  const url: URL = new URL(`${models.replace(/\/+$/u, "")}/${path}`, base);
  return url.origin === origin ? url : null;
}
