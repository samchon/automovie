import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { HumanRideHands } from "./HumanRideHands";

/*
 * A mounted rider's aids (`IAutoMovieMotionHumanMounted.IAid`): each aid rises
 * over `RISE` seconds from its onset, `latency` before the transition it cues,
 * holds until the transition, and is released over `RELEASE` seconds after it,
 * the prompt release after the horse responds that rein-tension studies
 * describe (Egenvall et al. 2019, Animals 9:712). The hands move along or
 * across their reins, the legs turn the foot about the ball on its stirrup, and
 * the seat tips the pelvis; a voice aid is an event only. Every amplitude is
 * provisional.
 */
export namespace HumanMountedAids {
  /*
   * Seconds an aid takes to rise from its onset (provisional).
   */
  export const RISE: number = 0.2;

  /*
   * Seconds an aid takes to be released after the transition (provisional).
   */
  export const RELEASE: number = 0.3;

  /*
   * How far a taken-up rein is drawn back, forearm lengths (provisional).
   */
  export const TAKE_UP: number = 0.3;

  /*
   * How far an opening or neck rein carries the hand across, forearm lengths
   * (provisional).
   */
  export const ACROSS: number = 0.25;

  /*
   * How far a shaken line is lifted and dropped, forearm lengths (provisional).
   */
  export const SHAKE: number = 0.15;

  /*
   * How many waves a shake sends down the lines over its rise and hold
   * (provisional).
   */
  export const WAVES: number = 2;

  /*
   * How far a whip touch flicks the whip hand forward and up, forearm lengths
   * (provisional).
   */
  export const FLICK: number = 0.4;

  /*
   * How far the heel turns about the ball in a leg aid, degrees (provisional,
   * inside the ankle's range).
   */
  export const HEEL: number = 20;

  /*
   * How far the pelvis tips back in a seat aid, degrees (provisional).
   */
  export const SEAT: number = 5;

  /*
   * One aid given at one transition.
   */
  export interface IGiven {
    /*
     * The aid.
     */
    kind: IAutoMovieMotionHumanMounted.Aid;

    /*
     * The hand or leg; both when absent.
     */
    side?: AutoMovieHumanSide;

    /*
     * When it begins, local seconds.
     */
    onset: number;

    /*
     * The transition it cues, local seconds.
     */
    time: number;
  }

