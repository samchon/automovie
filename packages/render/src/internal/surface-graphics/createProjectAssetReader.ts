import type { IAutoMovieAssetLedger } from "@automovie/interface";

/**
 * Prepare a reader of the font and image files that a production names by
 * project path.
 *
 * It fetches a file at each read from the same-origin route `/__automovie/asset` of
 * the draw or inspector server. That server gives only the files that the
 * production records, each with the bytes of its record. A file that the ledger of
 * the sequence does not record or that the server does not give rejects. Of
 * records with one path, the last counts, as in font admission.
 */
export function createProjectAssetReader(
  ledger?: IAutoMovieAssetLedger,
): (asset: string) => Promise<Uint8Array<ArrayBuffer>> {
  const digests: Map<string, string> = new Map();
  for (const { path, digest } of ledger?.assets ?? []) digests.set(path, digest);
  return async (asset: string): Promise<Uint8Array<ArrayBuffer>> => {
    const digest: string | undefined = digests.get(asset);
    if (digest === undefined)
      throw new Error("No asset record of the sequence states the bytes of this file");
    const response: Response = await globalThis.fetch(
      `/__automovie/asset?asset=${encodeURIComponent(asset)}&digest=${encodeURIComponent(digest)}`,
    );
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
    throw new Error(
      REFUSALS.get(response.status) ??
        `The page server answers ${response.status} for this file`,
    );
  };
}

/** What each answer of the page server without the file means. */
const REFUSALS: ReadonlyMap<number, string> = new Map([
  [
    403,
    "The page server does not give this file. The module that `automovie.layout.assets` in package.json names, `src/assets.ts` by default, must export the same record in its list `assets`, and the file must be a TrueType font or a PNG, JPEG, WebP or Radiance image inside the project",
  ],
  [404, "The project has no such file"],
  [409, "The file has other bytes than its asset record states"],
  [500, "The page server cannot read this file or the module of the asset records"],
]);
