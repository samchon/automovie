import { AutoMovieGeometryDefaultJointAxes, AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type { IAutoMovieImplicitRegion, IAutoMovieMesh, IAutoMovieModel, IAutoMovieStagedMotion, IAutoMovieStagedSampleBody } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IAutoMovieRenderBody } from "../../../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyMotion } from "../../../scene/mesh/IAutoMovieRenderBodyMotion";
import { createSkinnedTubeModel } from "./createSkinnedTubeModel";
import { stageOne } from "./stageOne";

/**
 * Create a {@link createSkinnedTubeModel} whose halves touch when it folds, with the
 * motion that folds it to 140 degrees by the first second and opens it by the next.
 *
 * @param strained Whether the skin evens its strain too.
 */
export function foldStagedTube(strained: boolean = false): { readonly model: IAutoMovieModel; readonly staged: IAutoMovieRenderBody; readonly motion: IAutoMovieRenderBodyMotion } {
  const model: IAutoMovieModel = createSkinnedTubeModel("dual-quaternion");
  const { geometry } = model.parts[0]!;
  assert.equal(geometry.type, "mesh");
  const { mesh } = geometry as unknown as { readonly mesh: IAutoMovieMesh };
  const vertexRegions: number[] = Array.from({ length: mesh.positions.length / 3 }, (_, i): number => i < 16 * 8 ? 0 : i >= 16 * 9 ? 1 : -1);
  mesh.contact = {
    regions: [0, 1].map((region): IAutoMovieImplicitRegion => {
      const field: IAutoMovieImplicitRegion | null = AutoMovieGeometryImplicitSkinning.fitRegion(
        mesh.positions, mesh.normals!, vertexRegions.flatMap((of, i): number[] => of === region ? [i] : []),
        [0, region, 0, 0, region + 1, 0], [region === 1, region === 0], 40,
      );
      assert.ok(field);
      return field;
    }),
    vertexRegions, carriers: ["hips", "spine"], pairs: [[0, 1]], clearance: 0.00025,
  };
  if (strained) mesh.skin!.strain = { maximum: 2, radii: [0.2, 0.2] };

  const { flexion, abduction, twist } = AutoMovieGeometryDefaultJointAxes;
  const motion: IAutoMovieStagedMotion = stageOne({
    links: ["hips", "spine"],
    joints: [{ id: "spine", parent: "hips", child: "spine", frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: flexion, range: null, rest: 0 }] } }],
  }, [{ times: [0, 1, 2], coefficients: [0, 140, 0, 0, 140, -140, 0, 0] }]);
  const player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const { value: reader } = player;
  return {
    model,
    staged: {
      rig: motion.bodies[0]!.rig, skeleton: model.skeleton!,
      joints: [{ id: "spine", parts: [], axes: [
        { channel: "flexion", direction: flexion, unit: "deg", range: null },
        { channel: "abduction", direction: abduction, unit: "deg", range: null },
        { channel: "twist", direction: twist, unit: "deg", range: null },
      ] }],
    },
    motion: {
      motion, body: 0, interval: motion.interval,
      read: (second, side): IAutoMovieStagedSampleBody => reader.read({ second, side }).bodies[0]!,
    },
  };
}
