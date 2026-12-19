import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExercise,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { declareEverydayBalance } from "../everyday/declareEverydayBalance";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import type { IExerciseBout } from "./standing-exercise/IExerciseBout";
import type { IExerciseBoutProps } from "./standing-exercise/IExerciseBoutProps";
import type { IStandingExerciseTempo } from "./standing-exercise/IStandingExerciseTempo";
import { STANDING_EXERCISE_TEMPI } from "./standing-exercise/STANDING_EXERCISE_TEMPI";
import { jumpingJackBout } from "./standing-exercise/jumpingJackBout";
import { legDrillBout } from "./standing-exercise/legDrillBout";
import { lungeBout } from "./standing-exercise/lungeBout";
import { splitSquatBout } from "./standing-exercise/splitSquatBout";
import { squatBout } from "./standing-exercise/squatBout";
import { stepUpBout } from "./standing-exercise/stepUpBout";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";

const BOUTS: Record<
  IAutoMovieMotionHumanExercise.Kind,
  (props: IExerciseBoutProps) => IExerciseBout
> = {
  squat: squatBout,
  lunge: lungeBout,
  lungeTwist: lungeBout,
  splitSquat: splitSquatBout,
  stepUp: stepUpBout,
  highKnees: (props) => legDrillBout(props, "highKnees"),
  buttKicks: (props) => legDrillBout(props, "buttKicks"),
  jumpingJack: jumpingJackBout,
};

/** Repeat a bodyweight exercise over the feet that bear it. */
export function standingExercise(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
): ReturnType<typeof performLayered> {
  const { balance, count = 3, depth, kind, manner, on, side, tempo }: IAutoMovieMotionHumanExercise.IParams =
    context.params;
  const pace: IStandingExerciseTempo = STANDING_EXERCISE_TEMPI[kind];
  const bout = (lead: AutoMovieHumanSide): IExerciseBout =>
    BOUTS[kind]({
      kind,
      count,
      depth,
      on,
      side: lead,
      tempo: tempo ?? pace.tempo,
      top: pace.top,
    });
  // The clock is the same for either lead.
  const { phases }: IExerciseBout = bout("right");
  return performLayered<string>(context, {
    timing: {
      phases: phases.some(({ name }) => name === "relax")
        ? phases
        : [...phases, { name: "relax", length: 0 }],
      manner,
    },
    body: [
      actWithHand(side ?? { type: "dominant", limb: "foot" }, (lead) => {
        const { phases: _, ...support }: IExerciseBout = bout(lead);
        return AutoMovieMotionHumanBase.support<string>({ ...support, ends: "standing" });
      }),
    ],
    limbs: declareEverydayBalance<string>(balance, {
      by: "hips",
      start: "start",
      end: "end",
    }),
    family: "exercise",
    interrupts: {
      ...STANDING_WORKOUT_CUTS,
      exercise: STANDING_WORKOUT_CUTS.stand,
    },
  });
}
