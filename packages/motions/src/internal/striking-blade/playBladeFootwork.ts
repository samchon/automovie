import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStageBladeFootwork,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";

type Phase =
  | "ready"
  | "firstLift"
  | "firstSettle"
  | "followLift"
  | "followSettle";

/** One weapon's stage step. */
interface IStageStep {
  /** The duration's shares, phase by phase. */
  shares: Readonly<Record<Phase, number>>;

  /** The travel, a share of the stature. */
  travel: number;

  /** The trunk's forward follow, degrees. */
  follow: number;

  /** Seconds at the reference hip height. */
  duration: number;
}

const FOIL: IStageStep = {
  shares: {
    ready: 0.06,
    firstLift: 0.34,
    firstSettle: 0.09,
    followLift: 0.33,
    followSettle: 0.18,
  },
  travel: 0.14,
  follow: 3,
  duration: 0.55,
};

/**
 * Provisional film timings and travels, informed by the AJKF's description of
 * sliding footwork and by foil studies that tell the feet's travel from the
 * body's carry by measure.
 *
 * @see https://www.kendo.or.jp/knowledge/books/kendogijutsu_01/
 * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC13050851/
 */
const STEPS: Readonly<
  Record<IAutoMovieMotionHumanStageBladeFootwork.Style, IStageStep>
> = {
  fencing: FOIL,
  foil: FOIL,
  epee: {
    shares: {
      ready: 0.08,
      firstLift: 0.36,
      firstSettle: 0.09,
      followLift: 0.33,
      followSettle: 0.14,
    },
    travel: 0.12,
    follow: 2,
    duration: 0.65,
  },
  sabre: {
    shares: {
      ready: 0.05,
      firstLift: 0.31,
      firstSettle: 0.06,
      followLift: 0.34,
      followSettle: 0.24,
    },
    travel: 0.15,
    follow: 4,
    duration: 0.45,
  },
  kendo: {
    shares: {
      ready: 0.05,
      firstLift: 0.38,
      firstSettle: 0.04,
      followLift: 0.38,
      followSettle: 0.15,
    },
    travel: 0.12,
    follow: 1,
    duration: 0.62,
  },
  armoured: {
    shares: {
      ready: 0.12,
      firstLift: 0.39,
      firstSettle: 0.09,
      followLift: 0.31,
      followSettle: 0.09,
    },
    travel: 0.11,
    follow: 4,
    duration: 0.85,
  },
};

const PHASES: readonly Phase[] = [
  "ready",
  "firstLift",
  "firstSettle",
  "followLift",
  "followSettle",
];

/** Shift the stance from one floor mark to the next, one foot after the other. */
export function playBladeFootwork(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageBladeFootwork.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanStageBladeFootwork.IParams = context.params;
  const step: IStageStep = STEPS[p.style];
  const glides: boolean = p.style === "kendo";
  const whole: IAutoMovieMotionHumanPhases.Length =
    p.duration ?? {
      type: "scaled",
      duration: step.duration,
      by: "hipHeight",
      reference: 0.93,
    };
  return performLayered<Phase | "start" | "end">(context, {
    interrupts: defineHumanCuts({
      rows: [{ target: "any", window: { start: 0.92, end: 1 }, blend: 0.12 }],
    }),
    timing: {
      phases: PHASES.map((name) => ({
        name,
        length: { type: "part", of: whole, share: step.shares[name] },
        event: name !== "ready",
      })),
      ...(p.propCue === undefined
        ? {}
        : {
            marks: [
              {
                name: "propCue",
                length: { type: "part", of: whole, share: p.propCue },
              },
            ],
          }),
    },
    body: [
      AutoMovieMotionHumanStep.shuffle<Phase>({
        travel: {
          type: "stance",
          direction: p.direction,
          length: p.distance ?? { stature: step.travel },
        },
        ...(p.lead === undefined || p.direction === "left" || p.direction === "right"
          ? {}
          : {
              first:
                p.direction === "forward"
                  ? p.lead
                  : p.lead === "left"
                    ? "right"
                    : "left",
            }),
        ...(glides ? { slide: true } : {}),
        start: "firstLift",
        end: "firstSettle",
        follow: {
          type: glides ? "drag" : "step",
          start: "followLift",
          end: "followSettle",
        },
      }),
      AutoMovieMotionHumanPose.add({
        angles: { spine: [step.follow, 0, 0] },
        start: "firstLift",
        end: "followSettle",
        rise: { start: "firstLift", end: "firstSettle" },
        fall: { start: "followLift", end: "followSettle" },
      }),
    ],
  });
}
