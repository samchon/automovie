import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import * as THREE from "three";

/**
 * The defining points of a shape in its own frame.
 */
export function features(shape: IAutoMoviePhysicalShape): THREE.Vector3[] {
  switch (shape.kind) {
    case "sphere":
      return [new THREE.Vector3()];
    case "capsule":
      return [
        new THREE.Vector3(0, -shape.halfLength, 0),
        new THREE.Vector3(0, shape.halfLength, 0),
      ];
    case "box": {
      const h = shape.halfExtents;
      return AutoMovieGeometryVector3.boxCorners(
        { x: -h.x, y: -h.y, z: -h.z },
        { x: h.x, y: h.y, z: h.z },
      ).map((p) => new THREE.Vector3(p.x, p.y, p.z));
    }
    case "hull":
      return shape.points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
  }
}
