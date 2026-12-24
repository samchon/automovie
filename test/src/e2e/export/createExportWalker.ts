import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain, AutoMovieMotionHumanGait } from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import { performanceTimes } from "../../internal/export/performanceTimes";
import type { IExportPlay } from "./IExportPlay";
import { exportPolygonMesh } from "./exportPolygonMesh";
import { prepareExportPlay } from "./prepareExportPlay";

/** Walk an edited person with every rigid polygon module attached. */
export function createExportWalker(compiler: AutoMovieCompiler, recipient: string): IExportPlay {
  const human: IAutoMovieHumanInput = structuredClone(sdkBody("walker"));
  human.parameters!.head.face.intercanthalWidth += 4;
  const { id: subject, location } = human;
  const body = compiler.model.product(human, { type: "humanoid" });
  if (!body.success) assert.fail(JSON.stringify(body.errors));
  const { skeleton } = body.value;
  const modules = (pose?: IAutoMoviePose): IAutoMovieModelProducts["polygonModules"] => {
    const result = compiler.model.product(human, { type: "polygonModules", ...(pose ? { pose } : {}) });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  const take = compiler.motion.author.prepare({
    type: "performance", id: "walk", location,
    performers: [{
      id: subject, location, seed: "walk",
      source: {
        type: "spawn", subject: human,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: AutoMovieMotionHumanChain.subject(subject).play({
        id: "cross", location,
        ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }),
      }).actions,
    }],
  }, { keypoints: [subject] });
  if (!take.success) assert.fail(JSON.stringify(take.errors));
  const performance = take.value;
  const actor = (filmSecond: number) => {
    const sample = performance.read({ filmSecond });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    return sample.value.performers[0]!;
  };
  const rest: IAutoMovieModelProducts["polygonModules"] = modules();
  const model: IAutoMovieModel = {
    id: subject, name: null, origin: "generated", skeleton, body: null, asset: null, materials: [],
    parts: [{
      id: "body", name: null, attachedBone: null, material: null, transform: null,
      geometry: { type: "mesh", mesh: exportPolygonMesh(skeleton, rest) },
    }],
  };
  const played: IPlayedModel = {
    model,
    duration: performance.interval.end,
    times: performanceTimes(performance),
    read(seconds: number): IPlayedModel.IFrame {
      const { root, bones } = actor(seconds);
      assert.ok(bones);
      return {
        root: { translation: root.position, rotation: root.rotation },
        joints: skeleton.bones.map(({ bone }): IAutoMovieQuaternion =>
          bones[AutoMovieGeometryBoneIndex[bone]]!.localRotation),
      };
    },
  };
  // The posed modules come from the body itself, apart from the recipient's binding.
  return prepareExportPlay("walking person", played, recipient, (seconds: number): number[] => {
    const { root, motion } = actor(seconds);
    const pose = motion?.pose;
    assert.ok(pose && !pose.compression);
    const posed = modules({ ...pose, root: AutoMovieGeometryTransform.of(root.position, root.rotation) });
    assert.equal(posed.length, rest.length);
    return posed.flatMap(({ bone, positions }, index: number): number[] => {
      assert.equal(bone, rest[index]!.bone);
      assert.equal(positions.length, rest[index]!.positions.length);
      const vertices: number[] = [];
      for (let i: number = 0; i < positions.length; i += 3)
        vertices.push(positions[i + 2]!, positions[i + 1]!, positions[i]!);
      return vertices;
    });
  });
}
