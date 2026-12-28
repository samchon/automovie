import type {
  IAutoMovieInspectionDrawable,
  IAutoMovieMark,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IAutoMovieRenderInspectionPath } from "../../scene/inspection/IAutoMovieRenderInspectionPath";
import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { expandInspectionBox } from "./expandInspectionBox";

/** Measure nonempty path bounds in first-seen object-then-mark order. */
export function measureInspectionPaths(
  props: AutoMovieRenderInspectionGeometry.IMeasurePathsProps,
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

  const point: THREE.Vector3 = new THREE.Vector3();
  const chosen: IAutoMovieRenderInspectionPath[] = props.objects.filter(
    ({ path }): boolean => props.choose(path),
  );
  const roots: Map<THREE.Object3D, THREE.Box3> = new Map();
  for (const { object } of chosen)
    if (!roots.has(object)) roots.set(object, new THREE.Box3());

  // A path starts a fresh visibility walk below a hidden ancestor.
  const covered: Map<THREE.Object3D, boolean> = new Map();
  function selectedAbove(object: THREE.Object3D | null): boolean {
    if (object === null || !object.visible) return false;
    if (roots.has(object)) return true;
    const prior: boolean | undefined = covered.get(object);
    if (prior !== undefined) return prior;
    const selected: boolean = selectedAbove(object.parent);
    covered.set(object, selected);
    return selected;
  }
  function collect(object: THREE.Object3D, target: THREE.Box3): void {
    if (!object.visible) return;
    const own: THREE.Box3 = roots.get(object) ?? target;
    expandInspectionBox(object, own, point);
    for (const child of object.children) collect(child, own);
    if (own !== target) target.union(own);
  }
  for (const [object, target] of roots) {
    if (selectedAbove(object.parent)) continue;
    updateWorldPlacement(object, true);
    collect(object, target);
  }
  // Join in input order even when a child was listed before its parent.
  for (const { path, object } of chosen) {
    const measured: THREE.Box3 = roots.get(object)!;
    if (!measured.isEmpty()) box(path).union(measured);
  }

  const placement: THREE.Matrix4 = new THREE.Matrix4();
  const instance: THREE.Matrix4 = new THREE.Matrix4();
  for (const { mark, anchor } of props.marks) {
    if (!props.choose(mark.path)) continue;
    placement.identity();
    if (anchor !== null) {
      updateWorldPlacement(anchor);
      placement.copy(anchor.matrixWorld);
      if (isInstancedMesh(anchor) && anchor.count > 0) {
        readInstancePlacement(anchor, 0, instance);
        placement.multiply(instance);
      }
    }
    const target: THREE.Box3 = box(mark.path);
    const shape: IAutoMovieMark.IShape = mark.shape;
    if (shape.type === "arrows") {
      const origins: readonly number[] = shape.origins;
      const vectors: readonly number[] = shape.vectors;
      for (let i: number = 0; i + 2 < origins.length; i += 3) {
        const ox: number = origins[i]!;
        const oy: number = origins[i + 1]!;
        const oz: number = origins[i + 2]!;
        target.expandByPoint(point.set(ox, oy, oz).applyMatrix4(placement));
        target.expandByPoint(
          point
            .set(ox + vectors[i]!, oy + vectors[i + 1]!, oz + vectors[i + 2]!)
            .applyMatrix4(placement),
        );
      }
    } else {
      const list: readonly number[] = shape.points;
      for (let i: number = 0; i + 2 < list.length; i += 3)
        target.expandByPoint(
          point
            .set(list[i]!, list[i + 1]!, list[i + 2]!)
            .applyMatrix4(placement),
        );
    }
  }

  const result: IAutoMovieInspectionDrawable[] = [];
  for (const [path, found] of boxes) {
    if (found.isEmpty()) continue;
    result.push({
      path,
      min: { x: found.min.x, y: found.min.y, z: found.min.z },
      max: { x: found.max.x, y: found.max.y, z: found.max.z },
    });
  }
  return result;
}
