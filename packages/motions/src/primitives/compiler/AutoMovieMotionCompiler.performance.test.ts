import { nclose, vclose } from "@automovie/config";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";

test("a compiled pause keeps the walk's destination until the wave starts", (): void => {
  const hold: IAutoMovieMotionHumanTemplate = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: {
      type: "sequence",
      props: { phases: [{ name: "hold", length: 1, still: true }] },
    },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  });
  const body: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, { id: "a", mass: 78 });
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body: AutoMovieMotionHumanBody.create(
      body.skeleton,
      body.profile,
      body.anthropometry,
    ),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "lobby",
    performers: [performer],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: { to: { x: 0, y: 0, z: 2 } },
      })
      .play({ name: "hold", template: hold, params: {} })
      .play({
        name: "wave",
        template: AutoMovieMotionHumanEveryday.gesture,
        params: { kind: "wave", count: 3 },
      }).node,
  };
  const result: ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> =
    AutoMovieMotionHumanPerformance.prepare(input);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [walk, pause, wave] = result.value.segments("a");
  assert.ok(walk && pause && wave);
  assert.equal(pause.name, "hold");
  assert.ok(nclose(pause.entryTime, walk.end));
  assert.ok(nclose(wave.entryTime, walk.end + 1));
  // The floor destination belongs to the feet. The rig origin trails the ankles.
  for (const side of ["left", "right"] as const) {
    const foot: IAutoMovieMotionHumanEntryState.IFoot =
      pause.context.entry.feet[side];
    assert.ok(foot.planted);
    assert.ok(nclose(foot.ankle.z, 2));
    assert.ok(vclose(wave.context.entry.feet[side].ankle, foot.ankle));
  }
  for (const fraction of [0.75, 0.25]) {
    const root: IAutoMovieTransform | null =
      result.value.pose("a")(pause.entryTime + fraction).root;
    assert.ok(root);
    assert.ok(vclose(root.translation, pause.context.entry.posture.root));
  }
  assert.throws(
    () => AutoMovieMotionHumanPerformance.prepare({
      ...input,
      performers: [performer, performer],
    }),
    /two performers are named a/u,
  );
});
