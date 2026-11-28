import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTouchStance } from "../../compose/internal/AutoMovieMotionHumanTouchStance";
import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { StrikingBody } from "./StrikingBody";
import { StrikingStance } from "./StrikingStance";

/*
 * Where a close strike's effector lands and what carries it there: the elbow
 * joint on the target with the forearm folded behind it, the back of a spinning
 * fist on the target with the arm nearly extended, or the forehead on the
 * target by the trunk's lean; and the pelvis shift along the line that brings
 * the striking shoulder or the head into range.
 *
 * An elbow is carried on a circle about the shoulder by the upper arm, so the
 * elbow joint, a forearm radius behind the struck point along the travel, must
 * lie one upper-arm length from the shoulder. The pelvis shifts along the line
 * by what closes that distance, at most half a stance length (provisional), or
 * the target is refused with the band of distances the shift reaches. The
 * forearm folds `FOLD` degrees from the upper arm, within the technique's
 * plane: across the body for a horizontal or spinning elbow, up for a rising
 * one, back for a descending one. A spinning backfist lays the back of the hand
 * on the target with the elbow bent toward its travel. A headbutt leans the
 * trunk forward until the forehead is at the target's height, at most `LEAN`
 * degrees, then shifts the pelvis along the line onto it.
 * Parameter body: The body.
 * Parameter technique: The technique.
 * Parameter side: The striking arm.
 * Parameter target: The struck point, world metres.
 * Parameter line: The horizontal unit line to the target.
 * Parameter travel: The unit direction the effector travels at contact.
 * Parameter at: The lower-body posture at contact for a pelvis shift and a lean.
 * Parameter room: How far the hips may shift toward the person struck before they
 * meet theirs, metres; unbounded when absent.
 * Returns: The landing.
 * When no shift within its band brings the elbow or the
 * head onto the target, naming that band.
 */
