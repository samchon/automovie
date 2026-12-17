import assert from "node:assert/strict";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieResolvedBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPosture,
} from "../../../index";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { HeldToolPlan } from "../../../internal/test/motions/handling/HeldToolPlan";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { testAffordance } from "../../../internal/test/motions/testAffordance";

describe("AutoMovieMotionHumanHandling.bring", () => {
  const { IDENTITY, ZERO, heldEntry, prepareToolPoint }: typeof HeldToolPlan = HeldToolPlan;

  /**
   * Bring a held pen's nib to its ready point above the paper and hold it.
   *
   * Scenarios:
   *
   * 1. A pen held in the right hand, its nib 12 mm above a page, is brought
   *    to a point 5 cm across and 2 cm above the page's origin. The nib is
   *    at its entry point at the start and on the page point at `brought`,
   *    and stays there through the 0.3 s hold to the end. The hand keeps the
   *    pen from start to end, and the bring is decisive at `brought`.
   * 2. The same bring to a point 10 cm across arrives later: the aimed
   *    movement's time grows with its distance (Fitts's law).
   * 3. No named hand, a negative width and a negative hold each refuse on
   *    their own axis.
   */
  test("brings the held nib to its page point and holds it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { posture, wrist }: ReturnType<typeof heldEntry> = heldEntry(body);
    const tip: IAutoMovieVector3 = { x: 0.025, y: -0.01, z: 0.01 };
    const pen:IAutoMovieMotionHumanProp = {
      subject: "pen",
      frame: { position: wrist.position, rotation: IDENTITY },
      points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } },
    };
    const nib: IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.preparePoint(pen.frame)(tip);
    const paper: IAutoMovieMotionHumanProp = {
      subject: "paper",
      frame: { position: { ...nib, y: nib.y - 0.012 }, rotation: IDENTITY },
      points: {},
      affordances: [testAffordance("page", "surface", ZERO)],
    };
    const page = { type: "site", entity: paper.subject, site: "page" } as const;
    const params = (x: number, hold: number = 0.3): AutoMovieMotionHumanHandling.IBring => ({
      hands: {
        right: {
          prop: pen.subject,
          site: "nib",
          target: {
            type: "offset",
            of: page,
            transform: { position: { x, y: 0.02, z: 0 }, rotation: IDENTITY },
          },
        },
      },
      hold,
    });
    function entered(
      bring: AutoMovieMotionHumanHandling.IBring,
    ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IBring> {
      return motionActionContext(body, bring, {
        posture,
        props: [pen, paper],
        holds: { right: pen.subject },
      });
    }
    const brought = (motion: IAutoMovieMotionHumanPrepared): number =>
      motion.events.find(
        (event: IAutoMovieMotionHumanPrepared["events"][number]): boolean => event.name === "brought",
      )!.time;

    const context: ReturnType<typeof entered> = entered(params(0.05));
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanHandling.bring(context));
    const at: number = brought(motion);
    assert.equal(motion.decisive, "brought");
    assert.ok(at > 0 && nclose(motion.end - at, 0.3, 1e-9), `brought at ${at} s of ${motion.end} s`);
    const nibAt: ReturnType<typeof prepareToolPoint> = prepareToolPoint(context, motion, wrist, nib);
    const pagePoint: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> = AutoMovieCoreRigidTransform.preparePoint(paper.frame);
    assert.ok(vclose(nibAt(0), nib, AutoMovieCoreFilmTolerance.REFINEMENT), "the nib starts where the entry holds it");
    for (const t of [at, motion.end])
      assert.ok(
        vclose(nibAt(t), pagePoint({ x: 0.05, y: 0.02, z: 0 }), AutoMovieCoreFilmTolerance.REFINEMENT),
        `the nib is on its page point at ${t} s: ${JSON.stringify(nibAt(t))}`,
      );
    assert.deepEqual(motion.holds.map(({ prop, side }: IAutoMovieMotionHumanPrepared["holds"][number]): readonly string[] => [prop, side]), [[pen.subject, "right"]]);
    assert.ok(
      motion.contacts.some(
        (contact: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean =>
          contact.part === "rightHand" &&
          contact.kind === "grip" &&
          contact.support.kind === "prop" &&
          contact.support.subject === pen.subject &&
          nclose(contact.start, 0, 1e-9) &&
          nclose(contact.end, 1, 1e-9),
      ),
      "the hand keeps the pen from start to end",
    );

    const far: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanHandling.bring(entered(params(0.1))));
    assert.ok(brought(far) > at, "a longer bring arrives later");

    for (const [bring, axis] of [
      [{ hands: {} }, "hands"],
      [{ ...params(0.05), width: -0.01 }, "width"],
      [params(0.05, -1), "hold"],
    ] as const) {
      const result: ReturnType<typeof AutoMovieMotionHumanHandling.bring> =
        AutoMovieMotionHumanHandling.bring(entered(bring));
      assert.equal(readMotionFinding(result).axis, axis);
      assert.equal(result.value, null);
    }

    const speed: number = 4;
    const drifting: IAutoMovieMotionHumanProp = {
      ...paper,
      motion: (t: number): IAutoMovieRigidTransform => ({
        position: { ...paper.frame.position, x: paper.frame.position.x + speed * t },
        rotation: IDENTITY,
      }),
    };
    const aimed: AutoMovieMotionHumanHandling.IBringHand = params(0.05).hands.right!;
    const reads: { prop: number; lookups: number } = { prop: 0, lookups: 0 };
    const right: AutoMovieMotionHumanHandling.IBringHand = {
      get prop(): string {
        ++reads.prop;
        return aimed.prop;
      },
      site: aimed.site,
      target: aimed.target,
    };
    const hands: AutoMovieMotionHumanHandling.IBring["hands"] = {
      get right(): AutoMovieMotionHumanHandling.IBringHand {
        ++reads.lookups;
        return right;
      },
    };
    const away: ReturnType<typeof AutoMovieMotionHumanHandling.bring> = AutoMovieMotionHumanHandling.bring(
      motionActionContext(body, { hands, hold: 0.3 }, {
        posture,
        props: [pen, drifting],
        holds: { right: pen.subject },
      }),
    );
    assert.deepEqual(
      reads,
      { prop: 3, lookups: 7 },
      "the measure, the refused reach and the independent carry each read the hand",
    );
    assert.ok(!away.success, "the page drifts out of reach before the nib is brought");
    assert.equal(away.errors.length, 1);
    const cause: ReturnType<typeof readMotionFinding> = readMotionFinding(away);
    assert.equal(cause.kind, "reach");
    assert.equal(cause.axis, "leans[0].goal.target");
    const retained: IAutoMovieMotionHumanPrepared | null = away.value;
    assert.ok(retained !== null, "the refused bring retains its prepared motion");
    assert.equal(retained.decisive, undefined, "the refused bring is not decisive");
    const refusedAt: number | undefined = cause.location?.filmTime;
    assert.ok(
      refusedAt !== undefined && nclose(refusedAt, retained.end - 0.3, 1e-9),
      `the reach refuses at brought, after the reachable start: ${refusedAt} s`,
    );
    assert.deepEqual(retained.holds, [], "no part after the refused reach keeps a hold");
    assert.ok(
      !retained.contacts.some(
        (contact: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean =>
          contact.kind === "grip" &&
          contact.support.kind === "prop" &&
          contact.support.subject === pen.subject,
      ),
      "the dropped carry publishes no pen grip",
    );
    assert.deepEqual(retained.events, [], "the refused bring publishes no event");
    assert.deepEqual(retained.interrupts, {}, "the refused bring publishes no interrupt");
  });

  /**
   * Bring both hands' held sites and read each hand only when its work runs.
   *
   * Scenarios:
   *
   * 1. A pen in each hand is brought 2 cm above its entry nib. Both hands keep
   *    their pens from start to end, left then right, decisive at `brought`.
   * 2. A refused hold reads neither the hand's prop nor its alignment, so
   *    nothing is measured and neither the reach nor the carry is prepared.
   * 3. An admitted bring reads the alignment once, for the reach, and the
   *    prop once more for each of the reach and the carry.
   */
  test("brings two held sites and reads each hand only for its work", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { posture, wrist }: ReturnType<typeof heldEntry> = heldEntry(body);
    const left: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
    )[AutoMovieCoreBoneIndex.leftHand]!;
    const tip: IAutoMovieVector3 = { x: 0.025, y: -0.01, z: 0.01 };
    const pen = (subject: string, position: IAutoMovieVector3): IAutoMovieMotionHumanProp => ({
      subject,
      frame: { position, rotation: IDENTITY },
      points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } },
    });
    const pens: Record<AutoMovieHumanSide, IAutoMovieMotionHumanProp> = {
      left: pen("leftPen", left.worldPosition),
      right: pen("rightPen", wrist.position),
    };
    const reads: { prop: number; align: number } = { prop: 0, align: 0 };
    const hand = (side: AutoMovieHumanSide): AutoMovieMotionHumanHandling.IBringHand => ({
      get prop(): string {
        ++reads.prop;
        return pens[side].subject;
      },
      site: "nib",
      target: {
        type: "world",
        transform: {
          position: AutoMovieCoreRigidTransform.preparePoint(pens[side].frame)({ ...tip, y: tip.y + 0.02 }),
          rotation: IDENTITY,
        },
      },
      get align(): AutoMovieMotionHumanHandling.IBringHand["align"] {
        ++reads.align;
        return "frame";
      },
    });
    const entered = (
      bring: AutoMovieMotionHumanHandling.IBring,
    ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IBring> =>
      motionActionContext(body, bring, {
        posture,
        props: [pens.left, pens.right],
        holds: { left: pens.left.subject, right: pens.right.subject },
      });

    const both: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IBring> =
      entered({ hands: { left: hand("left"), right: hand("right") }, hold: 0.2 });
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanHandling.bring(both));
    assert.equal(motion.decisive, "brought");
    assert.deepEqual(
      motion.holds.map(({ prop, side }: IAutoMovieMotionHumanPrepared["holds"][number]): readonly string[] => [prop, side]),
      [[pens.left.subject, "left"], [pens.right.subject, "right"]],
    );
    for (const side of ["left", "right"] as const)
      assert.ok(motion.contacts.some(
        (contact: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean =>
          contact.part === `${side}Hand` && contact.kind === "grip" &&
          contact.support.kind === "prop" && contact.support.subject === pens[side].subject &&
          nclose(contact.start, 0, 1e-9) && nclose(contact.end, 1, 1e-9),
      ), `the ${side} hand keeps its pen from start to end`);

    // The left nib rides the displayed left hand, as `HeldToolPlan.prepareToolPoint` reads the right.
    const leftNib: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(pens.left.frame)(tip);
    const leftLocal: IAutoMovieVector3 = AutoMovieCoreRigidTransform.prepareLocalPoint({
      position: left.worldPosition,
      rotation: left.worldRotation,
    })(leftNib);
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const leftHands: ReturnType<IAutoMovieMotionHumanBody["poseResolution"]["prepareBones"]> =
      body.poseResolution.prepareBones(["leftHand"]);
    const inputs: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>[] = motion.inputs.map(
      ({ target }: IAutoMovieMotionHumanPrepared["inputs"][number]): ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample> =>
        AutoMovieMotionHumanFrame.prepareSample(both, { target }),
    );
    const leftNibAt = (t: number): IAutoMovieVector3 => {
      const shown: IAutoMovieMotionHumanPosture = read(
        t,
        inputs.map((input: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>): IAutoMovieMotionFrameSample => requireMotionValue(input(t))),
        undefined,
        both.entry.posture,
      );
      const bone: IAutoMovieResolvedBone = leftHands.map(display(shown))[AutoMovieCoreBoneIndex.leftHand]!;
      return AutoMovieCoreRigidTransform.preparePoint({
        position: bone.worldPosition,
        rotation: bone.worldRotation,
      })(leftLocal);
    };
    const leftTarget: IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.preparePoint(pens.left.frame)({ ...tip, y: tip.y + 0.02 });
    assert.ok(vclose(leftNibAt(0), leftNib, AutoMovieCoreFilmTolerance.REFINEMENT), "the left nib starts where the entry holds it");
    const leftBrought: number = motion.events.find(
      (event: IAutoMovieMotionHumanPrepared["events"][number]): boolean => event.name === "brought",
    )!.time;
    for (const t of [leftBrought, motion.end])
      assert.ok(
        vclose(leftNibAt(t), leftTarget, AutoMovieCoreFilmTolerance.REFINEMENT),
        `the left nib is on its target at ${t} s: ${JSON.stringify(leftNibAt(t))}`,
      );

    reads.prop = reads.align = 0;
    const refused: ReturnType<typeof AutoMovieMotionHumanHandling.bring> =
      AutoMovieMotionHumanHandling.bring(entered({ hands: { right: hand("right") }, hold: -1 }));
    assert.equal(readMotionFinding(refused).axis, "hold");
    assert.deepEqual(reads, { prop: 0, align: 0 }, "a refused hold reads no hand");

    reads.prop = reads.align = 0;
    const right: AutoMovieMotionHumanHandling.IBringHand = hand("right");
    let lookups: number = 0;
    const hands: AutoMovieMotionHumanHandling.IBring["hands"] = {
      get right(): AutoMovieMotionHumanHandling.IBringHand {
        ++lookups;
        return right;
      },
    };
    requireMotionValue(AutoMovieMotionHumanHandling.bring(entered({ hands })));
    assert.deepEqual(reads, { prop: 3, align: 1 }, "measure, reach and carry each read the hand once");
    assert.equal(
      lookups,
      7,
      "the hand is looked up to name it, to measure its site and target, and once for its reach and carry",
    );
  });

  /**
   * Time a two-handed bring by the farther hand's measured travel.
   *
   * Scenarios:
   *
   * 1. The left nib rises 2 cm and the right 8 cm. Alone, the right hand
   *    arrives later than the left.
   * 2. Brought together, both arrive at the one `brought` the right hand
   *    alone reaches: the aimed movement covers the longer measured travel.
   */
  test("times a two-handed bring by the farther hand's travel", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { posture, wrist }: ReturnType<typeof heldEntry> = heldEntry(body);
    const left: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
    )[AutoMovieCoreBoneIndex.leftHand]!;
    const tip: IAutoMovieVector3 = { x: 0.025, y: -0.01, z: 0.01 };
    const pens: Record<AutoMovieHumanSide, IAutoMovieMotionHumanProp> = {
      left: { subject: "leftPen", frame: { position: left.worldPosition, rotation: IDENTITY }, points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } } },
      right: { subject: "rightPen", frame: { position: wrist.position, rotation: IDENTITY }, points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } } },
    };
    const rise: Record<AutoMovieHumanSide, number> = { left: 0.02, right: 0.08 };
    const hand = (side: AutoMovieHumanSide): AutoMovieMotionHumanHandling.IBringHand => ({
      prop: pens[side].subject,
      site: "nib",
      target: {
        type: "world",
        transform: {
          position: AutoMovieCoreRigidTransform.preparePoint(pens[side].frame)({ ...tip, y: tip.y + rise[side] }),
          rotation: IDENTITY,
        },
      },
    });
    const brought = (hands: AutoMovieMotionHumanHandling.IBring["hands"]): number =>
      requireMotionValue(AutoMovieMotionHumanHandling.bring(motionActionContext(body, { hands, hold: 0.2 }, {
        posture,
        props: [pens.left, pens.right],
        holds: { left: pens.left.subject, right: pens.right.subject },
      }))).events.find(
        (event: IAutoMovieMotionHumanPrepared["events"][number]): boolean => event.name === "brought",
      )!.time;
    const near: number = brought({ left: hand("left") });
    const far: number = brought({ right: hand("right") });
    assert.ok(far > near, `the longer travel arrives later: ${far} s against ${near} s`);
    const both: number = brought({ left: hand("left"), right: hand("right") });
    assert.ok(nclose(both, far, 1e-9), `both arrive with the farther hand: ${both} s against ${far} s`);
  });

  /**
   * Measure every hand before timing the bring.
   *
   * Scenarios:
   *
   * 1. Each pen names a site it lacks. Both hands' findings return, the left
   *    hand's before the right's, with no motion, and neither reach reads
   *    its alignment.
   */
  test("reports each hand's missing site in side order before timing the bring", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { posture, wrist }: ReturnType<typeof heldEntry> = heldEntry(body);
    const left: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
    )[AutoMovieCoreBoneIndex.leftHand]!;
    const tip: IAutoMovieVector3 = { x: 0.025, y: -0.01, z: 0.01 };
    const pens: Record<AutoMovieHumanSide, IAutoMovieMotionHumanProp> = {
      left: { subject: "leftPen", frame: { position: left.worldPosition, rotation: IDENTITY }, points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } } },
      right: { subject: "rightPen", frame: { position: wrist.position, rotation: IDENTITY }, points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } } },
    };
    let aligned: number = 0;
    const hand = (side: AutoMovieHumanSide): AutoMovieMotionHumanHandling.IBringHand => ({
      prop: pens[side].subject,
      site: `${side}Missing`,
      target: { type: "world", transform: { position: pens[side].frame.position, rotation: IDENTITY } },
      get align(): AutoMovieMotionHumanHandling.IBringHand["align"] {
        ++aligned;
        return "frame";
      },
    });
    const refused: ReturnType<typeof AutoMovieMotionHumanHandling.bring> = AutoMovieMotionHumanHandling.bring(
      motionActionContext(body, { hands: { left: hand("left"), right: hand("right") }, hold: 0.2 }, {
        posture,
        props: [pens.left, pens.right],
        holds: { left: pens.left.subject, right: pens.right.subject },
      }),
    );
    assert.ok(!refused.success);
    assert.equal(refused.value, null, "an unmeasured bring leaves no motion");
    assert.deepEqual(
      refused.errors.map(({ value }: IAutoMovieMotionError): unknown => value),
      ["leftMissing", "rightMissing"],
      JSON.stringify(refused.errors.map(({ kind, axis, value }: IAutoMovieMotionError): unknown[] => [kind, axis, value])),
    );
    assert.equal(aligned, 0, "no reach is prepared");
  });
});
