import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryRegistration,
  IAutoMovieRecoveryResult,
} from "../contracts";

import { completeRecovery } from "../operation-results/completeRecovery";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { describeRecoverySettings } from "../operation-settings/describeRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import type { IMetaballRegistration } from "./IMetaballRegistration";
import type { IMetaballSurface } from "./IMetaballSurface";
import { admitMetaballRegistration } from "./admitMetaballRegistration";
import { measureMetaballDeviation } from "./measureMetaballDeviation";
import { metaballTriples } from "./metaballTriples";
import { prepareMetaballSurface } from "./prepareMetaballSurface";

/**
 * Match by component ID so a nearby surface cannot cover a missing part. A
 * tolerance without a meaning is assumed and told in the diagnostics.
 */
export function compareMetaballs(
  source: IAutoMovieRecoveryMetaball.ISource,
  replay: IAutoMovieRecoveryMetaball.IReplay,
  given: number,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IComparison[]> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] = "metaball-comparison-v1";
  const rows: IAutoMovieRecoveryMetaball.IComparison[] = [];
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const { toleranceMm } = settleRecoverySettings(
    { toleranceMm: given },
    "$input",
    ["toleranceMm"],
    found,
  );
  const diagnostics: string[] = describeRecoverySettings(found);
  const { artifact } = replay;
  const { exactCoordinateAliases, sourceOrientationSign } = artifact.policy;

  const outputs: Map<string, IAutoMovieRecoveryMetaball.ISurface> = new Map(
    replay.parts.map((p) => [p.id, p]),
  );
  try {
    const registration: IMetaballRegistration =
      admitMetaballRegistration(
        source.source,
        source.registration,
        source.components.map((c) => c.id),
      );
    const expected: IMetaballRegistration =
      admitMetaballRegistration(
        artifact.source,
        artifact.registration,
        artifact.parts.map((p) => p.id),
      );
    if (registration.source !== expected.source ||
        !sameRegistration(registration.registration, expected.registration) ||
        outputs.size !== replay.parts.length)
      return terminateRecovery(operator, "refused", ["Registration or output IDs disagree."]);
    diagnostics.push(...registration.diagnostics, ...expected.diagnostics);
    const components: Map<string, IAutoMovieRecoveryMetaball.IComponent> = new Map(
      source.components.map((c, index) => [registration.ids[index]!, c]),
    );
    interface IGeometry {
      row: IAutoMovieRecoveryMetaball.IComparison;
      mesh: IAutoMovieMesh;
      low: number[];
      high: number[];
      query?: AutoMovieGeometryMeshCrossingQuery;
    }
    function apart(a: IGeometry, b: IGeometry): boolean {
      for (let axis: number = 0; axis < 3; ++axis)
        if (a.high[axis]! < b.low[axis]! || b.high[axis]! < a.low[axis]!)
          return true;
      return false;
    }
    const geometries: IGeometry[] = [];
    const saved: Map<string, IAutoMovieRecoveryMetaball.IPart> = new Map();
    for (const [index, part] of artifact.parts.entries())
      saved.set(expected.ids[index]!, part);
    const ids: Set<string> = new Set([
      ...components.keys(),
      ...outputs.keys(),
      ...saved.keys(),
    ]);
    for (const id of ids) {
      const component: IAutoMovieRecoveryMetaball.IComponent | undefined = components.get(id);
      const part: IAutoMovieRecoveryMetaball.IPart | undefined = saved.get(id);
      const output: IAutoMovieRecoveryMetaball.ISurface | undefined = outputs.get(id);
      const topology: string[] = [];
      let original: IMetaballSurface | undefined;
      let generated: IMetaballSurface | undefined;
      if (!part) topology.push("Missing saved component.");
      else if (part.field === null) topology.push("Missing saved field.");
      if (!component) topology.push("Unexpected component.");
      else {
        try {
          original = prepareMetaballSurface(component.vertices, component.triangles,
            exactCoordinateAliases, sourceOrientationSign, registration.registration.metresPerUnit);
          topology.push(...original.diagnostics.map((s) => "Source: " + s));
        } catch (error) {
          topology.push("Source: " + String(error));
        }
      }
      if (!output?.mesh?.indices?.length) topology.push("Missing mesh.");
      else {
        try {
          generated = prepareMetaballSurface(metaballTriples(output.mesh.positions, 1),
            metaballTriples(output.mesh.indices, 1), false, 1, 1);
          topology.push(...generated.diagnostics);
          if (original && generated.euler !== original.euler)
            topology.push("Euler characteristic changed from " + original.euler + " to " + generated.euler);
        } catch (error) {
          topology.push("Mesh: " + String(error));
        }
      }
      const row: IAutoMovieRecoveryMetaball.IComparison = {
        id,
        topology,
        sourceToMesh: measureMetaballDeviation(original, generated, toleranceMm),
        meshToSource: measureMetaballDeviation(generated, original, toleranceMm),
      };
      if (generated && output?.mesh) {
        // Bounds belong to this comparison only. Re-read mutable replays on
        // the next call. Equal endpoints still require the strict predicate.
        const current: IGeometry = {
          row,
          mesh: output.mesh,
          low: generated.low,
          high: generated.high,
        };
        for (const other of geometries) {
          if (apart(other, current)) continue;
          other.query ??=
            AutoMovieGeometryMeshCrossingQuery.prepare(other.mesh);
          current.query ??=
            AutoMovieGeometryMeshCrossingQuery.prepare(current.mesh);
          if (other.query.crosses(current.query)) {
            other.row.topology.push("Intersects " + id);
            topology.push("Intersects " + other.row.id);
          }
        }
        geometries.push(current);
      }
      rows.push(row);
      if (row.sourceToMesh?.uncoveredMm2 || row.meshToSource?.uncoveredMm2)
        diagnostics.push(id + ": sampled deviation exceeds tolerance.");
      if (output?.extraction.length)
        diagnostics.push(id + ": incomplete extraction.");
    }
    for (const row of rows)
      for (const s of row.topology) diagnostics.push(row.id + ": " + s);
    return completeRecovery(
      operator,
      diagnostics.length ? "partial" : "complete",
      rows,
      diagnostics,
    );
  } catch (error) {
    return terminateRecovery(operator, "refused", [String(error)]);
  }
}

function sameRegistration(
  a: IAutoMovieRecoveryRegistration,
  b: IAutoMovieRecoveryRegistration,
): boolean {
  if (
    a.metresPerUnit !== b.metresPerUnit ||
    a.handedness !== b.handedness ||
    a.frame !== b.frame ||
    a.componentPolicy !== b.componentPolicy ||
    a.evaluatedPose !== b.evaluatedPose ||
    a.sourceToRegistered.length !== b.sourceToRegistered.length ||
    a.uncertainty.length !== b.uncertainty.length
  )
    return false;
  for (let i: number = 0; i < a.sourceToRegistered.length; ++i)
    if (a.sourceToRegistered[i] !== b.sourceToRegistered[i]) return false;
  for (let i: number = 0; i < a.uncertainty.length; ++i)
    if (a.uncertainty[i] !== b.uncertainty[i]) return false;
  return true;
}
