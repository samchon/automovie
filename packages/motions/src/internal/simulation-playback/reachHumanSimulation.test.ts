import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import { reachHumanSimulation } from "./reachHumanSimulation";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("reachHumanSimulation", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hipsSegment = body.profile.segments.find(({ bone }) => bone === "hips")!;
  const profile: IAutoMoviePhysicalProfile = {
    ...body.profile,
    segments: [hipsSegment],
    joints: [],
  };

  test("expands the segment bounding box by stature plus coasting margin while keeping the floor at minimum.y", () => {
    // 2 steps at 2 Hz => duration = 1 s; root moves from x=0 to x=1 to x=2 => max speed = 2 m/s.
    const targets: readonly Record<string, IAutoMovieRigidTransform>[] = [
      { hips: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY } },
      { hips: { position: { x: 1, y: 1, z: 0 }, rotation: IDENTITY } },
      { hips: { position: { x: 2, y: 1, z: 0 }, rotation: IDENTITY } },
    ];
    const member: IHumanSimulationMember = {
      subject: "actor",
      body,
      profile,
      riders: [[-1]],
      targets,
      impulseFrames: [],
    };
    const impulseMag: number = 50;
    const box = reachHumanSimulation(
      [member],
      [
        {
          body: "actor",
          step: 1,
          bone: "hips",
          impulse: { x: 30, y: 40, z: 0 },
          point: { x: 1, y: 1, z: 0 },
        },
      ],
      2,
      0.2,
    );
    const expectedMargin: number =
      body.measure.stature + (impulseMag / body.profile.mass + 2) * 1;
    assert.ok(Math.abs(box.minimum.x - (0 - expectedMargin)) < 1e-9);
    assert.ok(Math.abs(box.maximum.x - (2 + expectedMargin)) < 1e-9);
    assert.ok(Math.abs(box.minimum.y - 0.2) < 1e-12);
    assert.ok(Math.abs(box.maximum.y - (1 + expectedMargin)) < 1e-9);
    assert.ok(Math.abs(box.minimum.z - (0 - expectedMargin)) < 1e-9);
    assert.ok(Math.abs(box.maximum.z - (0 + expectedMargin)) < 1e-9);
  });
});
