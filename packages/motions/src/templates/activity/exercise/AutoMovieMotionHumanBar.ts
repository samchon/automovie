import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

type IShape = IAutoMovieMotionHumanPose.IBodyShape;

/** Repetitions between two fixed hand stations. */
export namespace AutoMovieMotionHumanBar {
  export interface ISet {
    count: number;
    /** Seconds to reach the grips and then leave the feet, with optional bilateral shoulder elevation in degrees at grip. Omit on an entered hold. */
    mount?: { reach: number; lift: number; elevation?: number };
    /** Seconds out and back for each repetition. */
    out: number;
    back: number;
    /** Seconds to land and release, with optional bilateral shoulder elevation in degrees at landed. Omit to retain both hand contacts. */
    exit?: { land: number; release: number; elevation?: number };
  }

  export interface IOverhead extends ISet {
    bar: IAutoMovieMotionFrameTargetSite;
    /** Lateral separation between the left and right hand stations along the bar, metres. */
    width: number;
  }

  export interface IPullUp extends IOverhead {
    grip: "overhand" | "underhand";
    /** Desired shoulder and elbow flexions at the bar, in degrees. */
    shoulder: number;
    elbow: number;
    spread: number;
  }

  export interface IParallel extends ISet {
    left: IAutoMovieMotionFrameTargetSite;
    right: IAutoMovieMotionFrameTargetSite;
  }

  /** Paired left and right hand targets on an overhead bar with authored width and grip orientation. */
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
        type: "offset", of: props.bar,
        transform: {
          position: { x: width / 2, y: 0, z: 0 },
          rotation: overhand ? { x: -0.5, y: -0.5, z: 0.5, w: 0.5 } : { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
        },
      },
      right: {
        type: "offset", of: props.bar,
        transform: {
          position: { x: -width / 2, y: 0, z: 0 },
          rotation: overhand ? { x: -0.5, y: 0.5, z: -0.5, w: 0.5 } : { x: 0.5, y: -0.5, z: -0.5, w: 0.5 },
        },
      },
    };
  }

  /** Pull to the bar with the elbows flared or forward, then lower to straight arms. */
  export function pullUp(props: IPullUp): IPlay {
    const arm = { flexion: props.shoulder, abduction: props.spread };
    return set("pullUp", props, { kind: "grip", at: grips(props) }, "top", "bottom", {
      joints: {
        leftUpperArm: arm, rightUpperArm: arm,
        leftLowerArm: { flexion: props.elbow }, rightLowerArm: { flexion: props.elbow },
      },
    });
  }

  /** Raise both thighs to horizontal in a straight-arm hang. */
  export function hangingKneeRaise(props: IOverhead & { knee: number }): IPlay {
    return set("hangingKneeRaise", props, {
      kind: "grip", at: grips({ bar: props.bar, width: props.width, grip: "overhand" }),
    }, "raised", "lowered", knees(props.knee));
  }

  /** Lower between the bars to square elbows, then press to straight arms. */
  export function dip(props: IParallel & { pitch: number }): IPlay {
    return set("dip", props, { kind: "bear", at: props }, "bottom", "top", {
      pitch: props.pitch,
      joints: { leftLowerArm: { flexion: 90 }, rightLowerArm: { flexion: 90 } },
    });
  }

  /** Keep both palms bearing while raising and lowering the knees. */
  export function supportedKneeRaise(props: IParallel & { knee: number }): IPlay {
    return set("supportedKneeRaise", props, { kind: "bear", at: props }, "raised", "lowered", knees(props.knee));
  }

  function knees(knee: number): IShape {
    return {
      joints: {
        leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 },
        leftLowerLeg: { flexion: knee }, rightLowerLeg: { flexion: knee },
        leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 },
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
  ): IPlay {
    const { mount, exit, count } = props;
    const suspended: boolean = stations.kind === "grip";
    const rest: string = suspended ? "hang" : "support";
    const overhead = suspended ? {
      leftUpperArm: { abduction: 180, flexion: 0 },
      rightUpperArm: { abduction: 180, flexion: 0 },
    } : {};
    const shoulder = (abduction: number) => ({
      leftShoulder: { abduction }, rightShoulder: { abduction },
    });
    const elevated = (abduction: number): IShape => ({
      joints: {
        ...overhead,
        leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 },
        ...shoulder(abduction),
      },
    });
    const straight: IShape = {
      joints: {
        leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 },
        leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 },
        leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 },
        ...overhead,
        ...(mount?.elevation === undefined && exit?.elevation === undefined ? {} : shoulder(0)),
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
              ...(mount?.elevation === undefined ? [] : [{ time: "grip", posture: elevated(mount.elevation) }]),
              { time: rest, posture: straight, ...(mount === undefined ? {} : { stop: true }) },
              { time: out, posture: reached, stop: true },
              { time: back, posture: straight, stop: true },
              ...(exit?.elevation === undefined ? [] : [{ time: "landed", posture: elevated(exit.elevation) }]),
              ...(exit === undefined ? [] : [{
                time: "stood",
                posture: { joints: exit.elevation === undefined ? {} : shoulder(0) },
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
