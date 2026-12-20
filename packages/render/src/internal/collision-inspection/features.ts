import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import * as THREE from "three";

import type { IFeaturesResult } from "./IFeaturesResult";

/**
 * The defining points and full thickness of a shape in its own frame.
 */
export function features(shape: IAutoMoviePhysicalShape): IFeaturesResult {
  switch (shape.kind) {
    case "sphere":
      return { points: [new THREE.Vector3()], thickness: 2 * shape.radius };
    case "capsule":
      return {
        points: [
          new THREE.Vector3(0, -shape.halfLength, 0),
          new THREE.Vector3(0, shape.halfLength, 0),
        ],
        thickness: 2 * shape.radius,
      };
    case "box": {
      const h = shape.halfExtents;
      return {
        points: AutoMovieGeometryVector3.boxCorners(
          { x: -h.x, y: -h.y, z: -h.z },
          { x: h.x, y: h.y, z: h.z },
        ).map((p) => new THREE.Vector3(p.x, p.y, p.z)),
        thickness: 2 * Math.min(h.x, h.y, h.z),
      };
    }
    case "hull": {
      const box: THREE.Box3 = new THREE.Box3().setFromPoints(
        shape.points.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
      );
      const size: THREE.Vector3 = box.getSize(new THREE.Vector3());
      return {
        points: shape.points.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
        thickness: Math.min(size.x, size.y, size.z),
      };
    }
  }
}
