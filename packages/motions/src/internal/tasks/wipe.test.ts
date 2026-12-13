import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator, AutoMovieMotionHumanSurfaceTasks } from "../../index";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { measure } from "../collider-audit/auto-movie-motion-human-audit-tangle/measure";
import { HUMAN_MOTION_AUDIT_LIMITS } from "../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { wipe } from "./wipe";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("wipe", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The household capture's counter: 225 mm below the elbow, 0.4 m ahead.
  const top: number = body.measure.shoulderHeight - body.measure.upperArm - 0.225;

  /** The context of a wipe of `count` circles by `hand` on the counter `x` metres across. */
  function context(
    hand: AutoMovieHumanSide,
    x: number,
    count: number,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams> {
    return motionActionContext(body, { hand, on: { kind: "point", at: { x, y: top, z: 0.4 }, frame: "world" }, count });
  }

  for (const [hand, x] of [
    ["right", -0.15],
    ["left", 0.15],
  ] as const)
    test(`brackets the ${hand} hand's circles by its cues, keeps the body untangled and withdraws without an elbow jump`, () => {
      const wiping = context(hand, x, 3);
      const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(wipe(wiping));
      const time = (name: string): number | undefined =>
        motion.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)?.time;
      const strokeStart: number = time("strokeStart")!;
      const strokeEnd: number = time("strokeEnd")!;
      assert.equal(time("ready"), strokeStart);
      assert.equal(time("relax"), strokeEnd);
      assert.ok(0 < strokeStart && strokeStart < strokeEnd && strokeEnd < motion.end);

      // A microsecond either side of the handover from the circles to the
      // withdrawal leaves the continuous motion negligible.
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const display = motionActionContext.prepareDisplay(body);
      const elbow: number = AutoMovieEngineBoneIndex[`${hand}LowerArm`];
      const bones = (seconds: number) => display(read(seconds, [], undefined, wiping.entry.posture)).bones;
      const at = (seconds: number) => bones(seconds)[elbow]!.worldPosition;
      // The approach and the withdrawal pass the hip: no segment passes into
      // another past the film bound.
      const tangle = measure(
        {
          end: motion.end,
          bones: () => bones,
          segments: () => [{ name: "wipe", offset: 0, entryTime: 0, end: motion.end, plan: motion }],
        },
        "a",
        body,
      );
      assert.ok(tangle.success);
        assert.ok(tangle.value.worst.value <= HUMAN_MOTION_AUDIT_LIMITS.tangle, JSON.stringify(tangle.value.worst));

      const step: number = 1e-6;
      const handover = at(strokeEnd);
      assert.ok(
        Math.max(
          AutoMovieEngineVector3.distance(at(strokeEnd - step), handover),
          AutoMovieEngineVector3.distance(handover, at(strokeEnd + step)),
        ) <= AutoMovieEngineFilmTolerance.JUMP,
      );
    });

  // The gallery's counter (SceneBuild.COUNTER_TOP, 0.914 m) a third of a metre
  // ahead, as the inn's server wipes it: the bake refused this entry with the
  // hanging right forearm inside the hips, a path the elbow-height counter
  // above never reached.
  for (const name of ["m-average", "f-small"] as const)
    for (const x of [0, -0.1])
      test(`wipes the gallery counter from a hanging arm, ${name}, ${x} m across`, async () => {
        const person: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
        const wiping = motionActionContext(person, {
          on: { kind: "point", at: { x, y: 0.914, z: 0.33 }, frame: "world" },
          count: 6,
        } satisfies IAutoMovieMotionHumanWipe.IParams);
        const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(wipe(wiping));
        const read = AutoMovieMotionHumanEvaluator.prepareRead(person, motion);
        const display = motionActionContext.prepareDisplay(person);
        const bones = (seconds: number) => display(read(seconds, [], undefined, wiping.entry.posture)).bones;
        const tangle = measure(
          {
            end: motion.end,
            bones: () => bones,
            segments: () => [{ name: "wipe", offset: 0, entryTime: 0, end: motion.end, plan: motion }],
          },
          "a",
          person,
        );
        assert.ok(tangle.success);
        assert.ok(tangle.value.worst.value <= HUMAN_MOTION_AUDIT_LIMITS.tangle, JSON.stringify(tangle.value.worst));
      });

  function withBalance(balance: IAutoMovieMotionHumanBalance): ReturnType<typeof wipe> {
    const entry: ReturnType<typeof context> = context("right", -0.15, 1);
    return AutoMovieMotionHumanSurfaceTasks.wipe({
      ...entry, params: { ...entry.params, balance },
    });
  }

  test("keeps the requested balance strength and ramps on the offset stroke clock", (): void => {
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(withBalance({
      by: "trunk",
      weight: 0.4,
      from: { event: "ready", offset: 0.03 },
      to: { event: "relax", offset: -0.02 },
      ramp: { in: 0.05, out: 0.08 },
    }));
    const start: IAutoMovieMotionEvent | undefined =
      motion.events.find((event: IAutoMovieMotionEvent): boolean => event.name === "strokeStart");
    const end: IAutoMovieMotionEvent | undefined =
      motion.events.find((event: IAutoMovieMotionEvent): boolean => event.name === "strokeEnd");
    assert.ok(start !== undefined && end !== undefined);
    assert.deepEqual(motion.balanceWindow, {
      by: "trunk",
      weight: 0.4,
      start: start.time + 0.03,
      end: end.time - 0.02,
      ramp: { in: 0.05, out: 0.08 },
    });
  });

  test("distinguishes disabled balance from an omitted request", (): void => {
    assert.equal(requireMotionValue(withBalance({ weight: 0 })).balanceWindow, null);
    assert.equal(requireMotionValue(wipe(context("right", -0.15, 1))).balanceWindow, undefined);
  });

  test("reports invalid balance terms together and retains the completed stroke", (): void => {
    const result: ReturnType<typeof wipe> = withBalance({ weight: 1.2, ramp: { in: -1, out: -2 } });
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.axis),
      ["balance.weight", "balance.ramp.in", "balance.ramp.out"]);
    const plan: IAutoMovieMotionHumanPrepared = result.value;
    assert.deepEqual(plan.events.map((event: IAutoMovieMotionEvent): string => event.name).sort(),
      ["ready", "relax", "strokeEnd", "strokeStart"]);
    assert.ok(plan.contacts.some((contact: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean =>
      contact.part === "rightHand" && contact.kind === "plant"));
    assert.equal(plan.decisive, undefined);
  });

  test("refuses a fractional count on the count", () => {
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(wipe(context("right", -0.15, 2.5)));
    assert.deepEqual([finding.kind, finding.axis], ["parameter", "count"]);
  });
});
