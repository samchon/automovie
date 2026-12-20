import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/** Plant the bearing feet through a repeated exercise or a held stretch. */
export namespace AutoMovieMotionHumanDrill {
  export type Kind =
    | "squat"
    | "kneeRaise"
    | "quadStretch"
    | "sideStretch"
    | "shoulderStretch"
    | "neckStretch"
    | "treePose";

  export interface IDrill {
    kind: Kind;
    side: AutoMovieHumanSide;
    /** Desired clinical angles of the effort, expressed on the working side. */
    effort: IAutoMovieMotionHumanPose.IBodyShape;
    /** Seconds to enter, reach the effort, hold it, return and relax. */
    enter: number;
    reach: number;
    hold: number;
    return: number;
    release: number;
    count: number;
    manner?: IAutoMovieMotionManner;
  }

  /** Keep each held contact until the release of its own repetition. */
  export function drill(props: IDrill): IPlay {
    const { side, kind, count, manner } = props;
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const knee = kind === "kneeRaise";
    const squat = kind === "squat";
    const single = knee || kind === "quadStretch" || kind === "treePose";
    const departure = squat ? "lower" : knee ? "raise" : "reach";
    const effort = squat ? "bottom" : knee ? "top" : "held";
    const returning = squat ? "rise" : knee ? "lower" : "withdraw";
    const rest = squat ? "top" : "stood";
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "enter", length: props.enter },
      { name: departure, length: props.reach },
      { name: effort, length: props.hold, still: true },
      { name: returning, length: props.return },
      { name: rest, length: 0 },
      { name: "release", length: props.release },
      { name: "relax", length: 0 },
    ];
    const target: IAutoMovieMotionHumanPose.IBodyShape = knee ? {
      ...props.effort,
      joints: { ...props.effort.joints, [`${side}UpperLeg`]: { flexion: 90 } },
    } : props.effort;
    const contacts: IAutoMovieMotionHumanBase.ISelfSupportContact<string>[] = [];
    if (kind === "quadStretch")
      contacts.push({
        effector: { type: "hand", side },
        on: { type: "site", site: side === "left" ? "heelLeft" : "heelRight" },
        start: effort, end: returning,
      });
    if (kind === "treePose")
      contacts.push({
        effector: { type: "foot", side, point: "sole" },
        on: { type: "site", site: other === "left" ? "thighInnerLeft" : "thighInnerRight" },
        start: effort, end: returning,
      });
    if (kind === "shoulderStretch")
      contacts.push({
        effector: { type: "hand", side: other },
        on: { type: "site", site: side === "left" ? "elbowLeft" : "elbowRight" },
        start: effort, end: returning,
      });
    const cut = [{
      window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, keep: ["stanceFoot"],
    }] as const;
    return {
      name: "drill",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [],
        policy: {
          decisive: `${effort}${count}`,
          interrupts: { stand: cut, walk: cut, workout: cut },
        },
      },
      binding: {
        cycle: { count, first: departure, last: rest, boundary: "next" },
        timing: { phases, ...(manner === undefined ? {} : { manner }) },
        operands: {
          stance: AutoMovieMotionHumanBase.support<string>({
            contacts: [
              { effector: { type: "foot", side: other } },
              ...(single ? [
                { effector: { type: "foot" as const, side }, end: `${departure}1` },
                { effector: { type: "foot" as const, side }, start: rest, end: "next" },
                { effector: { type: "foot" as const, side }, start: "release" },
              ] : [{ effector: { type: "foot" as const, side } }]),
            ],
            selfContacts: contacts,
            keys: [
              { time: effort, posture: target, stop: true },
              ...(props.hold === 0 ? [] : [{ time: returning, posture: target, stop: true }]),
              { time: rest, posture: "entered", stop: true },
            ],
            ends: "standing",
          }),
        },
      },
    };
  }
}
