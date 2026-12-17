/** Resolve the model directory relative to the document. */
export function photoModelRoot(
  models: string,
  base: string | undefined = globalThis.document?.baseURI ??
    globalThis.location?.href,
): string {
  const directory: string = models.replace(/\/+$/u, "");
  return base === undefined
    ? directory
    : new URL(directory + "/", base).href.replace(/\/$/u, "");
}
