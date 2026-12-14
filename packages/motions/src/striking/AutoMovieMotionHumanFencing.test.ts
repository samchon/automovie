import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeSword } from "@automovie/archetypes";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFencing,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanStrike,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../internal/test/requireArchetypeFixture";

/** A point at chest height 1.6 m ahead, within a lunge's reach. */
const CHEST: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: { x: 0, y: 1.3, z: 1.6 } };

/** A standing fencer at the origin facing +Z, an arming sword in the right hand. */
async function fencer<P extends object>(params: P): Promise<IAutoMovieMotionHumanActionContext<P>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const sword: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "sword",
    requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind: "armingSword" })),
    { at: { x: -0.25, y: 0.9, z: 0.2 }, yaw: 0, fixed: false },
  );
  return motionActionContext(body, params, {
    props: [sword],
    holds: { right: sword.subject },
    carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  });
}

/** A plan's world bones at an action second. */
function sampler(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanPrepared,
): (t: number) => IAutoMovieResolvedBones {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, plan);
  const display = motionActionContext.prepareDisplay(context.body);
  return (t: number) => display(read(t, [], undefined, context.entry.posture)).bones;
}

/** A bone's world joint, copied out of the reused pose. */
function joint(bones: IAutoMovieResolvedBones, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
  const { x, y, z } = bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
  return { x, y, z };
}

/** The decisive instant's second. */
function decisive(plan: IAutoMovieMotionHumanPrepared): number {
  return plan.events.find(({ name }) => name === plan.decisive)?.time ?? plan.end;
}

/**
 * Pin the fencing templates through their public entries.
 *
 * Scenarios:
 *
 * 1. The roof guard holds the sword hand above the shoulder and the fool
 *    holds it below, once set.
 * 2. A slash from the forehand winds the hand out to the sword side and a
 *    cut from the backhand to the other side before their decisive instants.
 * 3. A feint shown to half its stroke ends sooner than the full cut.
 * 4. A thrust at the chest carries the sword hand forward of its entry by
 *    more than a forearm at its decisive instant.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each guard, line, feint and thrust outcome.
 * @evidence contracts/development/testing.md#behavioral-verification Each beat is prepared through the public Fencing template and sampled with the public evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Hand heights and sides come from the fencer's own shoulder and entry wrist, and the feint's share from its authored half stroke.
 */
