import { AutoMovieGeometryBicubicAtlasOperations } from "@automovie/geometry";
import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieModel,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorRealization,
} from "../contracts";

import { checkRecoveryTensorFamily } from "./checkRecoveryTensorFamily";

/**
 * Realize declared ordinary curve families as Engine analytic tensors. A family
 * that cannot take over its groups leaves them to the contour loft and says why
 * in the diagnostics of its report.
 */
export function realizeRecoveryTensorFamilies(
  bundle: IAutoMovieRecoveryTensorFamiliesInput,
): IAutoMovieRecoveryTensorRealization {
  const parts: IAutoMovieModel["parts"] = [],
    construction: IAutoMovieRecoveryTensorRealization["construction"] = [];
  const reports: IAutoMovieRecoveryTensorRealization["reports"] = [];
  const replacements: Map<string, string> = new Map(),
    names: Set<string> = new Set();
  if (!bundle.tensorFamilies?.length)
    return { parts, construction, replacements, reports };
  const curves: Map<string, IAutoMovieCubicBezierCurve64 | null> = new Map();
  for (const section of bundle.loft.sections)
    for (const { curve } of section.loops)
      curves.set(curve.name, curves.has(curve.name) ? null : curve);
  for (const family of bundle.tensorFamilies) {
    const reason: string | null = checkRecoveryTensorFamily(
      bundle,
      family,
      curves,
      names,
      replacements,
    );
    names.add(family.id);
    const realization: ReturnType<typeof AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64> =
      AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64(
        family.geometry,
      );
    const generated: (typeof realization)["value"] = realization.value;
    const delegated: boolean = reason === null &&
      realization.success &&
      realization.value.complete;
    if (delegated)
      for (const address of family.replacedGroups)
        replacements.set(`${address.interval}:${address.group}`, family.id);
    if (delegated && generated?.mesh.indices?.length)
      parts.push({
        id: family.id,
        name: null,
        geometry: { type: "mesh", mesh: generated.mesh },
        material: null,
        attachedBone: null,
        transform: null,
      });
    reports.push({
      id: family.id,
      delegatedGroups: delegated ? family.replacedGroups.map(
        (
          address: (typeof family.replacedGroups)[number],
        ): { interval: number; group: number } => ({
          interval: address.interval,
          group: address.group,
        }),
      ) : [],
      endCurves: family.boundaries.map(
        (boundary: (typeof family.boundaries)[number]): string =>
          boundary.curveName,
      ),
      complete: reason === null && (generated?.complete ?? false),
      approximationQualified: generated?.approximationQualified ?? false,
      counts: generated?.counts ?? null,
      primitiveRanges: generated?.primitiveRanges ?? [],
      diagnostics: [...new Set([
        ...(reason === null ? [] : [`${reason}; the contour loft keeps its walls`]),
        ...(generated?.diagnostics ?? []),
        ...(!realization.success
          ? realization.errors.map(({ reason }): string => reason)
          : []),
      ])],
      realization,
    });
    const lines: Set<string> = new Set();
    for (const patch of family.geometry.patches)
      for (let direction: number = 0; direction < 2; direction++)
        for (let row: number = 0; row < 4; row++) {
          const ids: number[] = [0, 1, 2, 3].map(
            (k: number): number =>
              patch.controlIds[direction === 0 ? row * 4 + k : k * 4 + row]!,
          );
          const key: string = ids.join(":");
          if (lines.has(key)) continue;
          lines.add(key);
          const points: [number, number, number][] = [];
          for (const id of ids) {
            const p: (typeof family.geometry.controls)[number] | undefined =
              family.geometry.controls[id];
            if (p !== undefined) points.push([p.x, p.y, p.z]);
          }
          if (points.length === 4)
            construction.push({
              id: `${family.id}.control-net.${patch.id}.${direction}.${row}`,
              closed: false,
              points,
            });
        }
  }
  return { parts, construction, replacements, reports };
}
