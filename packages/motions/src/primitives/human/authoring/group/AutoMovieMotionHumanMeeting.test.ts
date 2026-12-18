import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanMeeting } from "./AutoMovieMotionHumanMeeting";

const layers = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});

/** A leg aid given at the second the rider's `aid` phase ends. */
function legAid(context: IAutoMovieMotionHumanActionContext<object>): ReturnType<typeof layers> {
  return layers(context, {
    timing: {
      phases: [
        { name: "sit", length: 0.6, fixed: true, event: false },
        { name: "aid", length: 0.5, fixed: true },
      ],
      names: {},
    },
    groups: [[AutoMovieMotionHumanMeeting.cue({ entity: "horse", name: "legAid", time: "aid" })]],
  });
}

test("a cue reaches the cued entity's track once, at its instant", (): void => {
  const model: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeHorse.create({}, 3)),
  );
  let heard: readonly IAutoMovieScheduleCue[] = [];
  const played = AutoMovieMotionHumanPerformance.prepare({
    seed: "leg aid",
    performers: [{
      subject: "a",
      body: FamilyCaseKit.body("m-average").body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    entities: [{
      id: "horse",
      model,
      plan: ({ cues }) => {
        heard = cues;
        return {
          entity: model,
          start: 0,
          end: 2,
          pose: () => ({
            root: { position: { x: 2, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
            links: {},
            travels: {},
          }),
          rate: () => null,
          cycles: [],
          instants: [],
        };
      },
    }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "aid", template: legAid, params: {} }).node,
  });
  if (!played.success) assert.fail(played.errors[0]!.reason);
  const given: number | string = readMotionFeatureInstant(played.value, {
    type: "event",
    subject: "a",
    event: "aid",
    action: "aid",
  });
  assert.equal(typeof given, "number");
  assert.deepEqual(heard.map(({ name, time }) => [name, time]), [["legAid", given]]);
});
