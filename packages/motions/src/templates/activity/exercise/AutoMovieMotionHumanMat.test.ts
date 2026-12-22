import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanMat } from "./AutoMovieMotionHumanMat";
import { AutoMovieMotionHumanWorkout } from "./AutoMovieMotionHumanWorkout";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.test.ts",
  line: 27, column: 19,
};

function prepareExercise(
  play: Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
) {
  const compiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const track = AutoMovieMotionHumanChain.subject("a").play({ ...play, id: "set", location });
  return compiler.motion.author.prepare({
    type: "performance", location, id: "exercise", props: [],
    performers: [{
      id: "a", location, actions: track.actions,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "body", location }),
        frame: movementRig.ORIGIN,
      },
    }],
  }, { frames: [{ type: "joint", performer: "a", path: ["hips"] }] });
}

function perform(
  play: Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
): IAutoMoviePerformanceReader {
  const result = prepareExercise(play);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function cue(reader: IAutoMoviePerformanceReader, name: string): number {
  const instant = reader.actions[0]!.instants.find((entry) => entry.name === name);
  assert.ok(instant, name);
  return instant.filmSecond;
}

function station(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { ...movementRig.ORIGIN, position: { x, y: 0, z } } };
}

const palms = { left: station(0.2, 0.45), right: station(-0.2, 0.45) };
const toes = { left: station(0.1, -0.75), right: station(-0.1, -0.75) };

function height(reader: IAutoMoviePerformanceReader, filmSecond: number): number {
  const sample = reader.read({ filmSecond });
  if (!sample.success) assert.fail(JSON.stringify(sample.errors));
  return sample.value.performers[0]!.frames[0]!.world.translation.y;
}

test("each burpee transfers weight to the hands and chest before an unsupported jump", () => {
  const reader = perform(AutoMovieMotionHumanMat.burpee({
    count: 2, palms, toes, floor: station(0, 0), footLift: 0.1,
    crouch: { pitch: 30, roll: 0, joints: {} },
    plank: { pitch: 75, roll: 0, joints: {} },
    bottom: { pitch: 88, roll: 0, joints: {} },
    timing: {
      enter: 1, stretch: 0.6, lower: 1, hold: 0.2, press: 1,
      tuck: 0.6, drive: 0.3, fly: 0.4, absorb: 0.3, return: 0.6,
    },
  }));
  assert.equal(reader.actions[0]!.exitBase, "standing");
  for (const pass of [2, 1]) {
    const chest = cue(reader, `chest${pass}`);
    const press = cue(reader, `press${pass}`);
    const start = cue(reader, `takeoff${pass}`);
    const end = cue(reader, `landed${pass}`);
    assert.ok(chest < press && press < start && start < end);
    assert.ok(nclose(end - start, 0.4));
    for (const part of ["chest", "leftHand", "rightHand", "leftFoot", "rightFoot"])
      assert.ok(reader.contacts.some((item) =>
        item.part === part && item.start <= chest && item.end >= press,
      ), part);
    assert.ok(!reader.contacts.some((item) => item.start < end && item.end > start));
    assert.ok(height(reader, (start + end) / 2) > height(reader, start));
  }
});

test("plank keeps all four stations through the entire hold", () => {
  const reader = perform(AutoMovieMotionHumanWorkout.floorHold({
    kind: "plank", palms, feet: toes, approach: 2, hold: 2,
  }));
  const from = cue(reader, "supported");
  const to = cue(reader, "held");
  assert.ok(nclose(to - from, 2));
  assert.equal(reader.actions[0]!.exitBase, "leaning");
  assert.ok(nclose(height(reader, from), height(reader, to)));
  for (const part of ["leftHand", "rightHand", "leftFoot", "rightFoot"])
    assert.ok(reader.contacts.some((item) =>
      item.part === part && item.start <= from && item.end >= to,
    ), part);
});

test("a staged hold refuses palm stations beyond the span of both arms", () => {
  const result = prepareExercise(AutoMovieMotionHumanWorkout.floorHold({
    kind: "plank", palms: { ...palms, left: station(10, 0.45) }, feet: toes, approach: 2, hold: 2,
  }));
  assert.ok(!result.success);
  assert.ok(result.errors.some((error) => error.kind === "reach"), JSON.stringify(result.errors));
});

test("each A-skip landing returns to the opposite foot from the driven knee", () => {
  const reader = perform(AutoMovieMotionHumanWorkout.aSkip({
    pairs: 1, lead: "right", dip: 30, knee: [80, 90], arms: [45, 20, 90],
    // The push-off dip must drop the hips enough to launch the authored flight.
    timing: { drive: 0.25, push: 0.13, flight: 0.19, absorb: 0.13, return: 0.2 },
  }));
  const first = cue(reader, "landedRight1");
  const second = cue(reader, "landedLeft1");
  assert.ok(first < second);
  for (const [at, foot] of [[first, "leftFoot"], [second, "rightFoot"]] as const)
    assert.ok(reader.footfalls.some((item) => item.foot === foot && nclose(item.filmSecond, at)));
  assert.equal(reader.actions[0]!.exitBase, "standing");
});
