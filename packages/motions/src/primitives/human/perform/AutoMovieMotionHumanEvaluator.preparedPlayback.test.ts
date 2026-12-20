import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  type IHumanPlay,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanBase } from "../authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../authoring/reach/AutoMovieMotionHumanReach";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.preparedPlayback.test.ts",
  line: 28,
  column: 3,
};

test("a prepared stomp keeps its impact and never rereads the occurrence", () => {
  const strike = AutoMovieMotionHumanReach.strike({
    limb: "leftLeg",
    target: {
      type: "world",
      transform: { position: { x: 0.25, y: 0.18, z: 0.45 }, rotation: movementRig.ORIGIN.rotation },
    },
    through: { x: 0, y: -1, z: 0 },
    speed: 2,
    outcome: { type: "land" },
    start: "launch", time: "impact", end: "end",
  });
  verifyPlayback({
    name: "stomp",
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", name: "strike", operation: "strike", over: ["base"] }],
      policy: { decisive: "impact" },
    },
    binding: {
      timing: {
        phases: [
          { name: "launch", length: { type: "operation", operation: { type: "input", name: "strike" }, end: "contact" } },
          { name: "impact", length: { type: "operation", operation: { type: "input", name: "strike" }, start: "contact" } },
        ],
        names: { end: "recovered" },
      },
      operands: { strike },
    },
  }, "impact");
});

test("a prepared brace reads the same posture in any order without consulting the occurrence", () => {
  verifyPlayback({
    name: "brace",
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", name: "stance", operation: "brace" },
      parts: [],
      policy: { decisive: "set" },
    },
    binding: {
      timing: { phases: [{ name: "lower", length: 0.5 }, { name: "set", length: 0.5 }] },
      operands: {
        stance: AutoMovieMotionHumanBase.brace({ kind: "push", time: "set" }, {
          target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 2 } },
        }),
      },
    },
  }, "set");
});

/** Both rebuilding and serializing the action must trip the same witness. */
function verifyPlayback(play: IHumanPlay, decisive: string): void {
  const compiler = motionSession();
  const actor = humanPerformer(location, "a", [play]);
  const occurrence = actor.actions[0]!;
  let reads: number = 0;
  let sealed: boolean = false;
  const source: IAutoMovieMotionPerformance = {
    type: "performance", id: "playback", location,
    performers: [{
      ...actor,
      actions: [{
        ...occurrence,
        get bindings() {
          assert.ok(!sealed, "fixed occurrence read during playback");
          ++reads;
          return occurrence.bindings;
        },
      }],
    }],
  };
  const result = compiler.motion.prepare(source);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader: IAutoMoviePerformanceReader = result.value;
  const action = reader.actions[0]!;
  const instant = action.instants.find(({ name }) => name === decisive);
  assert.ok(instant);
  assert.equal(action.decisive, instant.filmSecond);
  assert.ok(reads > 0);
  sealed = true;
  const first = action.interval.end / 4;
  const last = action.interval.end * 3 / 4;
  const read = (time: number) => {
    const sample = readPerformance(reader, time).performers[0]!;
    assert.ok(sample.clinical);
    return sample.clinical.pose;
  };
  const initial = read(first);
  const final = read(last);
  assert.notDeepEqual(initial, final);
  assert.deepEqual(read(first), initial);
  assert.deepEqual(read(last), final);
  assert.throws(() => motionSession().motion.prepare(source), /fixed occurrence read during playback/u);
  assert.throws(() => JSON.stringify(source), /fixed occurrence read during playback/u);
}
