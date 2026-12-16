import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { STOOD } from "../floor-support/recovery/rise/STOOD";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { seatedTransitionsSit } from "./seatedTransitionsSit";
import { seatedTransitionsRise } from "./seatedTransitionsRise";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("seatedTransitionsRise", () => {
  async function seated() {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry = motionActionContext(body, {
      seat: {
        at: {
          x: 0,
          y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
          z: body.rest[AutoMovieCoreBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
    });
    const sit: IAutoMovieMotionHumanPrepared = requireMotionValue(seatedTransitionsSit(entry));
    assert.ok(sit.ends?.kind === "seated");
    const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(sit.end - 1e-6, [], undefined, entry.entry.posture);
    return { body, seated: { posture, base: sit.ends, supports: sit.contacts.filter(({ end }) => end === 1) } };
  }
  const rise: AutoMovieMotionHumanSeatedTransitions.IRise = { seatOff: 0.9, standing: 2.15, seconds: 2.5 };

  test("releases the seat at its cue and stands on its own clock, opening the stand cut", async () => {
    const { body, seated: entry } = await seated();
    const raised: IAutoMovieMotionHumanPrepared = requireMotionValue(seatedTransitionsRise(motionActionContext(body, rise, entry)));
    assert.equal(raised.ends?.kind, "standing");
    assert.equal(raised.decisive, "standing");
    assert.equal(raised.end, rise.seconds);
    assert.equal(raised.events.find(({ name }) => name === "seatOff")?.time, rise.seatOff);
    assert.equal(raised.events.find(({ name }) => name === "standing")?.time, rise.standing);
    const released = raised.contacts.find(({ kind }) => kind === "seat");
    assert.ok(released && nclose(released.end * raised.end, rise.seatOff));
    assert.equal(raised.interrupts.stand?.[0]?.window.start, "standing");
  });

  /**
   * After `standing` the trunk still straightens over the rise's last
   * `1 - STOOD` share. That stabilization keeps its own seconds; later
   * authored seconds hold standing, and a shorter span compresses it.
   */
  test("stabilizes in the rise's own seconds after standing, then holds", async () => {
    const { body, seated: entry } = await seated();
    const measured = requireMotionValue(
      AutoMovieMotionHumanBase.measureRise(motionActionContext(body, rise, entry), {}),
    );
    const stabilization: number = (1 - STOOD) * measured.rise;
    const moved: string[] = [];
    const trunk = (posture: IAutoMovieMotionHumanPosture) => ({
      root: posture.root,
      yaw: posture.yaw,
      pitch: posture.pitch,
      roll: posture.roll,
      joints: posture.joints,
    });
    for (const seconds of [rise.seconds, 5, rise.standing + stabilization / 2]) {
      const params: AutoMovieMotionHumanSeatedTransitions.IRise = { ...rise, seconds };
      const context = motionActionContext(body, params, entry);
      const raised: IAutoMovieMotionHumanPrepared = requireMotionValue(seatedTransitionsRise(context));
      assert.equal(raised.end, seconds);
      assert.deepEqual(
        raised.events.map(({ name, time }) => [name, time]),
        [["seatOff", rise.seatOff], ["standing", rise.standing]],
      );
      const settled: number = rise.standing + stabilization;
      const times: readonly number[] = [
        rise.standing,
        Math.min(settled, seconds) - 1e-4,
        settled,
        (settled + seconds) / 2,
        seconds - 1e-6,
      ].filter((time: number): boolean => time >= rise.standing && time < seconds);
      const forward = AutoMovieMotionHumanEvaluator.prepareRead(body, raised);
      const ahead = times.map((time: number) => trunk(forward(time, [], undefined, context.entry.posture)));
      const backward = AutoMovieMotionHumanEvaluator.prepareRead(body, raised);
      const behind = [...times].reverse().map((time: number) => trunk(backward(time, [], undefined, context.entry.posture)));
      assert.deepEqual(behind.reverse(), ahead, `reverse reads differ for ${seconds} s`);
      const read = (time: number) => trunk(forward(time, [], undefined, context.entry.posture));
      const final = read(seconds - 1e-6);
      const bend = (time: number): number => Math.abs(read(time).pitch - final.pitch);
      const shift = (time: number): number => AutoMovieCoreVector3.distance(read(time).root, final.root);
      if (settled < seconds) {
        for (const time of [settled, (settled + seconds) / 2, settled])
          if (!isDeepStrictEqual(read(time), final))
            moved.push(`${bend(time)} degrees of pitch and ${shift(time)} m left at ${time} s of ${seconds} s after stabilizing by ${settled} s`);
        assert.ok(bend(settled - 0.05 * stabilization) > 0, `the trunk stopped before ${settled} s`);
        if (shift(settled - 1e-4) > AutoMovieCoreFilmTolerance.SITE)
          moved.push(`the root jumped ${shift(settled - 1e-4)} m into the hold at ${settled} s of ${seconds} s`);
      } else
        assert.ok(bend((rise.standing + seconds) / 2) > 0, `a compressed stabilization stopped before ${seconds} s`);
    }
    assert.deepEqual(moved, [], "standing crept after its stabilization");
    assert.ok(nclose(measured.rise, 2.00185738827, 1e-9), `measured rise ${measured.rise} s`);
  });

  test("refuses a standing entry, which has no seat to rise from", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.equal(
      readMotionFinding(seatedTransitionsRise(motionActionContext(body, rise))).kind,
      "base",
    );
  });
});
