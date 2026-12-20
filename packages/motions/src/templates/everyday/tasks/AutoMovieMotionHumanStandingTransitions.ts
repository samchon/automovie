import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTrunkKnee,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Transitions from a planted stance. */
export namespace AutoMovieMotionHumanStandingTransitions {
  type Play = AutoMovieMotionHumanEveryday.IPlay;
  type Kneel = Parameters<typeof AutoMovieMotionHumanBase.prepareKneelTransition>[0];
  export interface IKneel extends Omit<Kneel, "rise" | "hold"> {
    balance?: IAutoMovieMotionHumanBalance;
  }

  function kneeling(name: string, { balance, ...p }: IKneel, hold: number, rise: boolean): Play {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareKneelTransition({ ...p, hold, rise });
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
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

  /** Hold the requested kneeling posture for three seconds. */
  export function takeAKnee(p: IKneel): Play {
    return kneeling("takeAKnee", p, 3, false);
  }

  /** Rise after one second on the requested knee supports. */
  export function kneelBriefly(p: IKneel): Play {
    return kneeling("kneelBriefly", p, 1, true);
  }

  /** Settle on the heels with both knees down for three seconds. */
  export function kneelSit(p: Omit<IKneel, "kind">): Play {
    return kneeling("kneelSit", { ...p, kind: "sitBack" }, 3, false);
  }

  export interface ISquat {
    degrees: IAutoMovieMotionHumanTrunkKnee["degrees"];
    pitch: number;
    descend: number;
    ascend: number;
    balance?: IAutoMovieMotionHumanBalance;
    manner?: IAutoMovieMotionManner;
  }

  /** Hold a raised-heel squat for three seconds and rise. */
  export function squatSit({ degrees, pitch, descend, ascend, balance, manner }: ISquat): Play {
    const play = AutoMovieMotionHumanEveryday.crouch({
      depth: { type: "knee", degrees, heels: "up" }, pitch, descend, hold: 3, ascend,
    });
    return {
      ...play, name: "squatSit",
      law: {
        ...play.law,
        policy: { ...play.law.policy, ...(balance === undefined ? {} : { balance }) },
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
  export function braceForImpact(p: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.brace>[0], "kind">): Play {
    const play = AutoMovieMotionHumanEveryday.brace({ ...p, kind: "impact" });
    return {
      ...play, name: "braceForImpact",
      law: {
        ...play.law,
        policy: {
          ...play.law.policy,
          interrupts: {
            stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
          },
        },
      },
    };
  }

  export interface IStepOver extends Omit<IAutoMovieMotionHumanStep.IOver, "phases" | "times"> {
    /** Five authored intervals in seconds for this entry, obstacle and lead. */
    timing: IAutoMovieMotionHumanStep.IOverTiming;
    manner?: IAutoMovieMotionManner;
  }

  /** Cross the obstacle one foot at a time. Resume locomotion at the second landing. */
  export function stepOver({ manner, ...p }: IStepOver): Play {
    const crossing = AutoMovieMotionHumanStep.over({
      ...p,
      times: {
        leadToeOff: "leadToeOff", leadContact: "leadContact",
        trailToeOff: "trailToeOff", trailContact: "trailContact",
      },
    });
    const landing = { window: { start: "trailContact", end: 1 }, kind: "inertialize", entry: 0 } as const;
    return {
      name: "stepOver",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "stepOver", name: "crossing" },
        parts: [],
        policy: { decisive: "trailContact", interrupts: { stand: [landing], walk: [landing] } },
      },
      binding: {
        operands: { crossing },
        timing: {
          phases: [
            { name: "prepare", event: false, length: AutoMovieMotionHumanStep.measureOver(crossing, { end: "leadToeOff" }) },
            { name: "leadToeOff", length: AutoMovieMotionHumanStep.measureOver(crossing, { start: "leadToeOff", end: "leadContact" }) },
            { name: "leadContact", length: AutoMovieMotionHumanStep.measureOver(crossing, { start: "leadContact", end: "trailToeOff" }) },
            { name: "trailToeOff", length: AutoMovieMotionHumanStep.measureOver(crossing, { start: "trailToeOff", end: "trailContact" }) },
            { name: "trailContact", length: AutoMovieMotionHumanStep.measureOver(crossing, { start: "trailContact" }) },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
      },
    };
  }
}