  /*
   * Every aid given over the performance, and the refusal of a required
   * transition no aid cues.
   * Parameter cue: The performance's cue reader.
   * Parameter start: The performance's start, film seconds.
   * Parameter duration: The performance's duration, seconds.
   * Parameter aids: The authored aids.
   * Parameter aided: The cue track of transitions that each need an aid; none when
   * absent.
   * Returns: The aids given, in time order.
   * For a latency of no time, an aid whose onset falls
   * before the performance, or a required transition with no aid.
   */
  export function given(
    cue: IAutoMovieMotionHumanActionContext["cue"],
    start: number,
    duration: number,
    aids: readonly IAutoMovieMotionHumanMounted.IAid[],
    aided: string | undefined,
  ): IGiven[] {
    const out: IGiven[] = [];
    aids.forEach((aid: IAutoMovieMotionHumanMounted.IAid, i: number): void => {
      AutoMovieMotionHumanRefusal.Bound.above(`aids.${i}.latency`, aid.delay, 0, "s");
      for (const c of cue(aid.cue)) {
        const time: number = c.time - start;
        if (time < 0 || time > duration) continue;
        if (time - aid.delay < 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `aids.${i}.latency`,
            value: aid.delay,
            feasible: { kind: "range", minimum: 0, maximum: time, unit: "s" },
            reason: `the ${aid.kind} for the transition at ${time.toFixed(3)} s would begin before the performance`,
            fix: "shorten the latency or begin the performance earlier",
          });
        out.push({
          kind: aid.kind,
          ...(aid.side === undefined ? {} : { side: aid.side }),
          onset: time - aid.delay,
          time,
        });
      }
    });
    if (aided !== undefined)
      for (const c of cue(aided)) {
        const time: number = c.time - start;
        if (time < 0 || time > duration) continue;
        if (!out.some((g: IGiven): boolean => Math.abs(g.time - time) < 1e-6))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "aided",
            value: c.time,
            feasible: null,
            reason: `the transition at film second ${c.time.toFixed(3)} is authored without its aid, and the take requires aided riding`,
            fix: "give an aid whose cue track holds the transition",
          });
      }
    return out.sort((a: IGiven, b: IGiven): number => a.onset - b.onset);
  }

  /*
   * How far an aid is given at a second: rising for up to `RISE` from its onset,
   * full until its transition, released over `RELEASE`.
   * Parameter aid: The aid.
   * Returns: A reader of local seconds, giving the weight, 0 to 1.
   */
  export function prepareWeight(aid: IGiven): (t: number) => number {
    const released: number = aid.time + RELEASE;
    const rise: number = Math.min(RISE, aid.time - aid.onset);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => {
      if (!(aid.onset <= t && t < released)) return 0;
      if (t < aid.time) return share(Math.min(1, (t - aid.onset) / rise));
      return share(1 - (t - aid.time) / RELEASE);
    };
  }

  /*
   * A held rein moved by the hand aids of its side at a second: drawn back
   * along the rein, carried out from the neck or across it.
   * Parameter aids: The aids given.
   * Parameter side: The hand.
   * Parameter forearm: The forearm's length, metres.
   * Returns: A reader of local seconds and the rein where the carrier has it,
   * giving the moved grip.
   */
  export function prepareRein(
    aids: readonly IGiven[],
    side: AutoMovieHumanSide,
    forearm: number,
  ): (
    t: number,
    grip: HumanRideHands.IMaterialGrip,
  ) => HumanRideHands.IMaterialGrip {
    const takeUp: number = -TAKE_UP * forearm;
    const shake: number = SHAKE * forearm;
    const flick: number = FLICK * forearm;
    const across: number = ACROSS * forearm;
    const steps: IReinStep[] = [];
    for (const aid of aids) {
      if (aid.side !== undefined && aid.side !== side) continue;
      const weight: (t: number) => number = prepareWeight(aid);
      if (aid.kind === "takeUp")
        steps.push({
          weight,
          move: (point, grip, _t, w) =>
            grip.axis === undefined
              ? point
              : AutoMovieEngineVector3.add(
                  point,
                  AutoMovieEngineVector3.scale(grip.axis, takeUp * w),
                ),
        });
      else if (aid.kind === "shake") {
        const duration: number = Math.max(1e-6, aid.time - aid.onset);
        steps.push({
          weight,
          move: (point, _grip, t, w) =>
            AutoMovieEngineVector3.add(point, {
              x: 0,
              y:
                shake *
                w *
                Math.sin(2 * Math.PI * WAVES * Math.min(1, (t - aid.onset) / duration)),
              z: 0,
            }),
        });
      } else if (aid.kind === "whipTouch")
        steps.push({
          weight,
          move: (point, grip, _t, w) =>
            grip.axis === undefined
              ? point
              : AutoMovieEngineVector3.add(
                  point,
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.add(grip.axis, { x: 0, y: 1, z: 0 })),
                    flick * w,
                  ),
                ),
        });
      else if (aid.kind === "openRein" || aid.kind === "neckRein") {
        const sign: number =
          (side === "left" ? 1 : -1) * (aid.kind === "openRein" ? 1 : -1);
        steps.push({
          weight,
          move: (point, grip, _t, w) =>
            grip.axis === undefined
              ? point
              : AutoMovieEngineVector3.add(
                  point,
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.normalize(
                      AutoMovieEngineVector3.cross(
                        { x: 0, y: 1, z: 0 },
                        grip.axis,
                      ),
                    ),
                    sign * across * w,
                  ),
                ),
        });
      }
    }
    return (
      t: number,
      grip: HumanRideHands.IMaterialGrip,
    ): HumanRideHands.IMaterialGrip => {
      let point: IAutoMovieVector3 = grip.point;
      for (const { weight, move } of steps) {
        const w: number = weight(t);
        if (w === 0) continue;
        point = move(point, grip, t, w);
      }
      return point === grip.point ? grip : { ...grip, point };
    };
  }

  /*
   * A posture moved by the leg and seat aids at a second: each leg aid turns
   * its foot about the ball on the stirrup, the heel drawn in (squeeze) or up
   * and back (kick); a seat aid tips the pelvis back.
   * Parameter aids: The aids given.
   * Returns: A reader of local seconds and the posture in the carrier frame,
   * giving the posture with its legs and pelvis moved.
   */
  export function prepareBody(
    aids: readonly IGiven[],
  ): (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture {
    // The seat aids tip the pelvis; each leg aid turns one foot, in the aids' order.
    const seats: ((t: number) => number)[] = [];
    const legs: ILegStep[] = [];
    for (const aid of aids) {
      const weight: (t: number) => number = prepareWeight(aid);
      if (aid.kind === "seat") seats.push(weight);
      if (aid.kind !== "squeeze" && aid.kind !== "kick") continue;
      for (const side of ["left", "right"] as const) {
        if (aid.side !== undefined && aid.side !== side) continue;
        legs.push({ weight, left: side === "left", kick: aid.kind === "kick" });
      }
    }
    return (
      t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      let out: IAutoMovieMotionHumanPosture = posture;
      for (const weight of seats) {
        const w: number = weight(t);
        if (w !== 0) out = { ...out, pitch: out.pitch - SEAT * w };
      }
      for (const { weight, left, kick } of legs) {
        const w: number = weight(t);
        if (w === 0) continue;
        const goal: IAutoMovieHumanLimbGoal | undefined = left
          ? out.limbs.leftLeg
          : out.limbs.rightLeg;
        if (goal?.contact === undefined || goal.rotation === undefined)
          continue;
        const axis: IAutoMovieVector3 = kick
          ? AutoMovieEngineQuaternion.rotateVector(goal.rotation, {
              x: 1,
              y: 0,
              z: 0,
            })
          : { x: 0, y: left ? -1 : 1, z: 0 };
        const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
          axis,
        )((kick ? HEEL : -HEEL) * w);
        const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
        );
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          turn,
          goal.rotation,
        );
        const moved: IAutoMovieHumanLimbGoal = {
          ...goal,
          rotation,
          point: AutoMovieEngineVector3.subtract(
            ball,
            AutoMovieEngineQuaternion.rotateVector(rotation, goal.contact),
          ),
        };
        out = {
          ...out,
          limbs: left
            ? { ...out.limbs, leftLeg: moved }
            : { ...out.limbs, rightLeg: moved },
        };
      }
      return out;
    };
  }

  /*
   * A rein aid's weight and the point it moves.
   */
  interface IReinStep {
    weight: (t: number) => number;
    move: (
      point: IAutoMovieVector3,
      grip: HumanRideHands.IMaterialGrip,
      t: number,
      w: number,
    ) => IAutoMovieVector3;
  }

  /*
   * A leg aid's weight, the foot it turns and whether it kicks.
   */
  interface ILegStep {
    weight: (t: number) => number;
    left: boolean;
    kick: boolean;
  }
}
