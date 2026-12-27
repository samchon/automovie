import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieQuaternion, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { during } from "../../internal/statement/during";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";

useStageCompiler();

describe("One reach on bodies of every kind", (): void => {
  test.each(["pitch", "orientation", "base", "unpaced"] as const)("four hinges come to a frame that they can reach, asked for by its %s", (control): void => {
    const [swing, arrives] = [25, 5];
    const lock = { type: "held", value: 0 } as const;
    const target: IAutoMovieFrameOffset = {
      type: "offset", from: { type: "world" },
      by: AutoMovieGeometryRigidTransform.prepareCompose({ position: ORIGIN, rotation: rotatedBy("y", swing) })({
        position: { x: 0, y: 1, z: 7 }, rotation: rotatedBy("x", 60),
      }),
    };
    const { boom, stick, bucket } = excavatorPose(7, 1, -60);
    const joints = [{ of: "swing", value: swing }, { of: "boom", value: boom }, { of: "stick", value: stick }, { of: "bucket", value: bucket }] as const;
    // The bucket turns by 36.63 degrees within 11.5 per second squared. The approach needs 4.83 s for that and an eased ramp 4.37 s.
    const based: Pick<IAutoMovieMotionStance, "joints"> = { joints: [{ body: "machine", ramp: 4.5, pace: { type: "eased" }, keys: [{ before: 0, values: joints }] }] };
    const group = AutoMovieMotionReach.bring({
      id: "goes", from: STAGE_START, end: onPart("machine", "teeth"), target, arrives,
      hold: { turnX: lock, ...(control === "orientation" ? { turnY: lock, turnZ: lock } : {}) },
      stance: control === "base" ? { ...UNSTATED, ...based } : UNSTATED,
    });
    const omit = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
      if (one.type === "group") return { ...one, statements: one.statements.map(omit) };
      if (one.type !== "goal" || one.aim.type !== "frame") return one;
      const { approach: _approach, ...rest } = one;
      return rest;
    };
    const played = playActs({
      seconds: arrives + 1, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2, -40] })],
      statements: [control === "unpaced" ? omit(group) : group],
    });
    assertNear(played.second("goes/arrival"), arrives, "arrival");
    assertNear(distanceOf(played.frame("machine", "teeth", arrives).position, target.by.position), 0, "teeth");
    for (const { of, value } of joints) assertNear(played.value("machine", of, arrives), value, of, 0.6);
  });

  test.each([4, 5])("the teeth of an excavator come to a place with a pitch, asked for at %d s", (arrives): void => {
    const [radius, height, pitch, swing] = [7, 1, -60, 25];
    const aside: number = (swing * Math.PI) / 180;
    const place: IAutoMovieVector3 = { x: radius * AutoMovieGeometryMath.sin(aside), y: height, z: radius * AutoMovieGeometryMath.cos(aside) };
    // Turned by the swing first and then lifted by the pitch, as the bucket is.
    const [about, across]: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion] = [rotatedBy("y", swing), rotatedBy("x", -pitch)];
    const target: IAutoMovieFrameOffset = {
      type: "offset", from: { type: "world" },
      by: { position: place, rotation: { x: about.w * across.x, y: about.y * across.w, z: -about.y * across.x, w: about.w * across.w } },
    };
    const played = playActs({
      seconds: 6, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2, -40] })],
      statements: [AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, end: onPart("machine", "teeth"), target, hold: { turnX: { type: "held", value: 0 } }, arrives, stance: UNSTATED,
      })],
    });
    // The bucket has the longest way for its limits, 11.5 degrees per second squared. Its acceleration goes straight up
    // to the first bend of the eased step, (3.5 - sqrt(4.25)) / 8 of the time, and down to 0 in the middle, where the
    // step is half done. So the greatest one is 6 / (1 - bend) ways per time squared, and the wanted seconds give way to it.
    const pose = excavatorPose(radius, height, pitch);
    const way: number = Math.abs(pose.bucket - excavatorPose(6, 2, -40).bucket);
    const bend: number = (3.5 - Math.sqrt(4.25)) / 8;
    const least: number = Math.sqrt((6 * way) / ((1 - bend) * 11.5));
    const arrival: number = played.second("goes/arrival");
    assertNear(arrival, Math.max(arrives, least), `arrival, where the bucket needs ${least} s`);
    assertNear(distanceOf(played.frame("machine", "teeth", arrival).position, place), 0, "target");
    // Four hinges and four conditions leave one pose, so the closed form gives every value.
    for (const [joint, value] of Object.entries({ swing, ...pose })) assertNear(played.value("machine", joint, arrival), value, joint, 0.6);
  });

  test("a common speed of carrier and target changes no joint", (): void => {
    const target: IAutoMovieVector3 = reacherTip(0.5, { turn: 25, lift: 30, bend: -70 });
    const arrivals = [0, 0.6].map((speed): IPlayedActs => {
      const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      assert.ok(arm.start !== undefined);
      return playActs({
        seconds: 1.5, gravity: 0,
        bodies: [
          { ...arm, start: { ...arm.start, velocity: { linear: { x: 0, y: 0, z: speed } } } },
          placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: target, velocity: { x: 0, y: 0, z: speed } }),
        ],
        statements: [
          ...(speed === 0 ? [] : [{
            type: "path" as const, id: "rides", during: during(STAGE_START, null), pace: { type: "even" as const, ramp: 0 },
            course: {
              type: "points" as const, frame: onPart("arm"), in: { type: "world" as const }, points: [{ place: { x: 0, y: 0, z: 1.5 * speed } }],
              attitude: { type: "along" as const, axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
            },
          }]),
          AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: onPart("arm", "tip"), target: onPart("box", "middle"), arrives: 1, stays: null, stance: UNSTATED }),
        ],
      });
    });
    const [still, moving] = arrivals;
    assert.ok(still !== undefined && moving !== undefined);
    const course = (): string => JSON.stringify([still, moving].map((played) => ({
      lift: Array.from({ length: 16 }, (_, step) => Number(played.value("arm", "lift", step / 10).toFixed(3))),
      ahead: [0, 0.25, 0.5, 1].map((second) => played.frame("box", null, second).position.z - played.frame("arm", null, second).position.z),
      arrival: played.second("goes/arrival"),
    })));
    for (const second of [0.25, 0.5, 0.75, 1, 1.4]) {
      for (const joint of ["turn", "lift", "bend"]) {
        const actual = moving.value("arm", joint, second);
        const expected = still.value("arm", joint, second);
        if (!(Math.abs(actual - expected) <= 0.1)) assertNear(actual, expected, `${joint} at ${second}: ${course()}`, 0.1);
      }
    }
  });

  test("a comfort of the rig takes no wish of the author away", (): void => {
    const meant = { turn: 20, lift: 50, bend: -90 } as const;
    for (const dear of [1, 2]) {
      const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      assert.ok(arm.rig.type === "rig");
      const played = playActs({
        seconds: 1.2,
        bodies: [{
          ...arm,
          rig: {
            ...arm.rig,
            joints: arm.rig.joints?.map((joint) => (joint.motion.type === "ball" ? joint : {
              ...joint,
              motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, comfort: { type: "square" as const, below: joint.id === "lift" ? dear : 1, above: joint.id === "lift" ? dear : 1 } })) },
            })) ?? [],
          },
        }],
        statements: [AutoMovieMotionReach.bring({
          id: "goes", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(reacherTip(0.5, meant)), hold: { x: { type: "open" }, y: { type: "open" } }, arrives: 1,
          stance: {
            ...UNSTATED,
            free: (["turn", "lift"] as const).map((of) => ({
              type: "goal" as const, id: of, when: { type: "moment" as const, at: { type: "instant" as const, id: "goes/arrival" } },
              aim: { type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: "arm", of } }, within: { least: meant[of] - 2, most: meant[of] + 2 }, tolerance: 0.5 },
            })),
          },
        })],
      });
      for (const joint of ["turn", "lift"] as const) assertNear(played.value("arm", joint, 1), meant[joint], `${joint} at a cost of ${dear}`, 2.51);
    }
  });
});
