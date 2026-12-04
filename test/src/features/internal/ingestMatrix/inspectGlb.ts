import { AutoMovieIngestExternalModel } from "@automovie/ingest";
import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { glb } from "./glb";

/**
 * Exercise public inspection on a caller-encoded GLB container and explicit
 * sidecar resolver.
 */
export function inspectGlb(
  document: unknown,
  bin: Buffer | null,
  resolver?: (uri: string) => Uint8Array | null,
): IAutoMovieExternalModelInspection {
  return AutoMovieIngestExternalModel.inspectBytes({
    path: "public/models/matrix.glb",
    bytes: glb(document, bin),
    profile: "gltf-static-v1",
    resolveResource: resolver,
  });
}
