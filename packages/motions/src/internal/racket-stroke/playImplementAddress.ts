import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { SIDES } from "../reference-frames/SIDES";

/** A stance stepped into with an implement, held or rehearsed. */
export type IImplementAddress = IAddressed &
  (
    | {
        /** Where the feet and the implement are, and when. */
        address: IAutoMovieMotionHumanRacket.IStance &
          IAutoMovieMotionHumanRacket.IHeldAddress;

        /** The held implement. */
        implement: string;
      }
    | {
        /** Where the feet and the hands are, and when. */
        address: IAutoMovieMotionHumanRacket.IStance &
          IAutoMovieMotionHumanRacket.IRehearsedAddress;

        /** A rehearsal has no implement. */
        implement?: undefined;
      }
  );

/** What every address states. */
export interface IAddressed {
  /** The sport, which may go on from the stance. */
  family: "racket" | "baseball";

  /** The hand that leads the implement; the one that holds it when absent. */
  hand?: AutoMovieHumanSide;

  /** Seconds the address is held; none when absent. */
  hold?: number;

  /** How it is performed. */
  manner?: IAutoMovieMotionManner;
}

type Instant =
  | "start"
  | "approach"
  | "firstFoot"
  | "ready"
  | "waggleOut1"
  | "waggleBack1"
  | "waggleOut2"
  | "waggleBack2"
  | "relax"
  | "end";

/** Step into the stance, bring both hands to the implement's place and hold it there. */
export function playImplementAddress(
  context: IAutoMovieMotionHumanActionContext,
  props: IImplementAddress,
): ReturnType<typeof performLayered> {
  const { family, hold = 0, manner }: IImplementAddress = props;
  const { feet, step, recovery, lean, tool }: IImplementAddress["address"] =
    props.address;
  const waggle: IAutoMovieMotionHumanRacket.IWaggle | undefined = tool?.waggle;
  return performLayered<Instant>(context, {
    family,
    decisive: "ready",
    yields: ["head"],
    interrupts: defineHumanCuts({
      rows: ([family, "stand"] as const).map((target) => ({
        target,
        window: "fromRelax",
        blend: "deliberate",
      })),
    }),
    timing: {
      phases: [
        { name: "approach", length: step[0], fixed: true },
        { name: "firstFoot", length: step[1] - step[0], fixed: true },
        ...(waggle === undefined
          ? [{ name: "ready", length: hold, fixed: true } as const]
          : [
              ...(["ready", "waggleOut1", "waggleBack1", "waggleOut2"] as const).map(
                (name) => ({ name, length: waggle.seconds, fixed: true }) as const,
              ),
              { name: "waggleBack2", length: hold, still: true } as const,
            ]),
        { name: "relax", length: recovery, fixed: true },
      ],
      ...(manner === undefined ? {} : { manner }),
    },
    body: [
      AutoMovieMotionHumanBase.footwork<Instant>({
        start: "start",
        end: "end",
        steps: [
          { side: "left", time: "firstFoot", target: feet.left, point: "sole" },
          { side: "right", time: "ready", target: feet.right, point: "sole" },
        ],
      }),
      ...(lean === undefined
        ? []
        : [
            AutoMovieMotionHumanTrunk.lean<Instant>({
              start: "start",
              end: "end",
              rise: { start: "start", end: "ready" },
              fall: { start: "relax", end: "end" },
              toward: { type: "heading", azimuth: 0 },
              angle: lean,
              share: "hips",
            }),
          ]),
    ],
    limbs: declareHands(props),
  });
}

/** Bring the implement with both hands on it, or both empty hands, to its place. */
function declareHands(
  props: IImplementAddress,
): IAutoMovieMotionHumanOperand<Instant>[] {
  if (props.implement === undefined) {
    const { hands }: typeof props.address = props.address;
    return SIDES.map((side) =>
      AutoMovieMotionHumanReach.arm<Instant>({
        side,
        shape: "fist",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "grip" },
              target: hands[side],
              align: "frame",
            },
            start: "ready",
            end: "relax",
          },
        ],
        back: "end",
      }),
    );
  }
  const { implement: prop, hand }: typeof props = props;
  const { frame, pose, support, freedom, waggle }: IAutoMovieMotionHumanRacket.IToolAddress =
    props.address.tool;
  return [
    actWithHolder<Instant>(prop, hand, (lead) =>
      AutoMovieMotionHumanCustody.move({
        prop,
        lead,
        frame,
        path: [
          { time: "ready", pose },
          ...(waggle === undefined
            ? []
            : ([
                { time: "waggleOut1", pose: waggle.pose },
                { time: "waggleBack1", pose },
                { time: "waggleOut2", pose: waggle.pose },
                { time: "waggleBack2", pose },
              ] as const)),
        ],
        support: {
          side: AutoMovieMotionHumanDominance.other(lead),
          site: support,
          freedom,
          start: "ready",
        },
        recourse: [],
      }),
    ),
  ];
}
