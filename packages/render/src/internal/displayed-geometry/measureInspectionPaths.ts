import type {
  IAutoMovieInspectionDrawable,
  IAutoMovieMark,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IMeasureInspectionPathsProps } from "./IMeasureInspectionPathsProps";
import { measureInspectionBounds } from "./measureInspectionBounds";

/**
 * Measure each chosen path's drawn object and mark bounds in world space.
 *
 * @param props Drawn objects and marks with their paths and anchors, plus the
 *   path predicate.
 * @returns Nonempty measured bounds in first-seen object-then-mark order.
 */
export function measureInspectionPaths(
  props: IMeasureInspectionPathsProps,
): IAutoMovieInspectionDrawable[] {
  const boxes: Map<string, THREE.Box3> = new Map<string, THREE.Box3>();
  function box(path: string): THREE.Box3 {
    let found: THREE.Box3 | undefined = boxes.get(path);
    if (found === undefined) {
      found = new THREE.Box3();
      boxes.set(path, found);
    }
    return found;
  }

  for (const { path, object } of props.objects) {
    if (!props.choose(path)) continue;
    const measured: IMeasureInspectionPathsMeasured | null =
      measureInspectionBounds(object);
    if (measured !== null)
      box(path)
        .expandByPoint(vector(measured.min))
        .expandByPoint(vector(measured.max));
  }

  const point: THREE.Vector3 = new THREE.Vector3();
  const placement: THREE.Matrix4 = new THREE.Matrix4();
  for (const { mark, anchor } of props.marks) {
    if (!props.choose(mark.path)) continue;
    placement.identity();
    if (anchor !== null) {
      anchor.updateWorldMatrix(true, false);
      placement.copy(anchor.matrixWorld);
      if (
        AutoMovieRenderThreeKind.isInstancedMesh(anchor) &&
        anchor.count > 0
      ) {
        const instance: THREE.Matrix4 = new THREE.Matrix4();
        anchor.getMatrixAt(0, instance);
        placement.multiply(instance);
      }
    }
    const target: THREE.Box3 = box(mark.path);
    const shape: IAutoMovieMark.IShape = mark.shape;
    const lists: number[][] =
      shape.type === "arrows"
        ? [
            shape.origins,
            shape.origins.map(
              (value: number, i: number): number => value + shape.vectors[i]!,
            ),
          ]
        : [shape.points];
    for (const list of lists)
      for (let i: number = 0; i + 2 < list.length; i += 3)
        target.expandByPoint(
          point
            .set(list[i]!, list[i + 1]!, list[i + 2]!)
            .applyMatrix4(placement),
        );
  }

  return [...boxes]
    .filter(([, found]: [string, THREE.Box3]): boolean => !found.isEmpty())
    .map(
      ([path, found]: [string, THREE.Box3]): {
        path: string;
        min: IAutoMovieVector3;
        max: IAutoMovieVector3;
      } => ({
        path,
        min: { x: found.min.x, y: found.min.y, z: found.min.z },
        max: { x: found.max.x, y: found.max.y, z: found.max.z },
      }),
    );
}

/*
 * A three.js vector from a plain one.
 */
function vector(value: IAutoMovieVector3): THREE.Vector3 {
  return new THREE.Vector3(value.x, value.y, value.z);
}

interface IMeasureInspectionPathsMeasured {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}
