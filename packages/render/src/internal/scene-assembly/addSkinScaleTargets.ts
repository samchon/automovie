import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { skinScaleTarget } from "../skeletal-pose/skinScaleTarget";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

/**
 * Give a skinned part a morph target for each of its axes along which an output of the
 * model scales it.
 *
 * The joints alone place a skin, so the scale of its node changes nothing. A scale by
 * `1 + w` moves the rest place of every vertex by `w` times its coordinate along the axis,
 * which is a morph target without any error. The normal turns by the first order of `w`.
 * Such a target reaches the contacts, the shadows and the bounds of the skin by the way
 * that every other one takes.
 */
export function addSkinScaleTargets(
  part: IAutoMovieModelPart,
  outputs: readonly IAutoMovieModelOutput[],
): IAutoMovieModelPart {
  if (part.attachedBone !== null || part.geometry.type !== "mesh") return part;
  const { mesh }: { readonly mesh: IAutoMovieMesh } = part.geometry;
  if (mesh.skin === null && mesh.partSkin === undefined) return part;
  const axes: ReadonlySet<Axis> = new Set(
    outputs.flatMap(({ to }): readonly Axis[] =>
      to.type === "scale" && to.part === part.id ? [to.axis] : [],
    ),
  );
  if (!axes.size) return part;

  const buffers: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(mesh);
  const positions: Float32Array = Float32Array.from(
    buffers?.positions ?? mesh.positions,
  );
  const normals: ArrayLike<number> = buffers?.normals ?? mesh.normals ??
    AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
      positions,
      buffers?.indices ?? mesh.indices,
    );
  const made: readonly IAutoMovieMeshMorphTarget[] = [...axes].map(
    (axis): IAutoMovieMeshMorphTarget => ({
      name: skinScaleTarget({ part: part.id, axis }),
      positions: along(positions, axis, 1),
      normals: along(normals, axis, -1),
    }),
  );
  // The fields that are still packed stay packed.
  const scaled: IAutoMovieMesh = Object.defineProperties(
    {} as IAutoMovieMesh,
    Object.getOwnPropertyDescriptors(mesh),
  );
  Object.defineProperty(scaled, "targets", {
    value: [...(mesh.targets ?? []), ...made],
    enumerable: true, writable: true, configurable: true,
  });
  return { ...part, geometry: { ...part.geometry, mesh: scaled } };
}

type Axis = "x" | "y" | "z";

/** The part of each vector that lies along an axis, times a sign. */
function along(
  vectors: ArrayLike<number>,
  axis: Axis,
  sign: number,
): Float32Array {
  const offset: number = { x: 0, y: 1, z: 2 }[axis];
  const out: Float32Array = new Float32Array(vectors.length);
  for (let at: number = offset; at < out.length; at += 3)
    out[at] = sign * vectors[at]!;
  return out;
}
