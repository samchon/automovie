import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { IInstancePickObservation } from "../diagnostic-overlays/IInstancePickObservation";
import { pickInspection } from "../diagnostic-overlays/pickInspection";
import type { IFramePicks } from "./IFramePicks";
import type { IObservedInstancePart } from "./IObservedInstancePart";
import { digestRigidCorners } from "./digestRigidCorners";

/**
 * Keep only sources actually hit in this view. A repeated point is idempotent.
 * Ordinary hits with the same path and distinct copies invalidate correspondence.
 * Without a capture scope, answer the picks without sampling source evidence.
 */
export function readFramePicks(
  scene: THREE.Scene,
  camera: THREE.Camera,
  points: readonly IAutoMovieInspectionPickPoint[],
  scope?: string,
  describers?: readonly IAutoMovieRenderPickDescriber[],
): IFramePicks {
  function pick(
    point: IAutoMovieInspectionPickPoint,
  ): IAutoMovieInspectionPick {
    return pickInspection(
      {
        scene,
        camera,
        point,
        ...(describers === undefined ? {} : { describers }),
      },
      scope ? observe : undefined,
    );
  }
  if (!scope) return { picks: points.map(pick) };

  const observed: Map<string, IObservedInstancePart | null> = new Map();
  // Visible instances of one batch draw the same ranges and rest buffers.
  // Cache the digest only within this settled frame, never across edits.
  const rest: Map<THREE.BufferGeometry, Map<number, string>> = new Map();
  function observe(
    surface: IInspectionSurface,
    instance?: IInstancePickObservation,
  ): void {
    const { path } = surface;
    const previous: IObservedInstancePart | null | undefined = observed.get(
      path,
    );
    if (previous === null) return;
    if (instance === undefined) {
      observed.set(path, null);
      return;
    }
    const { mesh, source, index, world } = instance;
    if (previous !== undefined) {
      if (previous.mesh !== mesh || previous.index !== index)
        observed.set(path, null);
      return;
    }
    let ranges: Map<number, string> | undefined = rest.get(mesh.geometry);
    if (ranges === undefined) {
      ranges = new Map();
      rest.set(mesh.geometry, ranges);
    }
    let digest: string | undefined = ranges.get(instance.start);
    if (digest === undefined) {
      digest = digestRigidCorners(surface);
      ranges.set(instance.start, digest);
    }
    const inputs: Record<string, string | null> = {
      placement: JSON.stringify(world.elements),
      tier: source.tier,
      runtimeModel: source.runtimeModel,
      restSurface: digest,
      material: null,
    };
    if (source.prototype !== undefined) inputs.prototype = source.prototype;
    if (mesh.instanceColor !== null) {
      const color: THREE.Color = new THREE.Color();
      mesh.getColorAt(index, color);
      inputs.instanceColor = JSON.stringify(color.toArray());
    }
    observed.set(path, { mesh, index, part: { path, inputs } });
  }
  const picks: IAutoMovieInspectionPick[] = points.map(pick);
  const parts: IAutoMovieInspectionDiagnostics.IPart[] = [];
  for (const entry of observed.values())
    if (entry !== null) parts.push(entry.part);
  if (parts.length === 0) return { picks };
  parts.sort(
    (
      a: IAutoMovieInspectionDiagnostics.IPart,
      b: IAutoMovieInspectionDiagnostics.IPart,
    ): number =>
      AutoMovieGeometryText.compareCodeUnits(a.path, b.path),
  );
  const pose: string = JSON.stringify(
    parts.map(({ path, inputs }) => [path, inputs.placement]),
  );
  return { picks, instanceInspection: { scope, model: { pose, parts } } };
}
