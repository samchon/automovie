import { EMBRACE_FROM_BEHIND_RADIAN } from "./EMBRACE_FROM_BEHIND_RADIAN";
import { HUMAN_KISS_ROLL } from "../kiss/HUMAN_KISS_ROLL";
import { HUMAN_KISS_RAISE } from "../kiss/HUMAN_KISS_RAISE";
import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineVector3,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  AutoMovieClinicalAxis,
  IAutoMovieMotionHumanSequentialConvex,
  IAutoMovieVector3,
  IAutoMovieMotionHumanColliders,
  AutoMovieHumanoidBone,
} from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../sequential-convex/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import { createHumanSequentialConvexProblem } from "../sequential-convex/createHumanSequentialConvexProblem";
import { prepareHumanSequentialConvexMinimise } from "../sequential-convex/prepareHumanSequentialConvexMinimise";
import { prepareKissPose } from "../kiss/prepareKissPose";
import type { IEmbraceFromBehindSurfaces } from "./IEmbraceFromBehindSurfaces";
import type { IEmbraceFromBehindPlacement } from "./IEmbraceFromBehindPlacement";
import type { IEmbraceFromBehindSolution } from "./IEmbraceFromBehindSolution";
import { readEmbraceFromBehindNeck } from "./readEmbraceFromBehindNeck";
import { prepareEmbraceFromBehindContact } from "./prepareEmbraceFromBehindContact";
import { EMBRACE_FROM_BEHIND_TORSO } from "./EMBRACE_FROM_BEHIND_TORSO";
import { readEmbraceFromBehindDegrees } from "./readEmbraceFromBehindDegrees";
import type { IEmbraceFromBehindRange } from "./IEmbraceFromBehindRange";
import { EMBRACE_FROM_BEHIND_NEAR } from "./EMBRACE_FROM_BEHIND_NEAR";
import { createEmbraceFromBehindRefusal } from "./createEmbraceFromBehindRefusal";

/**
 * The embrace's stance and head, solved once at preparation as one
 * constrained problem: the head on the partner's shoulder, the chest on the
 * partner's back, the two bodies clear of each other, or the refusal.
 *
 * The stance is solved with the head: the root's advance and shift on the
 * planted feet (the kiss's own supported root, `kissBody`) are variables of
 * the solve, with the knees' sink, the lean's pitch and roll, the heels'
 * raise and the neck's flexion, side bend, turn and protraction. The solve is
 * sco's `BasicTrustRegionSQP` (`HumanSequentialConvex`, the trajopt port),
 * its variables in metres and radians, the units sco's parameters hold:
 *
 * - The cost is the squared distance from the chin to the shoulder's region,
 *   convexified with its full Hessian (trajopt's `CostFromFunc` with
 *   `full_hessian`).
 * - The two contacts are equalities on their contact violation, the distance
 *   from the contacting part to the nearest point of the surface it bears on
 *   (Mordatch, Todorov and Popović 2012, "Discovery of complex behaviors
 *   through contact-invariant optimization", §4.2), read against the
 *   colliders the audit reads two bodies by
 *   (`AutoMovieMotionHumanAuditPartner`: a declared contact is "a statement
 *   that the skins meet"): the chin's signed distance to the shoulder's
 *   colliders, the chin the contact's end effector, and the least signed
 *   distance from the audit's probes of the torso to the partner's back
 *   (`contact`).
 * - The two bodies are kept apart by trajopt's collision term, the hinge on the
 *   signed distance of every pair against its safety margin
 *   (`trajopt/src/collision_terms.cpp`), the margin the skin the audit allows
 *   (`AutoMovieEngineFilmTolerance.SELF`): one row per pair of segments,
 *   each pair's deepest probe through the hold (`embraceTrunkClear`) at most
 *   that deep.
 * - The bounds are each freedom's range.
 *
 * The solved embrace is then checked as Algorithm 1 checks a base: each
 * contact within `NEAR` of its surface and the bodies within the skin; a
 * check that fails refuses with its measure.
 *
 * The embrace from behind's one solve and what it reads (`embraceFromBehind`):
 * the stance and head solved as one constrained problem, the neck's added
 * angles, the chest's contact with the partner's torso, and the refusals.
 */
