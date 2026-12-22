import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  heldPose,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/posture/AutoMovieMotionHumanPosture.test.ts",
  line: 17,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("compiler humanoid collider placement and signed gaps", () => {
  test("publishes posed physical shapes and computes deterministic signed rigid gaps", () => {
    const compiler = motionSession();
    const probe: IAutoMoviePhysicalShape = {
      id: "probe",
      kind: "sphere",
      material: "rubber",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      radius: 0.05,
    };
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "posture-colliders",
      location,
      performers: [humanPerformer(location, "a", [heldPose("stand", 0.5)])],
      props: [
        {
          id: "farProbe",
          location,
          frame: { position: { x: 4, y: 1, z: 0 }, rotation: IDENTITY },
          points: {},
          fixed: true,
        },
        {
          id: "nearProbe",
          location,
          frame: { position: { x: 0, y: 1.25, z: 0 }, rotation: IDENTITY },
          points: {},
          fixed: true,
        },
      ],
    };
    const prepared = compiler.motion.author.prepare(performance, { shapes: ["a"], keypoints: ["a"] });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const sample = readPerformance(prepared.value, 0.25);
    assert.ok(sample.shapes.length > 0);
    const chest = sample.performers[0]!.bones![AutoMovieGeometryBoneIndex.chest]!;
    assert.ok(Number.isFinite(chest.worldPosition.y));

    const far = compiler.motion.audit.rigidGap(prepared.value, {
      subject: "a",
      bones: ["chest"],
      prop: "farProbe",
      shape: probe,
      instant: { filmSecond: 0.25 },
    });
    const near = compiler.motion.audit.rigidGap(prepared.value, {
      subject: "a",
      bones: ["chest"],
      prop: "nearProbe",
      shape: probe,
      instant: { filmSecond: 0.25 },
    });
    const repeat = compiler.motion.audit.rigidGap(prepared.value, {
      subject: "a",
      bones: ["chest"],
      prop: "farProbe",
      shape: probe,
      instant: { filmSecond: 0.25 },
    });
    if (!far.success) assert.fail(JSON.stringify(far.errors));
    if (!near.success) assert.fail(JSON.stringify(near.errors));
    if (!repeat.success) assert.fail(JSON.stringify(repeat.errors));
    assert.ok(far.value > 1, `far gap ${far.value} m`);
    assert.ok(near.value < far.value, `near ${near.value} m vs far ${far.value} m`);
    assert.equal(repeat.value, far.value);
  });
});
