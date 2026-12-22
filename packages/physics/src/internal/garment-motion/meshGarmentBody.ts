import {
  AutoMovieGeometryPhysicalHullFaces as Faces,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import type { IGarmentBodyMesh } from "./IGarmentBodyMesh";

/** Meridians, and steps from the equator to a pole, of a round shape's polyhedron. */
const MERIDIANS: number = 8;
const PARALLELS: number = 2;

/**
 * Draw the surface of a convex shape for the cloth that lies on it. A round shape
 * becomes the polyhedron around it, so a cloth clear of the mesh is clear of the
 * shape.
 */
export function meshGarmentBody(shape: IAutoMoviePhysicalShape): IGarmentBodyMesh {
  const hull = shape.kind === "hull" && shape.hull ? shape.hull : Faces.build(corners(shape), false);
  const place = Rigid.preparePoint(shape.transform);
  const slots: Map<IAutoMovieVector3, number> = new Map();
  const names: Map<string, number> = new Map();
  const points: IAutoMovieVector3[] = [];
  const slot = (point: IAutoMovieVector3): number => {
    const known: number | undefined = slots.get(point);
    if (known !== undefined) return known;
    const name: string = `${point.x},${point.y},${point.z}`;
    const at: number = names.get(name) ?? points.push(place(point)) - 1;
    names.set(name, at);
    slots.set(point, at);
    return at;
  };
  const indices: number[] = [];
  for (const { loop } of hull.faces)
    for (let i: number = 2; i < loop.length; ++i)
      indices.push(slot(loop[0]!), slot(loop[i - 1]!), slot(loop[i]!));
  return { points, indices };
}

function corners(shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] {
  if (shape.kind === "hull") return shape.points;
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    return [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => ({ x: a * x, y: b * y, z: c * z }))));
  }
  const half: number = shape.kind === "capsule" ? shape.halfLength : 0;
  const ball: IAutoMovieVector3[] = [{ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }];
  for (let i: number = 1 - PARALLELS; i < PARALLELS; ++i) {
    const latitude: number = i * Math.PI / (2 * PARALLELS);
    for (let j: number = 0; j < MERIDIANS; ++j) {
      const longitude: number = 2 * Math.PI * j / MERIDIANS;
      ball.push({
        x: Math.cos(latitude) * Math.cos(longitude), y: Math.sin(latitude), z: Math.cos(latitude) * Math.sin(longitude),
      });
    }
  }
  // Its faces touch the round shape instead of cutting into it.
  const scale: number = shape.radius / Faces.build(ball, false).depth;
  return ball.flatMap(({ x, y, z }) => (y === 0 && half > 0 ? [-half, half] : [y < 0 ? -half : half])
    .map((shift) => ({ x: scale * x, y: scale * y + shift, z: scale * z })));
}
