import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanAssistive as Assistive } from "./AutoMovieMotionHumanAssistive";

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();

const phases = (play: IAutoMovieMotionHumanPlay) => {
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  return timing.phases;
};

const hands = (play: IAutoMovieMotionHumanPlay) => {
  const both = operations(play).find((part) => part.type === "reachBoth");
  assert.ok(both?.type === "reachBoth");
  return both.props;
};

const supports = (play: IAutoMovieMotionHumanPlay) => {
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "support");
  return base.props;
};

/** The degrees from the top at which each push takes its point of the rim. */
const taken = (play: IAutoMovieMotionHumanPlay, side: AutoMovieHumanSide) => (hands(play)[side].stages ?? []).flatMap((stage) => {
  if (stage.type !== "goal" || !("type" in stage.goal.target) || stage.goal.target.type !== "turn") return [];
  return [stage.goal.target.degrees];
});

const PUSH = {
  wheelchair: "chair", rimRadius: 0.26, pushes: 3, perTurn: 2, catch: -30, arc: 90,
  recovery: Assistive.RECOVERIES.semicircular, lean: { angle: 8 }, reach: 0.8, withdraw: 0.6,
} as const satisfies Assistive.IStrokes;

test("a push lasts as long as the wheel takes through the arc", () => {
  const play = Assistive.wheelchairSelfPropel({ mode: "propel", ...PUSH });
  assert.deepEqual(phases(play).map(({ name }) => name), [
    "opening", "catch1", "release1", "return1", "catch2", "release2", "return2", "catch3", "release3",
  ]);
  assert.deepEqual(phases(play).slice(1, 5).map(({ length }) => length), [
    [0, 0.25], [0.25, 0.375], [0.375, 0.5], [0.5, 0.75],
  ].map(([start, end]) => ({ type: "cycle", entity: "chair", cycle: "leftSpin", start, end })));
});

test("every push takes the point of the rim that has come to the catch", () => {
  const play = Assistive.wheelchairSelfPropel({ mode: "propel", ...PUSH });
  for (const side of ["left", "right"] as const) assert.deepEqual(taken(play, side), [-30, -210, -30]);
});

test("a turn goes by the outer wheel and the inner hand brakes or pulls", () => {
  const turn = { mode: "turn", ...PUSH, toward: "left", grip: 40 } as const;
  const braked = Assistive.wheelchairSelfPropel({ ...turn, inner: "brake" });
  const length = phases(braked)[1]?.length;
  assert.ok(typeof length === "object" && length.type === "cycle" && length.cycle === "rightSpin");
  assert.deepEqual([taken(braked, "left"), taken(braked, "right")], [[40], [-30, -210, -30]]);
  const [held] = hands(braked).left.stages ?? [];
  assert.ok(held?.type === "goal");
  assert.deepEqual([held.start, held.end], ["catch1", "release3"]);
  // The inner wheel goes backward, so its next point comes from the other way.
  assert.deepEqual(taken(Assistive.wheelchairSelfPropel({ ...turn, inner: "pull" }), "left"), [40, 220, 40]);
});

test("brakes are thrown at once or one after the other, and let off to their own zero", () => {
  const locks = { wheelchair: "chair", travel: 22, seconds: { reach: 0.8, throw: 0.3, settle: 0.2, withdraw: 0.6 } } as const;
  const drives = (play: IAutoMovieMotionHumanPlay) => operations(play).flatMap((part) => part.type === "drive"
    ? [[part.props.articulation, part.props.keys.map(({ time, travel }) => [time, travel])]] : []);
  assert.deepEqual(drives(Assistive.wheelchairSelfPropel({ mode: "engageLocks", order: "together", ...locks })), ["leftWheelLock", "rightWheelLock"].map(
    (lever) => [lever, [["leversHeld", 0], ["leversLocked", 22], ["leversLeft", 22]]],
  ));
  assert.deepEqual(drives(Assistive.wheelchairSelfPropel({ mode: "releaseLocks", order: "right", ...locks })), ["right", "left"].map(
    (side) => [`${side}WheelLock`, [[`${side}Held`, 0], [`${side}Freed`, "rest"], [`${side}Left`, "rest"]]],
  ));
});

const FLOOR = (x: number) => ({
  type: "world", transform: { position: { x, y: 0, z: 0.6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const);

const MOVE = {
  wheelchair: "chair", transferSide: "left", edge: 0.12, lift: 0.04, stance: { left: FLOOR(0.2), right: FLOOR(0) },
  destination: { seat: { type: "site", entity: "bed", site: "seat" }, hand: { type: "site", entity: "bed", site: "hand" } },
  ...Assistive.TRANSFER,
} as const satisfies Omit<Assistive.ITransfer, "direction">;

test("both palms bear from the brace until the weight is down, one on the chair's far arm", () => {
  for (const [direction, chairHand] of [["outOfChair", "right"], ["intoChair", "left"]] as const) {
    const { contacts } = supports(Assistive.wheelchairIndependentTransfer({ ...MOVE, direction }));
    assert.ok(contacts !== undefined);
    const palms = contacts.filter(({ effector }) => effector.type === "hand");
    assert.equal(palms.length, 2);
    for (const { effector, target, start, end } of palms) {
      assert.ok(effector.type === "hand");
      assert.deepEqual([start, end], ["braced", "settled"]);
      assert.deepEqual(target, effector.side === chairHand
        ? { type: "site", entity: "chair", site: `${chairHand}Arm` } : MOVE.destination.hand);
    }
  }
});

test("the feet swing the plates out first and rest on them again on the way in", () => {
  const out = Assistive.wheelchairIndependentTransfer({ ...MOVE, direction: "outOfChair", footplates: { degrees: 60, seconds: 0.8 } });
  assert.deepEqual(operations(out).flatMap((part) => part.type === "drive" ? [part.props.articulation] : []), ["footplateHingeLeft", "footplateHingeRight"]);
  assert.deepEqual(phases(out).slice(0, 4).map(({ name }) => name), ["opening", "swung", "firstPlanted", "planted"]);
  const { contacts = [] } = supports(Assistive.wheelchairIndependentTransfer({ ...MOVE, direction: "intoChair" }));
  const soles = contacts
    .filter(({ effector, start }) => effector.type === "foot" && (start === "leftRested" || start === "rightRested"));
  assert.deepEqual(soles.map(({ target }) => target), ["leftFootplate", "rightFootplate"].map((site) => ({ type: "site", entity: "chair", site })));
});

test("a move to the right reflects the postures stated for the left", () => {
  for (const [transferSide, mirrored] of [["left", false], ["right", true]] as const) {
    const { keys = [] } = supports(Assistive.wheelchairIndependentTransfer({ ...MOVE, transferSide, direction: "outOfChair" }));
    assert.deepEqual([...new Set(keys.filter(({ posture }) => posture !== "entered").map((key) => key.mirrored))], [mirrored]);
  }
});
