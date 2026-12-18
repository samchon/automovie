import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { BUTT_KICK_KNEE } from "./BUTT_KICK_KNEE";
import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import { downAndUp } from "./downAndUp";
import { exerciseRepetitions } from "./exerciseRepetitions";
import { repetitionsOf } from "./repetitionsOf";
import { footPlaces } from "./footPlaces";

/**
 * The raised leg of each running drill: a level thigh with the toes dropped 15
 * degrees, or a folded knee under a thigh 10 degrees ahead (provisional).
 */
const RAISED: Record<
  "highKnees" | "buttKicks",
  IAutoMovieMotionHumanExerciseKey.ILimb
> = {
  highKnees: { hip: 90, knee: 90, ankle: -15 },
  buttKicks: { hip: 10, knee: BUTT_KICK_KNEE, ankle: -20 },
};

/** Raise alternate legs over the standing foot, the arms swinging opposite. */
export function legDrillBout(
  props: IExerciseBoutProps,
  kind: keyof typeof RAISED,
): IExerciseBout {
  const { count, side, tempo }: IExerciseBoutProps = props;
  const raised: readonly AutoMovieHumanSide[] = repetitionsOf(count).map((n) =>
    n % 2 === 0 ? AutoMovieMotionHumanDominance.other(side) : side,
  );
  const { phases, keys }: ReturnType<typeof exerciseRepetitions> =
    exerciseRepetitions(
      props,
      downAndUp(props, (n) => driven(raised[n - 1]!), {
        both: { raise: 10, elbow: 60 },
      }),
      "settle",
    );
  return {
    phases: [
      ...phases,
      { name: "settle", length: tempo.concentricDuration, still: true },
    ],
    keys,
    contacts: (["left", "right"] as const).flatMap((foot) =>
      footPlaces(
        foot,
        repetitionsOf(count)
          .filter((n) => raised[n - 1] === foot)
          .map((n) => ({ leave: `eccentricStart${n}`, time: `top${n}` })),
      ),
    ),
    balance: "static",
  };

  /** One leg up, the opposite arm forward and the same arm back. */
  function driven(
    leg: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanExerciseKey.IShape {
    return {
      both: { raise: 10, elbow: 90 },
      [leg]: { ...RAISED[kind], shoulder: -30 },
      [AutoMovieMotionHumanDominance.other(leg)]: { shoulder: 45 },
    };
  }
}
