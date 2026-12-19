import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { workoutSeconds } from "../standing-workout/workoutSeconds";
import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import { repetitionsOf } from "./repetitionsOf";
import { footPlaces } from "./footPlaces";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

/** The feet apart under arms swept overhead (provisional). */
const OPEN: Shape = { both: { spread: 12, raise: 170, elbow: 10 } };

/** The feet together, the arms at the sides. */
const CLOSED: Shape = { both: { raise: 10, elbow: 10 } };

/** Jump the feet apart and back, bouncing on their balls between the flights. */
export function jumpingJackBout(props: IExerciseBoutProps): IExerciseBout {
  const { count, kind, tempo, top }: IExerciseBoutProps = props;
  const jacks: readonly number[] = repetitionsOf(count);
  const half: IAutoMovieMotionHumanPhases.Length = { type: "part", of: top, share: 0.5 };
  return {
    phases: [
      { name: "enter", length: half },
      ...jacks.flatMap((n): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
        {
          name: `eccentricStart${n}`,
          length: workoutSeconds(kind, "eccentricStart", tempo.eccentricDuration),
        },
        { name: `bottom${n}`, length: tempo.bottomPauseDuration },
        {
          name: `concentricStart${n}`,
          length: workoutSeconds(
            kind,
            "concentricStart",
            tempo.concentricDuration,
          ),
        },
        { name: `top${n}`, length: n === count ? half : top },
      ]),
      { name: "release", length: half },
      { name: "relax", length: top, still: true },
    ],
    keys: [
      ...jacks.flatMap((n): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
        { time: `eccentricStart${n}`, posture: CLOSED },
        { time: `bottom${n}`, posture: OPEN },
        { time: `concentricStart${n}`, posture: OPEN },
        { time: `top${n}`, posture: CLOSED },
      ]),
      { time: "relax", posture: CLOSED, stop: true },
    ],
    contacts: (["left", "right"] as const).flatMap((side) => [
      ...footPlaces(
        side,
        jacks.map((n) => ({ leave: `eccentricStart${n}`, time: `top${n}` })),
        "ball",
      ).map(
        (contact, index): IAutoMovieMotionHumanBase.ISupportContact<string> =>
          index === count
            ? { ...contact, effector: { type: "foot", side, point: "sole" } }
            : contact,
      ),
      ...jacks.map(
        (n): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
          effector: { type: "foot", side, point: "ball" },
          // 1.5 half shoulder widths from the midline (provisional).
          target: {
            type: "proportional",
            of: {
              type: "site",
              site: side === "left" ? "ballLeft" : "ballRight",
            },
            axes: "heading",
            x: {
              shares:
                side === "left"
                  ? { shoulderHalfWidth: 1.5, hipHalfWidth: -1 }
                  : { shoulderHalfWidth: -1.5, hipHalfWidth: 1 },
            },
          },
          start: `bottom${n}`,
          end: `concentricStart${n}`,
        }),
      ),
    ]),
    flights: jacks.flatMap((n) => [
      { start: `eccentricStart${n}`, end: `bottom${n}` },
      { start: `concentricStart${n}`, end: `top${n}` },
    ]),
    balance: "free",
  };
}
