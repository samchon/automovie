import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { preparedMotion } from "../../../../../test/src/features/internal/prepared/preparedMotion";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareTrackApproachStance } from "./prepareTrackApproachStance";
import { readTrackRunUp } from "./readTrackRunUp";

test("reads horizontal approach speed and the planted foot's remaining stance", async () => {
  const context: IAutoMovieMotionHumanActionContext = await runEntry();
  const result = readTrackRunUp(context, 5, "takeoff", undefined);
  assert.ok(result);
  assert.equal(result.foot, "left");
  assert.equal(result.speed, 5);
  assert.ok(Math.abs(result.heading.x - 0.6) < 1e-12);
  assert.equal(result.heading.y, 0);
  assert.equal(result.heading.z, 0.8);
  assert.deepEqual(result.ankle, context.entry.feet.left.ankle);
  assert.equal(result.stance, 1);

  const hips: IAutoMovieVector3 =
    context.body.rest[AutoMovieEngineBoneIndex.hips]!;
  assert.deepEqual(result.toeOff, {
    x: 2 + hips.x,
    y: hips.y,
    z: 11 + hips.z,
  });
  const stance = prepareTrackApproachStance(context, "left");
  assert.deepEqual(stance(0.25), {
    ankle: { x: 1.25, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
});

test("refuses an airborne requested foot and a horizontally slow entry", async () => {
  const context: IAutoMovieMotionHumanActionContext = await runEntry();
  assert.throws(
    () => readTrackRunUp(context, 5, "takeoff", "right"),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "takeoff" &&
      error.value === "right",
  );
  assert.throws(
    () => readTrackRunUp(context, 5.01, "takeoff", "left"),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "approach" &&
      error.value === 5,
  );
  const standing = motionActionContext(context.body, {});
  assert.equal(readTrackRunUp(standing, 5, "takeoff", "right"), undefined);
});

/** Cut a four-second prior run at its first second, while the left foot bears. */
async function runEntry(): Promise<IAutoMovieMotionHumanActionContext> {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  return {
    ...context,
    entry: {
      ...context.entry,
      feet: {
        left: context.entry.feet.left,
        right: { ...context.entry.feet.right, planted: false },
      },
      velocity: { ...context.entry.velocity, linear: { x: 3, y: 99, z: 4 } },
      from: {
        name: "run",
        family: "run",
        params: {},
        offset: 0,
        share: 0.25,
        motion: {
          ...preparedMotion.part({
            contacts: [
              {
                part: "rightFoot",
                kind: "plant",
                start: 0.25,
                end: 0.875,
                support: { kind: "ground" },
              },
              {
                part: "leftFoot",
                kind: "plant",
                start: 0.2,
                end: 0.5,
                support: { kind: "ground" },
              },
            ],
            tracks: [
              {
                type: "posture",
                name: "run",
                slot: 0,
                over: false,
                channels: [],
                driven: [],
                start: 0,
                end: 4,
                read: (time: number): IAutoMovieMotionHumanPosture => ({
                  ...posture,
                  root: { x: time, y: 0, z: 11 },
                  yaw: 0,
                  pitch: 0,
                  roll: 0,
                  limbs: {
                    leftLeg: {
                      point: { x: time, y: 2, z: 3 },
                      bend: { x: 0, y: 1, z: 0 },
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
                }),
              },
            ],
          }),
          end: 4,
          interrupts: {},
        },
      },
    },
  };
}
