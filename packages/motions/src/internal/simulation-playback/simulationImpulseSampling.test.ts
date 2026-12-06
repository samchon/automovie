import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanForceSite,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { placeHumanSimulationImpulses } from "./placeHumanSimulationImpulses";
import { prepareSites } from "./place-human-simulation-impulses/prepareSites";
import { sampleHumanSimulationTargets } from "./sampleHumanSimulationTargets";

test("samples extra impulse bones only at their opening steps and retains only the sites", async () => {
  const body = await humanFixtureBody("m-average");
  const clocks: number[] = [];
  const distalReads: number[] = [];
  const requests: (readonly AutoMovieHumanoidBone[])[] = [];
  const distal = "leftIndexDistal";
  const display: IAutoMovieMotionHumanPerformance.IDisplayedPerformer = {
    body,
    prepareBones(requested) {
      assert.ok(requested);
      requests.push(requested);
      return (time: number): IAutoMovieResolvedBones => {
        clocks.push(time);
        if (requested.includes(distal)) distalReads.push(time);
        const bones: IAutoMovieResolvedBone[] = [];
        for (const bone of requested)
          bones[AutoMovieEngineBoneIndex[bone]] = {
            bone,
            localRotation: { x: 0, y: 0, z: 0, w: 1 },
            worldRotation: { x: 0, y: 0, z: 0, w: 1 },
            worldPosition: { x: time, y: 3, z: 4 },
          };
        return bones;
      };
    },
  };
  const point: IAutoMovieHumanForceSite = {
    type: "bone",
    bone: distal,
    point: { x: 0.25, y: -0.5, z: 0.125 },
  };
  const region: IAutoMovieHumanForceSite = { type: "region", region: "sternum" };
  const kick = { x: 1, y: 2, z: 3 };
  const force = (
    subject: string,
    time: number,
    at: IAutoMovieHumanForceSite,
  ): IAutoMovieMotionHumanImpulse => ({
    kind: "impulse", subject, time, at, impulse: kick,
  });
  const forces: readonly IAutoMovieMotionHumanForce[] = [
    force("actor", 2.99, point),
    force("actor", 1.99, point),
    force("actor", 2.25, region),
    force("actor", 2, point),
    force("actor", 2.1, point),
    force("actor", 3, point),
    force("other", 2.1, point),
    {
      kind: "sustained", subject: "actor", start: 2, end: 3, at: point,
      force: { type: "constant", value: kick },
    },
  ];
  const clock = { start: 2, count: 4, rate: 4 };
  const { sites, demands } = prepareSites(
    forces,
    [{ subject: "actor", displayed: display }],
    clock,
  );
  const sampled = sampleHumanSimulationTargets(display, demands[0]!, clock);
  assert.deepEqual(clocks, [2, 2.25, 2.5, 2.75, 3]);
  assert.deepEqual(distalReads, [2, 2.75]);
  assert.equal(requests.length, 2);
  assert.ok(!requests[0]!.includes(distal));
  assert.deepEqual(requests[1], [...requests[0]!, distal]);
  const surface = body.surfaces.regions.sternum;
  assert.deepEqual(Object.keys(sampled.impulseFrames), ["0", "1", "3"]);
  assert.deepEqual(
    Array.from(sampled.impulseFrames, (row) =>
      row?.flatMap((bone) => (bone === undefined ? [] : [bone.bone])),
    ),
    [[distal], [surface.bone], undefined, [distal]],
  );
  assert.deepEqual(
    sampled.targets.map(({ hips }) => hips!.position),
    [2, 2.25, 2.5, 2.75, 3].map((x) => ({ x, y: 3, z: 4 })),
  );
  const result = placeHumanSimulationImpulses(sites, [
    { subject: "actor", body, ...sampled },
  ]);
  assert.deepEqual(result, [
    { body: "actor", step: 4, bone: "leftLowerArm", impulse: kick, point: { x: 3, y: 2.5, z: 4.125 } },
    { body: "actor", step: 2, bone: surface.bone, impulse: kick,
      point: { x: 2.25 + surface.point.x, y: 3 + surface.point.y, z: 4 + surface.point.z } },
    { body: "actor", step: 1, bone: "leftLowerArm", impulse: kick, point: { x: 2.25, y: 2.5, z: 4.125 } },
    { body: "actor", step: 1, bone: "leftLowerArm", impulse: kick, point: { x: 2.25, y: 2.5, z: 4.125 } },
  ]);
});
