import type {
  IAutoMovieArchetypeError,
  IAutoMovieGeometryError,
} from "@automovie/interface";

/** State what the geometry below a garment refused as errors of that garment. */
export function adoptGarmentErrors(
  name: string,
  sources: readonly IAutoMovieGeometryError[],
): IAutoMovieArchetypeError[] {
  return sources.map((source) => ({
    domain: "archetype",
    severity: "error",
    path: source.path,
    expected: source.reason,
    feasible: null,
    kind: "parameter",
    archetype: name,
    axis: source.path,
    value: source.value,
    reason: source.reason,
    fix: source.fix,
    source,
  }));
}
