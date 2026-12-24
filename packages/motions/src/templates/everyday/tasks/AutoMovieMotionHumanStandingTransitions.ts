import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTrunkKnee,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Transitions from a planted stance. */
export namespace AutoMovieMotionHumanStandingTransitions {
  export interface IKneel extends Omit<Kneel, "rise"> {
    balance?: IAutoMovieMotionHumanBalance;
  }
  /** Hold the requested kneeling posture for `hold` seconds. */
  export function takeAKnee(p: IKneel): IAutoMovieMotionHumanPlay {
    return kneeling("takeAKnee", p, false);
  }

  /** Rise after holding the requested knee supports for `hold` seconds. */
  export function kneelBriefly(p: IKneel): IAutoMovieMotionHumanPlay {
    return kneeling("kneelBriefly", p, true);
  }

  /** Settle on the heels with both knees down for `hold` seconds. */
  export function kneelSit(p: Omit<IKneel, "kind">): IAutoMovieMotionHumanPlay {
    return kneeling("kneelSit", { ...p, kind: "sitBack" }, false);
  }

  export interface ISquat {
    degrees: IAutoMovieMotionHumanTrunkKnee["degrees"];
    pitch: number;
    descend: number;
    /** Seconds held in the raised-heel squat. */
    hold: number;
    ascend: number;
    balance?: IAutoMovieMotionHumanBalance;
    manner?: IAutoMovieMotionManner;
  }

  /** Hold a raised-heel squat for `hold` seconds and rise. */
  export function squatSit(
    { degrees, pitch, descend, hold, ascend, balance, manner }: ISquat,
  ): IAutoMovieMotionHumanPlay {
    const play = AutoMovieMotionHumanEveryday.crouch({
      depth: { type: "knee", degrees, heels: "up" },
      pitch,
      descend,
      hold,
      ascend,
    });
    return {
      ...play,
      name: "squatSit",
      law: {
        ...play.law,
        policy: {
          ...play.law.policy,
          ...(balance === undefined ? {} : { balance }),
        },
      },
      binding: {
        ...play.binding,
        timing: {
          phases: play.binding!.timing!.phases.map((phase) =>
            phase.name === "lowest" ? { ...phase, fixed: true } : phase,
          ),
          ...(manner === undefined ? {} : { manner }),
        },
      },
    };
  }

  /** Brace against the specified force and allow a return to standing throughout. */
  export function braceForImpact(
    p: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.brace>[0], "kind">,
  ): IAutoMovieMotionHumanPlay {
    const play = AutoMovieMotionHumanEveryday.brace({ ...p, kind: "impact" });
    return {
      ...play,
      name: "braceForImpact",
      law: {
        ...play.law,
        policy: {
          ...play.law.policy,
          interrupts: {
            stand: [
              { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
            ],
          },
        },
      },
    };
  }

  export interface IStepOver extends Omit<
    IAutoMovieMotionHumanStep.IOver,
    "phases" | "times"
  > {
    /** Five authored intervals in seconds for this entry, obstacle and lead. */
    timing: IAutoMovieMotionHumanStep.IOverTiming;
    manner?: IAutoMovieMotionManner;
  }

  /** Cross the obstacle one foot at a time. Resume locomotion at the second landing. */
  export function stepOver(
    { manner, ...p }: IStepOver,
  ): IAutoMovieMotionHumanPlay {
    const crossing = AutoMovieMotionHumanStep.over({
      ...p,
      times: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    });
    const landing = {
      window: { start: "trailContact", end: 1 },
      kind: "inertialize",
      entry: 0,
    } as const;
    return {
      name: "stepOver",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "stepOver", name: "crossing" },
        parts: [],
        policy: {
          decisive: "trailContact",
          interrupts: { stand: [landing], walk: [landing] },
        },
      },
      binding: {
        operands: { crossing },
        timing: {
          phases: [
            {
              name: "prepare",
              event: false,
              length: AutoMovieMotionHumanStep.measureOver(crossing, {
                end: "leadToeOff",
              }),
            },
            {
              name: "leadToeOff",
              length: AutoMovieMotionHumanStep.measureOver(crossing, {
                start: "leadToeOff",
                end: "leadContact",
              }),
            },
            {
              name: "leadContact",
              length: AutoMovieMotionHumanStep.measureOver(crossing, {
                start: "leadContact",
                end: "trailToeOff",
              }),
            },
            {
              name: "trailToeOff",
              length: AutoMovieMotionHumanStep.measureOver(crossing, {
                start: "trailToeOff",
                end: "trailContact",
              }),
            },
            {
              name: "trailContact",
              length: AutoMovieMotionHumanStep.measureOver(crossing, {
                start: "trailContact",
              }),
            },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
      },
    };
  }

  type Kneel = Parameters<typeof AutoMovieMotionHumanBase.prepareKneelTransition>[0];

  function kneeling(
    name: string,
    { balance, ...p }: IKneel,
    rise: boolean,
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareKneelTransition(
      { ...p, rise },
    );
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "support", name: "knees" },
        parts: [],
        policy: {
          decisive: "kneeContact",
          ...(balance === undefined ? {} : { balance }),
        },
      },
      binding: {
        timing: {
          ...clock,
          phases: clock.phases.map((phase) =>
            phase.name === "settled" ? { ...phase, fixed: true } : phase,
          ),
          names: {
            ...(rise ? { end: "stood" } : {}),
            ...(p.kind === "sitBack" ? { settled: "seatOnHeels" } : {}),
          },
        },
        operands: { knees: operation },
      },
    };
  }
}
