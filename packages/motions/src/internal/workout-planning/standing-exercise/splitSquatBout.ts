import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import { LUNGE_SHAPES } from "./LUNGE_SHAPES";
import { downAndUp } from "./downAndUp";
import { exerciseRepetitions } from "./exerciseRepetitions";
import { footPlaces } from "./footPlaces";
import { strideContact } from "./strideContact";

/** Seconds the lead foot swings into or out of the stance (provisional). */
const STEP: number = 0.5;

/** Step into a stride once, lower and rise in it, and step back. */
export function splitSquatBout(props: IExerciseBoutProps): IExerciseBout {
  const { side, top }: IExerciseBoutProps = props;
  const { phases, keys }: ReturnType<typeof exerciseRepetitions> =
    exerciseRepetitions(
      props,
      downAndUp(
        props,
        () => LUNGE_SHAPES.bottom(side),
        LUNGE_SHAPES.planted(side),
      ),
      "release",
    );
  return {
    phases: [
      { name: "enter", length: STEP },
      ...phases,
      { name: "release", length: STEP },
      { name: "relax", length: top, still: true },
    ],
    keys: [
      {
        time: "eccentricStart1",
        posture: LUNGE_SHAPES.planted(side),
        stop: true,
      },
      ...keys,
      { time: "relax", posture: LUNGE_SHAPES.stood, stop: true },
    ],
    contacts: [
      ...footPlaces(AutoMovieMotionHumanDominance.other(side), [], "pivot"),
      ...footPlaces(side, [{ leave: "enter", time: "relax" }]),
      strideContact(side, "eccentricStart1", "release"),
    ],
    balance: "free",
  };
}
