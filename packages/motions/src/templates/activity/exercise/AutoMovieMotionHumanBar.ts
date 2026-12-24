import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

type IShape = IAutoMovieMotionHumanPose.IBodyShape;

/** Repetitions between two fixed hand stations. */
export namespace AutoMovieMotionHumanBar {
  export interface ISet {
    count: number;
    /**
     * Seconds to reach the grips and then leave the feet. Omit on an entered hold.
     *
     * @todo Waits for shoulders that rise with a hand on its way to a support. Then `shrug` goes,
     *   here and at `exit`, and a bar at the end of the reach is taken all the same.
     */
    mount?: { reach: number; lift: number; shrug?: IShrug };
    /** Seconds out and back for each repetition. */
    out: number;
    back: number;
    /** Seconds to land and release. Omit to retain both hand contacts. */
    exit?: { land: number; release: number; shrug?: IShrug };
  }

  /**
   * How far both shoulders are drawn up toward the bar while the feet stand, a share of their
   * own range; they stay low when absent. A bar at the end of the reach needs most of it.
   *
   * @minimum 0
   * @maximum 1
   */
  export type IShrug = number;

  export interface IOverhead extends ISet {
    bar: IAutoMovieMotionFrameTargetSite;
    /** Lateral separation between the left and right hand stations along the bar, metres. */
    width: number;
  }

  export interface IPullUp extends IOverhead {
    grip: "overhand" | "underhand";

    /**
     * Degrees each upper arm is before the hanging line at the top. The hands have the last word.
     *
     * @todo Waits for a named place of the body at a stated distance from a frame, at a key of a
     *   support. Then metres of the chin over the bar replace this angle, `elbow` and `spread`.
     */
    shoulder: number;

    /** Degrees the elbows bend at the top; the more, the higher the shoulders come to the bar. */
    elbow: number;

    /** Degrees each elbow goes out to its side at the top. */
    spread: number;
  }

  /**
   * The arms at the top of a pull-up by the grip, with the chin over the bar: the upper arms have
   * come down and the forearms stand under the hands. The numbers are authored choices.
   */
  export const PULLS = {
    overhand: { shoulder: 40, elbow: 135, spread: 35 },
    underhand: { shoulder: 40, elbow: 135, spread: 10 },
  } as const satisfies Record<IPullUp["grip"], Pick<IPullUp, "shoulder" | "elbow" | "spread">>;

  export interface IParallel extends ISet {
    left: IAutoMovieMotionFrameTargetSite;
    right: IAutoMovieMotionFrameTargetSite;
  }

