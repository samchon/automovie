import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanLedge as Ledge } from "./AutoMovieMotionHumanLedge";

const location = {
  file: "packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.test.ts",
  line: 10,
  column: 3,
} as const;

const RIM = { type: "site", entity: "apparatus", site: "bar" } as const;
const offset = (x: number) => ({
  type: "offset" as const,
  of: RIM,
  transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  axes: "world" as const,
});
const GRIPS = { left: offset(0.3), right: offset(-0.3) } as const;
const NEXT_GRIPS = { left: offset(0.5), right: offset(-0.1) } as const;
const FEET = {
  left: {
    type: "offset",
    of: RIM,
    transform: { position: { x: 0.14, y: 0, z: 0.34 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    axes: "world",
  },
  right: {
    type: "offset",
    of: RIM,
    transform: { position: { x: -0.14, y: 0, z: 0.34 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    axes: "world",
  },
} as const;

const POSE: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {},
};

test("hang holds both grips through the window and opens grip-preserving ledge cuts", () => {
  const play = Ledge.hang({ grips: GRIPS, hold: 1 });
  const support = play.binding?.operands?.ledge;
  assert.ok(support?.type === "support");
  assert.equal(support.props.ends, "hanging");
  const contacts = support.props.contacts ?? [];
  assert.equal(contacts.length, 2);
  assert.deepEqual(
    contacts.map((c) => c.kind),
    ["grip", "grip"],
  );
  assert.deepEqual(Object.keys(play.law.policy?.interrupts ?? {}), [
    "shimmy",
    "mantle",
    "climbUp",
    "dropDown",
  ]);
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});

test("shimmy releases and regrips the leading hand before the following hand leaves", () => {
  for (const lead of ["left", "right"] as const) {
    const follow = lead === "left" ? "right" : "left";
    const play = Ledge.shimmy({
      grips: GRIPS,
      next: NEXT_GRIPS,
      lead,
      shift: 0.3,
      leadReach: 0.6,
      transfer: 0.3,
      followReach: 0.6,
      hold: 0.5,
    });
    const support = play.binding?.operands?.ledge;
    assert.ok(support?.type === "support");
    assert.equal(support.props.ends, "hanging");
    assert.deepEqual(
      (support.props.contacts ?? []).map((c) => ({
        side: c.effector.type === "hand" ? c.effector.side : null,
        start: c.start,
        end: c.end,
      })),
      [
        { side: lead, start: undefined, end: "leadRelease" },
        { side: lead, start: "leadGrip", end: undefined },
        { side: follow, start: undefined, end: "followRelease" },
        { side: follow, start: "arrived", end: undefined },
      ],
    );
    const [action] = humanPerformer(location, "a", [play]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
});

test("mantle and climbUp plant both feet before releasing the hands and declare their ending base", () => {
  for (const [play, lead, ends] of [
    [
      Ledge.mantle({
        grips: GRIPS,
        feet: FEET,
        lead: "left",
        pull: 0.5,
        step: 0.25,
        follow: 0.25,
        transfer: 0.25,
        settle: 0.25,
        pressPose: POSE,
        stepPose: POSE,
        transferPose: POSE,
        finishPose: POSE,
      }),
      "left",
      "crouched",
    ],
    [
      Ledge.climbUp({
        grips: GRIPS,
        feet: FEET,
        lead: "right",
        pull: 0.5,
        step: 0.25,
        follow: 0.25,
        transfer: 0.25,
        settle: 0.25,
        pressPose: POSE,
        stepPose: POSE,
        transferPose: POSE,
        finishPose: POSE,
      }),
      "right",
      "standing",
    ],
  ] as const) {
    const trail = lead === "left" ? "right" : "left";
    const support = play.binding?.operands?.ledge;
    assert.ok(support?.type === "support");
    assert.equal(support.props.ends, ends);
    assert.deepEqual(
      (support.props.contacts ?? []).map((c) => ({
        type: c.effector.type,
        side: "side" in c.effector ? c.effector.side : null,
        kind: c.kind,
        start: c.start,
        end: c.end,
      })),
      [
        { type: "hand", side: "left", kind: "grip", start: undefined, end: "handsFree" },
        { type: "hand", side: "right", kind: "grip", start: undefined, end: "handsFree" },
        { type: "foot", side: lead, kind: "bear", start: "leadFootDown", end: undefined },
        { type: "foot", side: trail, kind: "bear", start: "bothFeetDown", end: undefined },
      ],
    );
    assert.deepEqual(
      support.props.keys?.map((k) => k.time),
      ["pressed", "leadFootDown", "bothFeetDown", "end"],
    );
    const [action] = humanPerformer(location, "a", [play]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
});

test("dropDown shares the hang-release fall and landing recovery declaration with dropDown identity", () => {
  const drop = Ledge.dropDown({ holdSeconds: 0.5, recover: 0.4 });
  assert.equal(drop.name, "dropDown");
  assert.equal(drop.law.policy?.family, "dropDown");
  assert.deepEqual(drop.law.base, { type: "entered", props: { require: { base: "hanging" } } });
  const [action] = humanPerformer(location, "a", [drop]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});
