import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanArmObstacleBones } from "../../posture/internal/HumanArmObstacleBones";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingBlade } from "../../striking/internal/StrikingBlade";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingSkill } from "../../striking/internal/StrikingSkill";
import { HumanSword } from "./HumanSword";

/*
 * The guards of blade work: the blade taken from where the hand holds it to a
 * named guard and kept there.
 *
 * A guard is named by where the hilt is held, the tradition-neutral names of
 * the swordplay campaign (decision 8). Its pose is a row of `GUARDS`: the
 * hilt's place from the blade hand's shoulder in arm lengths, the way the blade
 * points and the way its true edge faces, so one row fits every body and every
 * blade. The guard takes at least 0.5 s to set (provisional) and is held
 * `seconds`, 1 s by default
 * (`IAutoMovieMotionHumanSwordGuard.IParams.seconds`). The action ends in the
 * guard: what follows is entered from it. The held hand and its digits lie in
 * the trunk's colliders no deeper than the skin an arm course admits of the
 * arm it leaves from: the hilt stands forward of its row as far as a deep
 * trunk needs, and a guard no step clears is refused on `guard`.
 */
export namespace HumanSwordGuard {
  /*
   * Each guard: the hilt's place from the blade hand's shoulder in arm lengths,
   * the way the blade points and the way its true edge faces. All provisional,
   * after the figures of Ringeck's gloss of Liechtenauer (vom Tag at the
   * shoulder and overhead, Ochs, Pflug, Alber, Nebenhut) and of the hanging
   * guard.
   */
  export const GUARDS: Readonly<
    Record<IAutoMovieMotionHumanSwordGuard.Guard, IGUARDSEntryItem>
  > = {
    high: {
      hilt: { out: -0.2, up: 0.5, forward: 0.15 },
      point: { out: 0, up: 0.9, forward: -0.4 },
      edge: { out: 0, up: 0, forward: 1 },
    },
    shoulder: {
      hilt: { out: 0, up: 0.05, forward: 0.3 },
      point: { out: 0.1, up: 0.95, forward: -0.3 },
      edge: { out: 0, up: 0, forward: 1 },
    },
    middle: {
      hilt: { out: -0.15, up: -0.6, forward: 0.35 },
      point: { out: -0.1, up: 0.45, forward: 0.9 },
      edge: { out: 0, up: -1, forward: 0 },
    },
    low: {
      hilt: { out: -0.15, up: -0.6, forward: 0.35 },
      point: { out: 0, up: -0.55, forward: 0.85 },
      edge: { out: 0, up: -1, forward: 0 },
    },
    ox: {
      hilt: { out: 0.1, up: 0.3, forward: 0.2 },
      point: { out: -0.25, up: -0.15, forward: 0.95 },
      edge: { out: 0, up: 1, forward: 0 },
    },
    hanging: {
      hilt: { out: -0.1, up: 0.35, forward: 0.4 },
      point: { out: -0.5, up: -0.75, forward: 0.3 },
      edge: { out: 0, up: 1, forward: 0 },
    },
    tail: {
      hilt: { out: 0.15, up: -0.65, forward: 0.1 },
      point: { out: 0.1, up: -0.5, forward: -0.85 },
      edge: { out: 0, up: -1, forward: 0 },
    },
  };