describe("AutoMovieMotionHumanFencing", () => {
  test("stage travel requires custody and a drop cues release at the end of the hold", async (): Promise<void> => {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFencing.IArmedTravel> =
      await fencer<AutoMovieMotionHumanFencing.IArmedTravel>({
        prop: "sword", mode: "walk", path: [{ x: 0, y: 0, z: 1 }], seconds: 3,
      });
    const missing: ReturnType<typeof AutoMovieMotionHumanFencing.armedTravel> =
      AutoMovieMotionHumanFencing.armedTravel({ ...context, entry: { ...context.entry, holds: {} } });
    assert.ok(!missing.success && missing.errors[0]!.kind === "affordance");
    const travel: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanFencing.armedTravel(context),
    );
    assert.ok(travel.events.some(
      (event: IAutoMovieMotionEvent): boolean => event.name === "hold" && event.time === 3,
    ));
    const released: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanFencing.dropWeapon({
        ...context, params: { prop: "sword", side: "right", holdSeconds: 0.25, openSeconds: 0.5 },
      }),
    );
    assert.ok(released.events.some(
      (event: IAutoMovieMotionEvent): boolean => event.name === "dropped" && event.time === 0.25,
    ));
    assert.equal(released.launches.length, 1);
  });

  test("the roof guard holds the hand above the shoulder and the fool below", async () => {
    const rise = async (guard: "high" | "low"): Promise<number> => {
      const context = await fencer({ blade: "sword", guard });
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.guard(context));
      const set: IAutoMovieResolvedBones = sampler(context, plan)(plan.end);
      return joint(set, "rightHand").y - joint(set, "rightUpperArm").y;
    };
    assert.ok((await rise("high")) > 0.15, "vom Tag above the head");
    assert.ok((await rise("low")) < -0.2, "Alber low");
  });

  test("a cut winds from its authored side", async () => {
    // The wrist's x at its most outward before the decisive instant: the
    // sword side is the right, -X.
    const wound = async (from: "forehand" | "backhand"): Promise<{ wrist: number; shoulder: number }> => {
      const context = await fencer({ blade: "sword", target: CHEST, from });
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.cut(context));
      const sample = sampler(context, plan);
      const end: number = decisive(plan);
      const xs: number[] = Array.from({ length: 21 }, (_, i: number) => joint(sample((end * i) / 20), "rightHand").x);
      return {
        wrist: from === "forehand" ? Math.min(...xs) : Math.max(...xs),
        shoulder: joint(sample(0), "rightUpperArm").x,
      };
    };
    const forehand = await wound("forehand");
    assert.ok(forehand.wrist < forehand.shoulder - 0.1, "the forehand slash winds out past the sword shoulder");
    assert.ok((await wound("backhand")).wrist > 0, "the backhand cut winds across to the midline's other side");
  });

  test("a descending cut winds above the sword shoulder and a rising one below it", async () => {
    // The hand's height at its highest or lowest before the stroke ends,
    // against the sword shoulder's at the start: the chamber sets the forearm
    // up for a cut from above and down for one rising from below.
    const wound = async (from?: "belowBackhand"): Promise<{ hand: number; shoulder: number }> => {
      const context = await fencer({ blade: "sword", target: CHEST, ...(from === undefined ? {} : { from }) });
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.cut(context));
      const sample = sampler(context, plan);
      const end: number = plan.events.find(({ name }) => name === "strokeEnd")?.time ?? plan.end;
      const ys: number[] = Array.from({ length: 41 }, (_, i: number) => joint(sample((end * i) / 40), "rightHand").y);      return {
        hand: from === undefined ? Math.max(...ys) : Math.min(...ys),
        shoulder: joint(sample(0), "rightUpperArm").y,
      };
    };
    const above = await wound();
    assert.ok(above.hand > above.shoulder + 0.1, `the default cut from above winds the hand to ${above.hand}, over ${above.shoulder}`);
    const rising = await wound("belowBackhand");
    assert.ok(rising.hand < rising.shoulder - 0.1, `the rising cut winds the hand to ${rising.hand}, under ${rising.shoulder}`);
  });

  test("a feint ends before the full cut", async () => {
    const full = requireMotionValue(AutoMovieMotionHumanFencing.cut(await fencer({ blade: "sword", target: CHEST })));
    const feint = requireMotionValue(AutoMovieMotionHumanFencing.cut(await fencer({ blade: "sword", target: CHEST, feint: 0.5 })));
    assert.ok(feint.end < full.end, `the feint ends at ${feint.end}, before ${full.end}`);
  });

  test("a thrust carries the sword hand forward", async () => {
    const context = await fencer({ blade: "sword", target: CHEST });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.thrust(context));
    const sample = sampler(context, plan);
    const entry: IAutoMovieResolvedBones = sample(0);
    const forearm: number = Math.hypot(
      ...(["x", "y", "z"] as const).map((k) => joint(entry, "rightLowerArm")[k] - joint(entry, "rightHand")[k]),
    );
    assert.ok(joint(sample(decisive(plan)), "rightHand").z - joint(entry, "rightHand").z > forearm, "the hand goes forward more than a forearm");
  });

  test("chained guard -> parry -> thrust -> guard stays in active guard without attention-pose regression", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const sword: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "sword",
      requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind: "armingSword" })),
      { at: { x: -0.25, y: 0.9, z: 0.2 }, yaw: 0, fixed: false },
    );
    const opening = motionActionContext(body, { blade: "sword", guard: "high" as const, duration: 0.8 }, {
      props: [sword],
      holds: { right: sword.subject },
      carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    });
    const neutralHandY: number = joint(motionActionContext.prepareDisplay(body)(opening.entry.posture).bones, "rightHand").y;
    const guardHigh: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.guard(opening));
    const guardRead = AutoMovieMotionHumanEvaluator.prepareRead(body, guardHigh);
    const display = motionActionContext.prepareDisplay(body);
    const guardEndPosture = guardRead(guardHigh.end, [], undefined, opening.entry.posture);
    const guardEndBones: IAutoMovieResolvedBones = display(guardEndPosture).bones;
    assert.ok(
      joint(guardEndBones, "rightHand").y > joint(guardEndBones, "rightUpperArm").y + 0.15,
      "guard holds its raised posture right to end without dropping to neutral",
    );

    // Chain guard("high") -> Strike.parry -> Fencing.thrust -> guard("ox")
    // feeding each action's closing posture and pose into the next beat,
    // cutting at each beat's decisive `stroke` (matching combat `.until(stroke)`).
    const stepFrom = <P extends object>(
      posture: typeof opening.entry.posture,
      params: P,
    ): IAutoMovieMotionHumanActionContext<P> =>
      motionActionContext(body, params, {
        posture,
        pose: display(posture).pose,
        props: [sword],
        holds: { right: sword.subject },
        carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      });
    const strokeTime = (plan: IAutoMovieMotionHumanPrepared): number =>
      plan.events.find(({ name }) => name === "stroke")?.time ?? plan.end;
    const minYOver = (
      plan: IAutoMovieMotionHumanPrepared,
      entryPosture: typeof opening.entry.posture,
      until: number,
    ): { minY: number; exitPosture: typeof opening.entry.posture } => {
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      let minY: number = Infinity;
      for (let i: number = 0; i <= 8; i++) {
        const p = read((until * i) / 8, [], undefined, entryPosture);
        minY = Math.min(minY, joint(display(p).bones, "rightHand").y);
      }
      return { minY, exitPosture: read(until, [], undefined, entryPosture) };
    };

    const parryCtx = stepFrom(guardEndPosture, { blade: "sword", line: "highOutside" as const });
    const parryPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanStrike.parry(parryCtx));
    const afterParry = minYOver(parryPlan, guardEndPosture, strokeTime(parryPlan));

    const thrustCtx = stepFrom(afterParry.exitPosture, { blade: "sword", target: CHEST });
    const thrustPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.thrust(thrustCtx));
    const afterThrust = minYOver(thrustPlan, afterParry.exitPosture, strokeTime(thrustPlan));

    const resetCtx = stepFrom(afterThrust.exitPosture, { blade: "sword", guard: "ox" as const, duration: 0.8 });
    const resetPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.guard(resetCtx));
    const afterReset = minYOver(resetPlan, afterThrust.exitPosture, resetPlan.end);

    const minHandY: number = Math.min(afterParry.minY, afterThrust.minY, afterReset.minY);
    assert.ok(
      minHandY > neutralHandY + 0.15,
      `chained combat sword hand stayed above neutral attention (${minHandY.toFixed(3)} m vs neutral ${neutralHandY.toFixed(3)} m)`,
    );
  });

  test("two-handed thrust recovers along its on-guard line instead of dropping to the lowered carry hold", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const longsword: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "longsword",
      requireArchetypeFixture(AutoMovieArchetypeSword.create({ kind: "longsword" })),
      { at: { x: -0.25, y: 0.9, z: 0.2 }, yaw: 0, fixed: false },
    );
    const context = motionActionContext(body, { blade: "longsword", target: CHEST }, {
      props: [longsword],
      holds: { right: longsword.subject },
      carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFencing.thrust(context));
    const sample = sampler(context, plan);
    const entryY: number = joint(sample(0), "rightHand").y;
    const endY: number = joint(sample(plan.end), "rightHand").y;
    assert.ok(
      endY > entryY + 0.15,
      `two-handed thrust recovered on guard at ${endY.toFixed(3)} m, above entry hip hold ${entryY.toFixed(3)} m`,
    );
  });
});