  /**
   * Paired left and right hand targets on an overhead bar with authored width and grip orientation.
   *
   * The bar's site has +X along it to the performer's left and +Y up. Each rotation is a quarter
   * turn of the hand's grip: overhand the palms look ahead, underhand back.
   */
  export function grips<Site extends IAutoMovieMotionFrameTargetSite = IAutoMovieMotionFrameTargetSite>(props: {
    bar: Site;
    grip: "overhand" | "underhand";
    /** Lateral separation between the left and right hand stations along the bar, metres. */
    width: number;
  }): Record<"left" | "right", IAutoMovieMotionFrameTargetOffset<Site>> {
    const { width } = props;
    const overhand: boolean = props.grip === "overhand";
    return {
      left: {
        type: "offset",
        of: props.bar,
        transform: {
          position: { x: width / 2, y: 0, z: 0 },
          rotation: overhand
            ? { x: -0.5, y: -0.5, z: 0.5, w: 0.5 }
            : { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
        },
      },
      right: {
        type: "offset",
        of: props.bar,
        transform: {
          position: { x: -width / 2, y: 0, z: 0 },
          rotation: overhand
            ? { x: -0.5, y: 0.5, z: -0.5, w: 0.5 }
            : { x: 0.5, y: -0.5, z: -0.5, w: 0.5 },
        },
      },
    };
  }

  /** Pull up until the chin is over the bar, the elbows flared or forward, then lower to straight arms. */
  export function pullUp(props: IPullUp): IAutoMovieMotionHumanPlay {
    const arm = { flexion: props.shoulder, abduction: props.spread };
    return set(
      "pullUp",
      props,
      { kind: "grip", at: grips(props) },
      "top",
      "bottom",
      {
        joints: {
          leftUpperArm: arm,
          rightUpperArm: arm,
          leftLowerArm: { flexion: props.elbow },
          rightLowerArm: { flexion: props.elbow },
        },
      },
    );
  }

  /** Raise both thighs to horizontal in a straight-arm hang. */
  export function hangingKneeRaise(
    props: IOverhead & { knee: number },
  ): IAutoMovieMotionHumanPlay {
    return set(
      "hangingKneeRaise",
      props,
      {
        kind: "grip",
        at: grips({ bar: props.bar, width: props.width, grip: "overhand" }),
      },
      "raised",
      "lowered",
      knees(props.knee),
    );
  }

  /** Lower between the bars to square elbows, then press to straight arms. */
  export function dip(
    props: IParallel & { pitch: number },
  ): IAutoMovieMotionHumanPlay {
    return set("dip", props, { kind: "bear", at: props }, "bottom", "top", {
      pitch: props.pitch,
      joints: { leftLowerArm: { flexion: 90 }, rightLowerArm: { flexion: 90 } },
    });
  }

  /** Keep both palms bearing while raising and lowering the knees. */
  export function supportedKneeRaise(
    props: IParallel & { knee: number },
  ): IAutoMovieMotionHumanPlay {
    return set(
      "supportedKneeRaise",
      props,
      { kind: "bear", at: props },
      "raised",
      "lowered",
      knees(props.knee),
    );
  }

  function knees(knee: number): IShape {
    return {
      joints: {
        leftUpperLeg: { flexion: 90 },
        rightUpperLeg: { flexion: 90 },
        leftLowerLeg: { flexion: knee },
        rightLowerLeg: { flexion: knee },
        leftLowerArm: { flexion: 0 },
        rightLowerArm: { flexion: 0 },
      },
    };
  }

  /** The hands' stations, gripped in a hang or borne on in a support. */
  interface IStations {
    kind: "grip" | "bear";
    at: Readonly<Record<"left" | "right", IAutoMovieMotionFrameTarget>>;
  }

  function set(
    name: string, props: ISet, stations: IStations, out: string, back: string, reached: IShape,
  ): IAutoMovieMotionHumanPlay {
    const { mount, exit, count } = props;
    const suspended: boolean = stations.kind === "grip";
    const rest: string = suspended ? "hang" : "support";
    // Straight up, as far as the width of the grip lets both arms.
    const overhead = suspended
      ? {
          leftUpperArm: { abduction: 180, flexion: 0 },
          rightUpperArm: { abduction: 180, flexion: 0 },
        }
      : {};
    const shoulder = (share: number) => ({
      leftShoulder: { abduction: rangeShare(share) },
      rightShoulder: { abduction: rangeShare(share) },
    });
    const elevated = (share: number): IShape => ({
      joints: {
        ...overhead,
        leftLowerArm: { flexion: 0 },
        rightLowerArm: { flexion: 0 },
        ...shoulder(share),
      },
    });
    const straight: IShape = {
      joints: {
        leftLowerArm: { flexion: 0 },
        rightLowerArm: { flexion: 0 },
        leftUpperLeg: { flexion: 0 },
        rightUpperLeg: { flexion: 0 },
        leftLowerLeg: { flexion: 0 },
        rightLowerLeg: { flexion: 0 },
        ...overhead,
        ...(mount?.shrug === undefined && exit?.shrug === undefined ? {} : shoulder(0)),
      },
    };
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "bars", operation: "support" },
        parts: [], policy: { decisive: `${out}${count}` },
      },
      binding: {
        cycle: { count, first: "depart", last: back, boundary: "next" },
        timing: { phases: [
          ...(mount === undefined ? [] : [
            { name: "reach", length: mount.reach, fixed: true },
            { name: "grip", length: mount.lift, fixed: true },
          ]),
          { name: rest, length: 0 },
          { name: "depart", length: props.out, fixed: true },
          { name: out, length: props.back, fixed: true },
          { name: back, length: 0 },
          ...(exit === undefined ? [] : [
            { name: "descend", length: exit.land, fixed: true },
            { name: "landed", length: exit.release, fixed: true },
            { name: "stood", length: 0 },
          ]),
        ] },
        operands: {
          bars: AutoMovieMotionHumanBase.support<string>({
            contacts: (["left", "right"] as const).flatMap(
              (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => {
                const sole = { type: "foot", side } as const;
                return [
                  {
                    effector: { type: "hand", side }, target: stations.at[side],
                    kind: stations.kind,
                    ...(mount === undefined ? {} : { start: "grip" }),
                    ...(exit === undefined ? {} : { end: "landed" }),
                  },
                  ...(mount === undefined ? [] : [{ effector: sole, end: "grip" }]),
                  ...(exit === undefined ? [] : [{ effector: sole, start: "landed" }]),
                ];
              },
            ),
            keys: [
              ...(mount?.shrug === undefined ? [] : [{ time: "grip", posture: elevated(mount.shrug) }]),
              { time: rest, posture: straight, ...(mount === undefined ? {} : { stop: true }) },
              { time: out, posture: reached, stop: true },
              { time: back, posture: straight, stop: true },
              ...(exit?.shrug === undefined ? [] : [{ time: "landed", posture: elevated(exit.shrug) }]),
              ...(exit === undefined ? [] : [{
                time: "stood",
                posture: { joints: exit.shrug === undefined ? {} : shoulder(0) },
              }]),
            ],
            balance: "free",
            ...(exit !== undefined ? { ends: "standing" } : suspended ? { ends: "hanging" } : {}),
          }),
        },
      },
    };
  }
}
