import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { humanBaseStill } from "../stance-preparation/humanBaseStill";
import { motionClock } from "./motionClock";

export function test_motions_compose_root_event_receipts(): void {
  const clock: IAutoMovieMotionClock = motionClock(4, [
    { name: "release", time: 3 },
    { name: "depart", time: 1 },
    { name: "signal", time: 1 },
  ]);
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const base: IAutoMovieMotionHumanActionPlan = humanBaseStill(4, posture);
  const unmarked: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    primitives: [],
  });
  const marked: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    primitives: [],
    contact: "signal",
  });
  assert.deepEqual(
    unmarked.events,
    [
    { name: "depart", time: 1 },
    { name: "signal", time: 1 },
    { name: "release", time: 3 },
],
    "both event identities appear at the same action second",
  );
  assert.ok(
    marked.contact === "signal" && unmarked.contact === undefined,
    "only the explicitly named optional contact becomes a receipt",
  );
}
