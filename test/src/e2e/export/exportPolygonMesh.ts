import type {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Reflect registered modules into the independent recipient's skinned fixture.
 *
 * @todo Waits for `human` to publish the figure in the frame of every other model:
 *   metres, Y up and Z forward. Then the modules are read as they are, here and in
 *   `checkPolygonExport`, `createExportWalker` and `test_sdk_human_export`.
 */
export function exportPolygonMesh(
  skeleton: IAutoMovieSkeleton,
  modules: readonly IModule[],
): IAutoMovieMesh {
  const joints = skeleton.bones.map(({ bone }) => bone);
  const indices: number[] = [];
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  // Independently exchange forward and left for the delivery basis.
  for (const module of modules) {
    const vertices = module.positions;
    const joint: number = joints.indexOf(module.carrier);
    assert.ok(joint >= 0, module.bone);
    const offset: number = positions.length / 3;
    for (let i = 0; i < vertices.length; i += 3) {
      positions.push(vertices[i + 2]!, vertices[i + 1]!, vertices[i]!);
      boneIndices.push(joint, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    // Baking the reflected display frame reverses the triangle winding.
    const faces: readonly number[] = module.indices;
    for (let i = 0; i < faces.length; i += 3)
      indices.push(offset + faces[i]!, offset + faces[i + 2]!, offset + faces[i + 1]!);
  }
  return {
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: { joints, boneIndices, weights },
  };
}

interface IModule {
  readonly bone: string;
  readonly carrier: AutoMovieHumanoidBone;
  readonly positions: readonly number[];
  readonly indices: readonly number[];
}
