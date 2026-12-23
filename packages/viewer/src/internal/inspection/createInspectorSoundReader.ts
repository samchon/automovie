/**
 * Read a subject's sound files over HTTP from a base address, such as the
 * origin a development server serves the production's root at.
 *
 * A page answered in place of a missing file, as a single-page server does, is
 * a missing file.
 */
export function createInspectorSoundReader(
  base: string,
): (path: string) => Promise<Uint8Array> {
  return async (path: string): Promise<Uint8Array> => {
    // Only what would end the path is escaped beyond `encodeURI`: a file server
    // that decodes with `decodeURI` leaves an escaped `&`, `+` or `,` as it is.
    const address: URL = new URL(
      `./${encodeURI(path).replace(/[?#]/gu, encodeURIComponent)}`,
      base,
    );
    const response: Response = await fetch(address);
    if (
      !response.ok ||
      (response.headers.get("content-type") ?? "").startsWith("text/html")
    )
      throw new Error(
        `The page found no sound file "${path}" at ${address.href}.`,
      );
    return new Uint8Array(await response.arrayBuffer());
  };
}
