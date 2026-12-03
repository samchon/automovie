import { AutoMovieIngestExternalModel } from "@automovie/ingest";
import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { resolveOnlyBuffer } from "./resolveOnlyBuffer";

/**
 * Exercise public static/humanoid inspection over resident JSON and an explicit
 * resolver.
 */
export function inspect(
  document: unknown,
  profile: string = "gltf-static-v1",
  resolver: (uri: string) => Uint8Array | null = resolveOnlyBuffer,
): IAutoMovieExternalModelInspection {
  return AutoMovieIngestExternalModel.inspectBytes({
    path: "public/models/matrix.gltf",
    bytes: Buffer.from(JSON.stringify(document), "utf8"),
    profile,
    resolveResource: resolver,
  });
}