export function CloseStrikeReach(
  body: IAutoMovieMotionHumanBody,
  technique: IAutoMovieMotionHumanCloseStrike.Technique,
  side: AutoMovieHumanSide,
  target: IAutoMovieVector3,
  line: IAutoMovieVector3,
  travel: IAutoMovieVector3,
  at: (lean: number, shift: IAutoMovieVector3) => IAutoMovieMotionHumanPosture,
  room: number = Number.POSITIVE_INFINITY,
): CloseStrikeReach.ILanding {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  // The hips shift no farther than the stance allows, nor into the person
  // struck (`room`).
  const limit: number = Math.min(
    CloseStrikeReach.SHIFT * StrikingStance.length(body),
    Math.max(0, room),
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  function read(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): ReturnType<typeof HumanTrunk.resolve> {
    return HumanTrunk.resolve(
      body,
      posture,
      undefined,
      undefined,
      new Set([bone]),
    );
  }

  if (technique === "headbutt") {
    function forehead(lean: number, shift: number): IAutoMovieVector3 {
      return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        body.surfaces.regions.forehead,
        read(at(lean, AutoMovieEngineVector3.scale(line, shift)), "head").get(
          "head",
        )!,
      ).point;
    }
    let lo: number = -CloseStrikeReach.BACK;
    let hi: number = CloseStrikeReach.LEAN;
    if (forehead(lo, 0).y < target.y || forehead(hi, 0).y > target.y)
      refuse("height", target.y, forehead(hi, 0).y, forehead(lo, 0).y);
    for (let i: number = 0; i < 20; ++i) {
      const mid: number = (lo + hi) / 2;
      if (forehead(mid, 0).y > target.y) lo = mid;
      else hi = mid;
    }
    const lean: number = (lo + hi) / 2;
    let shift: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(target, forehead(lean, 0)),
      line,
    );
    shift += AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(target, forehead(lean, shift)),
      line,
    );
    if (Math.abs(shift) > limit) refuse("reach", shift, -limit, limit);
    return {
      lean,
      shift: AutoMovieEngineVector3.scale(line, shift),
      arm: null,
    };
  }

  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // An elbow below the shoulder brings the shoulder forward by leaning the
  // trunk before the hips shift, so the hips stay clear of the person
  // struck. A lean lowers the shoulder too, so an elbow at or above the
  // shoulder (the chin of a person one's own height) keeps the trunk upright:
  // the elbow cannot rise more than one upper arm above the shoulder.
  function upright(shift: IAutoMovieVector3): IAutoMovieVector3 {
    return read(at(0, shift), `${side}UpperArm`).get(`${side}UpperArm`)!
      .worldPosition;
  }
  const bowed: number =
    technique === "spinningBackfist" || target.y >= upright(still).y
      ? 0
      : CloseStrikeReach.ELBOW_LEAN;
  function shoulderAt(
    shift: IAutoMovieVector3,
    lean: number,
  ): IAutoMovieVector3 {
    return lean === 0
      ? upright(shift)
      : read(at(lean, shift), `${side}UpperArm`).get(`${side}UpperArm`)!
          .worldPosition;
  }
  const outward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shoulderAt(still, bowed),
    read(at(bowed, still), "chest").get("chest")!.worldPosition,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: -outward.x,
    y: 0,
    z: -outward.z,
  });

  if (technique === "spinningBackfist") {
    // The back of the hand on the target, the elbow bent out of the way of
    // the travel, the arm's reach from the shoulder.
    const reach: number = m.upperArm + m.forearm;
    const shoulder: IAutoMovieVector3 = shoulderAt(still, bowed);
    const along: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(target, shoulder),
      line,
    );
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      line,
      Math.max(-limit, Math.min(limit, along - 0.9 * reach)),
    );
    const rotation: IAutoMovieQuaternion = StrikingBody.fist(
      body,
      side,
      line,
      AutoMovieEngineVector3.scale(travel, -1),
    );
    const from: IAutoMovieVector3 = shoulderAt(shift, bowed);
    if (AutoMovieEngineVector3.distance(target, from) > reach)
      refuse("reach", AutoMovieEngineVector3.distance(target, from), 0, reach);
    return {
      lean: 0,
      shift,
      arm: {
        surface: "handBack",
        region: side === "left" ? "handBackLeft" : "handBackRight",
        elbow: false,
        point: target,
        rotation,
        bend: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.lerp(from, target, 0.5),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(travel, -1),
              AutoMovieEngineVector3.scale(up, -0.5),
            ),
            0.5 * m.forearm,
          ),
        ),
        reach,
      },
    };
  }

  // The elbow joint the elbow region's depth behind the struck point, one upper arm
  // from the shoulder the shift leaves.
  // The pelvis shifts horizontally toward the elbow's place, so only the
  // height between the shoulder and the elbow is left to the upper arm's
  // circle; the forearm then folds `FOLD` degrees in the technique's plane.
  function level(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: v.x,
      y: 0,
      z: v.z,
    };
  }
  function fit(elbow: IAutoMovieVector3, lean: number): CloseStrikeReach.IFold {
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      level(AutoMovieEngineVector3.subtract(elbow, shoulderAt(still, lean))),
    );
    function solve(shoulder: IAutoMovieVector3): number {
      return CloseStrikeReach.closing(elbow, shoulder, toward, m.upperArm);
    }
    let distance: number = solve(shoulderAt(still, lean));
    distance += solve(
      shoulderAt(AutoMovieEngineVector3.scale(toward, distance), lean),
    );
    if (Math.abs(distance) > limit) refuse("shift", distance, -limit, limit);
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      toward,
      distance,
    );
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(elbow, shoulderAt(shift, lean)),
    );
    const plane: IAutoMovieVector3 =
      technique === "risingElbow"
        ? up
        : technique === "descendingElbow"
          ? AutoMovieEngineVector3.scale(line, -1)
          : technique === "horizontalElbow"
            ? across
            : AutoMovieEngineVector3.scale(travel, -1);
    return {
      elbow,
      shift,
      forearm: CloseStrikeReach.forearm(u, plane, CloseStrikeReach.FOLD),
    };
  }

  // The elbow region lies off the joint on the lower arm, carried by the
  // forearm's direction: the joint is placed so the region, not the joint,
  // lands on the target, refined twice from the joint on the target.
  const region: IAutoMovieVector3 =
    body.surfaces.regions[side === "left" ? "elbowLeft" : "elbowRight"].point;
  const rest: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      body.rest.get(`${side}Hand`)!,
      body.rest.get(`${side}LowerArm`)!,
    ),
  );
  function landed(lean: number): CloseStrikeReach.ILanded {
    let folded: CloseStrikeReach.IFold = fit(target, lean);
    for (let i: number = 0; i < 2; ++i)
      folded = fit(
        AutoMovieEngineVector3.subtract(
          target,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineMath.rotationBetween(rest, folded.forearm),
            region,
          ),
        ),
        lean,
      );
    return { lean, fold: folded };
  }
  // An elbow the stance cannot shift to upright leans the trunk in: the
  // leans are the law's candidates in its order, the stance's own, half the
  // lean and then all of it, and the first one the elbow lands from is
  // taken (`AutoMovieMotionHumanTouchStance.choose`).
  const chosen: CloseStrikeReach.ILanded =
    AutoMovieMotionHumanTouchStance.choose<number, CloseStrikeReach.ILanded>({
      candidates: [
        ...new Set<number>(
          [
            bowed,
            0.5 * CloseStrikeReach.ELBOW_LEAN,
            CloseStrikeReach.ELBOW_LEAN,
          ].filter((lean: number): boolean => lean >= bowed),
        ),
      ],
      reach: landed,
    });
  const bow: number = chosen.lean;
  const { elbow, shift, forearm }: CloseStrikeReach.IFold = chosen.fold;
  const palm: IAutoMovieVector3 =
    Math.abs(AutoMovieEngineVector3.dot(forearm, up)) > 0.9
      ? AutoMovieEngineVector3.scale(line, -1)
      : AutoMovieEngineVector3.scale(up, -1);
  return {
    lean: bow,
    shift,
    arm: {
      surface: "wrist",
      region: side === "left" ? "elbowLeft" : "elbowRight",
      elbow: true,
      point: AutoMovieEngineVector3.add(
        elbow,
        AutoMovieEngineVector3.scale(forearm, m.forearm),
      ),
      rotation: StrikingBody.fist(body, side, forearm, palm),
      bend: elbow,
      reach: m.upperArm,
    },
  };
}

