import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { performLayered } from "../layered-action/performLayered";
import { footPlaces } from "./standing-exercise/footPlaces";

/** Drive one knee and hop on the other foot, changing feet each time. */
export function aSkip(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.ISkip>,
): ReturnType<typeof performLayered> {
  const { count, lead, timing, dip, knee, arms }: IAutoMovieMotionHumanConditioning.ISkip =
    context.params;
  const skips: readonly ISkipped[] = Array.from({ length: count }, (_, index) => ({
    n: index + 1,
    raised: index % 2 === 0 ? lead : AutoMovieMotionHumanDominance.other(lead),
    gathered: index + 1 === count ? "settled" : `drive${index + 2}`,
  }));
  return performLayered<string>(context, {
    timing: {
      phases: [
        { name: "prepare", length: timing.drive, fixed: true },
        ...skips.flatMap(({ n }) => [
          { name: `drive${n}`, length: timing.drive, fixed: true },
          { name: `loaded${n}`, length: timing.push, fixed: true },
          { name: `takeoff${n}`, length: timing.flight, fixed: true },
          { name: `landed${n}`, length: timing.absorb, fixed: true },
          { name: `absorbed${n}`, length: timing.return, fixed: true },
        ]),
        { name: "settled", length: timing.return, fixed: true },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: (["left", "right"] as const).flatMap((side) =>
          footPlaces(
            side,
            skips.map(({ n, raised, gathered }) =>
              side === raised
                ? { leave: `drive${n}`, time: gathered }
                : { leave: `takeoff${n}`, time: `landed${n}` },
            ),
            "ball",
          ),
        ),
        keys: skips.flatMap(
          ({ n, raised, gathered }): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
            { time: `loaded${n}`, posture: driven(raised, dip) },
            { time: `takeoff${n}`, posture: driven(raised, 0) },
            { time: `landed${n}`, posture: driven(raised, 0) },
            { time: `absorbed${n}`, posture: driven(raised, dip) },
            { time: gathered, posture: {} },
          ],
        ),
        balance: "static",
        ends: "standing",
        flights: skips.map(({ n }) => ({
          start: `takeoff${n}`,
          end: `landed${n}`,
        })),
      }),
    ],
    decisive: `landed${count}`,
  });

  /** One knee up and the other bent, the arms opposite the legs. */
  function driven(
    raised: AutoMovieHumanSide,
    bend: number,
  ): IAutoMovieMotionHumanExerciseKey.IShape {
    return {
      [raised]: {
        hip: knee[0],
        knee: knee[1],
        shoulder: arms[1],
        elbow: arms[2],
      },
      [AutoMovieMotionHumanDominance.other(raised)]: {
        hip: bend / 2,
        knee: bend,
        ankle: bend / 2,
        shoulder: arms[0],
        elbow: arms[2],
      },
    };
  }
}

/** One skip of the bout. */
interface ISkipped {
  /** Its number, from 1. */
  n: number;

  /** The side whose knee is driven. */
  raised: AutoMovieHumanSide;

  /** The instant both feet stand again. */
  gathered: string;
}
