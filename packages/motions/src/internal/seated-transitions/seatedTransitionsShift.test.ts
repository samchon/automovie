import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import type { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { seatedTransitionsShift } from "./seatedTransitionsShift";
import { seatedTransitionsSit } from "./seatedTransitionsSit";

interface IShiftCase {
  params: AutoMovieMotionHumanSeatedTransitions.IShift;
  /** Seat displacement along +X, the performer's left. */
  travel: number;
  /** The second the slide starts. */
  start: number;
  /** The second the slide settles. */
  settled: number;
  end: number;
  off: number;
  contact: number;
}

describe("seatedTransitionsShift", () => {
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

  /**
   * The slide lasts `0.6 + |by|` seconds. Its seat events fall at 15 % and
   * 85 %, where a minimum-jerk slide (`10u^3 - 15u^4 + 6u^5`) has covered
   * 2.6612 % and 97.3388 %. The unweighting before `seatOff` and the settling
   * after `seatContact` keep the slide's own seconds, 0.105 s for 0.1 m, so a
   * later `seatOff` holds the entry until the slide starts and authored
   * seconds past the slide hold the pelvis still.
   */
  test("slides the seat by the signed distance on planted feet at each cue", async () => {
    const { body, seated: entry } = await seated();
    const cases: readonly IShiftCase[] = [
      { params: { side: "left", by: 0.1 }, travel: 0.1, start: 0, settled: 0.7, end: 0.7, off: 0.105, contact: 0.595 },
      { params: { side: "left", by: 0.1, seconds: 1.2 }, travel: 0.1, start: 0, settled: 0.7, end: 1.2, off: 0.105, contact: 0.595 },
      { params: { by: 0.08, seconds: 0.93 }, travel: -0.08, start: 0, settled: 0.68, end: 0.93, off: 0.102, contact: 0.578 },
      { params: { side: "left", by: 0.1, seconds: 0.65 }, travel: 0.1, start: 0, settled: 0.65, end: 0.65, off: 0.105, contact: 0.595 },
      {
        params: { side: "left", by: 0.1, seatOff: 0.3, seatContact: 1.1, seconds: 1.6 },
        travel: 0.1,
        start: 0.195,
        settled: 1.205,
        end: 1.6,
        off: 0.3,
        contact: 1.1,
      },
    ];
    const display = motionActionContext.prepareDisplay(body);
    const seat = body.surfaces.sockets.seat;
    const seatAt = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(seat);
    for (const { params, travel, start: leaving, settled, end, off, contact } of cases) {
      const context = motionActionContext(body, params, entry);
      const shifted: IAutoMovieMotionHumanPrepared = requireMotionValue(seatedTransitionsShift(context));
      assert.ok(nclose(shifted.end, end, 1e-12));
      assert.equal(shifted.ends, context.entry.base);
      assert.equal(shifted.decisive, "seatContact");
      assert.deepEqual(shifted.events.map(({ name }) => name), ["seatOff", "seatContact"]);
      assert.ok(nclose(shifted.events[0]!.time, off, 1e-12));
      assert.ok(nclose(shifted.events[1]!.time, contact, 1e-12));
      assert.equal(shifted.interrupts.rise?.[0]?.window.start, "seatContact");
      for (const part of ["leftFoot", "rightFoot", "seat"])
        assert.ok(shifted.contacts.some((window) => window.part === part && window.start === 0 && window.end === 1));

      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, shifted);
      const posture = (t: number) => read(t, [], undefined, context.entry.posture);
      const entered = posture(0);
      for (const time of leaving > 0 ? [leaving, leaving / 2, leaving] : [])
        assert.deepEqual(posture(time).root, entered.root, `crept before the slide at ${time} s`);
      const held = posture(shifted.end - 1e-6);
      for (const time of settled < end ? [settled, (settled + end) / 2, settled] : [])
        assert.deepEqual(posture(time).root, held.root, `crept after the slide at ${time} s`);
      for (const [time, still] of [
        ...(leaving > 0 ? [[leaving + 1e-4, entered] as const] : []),
        ...(settled < end ? [[settled - 1e-4, held] as const] : []),
      ])
        assert.ok(
          AutoMovieCoreVector3.distance(posture(time).root, still.root) <= AutoMovieCoreFilmTolerance.SITE,
          `the slide jumped at its ${still === held ? "end" : "start"}, ${time} s`,
        );
      const samples: readonly number[] = [0, leaving, off, contact, settled, (settled + end) / 2, end - 1e-6]
        .filter((time: number): boolean => time < end);
      const again = AutoMovieMotionHumanEvaluator.prepareRead(body, shifted);
      assert.deepEqual(
        [...samples].reverse().map((time: number) => again(time, [], undefined, context.entry.posture).root).reverse(),
        samples.map((time: number) => posture(time).root),
        "reverse reads differ",
      );
      const bones = (t: number) => display(posture(t)).bones;
      const start = bones(0);
      const origin = seatAt(start[AutoMovieCoreBoneIndex[seat.bone]]!);
      for (const [time, share] of [
        [shifted.end - 1e-6, 1],
        [contact, 0.973388125],
        [off, 0.026611875],
        [contact, 0.973388125],
      ] as const) {
        const shown = bones(time);
        const at = seatAt(shown[AutoMovieCoreBoneIndex[seat.bone]]!);
        const miss: number = AutoMovieCoreVector3.distance(at, { ...origin, x: origin.x + travel * share });
        assert.ok(
          miss <= AutoMovieCoreFilmTolerance.SITE,
          `expected ${travel * share} m of seated travel at ${time} s, missed by ${miss} m`,
        );
        for (const foot of ["leftFoot", "rightFoot"] as const)
          assert.ok(
            AutoMovieCoreVector3.distance(
              start[AutoMovieCoreBoneIndex[foot]]!.worldPosition,
              shown[AutoMovieCoreBoneIndex[foot]]!.worldPosition,
            ) <= AutoMovieCoreFilmTolerance.SITE,
            `${foot} slipped at ${time} s`,
          );
      }
    }
  });

  test("refuses a distance past the planted legs' reach on measured and authored cues", async () => {
    const { body, seated: entry } = await seated();
    const cases: readonly AutoMovieMotionHumanSeatedTransitions.IShift[] = [
      { side: "left", by: -0.5 },
      { by: 0.5, seatOff: 0.16, seatContact: 0.71, seconds: 0.9 },
    ];
    for (const params of cases) {
      const missed: IAutoMovieMotionError = readMotionFinding(
        seatedTransitionsShift(motionActionContext(body, params, entry)),
      );
      assert.deepEqual([missed.path, missed.value], ["by", -0.5]);
    }
  });

  test("refuses a standing entry, which has no seat to slide along", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const finding: IAutoMovieMotionError = readMotionFinding(
      seatedTransitionsShift(motionActionContext(body, { by: 0.1 })),
    );
    assert.deepEqual([finding.kind, finding.axis], ["base", "base"]);
  });
});