  /*
   * Take a guard and hold it: the hilt reaches the guard's place after the
   * setting time (`stroke`) and stays to the end.
   */
  export const guard: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSwordGuard.IParams> =
    {
      name: "swordGuard",
      interrupts: StrikingHeld.follows("stroke"),
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordGuard.IParams>,
      ): IAutoMovieMotionHumanActionPlan => {
        const s: IAutoMovieMotionHumanSword.ISetup = HumanSword.setup(context);
        const set: number = 0.5 * StrikingSkill.recovery(context.skill);
        const seconds: number = Math.max(set, context.params.duration ?? 1);
        HumanBound.least("duration", context.params.duration ?? 1, 0, "s");
        const row: (typeof GUARDS)[IAutoMovieMotionHumanSwordGuard.Guard] =
          GUARDS[context.params.guard ?? "middle"];
        const hilt: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          s.shoulder,
          AutoMovieEngineVector3.scale(s.world(row.hilt), s.arm),
        );
        const forward: IAutoMovieVector3 = s.world({
          out: 0,
          up: 0,
          forward: 1,
        });
        function lay(advance: number): IAutoMovieMotionHumanActionPlan {
          const pose: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
            StrikingHeld.hand(
              s.tool,
              s.tool.length,
              AutoMovieEngineVector3.addScaled(hilt, forward, advance),
              s.world(row.point),
              s.world(row.edge),
            );
          return StrikingBlade.plan(context, {
            tool: s.tool,
            clock: motionManner.time(
              motionClock.phrase({
                prepare: set,
                attack: 0,
                hold: seconds - set,
                retract: 0,
              }),
              motionManner(context, context.params.manner),
            ),
            path: (): IAutoMovieMotionHumanStrikingHeld.IHandFrame => pose,
            back: s.tool.length,
            support: s.support,
            advance: "none",
            line: forward,
            stay: true,
            stop: 1,
          });
        }
        // The row places the hilt in arm lengths from the shoulder, which
        // knows nothing of the trunk's girth: on a deep trunk its fist lies in
        // the belly, and the action that follows the guard is entered from
        // there. The hilt keeps its row and stands forward of it until the
        // held hand lies no deeper in the trunk than the skin the next
        // action's arm course admits of the arm it leaves from
        // (`HumanArmTrajectoryTerms.DEPTH`), by at most `CLEARING` steps of
        // the depth past that.
        let advance: number = 0;
        for (let step: number = 0; step <= CLEARING; ++step) {
          const plan: IAutoMovieMotionHumanActionPlan = lay(advance);
          const past: number =
            inside(context.body, plan.posture(plan.duration), s.tool.side) -
            HumanArmTrajectoryTerms.DEPTH;
          if (past <= 0) return plan;
          advance += past;
        }
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "guard",
          value: context.params.guard ?? "middle",
          feasible: null,
          reason: `the ${s.tool.side} hand cannot hold the guard clear of the trunk`,
          fix: "take another guard, or a body whose arm holds this one before the trunk",
        });
      },
    };

  /*
   * The most steps the hilt stands forward to clear the trunk.
   */
  export const CLEARING: number = 8;
}

/*
 * How deep the held hand and its digits lie in the trunk's colliders, metres;
 * none or negative where they are clear.
 */
function inside(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): number {
  const parts: readonly HumanColliderPlacement.IPlaced[] =
    HumanColliderPlacement(
      body,
      poseBones(body, resolveHumanPosture(body, posture)),
    );
  const trunk: readonly HumanColliderPlacement.IPlaced[] = parts.filter(
    (part: HumanColliderPlacement.IPlaced): boolean =>
      HumanArmObstacleBones.TRUNK.has(part.bone),
  );
  let depth: number = -Infinity;
  for (const part of parts) {
    if (!part.bone.startsWith(side) || !ARM.test(part.bone)) continue;
    for (const shape of part.shapes)
      for (const other of trunk)
        for (const solid of other.shapes)
          depth = Math.max(
            depth,
            -AutoMovieEnginePhysics.physicalShapePairDistance(
              part.pose,
              shape,
              other.pose,
              solid,
            ),
          );
  }
  return depth;
}

/*
 * The held hand's segments: the hand and its digits. The forearm runs from an
 * elbow kept by the side, where it lies on the trunk within the skin the arm's
 * course admits, and no stand of the hilt moves it off.
 */
const ARM: RegExp = /Hand|Thumb|Index|Middle|Ring|Little/;

/*
 * The record of `IGUARDSEntryItem`'s site.
 */
type IGUARDSEntryItem = {
  hilt: IAutoMovieMotionHumanSword.IParts;
  point: IAutoMovieMotionHumanSword.IParts;
  edge: IAutoMovieMotionHumanSword.IParts;
};
