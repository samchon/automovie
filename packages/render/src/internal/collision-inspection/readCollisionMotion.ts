import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";
import type { ICollisionMotionPose } from "./ICollisionMotionPose";

/*
 * Read the feature points, world box and thickness of one collision part at one
 * placed instant, for comparing its motion between instants.
 *
 * A shape's features are its defining points: a sphere's centre, a capsule's
 * axis ends, a box's corners or a hull's points, placed by the collider pose
 * and the shape transform. An envelope's features are its eight corners.
 * Thickness is the part's smallest full extent.
 * Parameter part: A collected part.
 * Returns: Its pose, or null when the part has no geometry.
 */
export function readCollisionMotion(
  part: IAutoMovieSceneCollision.IPart,
): ICollisionMotionPose | null {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
  if (geometry === null) return null;
  if (geometry.kind === "envelope") {
    const { min, max } = geometry.bounds;
    return {
      points: corners(min, max),
      box: geometry.bounds,
      thickness: Math.min(max.x - min.x, max.y - min.y, max.z - min.z),
    };
  }
  const { pose, shape } = geometry.collider;
  const place: THREE.Matrix4 = new THREE.Matrix4()
    .compose(
      new THREE.Vector3(pose.position.x, pose.position.y, pose.position.z),
      new THREE.Quaternion(
        pose.rotation.x,
        pose.rotation.y,
        pose.rotation.z,
        pose.rotation.w,
      ),
      new THREE.Vector3(1, 1, 1),
    )
    .multiply(
      new THREE.Matrix4().compose(
        new THREE.Vector3(
          shape.transform.position.x,
          shape.transform.position.y,
          shape.transform.position.z,
        ),
        new THREE.Quaternion(
          shape.transform.rotation.x,
          shape.transform.rotation.y,
          shape.transform.rotation.z,
          shape.transform.rotation.w,
        ),
        new THREE.Vector3(1, 1, 1),
      ),
    );
  const local: IReadCollisionMotionLocal = features(shape);
  return {
    points: local.points.map(
      (point: THREE.Vector3): { x: number; y: number; z: number } => {
        const world: THREE.Vector3 = point.applyMatrix4(place);
        return { x: world.x, y: world.y, z: world.z };
      },
    ),
    box: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
    thickness: local.thickness,
  };
}

/*
 * The defining points and full thickness of a shape in its own frame.
 */
function features(shape: IAutoMoviePhysicalShape): IFeaturesResult {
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
        points: corners(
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

/*
 * The eight corners of a box in a fixed order.
 */
function corners(min: ICornersMin, max: ICornersMax): ICornersResultItem[] {
  const out: ICornersOutItem[] = [];
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z]) out.push({ x, y, z });
  return out;
}

interface IReadCollisionMotionLocal {
  points: THREE.Vector3[];
  thickness: number;
}

interface IFeaturesResult {
  points: THREE.Vector3[];
  thickness: number;
}

interface ICornersMin {
  x: number;
  y: number;
  z: number;
}

interface ICornersMax {
  x: number;
  y: number;
  z: number;
}

interface ICornersResultItem {
  x: number;
  y: number;
  z: number;
}

interface ICornersOutItem {
  x: number;
  y: number;
  z: number;
}
