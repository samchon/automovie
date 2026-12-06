import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanBaseUnder } from "./humanBaseUnder";

/** A seated posture. */
const SEATED: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.45, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

/** A foot on the ground and the seat on a stool's disc, as held at entry. */
const SUPPORTS = [
  { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
  { part: "seat", kind: "seat", support: { kind: "prop", subject: "stool", point: "disc" } },
] as const satisfies readonly IAutoMovieMotionHumanEntryState.ISupport[];

test("holds the entered posture still and bears each entry support over the whole base", () => {
  const plan = humanBaseUnder({ entry: { posture: SEATED, supports: [...SUPPORTS] } }, 2);
  assert.equal(plan.end, 2);
  assert.deepEqual(plan.events, []);
  assert.deepEqual(
    plan.contacts,
    SUPPORTS.map((support) => ({ ...support, start: 0, end: 1 })),
  );
  // The same posture object at every second, in any order of reads.
  for (const t of [2, 0, 1, 0.5]) assert.equal(plan.posture(t), SEATED);
});

test("bears the given windows instead of the entry supports", () => {
  const windows: readonly IAutoMovieMotionHumanContactWindow[] = [
    { ...SUPPORTS[1], start: 0.25, end: 1 },
  ];
  const plan = humanBaseUnder({ entry: { posture: SEATED, supports: [...SUPPORTS] } }, 2, windows);
  assert.deepEqual(plan.contacts, windows);
  assert.notEqual(plan.contacts, windows);
});

test("rides a carrier's posture and bears nothing of its own", () => {
  const carried: IAutoMovieMotionHumanPosture = { ...SEATED, root: { x: 1, y: 0.45, z: 0 } };
  const carrier: IAutoMovieMotionHumanActionContext.ICarrier = {
    name: "ride",
    posture: (): IAutoMovieMotionHumanPosture => carried,
    frame: (): never => {
      throw new Error("the base never reads the carrier's frame");
    },
  };
  const plan = humanBaseUnder({ carrier, entry: { posture: SEATED, supports: [...SUPPORTS] } }, 2);
  assert.deepEqual(plan.contacts, []);
  assert.equal(plan.posture, carrier.posture);
});
