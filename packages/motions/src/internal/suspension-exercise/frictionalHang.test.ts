import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../test/motions/synthetic/syntheticHumanPlan";
import { frictionalHang } from "./frictionalHang";

describe("frictionalHang", async (): Promise<void> => {
  const offset: number = 3;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { offset },
  );
  // Each name opens its phase: "floor" falls at 1 s, "face" at 2 s, the end at 3 s.
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
      phases: [
        { name: "opening", length: 1, fixed: true, event: false },
        { name: "floor", length: 1, fixed: true },
        { name: "face", length: 1, fixed: true },
      ],
    }),
  );
  const right: IAutoMovieMotionHumanBase.IHoldEffector = { type: "foot", side: "right" };
  const left: IAutoMovieMotionHumanBase.IHold = {
    effector: { type: "foot", side: "left" },
    target: { type: "surface", under: { x: 0.1, y: 0, z: 0 } },
  };
  const props: IAutoMovieMotionHumanBase.IHang<string> = {
    phases,
    stances: [
      // By 1 s both feet stand on the floor, which states no friction.
      {
        time: "floor",
        holds: [left, { effector: right, target: { type: "surface", under: { x: -0.1, y: 0, z: 0 } } }],
      },
      // By 2 s the right foot bears on a vertical face ahead, +Y turned to the performer.
      {
        time: "face",
        holds: [left, {
          effector: right,
          target: {
            type: "offset",
            of: { type: "surface", under: { x: -0.1, y: 0, z: 0.6 } },
            transform: {
              position: { x: 0, y: 0.5, z: 0 },
              rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
            },
          },
          friction: 0.8,
        }],
      },
      // By the end it is let go.
      { time: "end", holds: [left], free: [right] },
    ],
  };
  // The right foot stands on the floor until 0.9 s and bears on the face from
  // 1.5 s to 2.85 s; the left foot stands over the given shares.
  function check(
    standing: readonly [number, number],
  ): ReturnType<typeof frictionalHang> {
    const windows: IAutoMovieMotionHumanContactWindow[] = [
      { part: "rightFoot", kind: "plant", start: 0, end: 0.3, support: { kind: "ground" } },
      { part: "rightFoot", kind: "bear", start: 0.5, end: 0.95, support: { kind: "ground" } },
      { part: "leftFoot", kind: "plant", start: standing[0], end: standing[1], support: { kind: "ground" } },
    ];
    return frictionalHang(context, props, syntheticHumanPlan({ duration: 3, contacts: windows }));
  }

  test("a window is read where it bears alone, against the hold of the stance that made it", (): void => {
    // With the left foot down from 0.6 s to 1.8 s, the right foot bears alone
    // on the floor until 0.6 s, where the face is its nearest hold by time but
    // the floor that made the window rubs nothing, and on the face from 1.8 s
    // to 2.85 s. There, read at 2.325 s, the upright line from the toes to the
    // hips runs along the face, outside its cone of 38.7 degrees.
    const result: ReturnType<typeof frictionalHang> = check([0.2, 0.6]);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(
      result.errors.map((error: IAutoMovieMotionError): string => error.axis),
      ["stances[1].holds[1].friction"],
    );
    assert.ok(nclose(result.errors[0]!.location!.filmTime!, offset + 2.325));
  });

  test("a window another bears beside throughout is never read", (): void => {
    // The left foot stands from 0.6 s to the end, through the whole face window.
    const result: ReturnType<typeof frictionalHang> = check([0.2, 1]);
    assert.ok(result.success);
    assert.equal(result.warnings, undefined);
  });
});
