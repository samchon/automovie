import { editShader } from "../shader-program/editShader";

/**
 * Interpolate the mesh's reliefWeight attribute into the fragment stage. The
 * owning mesh supplies the attribute; this transformation adds no fallback
 * value that could conceal an absent per-vertex input.
 */
export function reliefWeightVertex(vertexShader: string): string {
  return editShader(vertexShader, [
    {
      place: "common",
      after: "attribute float reliefWeight;\nvarying float vReliefWeight;",
    },
    { place: "begin_vertex", after: "vReliefWeight = reliefWeight;" },
  ]);
}
