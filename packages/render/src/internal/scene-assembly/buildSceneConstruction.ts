import * as THREE from "three";

import type { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { markSceneHelper } from "../render-modes/markSceneHelper";
import type { IOwnedResource } from "./IOwnedResource";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { createResourceRetirement } from "./createResourceRetirement";

/**
 * Display caller-supplied generating polylines in model metres without
 * refitting by plain coordinate packing into `THREE.Line` / `THREE.LineLoop`
 * float buffers (no geometric fitting or fitted constants).
 *
 * Units and valid sizes: coordinates are in model metres (`[x, y, z]`);
 * `options.color` is a 24-bit RGB integer in `[0, 0xffffff]`; `options.maxPoints`
 * is a positive integer point budget (`>= 1`); each line has a unique non-empty
 * `id` and at least 3 points when closed or 2 when open. Closed lines omit the
 * repeated endpoint.
 *
 * Cost and limit behavior: time and GPU buffer memory grow linearly `O(min(N, maxPoints))`
 * in total declared point count `N`. When `N` exceeds `options.maxPoints`,
 * construction draws points and whole polylines in declared order up to
 * `options.maxPoints` (omitting any trailing polyline whose remaining budget is
 * below its minimum 2 or 3 points) and attaches a `"construction-point-budget"`
 * draw fault on the returned group reporting the omitted remainder.
 *
 * The builder owns one material and one geometry per drawn line, registers
 * allocations before attachment, and transfers an idempotent asynchronous
 * disposer. Public disposal attempts every owned resource; it does not certify
 * physical GPU-driver retirement. The caller owns mounting.
 */
export function buildSceneConstruction(
  props: AutoMovieRenderSceneLayout.IBuildConstructionProps,
): AutoMovieRenderSceneLayout.IConstructionDisplay {
  const { lines, options } = props;
  if (options.color < 0 || options.color > 0xffffff || options.maxPoints < 1)
    throw new Error(
      "Construction needs an explicit colour and positive point budget",
    );
  const names: Set<string> = new Set();
  for (let index: number = 0; index < lines.length; index++) {
    const line: (typeof lines)[number] = lines[index];
    if (
      !line ||
      !line.id ||
      names.has(line.id) ||
      line.points.length < (line.closed ? 3 : 2)
    )
      throw new Error(
        "Construction lines need unique identities and enough ordered points",
      );
    names.add(line.id);
    for (let point: number = 0; point < line.points.length; point++) {
      const position: [number, number, number] = line.points[point];
      if (position.length !== 3)
        throw new Error("Construction points need three metre coordinates");
    }
  }
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): AutoMovieRenderSceneLayout.IConstructionDisplay => {
      const object: THREE.Group = new THREE.Group();
      const material: THREE.LineBasicMaterial = own(
        new THREE.LineBasicMaterial({ color: options.color }),
      );
      const resources: Array<THREE.LineBasicMaterial | THREE.BufferGeometry> =
        [material];
      let remaining: number = options.maxPoints;
      let omittedPoints: number = 0;
      let omittedLines: number = 0;
      for (const line of lines) {
        const minPoints: number = line.closed ? 3 : 2;
        if (remaining < minPoints) {
          omittedPoints += line.points.length;
          ++omittedLines;
          continue;
        }
        const take: number = Math.min(line.points.length, remaining);
        remaining -= take;
        if (take < line.points.length) {
          omittedPoints += line.points.length - take;
          ++omittedLines;
        }
        const geometry: THREE.BufferGeometry = own(new THREE.BufferGeometry());
        resources.push(geometry);
        const positions: Float32Array = new Float32Array(take * 3);
        for (let i: number = 0; i < take; ++i) {
          const point: [number, number, number] = line.points[i]!;
          const base: number = i * 3;
          positions[base] = point[0];
          positions[base + 1] = point[1];
          positions[base + 2] = point[2];
        }
        geometry.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(positions, 3),
        );
        const drawable: THREE.Line = line.closed
          ? new THREE.LineLoop(geometry, material)
          : new THREE.Line(geometry, material);
        drawable.name = line.id;
        object.add(drawable);
      }
      if (omittedPoints > 0)
        setDrawFault(object, {
          code: "construction-point-budget",
          message: `Construction omitted ${omittedPoints} point(s) across ${omittedLines} line(s) beyond maxPoints (${options.maxPoints}).`,
        });
      markSceneHelper(object);
      return {
        object,
        dispose: createResourceRetirement(
          resources.map(
            (
              resource: THREE.LineBasicMaterial | THREE.BufferGeometry,
            ): (() => void) =>
              (): void =>
                resource.dispose(),
          ),
        ),
      };
    },
  );
}
