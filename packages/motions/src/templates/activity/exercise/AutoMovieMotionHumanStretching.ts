import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionManner,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/** Stretch from an entered long sit or a supine rest. */
export namespace AutoMovieMotionHumanStretching {
  /** Retain both heel contacts while folding out of a long sit. */
  export function seatedFold(props: IAutoMovieMotionHumanFloorStretch.IFold): IPlay {
    return fold("seatedFold", props);
  }

  /** Place the opposite sole against the extended leg's inner thigh. */
  export function hurdlerStretch(props: IAutoMovieMotionHumanFloorStretch.IHurdler): IPlay {
    return fold("hurdlerStretch", props, props);
  }

  function fold(
    name: string,
    { bend, enter, hold, release }: IAutoMovieMotionHumanFloorStretch.IFold,
    hurdle?: IAutoMovieMotionHumanFloorStretch.IHurdler,
  ): IPlay {
    const [pitch, lumbar, thoracic] = bend;
    const bent: AutoMovieHumanSide = hurdle?.side === "left" ? "right" : "left";
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch,
      joints: {
        spine: { flexion: lumbar },
        chest: { flexion: thoracic },
        leftLowerLeg: { flexion: hurdle?.side === "right" ? hurdle.bent[2] : 0 },
        rightLowerLeg: { flexion: hurdle?.side === "left" ? hurdle.bent[2] : 0 },
        ...(hurdle === undefined ? {} : {
          [`${bent}UpperLeg`]: { abduction: hurdle.bent[0], twist: hurdle.bent[1] },
        }),
      },
    };
    return supported(name, "reached", [
      { name: "enter", length: enter },
      { name: "reached", length: hold },
      { name: "release", length: release },
    ], {
      ends: "seated",
      contacts: [
        { effector: { type: "pelvis", point: "seat" } },
        ...(["left", "right"] as const).flatMap(
          (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] =>
            hurdle !== undefined && side === bent ? [] : [
              { effector: { type: "foot", side, point: "heel" } },
            ],
        ),
      ],
      ...(hurdle === undefined ? {} : {
        selfContacts: [{
          effector: { type: "foot", side: bent, point: "sole" },
          on: { type: "site", site: hurdle.side === "left" ? "thighInnerLeft" : "thighInnerRight" },
          start: "reached", end: "release",
        }],
      }),
      keys: [
        { time: "reached", posture, stop: true },
        ...(hold === 0 ? [] : [{ time: "release", posture, stop: true }]),
        { time: "end", posture: "entered", stop: true },
      ],
    });
  }

  /** The partner takes the calf at reachEnd1 and lets go at release. */
  export function pnfHamstring(props: IAutoMovieMotionHumanFloorStretch.IPnf): IPlay {
    function raised(hip: number): IAutoMovieMotionHumanExerciseKey.IShape {
      return { [props.side]: { hip, knee: 0 } };
    }
    const first = raised(props.initial);
    const second = raised(props.relaxed);
    return supported("pnfHamstring", "reachEnd2", [
      { name: "raise", length: props.raise },
      { name: "reachEnd1", length: props.acquire },
      { name: "contract", length: props.contract },
      { name: "relax", length: props.deepen },
      { name: "reachEnd2", length: props.hold },
      { name: "release", length: props.release },
    ], {
      ends: "lying",
      contacts: [{ effector: { type: "back" } }],
      keys: [
        { time: "reachEnd1", posture: first, stop: true },
        { time: "relax", posture: first, stop: true },
        { time: "reachEnd2", posture: second, stop: true },
        ...(props.hold === 0 ? [] : [{ time: "release", posture: second, stop: true }]),
        { time: "end", posture: "entered", stop: true },
      ],
    });
  }

  function supported(
    name: string,
    decisive: string,
    phases: readonly IAutoMovieMotionHumanPhases.IPhase[],
    support: Omit<IAutoMovieMotionHumanBase.ISupport<string>, "phases">,
    manner?: IAutoMovieMotionManner,
  ): IPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "body", operation: "support" },
        parts: [],
        policy: { decisive },
      },
      binding: {
        timing: {
          phases: manner === undefined ? phases.map((phase) => ({ ...phase, fixed: true })) : phases,
          ...(manner === undefined ? {} : { manner }),
        },
        operands: { body: AutoMovieMotionHumanBase.support<string>(support) },
      },
    };
  }

  /** Authored range and timing for a standing lateral bend. */
  export interface ILateral {
    kind: Extract<IAutoMovieMotionHumanStretch.Kind, "neckSide" | "overheadSide">;
    side: AutoMovieHumanSide;
    /** Share of the joint range toward the opposite shoulder. */
    share: number;
    enter: number;
    hold: number;
    release: number;
    manner?: IAutoMovieMotionManner;
  }

  /** The overhead pose also names the arm elevation and elbow flexion in degrees. */
  export interface IOverhead extends ILateral {
    kind: "overheadSide";
    shoulder: number;
    elbow: number;
  }

  /** Both feet stay planted while the upper body bends away from the named side. */
  export function stretch(props: IOverhead | (ILateral & { kind: "neckSide" })): IPlay {
    const bend: IAutoMovieMotionHumanPose.IJointShape = {
      abduction: { type: "jointRange", share: props.side === "left" ? props.share : -props.share },
    };
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: props.kind === "neckSide"
        ? { neck: bend, head: bend }
        : {
            spine: bend, chest: bend,
            // The arms rise sideways: raised forward, an arm turns about its
            // own axis and could not keep its neutral twist overhead.
            leftUpperArm: { abduction: props.shoulder },
            rightUpperArm: { abduction: props.shoulder },
            leftLowerArm: { flexion: props.elbow },
            rightLowerArm: { flexion: props.elbow },
          },
    };
    return supported("stretch", "reachEnd", [
      { name: "enter", length: props.enter },
      { name: "reachEnd", length: props.hold, still: true },
      { name: "release", length: props.release },
    ], {
      ends: "standing",
      contacts: [
        { effector: { type: "foot", side: "left" } },
        { effector: { type: "foot", side: "right" } },
      ],
      keys: [
        { time: "reachEnd", posture, stop: true },
        ...(props.hold === 0 ? [] : [{ time: "release", posture, stop: true }]),
        { time: "end", posture: "entered", stop: true },
      ],
    }, props.manner);
  }
}
