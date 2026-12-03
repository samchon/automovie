import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import type { HumanMountedTimeline } from "./HumanMountedTimeline";

/*
 * A mounted performance's whip strokes (`IAutoMovieMotionHumanMounted.IWhip`):
 * the striking hand leaves its rein `REACH` seconds before each cue instant,
 * strikes behind the rider's thigh on its side at the instant, and takes the
 * rein again `REACH` seconds after, a jockey's stroke in rhythm with the stride
 * the author's cue track marks.
 */
export namespace HumanMountedWhip {
  /*
   * Seconds the striking hand takes from its rein to the stroke's contact and
   * back again (provisional).
   */
  export const REACH: number = 0.25;

  /*
   * Where the stroke lands from the striking side's hip joint, thigh lengths:
   * out to the side, a little down and behind, beside the horse's quarters
   * (provisional).
   */
  export const TARGET: Readonly<IAutoMovieVector3> = {
    x: 0.6,
    y: -0.2,
    z: -0.8,
  };

  /*
   * One stroke.
   */
  export interface IStroke {
    /*
     * The striking hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The stroke's contact, local seconds.
     */
    time: number;
  }

  /*
   * Every figure's strokes, read from its cue track inside its hold.
   * Parameter cue: The performance's cue reader.
   * Parameter offset: The performance's start, film seconds.
   * Parameter figures: The figures.
   * Parameter clock: The performance's clock.
   * Returns: The strokes in time order.
   * When a figure's striking hand holds no rein, a
   * stroke's reach leaves the figure's hold, or two strokes overlap.
   */
  export function strokes(
    cue: IAutoMovieMotionHumanActionContext["cue"],
    offset: number,
    figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
    clock: HumanMountedTimeline,
  ): IStroke[] {
    const out: IStroke[] = [];
    figures.forEach(
      (figure: IAutoMovieMotionHumanMounted.IFigure, i: number): void => {
        const whip: IAutoMovieMotionHumanMounted.IWhip | undefined =
          figure.whip;
        if (whip === undefined) return;
        const axis: string = `figures.${i}.whip`;
        if (
          (whip.hand === "left"
            ? figure.supports?.leftHand
            : figure.supports?.rightHand) === undefined
        )
          refuse(
            axis,
            whip,
            `the ${whip.hand} hand strikes from a rein, and figure ${i} holds none`,
          );
        const start: number = clock.arrivals[i]!;
        const end: number = start + figure.hold;
        const instants: number[] = cue(whip.cue)
          .map((c: Cue): number => c.time - offset)
          .filter((time: number): boolean => start <= time && time < end)
          .sort((a: number, b: number): number => a - b);
        for (const time of instants) {
          const last: IStroke | undefined = out[out.length - 1];
          if (time - REACH < start || time + REACH > end)
            refuse(
              axis,
              time,
              `a stroke at ${time.toFixed(3)} s does not fit its reach inside figure ${i}'s hold`,
            );
          if (last !== undefined && last.time + 2 * REACH > time)
            refuse(
              axis,
              time,
              `the stroke at ${time.toFixed(3)} s overlaps the one before`,
            );
          out.push({ side: whip.hand, time });
        }
      },
    );
    return out;
  }

  /*
   * How far a hand is into a stroke at a second: 0 on its rein, 1 at the
   * contact, eased by minimum jerk both ways.
   * Parameter strokes: The strokes.
   * Parameter side: The hand.
   * Returns: A reader of local seconds, giving the weight.
   */
  export function prepareWeight(
    strokes: readonly IStroke[],
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    // Each stroke of the hand holds the hand for `REACH` either side of its contact.
    const own: { start: number; end: number; time: number }[] = strokes
      .filter((stroke: IStroke): boolean => stroke.side === side)
      .map(
        (stroke: IStroke): { start: number; end: number; time: number } => ({
          start: stroke.time - REACH,
          end: stroke.time + REACH,
          time: stroke.time,
        }),
      );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => {
      for (const stroke of own)
        if (stroke.start <= t && t < stroke.end)
          return share(1 - Math.abs(t - stroke.time) / REACH);
      return 0;
    };
  }

