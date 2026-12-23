import * as THREE from "three";

import type { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { markSceneHelper } from "../render-modes/markSceneHelper";
import type { IOwnedResource } from "./IOwnedResource";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { createResourceRetirement } from "./createResourceRetirement";

/**
 * Display caller-supplied generating polylines in model metres without
 * refitting. Closed lines omit the repeated endpoint. The builder owns one
 * material and one geometry per line, registers allocations before attachment
 * and transfers an idempotent asynchronous disposer. Public disposal attempts
 * every owned resource; it does not certify physical GPU-driver retirement.
 * The caller owns mounting.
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
  let count: number = 0;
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
    count += line.points.length;
    if (count > options.maxPoints)
      throw new Error("Construction point population exceeds maxPoints");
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
      for (const line of lines) {
        const geometry: THREE.BufferGeometry = own(new THREE.BufferGeometry());
        resources.push(geometry);
        const positions: Float32Array = new Float32Array(
          line.points.length * 3,
        );
        for (let i: number = 0; i < line.points.length; ++i) {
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
