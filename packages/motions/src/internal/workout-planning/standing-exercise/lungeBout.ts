import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import { LUNGE_SHAPES } from "./LUNGE_SHAPES";
import { exerciseRepetitions } from "./exerciseRepetitions";
import { repetitionsOf } from "./repetitionsOf";
import { footPlaces } from "./footPlaces";
import { strideContact } from "./strideContact";

/** The share of a span the lead foot swings (provisional). */
const SWING: number = 0.25;

/**
 * Step out, lower, rise and step back; a twist alternates the lead and turns the
 * trunk over it, the lumbar spine 30 degrees and the thoracic 25.
 */
export function lungeBout(props: IExerciseBoutProps): IExerciseBout {
  const { count, kind, side, tempo, top }: IExerciseBoutProps = props;
  const twisting: boolean = kind === "lungeTwist";
  const leads: readonly AutoMovieHumanSide[] = repetitionsOf(count).map((n) =>
    twisting && n % 2 === 0 ? AutoMovieMotionHumanDominance.other(side) : side,
  );
  return {
    ...exerciseRepetitions(props, [
      {
        leave: "eccentricStart",
        arrive: "plant",
        seconds: tempo.eccentricDuration,
        share: SWING,
        posture: (n) => LUNGE_SHAPES.planted(leads[n - 1]!),
      },
      {
        leave: "lower",
        arrive: "bottom",
        seconds: tempo.eccentricDuration,
        share: 1 - SWING,
        hold: tempo.bottomPauseDuration,
        posture: (n) =>
          twisting
            ? twisted(leads[n - 1]!)
            : LUNGE_SHAPES.bottom(leads[n - 1]!),
      },
      {
        leave: "concentricStart",
        arrive: "push",
        seconds: tempo.concentricDuration,
        share: 1 - SWING,
        posture: (n) => LUNGE_SHAPES.planted(leads[n - 1]!),
      },
      {
        leave: "recover",
        arrive: "top",
        seconds: tempo.concentricDuration,
        share: SWING,
        hold: top,
        posture: () => LUNGE_SHAPES.stood,
      },
    ]),
    contacts: [
      ...(["left", "right"] as const).flatMap((foot) =>
        footPlaces(
          foot,
          repetitionsOf(count)
            .filter((n) => leads[n - 1] === foot)
            .map((n) => ({ leave: `eccentricStart${n}`, time: `top${n}` })),
          twisting || foot !== side ? "pivot" : "sole",
        ),
      ),
      ...leads.map((lead, index) =>
        strideContact(lead, `plant${index + 1}`, `recover${index + 1}`),
      ),
    ],
    balance: "free",
  };
}

/** The bottom with both arms ahead and the trunk turned toward the lead leg. */
function twisted(
  lead: AutoMovieHumanSide,
): IAutoMovieMotionHumanExerciseKey.IShape {
  const toward: number = lead === "left" ? 1 : -1;
  return {
    ...LUNGE_SHAPES.bottom(lead),
    trunk: { spine: [0, 0, 30 * toward], chest: [0, 0, 25 * toward] },
    both: { shoulder: 80, raise: 0, elbow: 10 },
  };
}