export function solveEmbraceFromBehind(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanRise.Stance,
  surfaces: IEmbraceFromBehindSurfaces,
  partner: string,
  depth: (posture: IAutoMovieMotionHumanPosture, head: boolean) => number[],
): IEmbraceFromBehindPlacement {
  const leaned: ReturnType<typeof prepareKissPose> = prepareKissPose(
    body,
    entry,
    stance,
    0,
    false,
  );
  const locateChin = prepareHumanTrunkRegion({ body, region: "chin" });
  function posed(s: IEmbraceFromBehindSolution): IAutoMovieMotionHumanPosture {
    return readEmbraceFromBehindNeck(
      leaned({
        pitch: s.pitch,
        roll: s.roll,
        flexion: 0,
        raise: s.raise,
        sink: s.sink,
        advance: s.advance,
        shift: s.shift,
      }),
      s,
      1,
    );
  }

  const chestContact: ReturnType<typeof prepareEmbraceFromBehindContact> = prepareEmbraceFromBehindContact(
    body,
    EMBRACE_FROM_BEHIND_TORSO,
    surfaces.back,
  );
  // A point of the solve: metres and radians, read back in degrees.
  function solved(x: readonly number[]): IEmbraceFromBehindSolution {
    return {
      advance: x[0]!,
      shift: x[1]!,
      sink: x[2]!,
      pitch: readEmbraceFromBehindDegrees(x[3]!),
      roll: readEmbraceFromBehindDegrees(x[4]!),
      flexion: readEmbraceFromBehindDegrees(x[5]!),
      tilt: readEmbraceFromBehindDegrees(x[6]!),
      twist: readEmbraceFromBehindDegrees(x[7]!),
      protract: readEmbraceFromBehindDegrees(x[8]!),
      raise: readEmbraceFromBehindDegrees(x[9]!),
      miss: 0,
    };
  }
  function neckRange(axis: AutoMovieClinicalAxis): IEmbraceFromBehindRange {
    return {
      low:
        (AutoMovieEngineDefaultHumanoidRom.neck![axis]!.min +
          AutoMovieEngineDefaultHumanoidRom.head![axis]!.min) *
        EMBRACE_FROM_BEHIND_RADIAN,
      high:
        (AutoMovieEngineDefaultHumanoidRom.neck![axis]!.max +
          AutoMovieEngineDefaultHumanoidRom.head![axis]!.max) *
        EMBRACE_FROM_BEHIND_RADIAN,
    };
  }
  const bounds: readonly IEmbraceFromBehindRange[] = [
    { low: -Infinity, high: Infinity },
    { low: -Infinity, high: Infinity },
    { low: 0, high: EMBRACE_FROM_BEHIND_SINK },
    {
      low: EMBRACE_FROM_BEHIND_PITCH[0] * EMBRACE_FROM_BEHIND_RADIAN,
      high: EMBRACE_FROM_BEHIND_PITCH[1] * EMBRACE_FROM_BEHIND_RADIAN,
    },
    {
      low: -HUMAN_KISS_ROLL * EMBRACE_FROM_BEHIND_RADIAN,
      high: HUMAN_KISS_ROLL * EMBRACE_FROM_BEHIND_RADIAN,
    },
    neckRange("flexion"),
    neckRange("abduction"),
    neckRange("twist"),
    {
      low: 0,
      high:
        AutoMovieEngineDefaultHumanoidRom.neck!.flexion!.max *
        EMBRACE_FROM_BEHIND_RADIAN,
    },
    { low: 0, high: HUMAN_KISS_RAISE * EMBRACE_FROM_BEHIND_RADIAN },
  ];
  const result: IAutoMovieMotionHumanSequentialConvex.IResult<
    readonly number[],
    IAutoMovieMotionHumanSequentialConvex.IEvaluation
  > = prepareHumanSequentialConvexMinimise(
    createHumanSequentialConvexProblem({
      costs: [
        {
          f: (x: readonly number[]): number => {
            const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              locateChin(posed(solved(x))).point,
              surfaces.rest,
            );
            return AutoMovieEngineVector3.dot(d, d);
          },
          full: true,
        },
      ],
      constraints: [
        {
          g: (
            x: readonly number[],
          ): readonly number[] => {
            const posture: IAutoMovieMotionHumanPosture = posed(solved(x));
            return [
              surfaces.top(locateChin(posture).point).distance,
              chestContact(posture).distance,
            ];
          },
          equality: true,
        },
        {
          g: (
            x: readonly number[],
          ): readonly number[] =>
            depth(posed(solved(x)), true).map(
              (pair: number): number =>
                pair - AutoMovieEngineFilmTolerance.SELF,
            ),
          equality: false,
        },
      ],
      low: bounds.map((b: IEmbraceFromBehindRange): number => b.low),
      high: bounds.map((b: IEmbraceFromBehindRange): number => b.high),
    }),
    HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
  )(bounds.map((): number => 0));
  const best: IEmbraceFromBehindSolution = solved(result.x);
  const posture: IAutoMovieMotionHumanPosture = posed(best);
  const chin: IAutoMovieVector3 = locateChin(posture).point;
  const miss: number = AutoMovieEngineVector3.distance(chin, surfaces.rest);
  const head: IAutoMovieMotionHumanColliders.IDistance = surfaces.top(chin);

  const chest: IAutoMovieMotionHumanColliders.IDistance =
    chestContact(posture);
  const into: number = Math.max(...depth(posture, true));
  if (Math.abs(head.distance) > EMBRACE_FROM_BEHIND_NEAR)
    throw createEmbraceFromBehindRefusal(
      partner,
      `the chin stays ${(head.distance * 1000).toFixed(0)} mm from the partner's shoulder with the chest on the back, ${(miss * 1000).toFixed(0)} mm from the shoulder's top, leaning ${best.roll.toFixed(0)} degrees aside, sinking ${(best.sink * 1000).toFixed(0)} mm, the head turned ${best.twist.toFixed(0)}, flexed ${best.flexion.toFixed(0)} and bent ${best.tilt.toFixed(0)}, the heels raised ${best.raise.toFixed(0)}`,
      "stand behind the shoulder the chin rests on, or embrace a partner whose shoulder is near the chin's height",
    );
  if (Math.abs(chest.distance) > EMBRACE_FROM_BEHIND_NEAR)
    throw createEmbraceFromBehindRefusal(
      partner,
      `the chest lies ${(chest.distance * 1000).toFixed(0)} mm ${chest.distance > 0 ? "off" : "into"} the partner's back with the head on the shoulder`,
      "stand behind the partner, nearer or farther by that much",
    );
  // Within the skin to the solve's own constraint tolerance (sco's
  // `cntTolerance`).
  if (
    into >
    AutoMovieEngineFilmTolerance.SELF +
      HUMAN_SEQUENTIAL_CONVEX_DEFAULTS.cntTolerance
  )
    throw createEmbraceFromBehindRefusal(
      partner,
      `the bodies lie ${(into * 1000).toFixed(1)} mm into each other with the head on the shoulder and the chest on the back`,
      "stand behind the shoulder the chin rests on",
    );
  return { ...best, miss, chest: chest.bone as AutoMovieHumanoidBone };
}

/*
 * The lean's forward range, degrees: the kiss's own.
 */
const EMBRACE_FROM_BEHIND_PITCH: readonly [number, number] = [-10, 45];

/*
 * How far the body may sink on bent knees to bring the chin down, metres
 * (provisional: a slight knee bend).
 */
const EMBRACE_FROM_BEHIND_SINK: number = 0.12;