/*
 * Companion types and constants of CloseStrikeReach.
 */
export namespace CloseStrikeReach {
  /*
   * How far the body must travel toward an elbow strike's point to bring the
   * shoulder an upper arm from it: along the travel, the reach left once the
   * part of the shoulder-to-point offset across the travel takes its share of
   * the upper arm.
   * Parameter elbow: The struck point, world metres.
   * Parameter shoulder: The shoulder, world metres.
   * Parameter toward: The level unit travel.
   * Parameter upperArm: The upper arm, metres.
   * Returns: Metres along the travel; negative to back away.
   * When the point lies more than an upper arm across
   * the travel.
   */
  export function closing(
    elbow: IAutoMovieVector3,
    shoulder: IAutoMovieVector3,
    toward: IAutoMovieVector3,
    upperArm: number,
  ): number {
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      elbow,
      shoulder,
    );
    const along: number = AutoMovieEngineVector3.dot(v, toward);
    const perpendicular: number =
      AutoMovieEngineVector3.dot(v, v) - along * along;
    if (perpendicular > upperArm * upperArm)
      refuse("reach", Math.sqrt(perpendicular), 0, upperArm);
    return along - Math.sqrt(upperArm * upperArm - perpendicular);
  }

  /*
   * The forearm of a folded elbow strike: turned `fold` degrees off the upper
   * arm toward the strike's plane, square to the upper arm.
   * Parameter upper: The upper arm's unit direction.
   * Parameter plane: The direction the forearm folds toward.
   * Parameter fold: The fold, degrees.
   * Returns: The forearm's unit direction.
   */
  export function forearm(
    upper: IAutoMovieVector3,
    plane: IAutoMovieVector3,
    fold: number,
  ): IAutoMovieVector3 {
    const w: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        plane,
        AutoMovieEngineVector3.scale(
          upper,
          AutoMovieEngineVector3.dot(plane, upper),
        ),
      ),
    );
    const angle: number = (fold * Math.PI) / 180;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(upper, Math.cos(angle)),
      AutoMovieEngineVector3.scale(w, Math.sin(angle)),
    );
  }

  /*
   * The trunk's forward lean that brings an elbow's shoulder toward its target,
   * degrees (provisional).
   */
  export const ELBOW_LEAN: number = 15;

  /*
   * The elbow's flexion at contact, degrees: past the 120 the issue's band
   * sets, provisional.
   */
  export const FOLD: number = 135;

  /*
   * The headbutt's greatest trunk lean, degrees (provisional).
   */
  export const LEAN: number = 40;

  /*
   * The headbutt's greatest lean back, degrees, that lifts the forehead to a
   * target above it (provisional).
   */
  export const BACK: number = 10;

  /*
   * The pelvis's greatest shift along the line, a share of the stance length
   * (provisional).
   */
  export const SHIFT: number = 0.5;

  /*
   * An elbow's fold and the trunk lean it lands from.
   */
  export interface ILanded {
    /*
     * The trunk's forward lean, degrees.
     */
    lean: number;

    /*
     * The fold at that lean.
     */
    fold: IFold;
  }

  /*
   * An elbow's fold: the joint, the pelvis shift that brings it one upper arm
   * from the shoulder and the forearm's unit direction.
   */
  export interface IFold {
    /*
     * The elbow joint, world metres.
     */
    elbow: IAutoMovieVector3;

    /*
     * The pelvis's horizontal shift, world metres.
     */
    shift: IAutoMovieVector3;

    /*
     * The forearm's unit direction from the elbow, world.
     */
    forearm: IAutoMovieVector3;
  }

  /*
   * A close strike's landing.
   */
  export interface ILanding {
    /*
     * The trunk's lean at contact, degrees.
     */
    lean: number;

    /*
     * The pelvis's horizontal shift at contact, world metres.
     */
    shift: IAutoMovieVector3;

    /*
     * The striking arm's goal at contact; none for a headbutt.
     */
    arm: IArm | null;
  }

  /*
   * The striking arm's goal at contact.
   */
  export interface IArm {
    /*
     * The hand surface the goal places.
     */
    surface: IAutoMovieMotionHumanHand.Surface;

    /*
     * The body region that strikes: the elbow's or the back of the hand's.
     */
    region: AutoMovieHumanoidRegion;

    /*
     * Whether the goal places the elbow itself, `point` being the wrist joint.
     */
    elbow: boolean;

    /*
     * Where that surface goes, world metres.
     */
    point: IAutoMovieVector3;

    /*
     * The hand's world rotation.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * The elbow's bend hint, world metres: the elbow joint itself for an elbow
     * strike.
     */
    bend: IAutoMovieVector3;

    /*
     * The distance from the shoulder the effector is carried at, metres.
     */
    reach: number;
  }
}

/*
 * Refuse a close strike's target on its axis, naming the band.
 */
function refuse(
  axis: string,
  value: number,
  minimum: number,
  maximum: number,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: axis === "height" ? "at.height" : "at",
    value,
    feasible: { kind: "range", minimum, maximum, unit: "m" },
    reason:
      axis === "height"
        ? `the target stands at ${value.toFixed(3)} m, outside the heights the head reaches by its lean`
        : axis === "shift"
          ? `the elbow needs the pelvis shifted ${value.toFixed(3)} m toward its place, outside the ${minimum.toFixed(3)} to ${maximum.toFixed(3)} m the stance allows: an elbow lands inside the punch's band`
          : `the close strike reaches ${minimum.toFixed(3)} to ${maximum.toFixed(3)} m, not ${value.toFixed(3)} m: an elbow lands inside the punch's band`,
    fix: "stand closer, or throw a punch or a kick at a target that far",
  });
}
