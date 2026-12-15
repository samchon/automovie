import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareTouchGoal } from "./prepareTouchGoal";

test("a selected tool roll moves the wrist while keeping both material points", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const pivot: IAutoMovieVector3 = { x: 0.08, y: 0, z: 0.1 };
  const ray: IAutoMovieVector3 = { ...pivot, z: 0.2 };
  const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const goal: ReturnType<typeof prepareTouchGoal> = prepareTouchGoal({
    body,
    entry,
    side: "right",
    clock: requireMotionValue(motionClockPhrase({ prepare: 1, attack: 1, retract: 1 })),
    rest: { upper: [0, 0, 0], lower: [0, 0, 0], hand: [0, 0, 0] },
    bend: { x: 0.2, y: 1, z: 0.3 },
    effector: { surface: "palm", shape: "relaxed", facing: "palm", along: "fingers" },
    region: (): { point: IAutoMovieVector3; normal: IAutoMovieVector3 } =>
      ({ point: { x: 0, y: 1.5, z: 0.2 }, normal }),
    kind: "hold",
    count: 1,
    held: { x: 0, y: 0, z: 0, w: 1 },
    limits: [{ contact: pivot, bound: 0.001 }, { contact: ray, bound: 0.001 }],
    turn: { axis: { from: 0, to: 180, resolution: 1, unit: "deg" } },
  }, { point: pivot, normal, forward: { x: 0, y: 0, z: 1 } });
  const initial: IAutoMovieHumanLimbGoal = goal.goal(entry, 1);
  assert.ok(initial.family && "owner" in initial.family);
  const chosen: IAutoMovieHumanLimbGoal = goal.prepareChosenGoal!({
    owner: initial.family.owner,
    values: [90],
  })(entry, 1);
  assert.ok(AutoMovieCoreVector3.distance(initial.point, chosen.point) > 0.1);
  for (const local of [pivot, ray]) {
    const world: (g: IAutoMovieHumanLimbGoal) => IAutoMovieVector3 =
      (g: IAutoMovieHumanLimbGoal): IAutoMovieVector3 => AutoMovieCoreVector3.add(
        g.point, AutoMovieCoreQuaternion.rotateVector(g.rotation!, local),
      );
    assert.ok(AutoMovieCoreVector3.distance(world(initial), world(chosen)) < 1e-12);
  }
});
