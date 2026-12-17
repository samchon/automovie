import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPreparedPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { planHumanWalk } from "../walk-footprints/planHumanWalk";
import { prepareHumanWalk } from "./prepareHumanWalk";
import { LEAST } from "./prepare-human-walk/LEAST";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IHumanWalkPlan } from "../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkStep } from "../walk-footprints/IHumanWalkStep";

describe("prepareHumanWalkFootTracks", async () => {
  const body = await humanFixtureBody("m-average");

  test("a landing and its next action second remain distinct even when both subtract to one walk time", (): void => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const original: IHumanWalkPlan = requireMotionValue(planHumanWalk(context, {
      mode: "walk", path: [{ x: 0, y: 0, z: 4 }],
    }));
    // A coupled walk reaches these two clocks after its opening support.
    const start: number = 0.4925722880678145;
    const duration: number = 4.548724153070958;
    const arrival: number = start + duration;
    const next: number = arrival + 2 ** -50; // One binary64 step between four and eight seconds.
    assert.ok(arrival - start > duration);
    // Zero seconds of error: these binary64 instants are adjacent.
    // The event must repeat the landing and its shares must retain the
    // exact dimensionless ratios. One rounding step could hide the gap.
    assert.ok(nclose(next - start, arrival - start, 0));
    const plan: IHumanWalkPlan = {
      ...original, end: duration, period: original.period / original.end * duration,
      steps: original.steps.map((step: IHumanWalkStep): IHumanWalkStep => ({
        ...step, lifts: step.lifts / original.end * duration, lands: step.lands / original.end * duration,
      })),
    };
    const side: IHumanWalkStep["side"] = plan.steps.at(-1)!.side;
    for (const end of [arrival, next]) {
      const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
        prepareHumanWalk(context, plan, { armSwing: 1, elbows: 0 }, start, end),
      );
      const foot: (typeof part.tracks)[number] | undefined = part.tracks.find(
        (track): boolean => track.type === "limb" && track.limb === `${side}Leg`,
      );
      const toe: (typeof part.tracks)[number] | undefined = part.tracks.find(
        (track): boolean => track.type === "joint" && track.bone === `${side}Toes`,
      );
      assert.ok(foot?.type === "limb" && toe?.type === "joint");
      for (const curve of [foot.position, foot.rotation, toe.angles]) {
        const tail: number[] = curve.times.filter((time: number): boolean => time >= arrival);
        assert.equal(tail.length, end === arrival ? 1 : 2);
        assert.ok(nclose(tail[0]!, arrival, 0) && nclose(tail.at(-1)!, end, 0));
        assert.ok(curve.times.every((time: number, i: number): boolean => i === 0 || time > curve.times[i - 1]!));
      }
      const footfall: (typeof part.events)[number] | undefined =
        part.events.find((event) => event.name === "lastFootfall");
      assert.ok(footfall !== undefined && nclose(footfall.time, arrival, 0));
      let landing: (typeof part.contacts)[number] | undefined;
      for (const contact of part.contacts)
        if (contact.part === `${side}Foot` && contact.kind === "plant") landing = contact;
      assert.ok(landing !== undefined && nclose(landing.start, arrival / end, 0) && nclose(landing.end, 1, 0));
    }
  });

  test("carries a moving toe-off into the first swing key for both feet", () => {
    const context = motionActionContext(body, {});
    const plan: IHumanWalkPlan = requireMotionValue(planHumanWalk(context, {
      mode: "walk",
      path: [{ x: 0, y: 0, z: 4 }],
    }));
    const part: IAutoMovieMotionHumanPreparedPart =
      requireMotionValue(prepareHumanWalk(context, plan, { armSwing: 1, elbows: 0 }, 0, plan.end));
    for (const side of ["left", "right"] as const) {
      const track = part.tracks.find((item) =>
        item.type === "limb" && item.limb === `${side}Leg`,
      );
      assert.ok(track !== undefined && track.type === "limb");
      const step = plan.steps.filter((item) => item.side === side).at(1);
      assert.ok(step !== undefined);
      const { times, coefficients, degree } = track.position;
      const cut: number = times.indexOf(step.lifts);
      assert.ok(cut > 0 && cut < times.length - 1);
      const length: number = times[cut]! - times[cut - 1]!;
      const entering: number[] = [0, 1, 2].map((axis) => {
        const offset: number = ((cut - 1) * 3 + axis) * (degree + 1);
        let rate: number = 0;
        for (let power: number = degree; power > 0; --power)
          rate = rate * length + power * coefficients[offset + power]!;
        return rate;
      });
      const leaving: number[] = [0, 1, 2].map((axis) =>
        coefficients[(cut * 3 + axis) * (degree + 1) + 1]!,
      );
      assert.ok(Math.hypot(...entering) > AutoMovieCoreFilmTolerance.RIGID);
      assert.ok(AutoMovieCoreVector3.distance(
        { x: entering[0]!, y: entering[1]!, z: entering[2]! },
        { x: leaving[0]!, y: leaving[1]!, z: leaving[2]! },
      ) < 1e-8, `${side} toe-off keeps the prepared velocity`);
    }
  });

  test("keeps every swinging ankle within the leg's reach of the displayed hip", () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const plan: IHumanWalkPlan = requireMotionValue(planHumanWalk(context, {
      mode: "walk",
      speed: "fast",
      path: [{ x: 0, y: 0, z: 4 }],
    }));
    const part: IAutoMovieMotionHumanPreparedPart =
      requireMotionValue(prepareHumanWalk(context, plan, { armSwing: 1, elbows: 0 }, 0, plan.end));
    const foot = part.tracks.find((track) =>
      track.type === "limb" && track.limb === "leftLeg",
    );
    assert.ok(foot !== undefined && foot.type === "limb");
    const goal: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(foot.position);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...part, end: plan.end, interrupts: {},
    });
    const joints = preparePoseBones(body, ["leftUpperLeg", "leftFoot"]);
    const resolve = prepareResolveHumanPosture(body);
    const { thigh, shank } = body.measure;
    const reach: number = Math.sqrt(
      thigh ** 2 + shank ** 2 + 2 * thigh * shank * Math.cos((LEAST * Math.PI) / 180),
    );
    let checked: number = 0;
    for (const step of plan.steps.filter((each) => each.side === "left"))
      for (const time of foot.position.times) {
        if (time <= step.lifts || time >= step.lands) continue;
        const posture = read(time, [], undefined, context.entry.posture);
        const bones = joints(resolve(posture).pose);
        const h: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftUpperLeg]!.worldPosition;
        const ankle: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition;
        const a: IAutoMovieVector3 = goal(time);
        const apart: number = Math.hypot(a.x - h.x, a.y - h.y, a.z - h.z);
        assert.ok(apart <= reach + 1e-6, `the goal at ${time.toFixed(3)} s lies at ${apart} m of ${reach} m reach`);
        assert.ok(Math.hypot(a.x - ankle.x, a.y - ankle.y, a.z - ankle.z) <= AutoMovieCoreFilmTolerance.RIGID);
        ++checked;
      }
    assert.ok(checked > 0);
  });
});