  /*
   * The grip windows with each stroke's reach cut out of its hand's rein
   * window: the hand lets go of the rein when it leaves for the stroke and
   * takes it again when it returns.
   * Parameter windows: The performance's contact windows.
   * Parameter strokes: The strokes.
   * Parameter duration: The performance's duration, seconds.
   * Returns: The windows, the striking hands' rein windows split around their
   * strokes.
   */
  export function split(
    windows: readonly IAutoMovieMotionHumanContactWindow[],
    strokes: readonly IStroke[],
    duration: number,
  ): IAutoMovieMotionHumanContactWindow[] {
    let out: IAutoMovieMotionHumanContactWindow[] = [...windows];
    for (const stroke of strokes) {
      const leave: number = (stroke.time - REACH) / duration;
      const back: number = (stroke.time + REACH) / duration;
      out = out.flatMap(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow[] =>
          window.part === `${stroke.side}Hand` &&
          window.kind === "grip" &&
          window.start <= leave &&
          window.end >= back
            ? [
                { ...window, end: leave },
                { ...window, start: back },
              ]
            : [window],
      );
    }
    return out;
  }

  /*
   * Move each striking arm toward its stroke's target by the stroke's weight,
   * leaving its rein for the stroke and returning to it; an arm with no goal is
   * left alone.
   * Parameter body: The body.
   * Parameter strokes: The strokes.
   * Returns: A reader of the displayed posture, for the hips the target is
   * read from, the limb goals to amend, the holding arms included, and local
   * seconds, giving the limb goals amended.
   */
  export function prepareStrike(
    body: IAutoMovieMotionHumanBody,
    strokes: readonly IStroke[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    t: number,
  ) => IAutoMovieMotionHumanPosture["limbs"] {
    const leftWeight: (t: number) => number = prepareWeight(strokes, "left");
    const rightWeight: (t: number) => number = prepareWeight(strokes, "right");
    const leftTarget: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
      prepareTarget(body, "left");
    const rightTarget: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
      prepareTarget(body, "right");
    return (
      posture: IAutoMovieMotionHumanPosture,
      limbs: IAutoMovieMotionHumanPosture["limbs"],
      t: number,
    ): IAutoMovieMotionHumanPosture["limbs"] => {
      let out: IAutoMovieMotionHumanPosture["limbs"] = limbs;
      const left: number = leftWeight(t);
      if (left > 0 && out.leftArm !== undefined)
        out = {
          ...out,
          leftArm: {
            ...out.leftArm,
            point: AutoMovieEngineVector3.prepareLerp(
              out.leftArm.point,
              leftTarget(posture),
            )(left),
            planted: false,
          },
        };
      const right: number = rightWeight(t);
      if (right > 0 && out.rightArm !== undefined)
        out = {
          ...out,
          rightArm: {
            ...out.rightArm,
            point: AutoMovieEngineVector3.prepareLerp(
              out.rightArm.point,
              rightTarget(posture),
            )(right),
            planted: false,
          },
        };
      return out;
    };
  }

  /*
   * Where a stroke lands for a posture: `TARGET` thighs from the striking
   * side's hip joint, turned with the pelvis.
   * Parameter body: The body.
   * Parameter side: The striking hand.
   * Returns: A reader of the posture, giving the point in the posture's frame.
   */
  export function prepareTarget(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const sign: number = side === "left" ? 1 : -1;
    const offset: IAutoMovieVector3 = {
      x: sign * TARGET.x * body.measure.thigh,
      y: TARGET.y * body.measure.thigh,
      z: TARGET.z * body.measure.thigh,
    };
    const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const turn: IAutoMovieQuaternion = humanPostureHeading(posture);
      const hip: IAutoMovieVector3 = hips(
        posture.root,
        turn,
        posture.joints.hips,
      )[side];
      return AutoMovieEngineVector3.add(
        hip,
        AutoMovieEngineQuaternion.rotateVector(turn, offset),
      );
    };
  }

  /*
   * Refuse a stroke that cannot be staged.
   */
  function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: null,
      reason,
      fix: "time the strokes inside a hold whose hand holds a rein, a stroke's reach apart",
    });
  }
}

/*
 * One instant of a performance cue track.
 */
type Cue = ReturnType<IAutoMovieMotionHumanActionContext["cue"]>[number];
