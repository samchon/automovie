import type { IAutoMovieMotionHumanSwimStroke } from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { KEY_SECONDS as SWIM_STROKE_KEY_SECONDS } from "./KEY_SECONDS";
import { back as swimStrokeBack } from "./back";

/**
 * Build only the selected stroke's keys; the public table requests each row
 * explicitly.
 */
export function keyed(
  key: ReturnType<typeof prepareExerciseKeyFrom>,
  name: Exclude<IAutoMovieMotionHumanSwimStroke.Name, "butterfly">,
): IAutoMovieMotionHumanSwimStroke.IStroke {
  const seconds: readonly number[] = SWIM_STROKE_KEY_SECONDS[name];
  if (name === "breaststroke")
    return {
      supine: false,
      speed: 0.9,
      keys: [
        [
          key(
            { pitch: 90, neck: -10 },
            { ankle: -40, shoulder: 175, raise: 0, elbow: 3 },
          ),
          seconds[0]!,
        ],
        [
          key(
            { pitch: 82, neck: -35 },
            // With the shoulders flexed past overhead (pitch 90), the arm's
            // distal abduction is outermost (`prepareComposeJointFactors`:
            // abduction × (flexion × twist)), so a positive raise crosses the
            // arms inward; a negative raise sweeps them out to the sides.
            { ankle: -40, shoulder: 95, raise: -70, elbow: 70 },
          ),
          seconds[1]!,
        ],
        [
          key(
            { pitch: 84, neck: -25 },
            {
              hip: 45,
              spread: 20,
              knee: 115,
              ankle: 15,
              shoulder: 60,
              raise: -10,
              elbow: 140,
            },
          ),
          seconds[2]!,
        ],
        [
          key(
            { pitch: 90, neck: -10 },
            {
              hip: 15,
              spread: 30,
              knee: 30,
              ankle: 10,
              shoulder: 165,
              raise: 0,
              elbow: 10,
            },
          ),
          seconds[3]!,
        ],
      ],
    };
  if (name === "backstroke")
    return {
      supine: true,
      speed: 1,
      keys: [
        [swimStrokeBack(key, [178, 5], [0, 5], 1), seconds[0]!],
        [swimStrokeBack(key, [20, 85], [90, 5], -1), seconds[1]!],
        [swimStrokeBack(key, [0, 5], [178, 5], 1), seconds[2]!],
        [swimStrokeBack(key, [90, 5], [20, 85], -1), seconds[3]!],
      ],
    };
  return {
    supine: true,
    speed: 0,
    keys: [
      [
        key(
          { pitch: -90, neck: 5 },
          { spread: 15, ankle: -30, raise: 70, elbow: 10 },
        ),
        seconds[0]!,
      ],
    ],
  };
}
