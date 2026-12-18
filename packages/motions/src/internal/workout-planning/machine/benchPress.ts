import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymMachine,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { MAT_POSES } from "../../exercise-floor/MAT_POSES";
import { performLayered } from "../../layered-action/performLayered";

/** Lie back on the bench with the bar, rest it on the chest and press it up. */
export function benchPress(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IBenchPress>,
): ReturnType<typeof performLayered> {
  const { count, on, prop, lead, supportGrip, frame, chest, lockout, enter, lower, hold, press }: IAutoMovieMotionHumanGymMachine.IBenchPress =
    context.params;
  const reps: readonly number[] = Array.from(
    { length: count },
    (_, index) => index + 1,
  );
  const rested: Pick<IAutoMovieMotionHumanCustody.IKey, "against" | "pose"> = {
    pose: chest,
    against: { site: supportGrip, target: { type: "site", site: "sternum" } },
  };
  return performLayered<string>(context, {
    timing: {
      phases: [
        { name: "prepare", length: enter, fixed: true },
        ...reps.flatMap((n) => [
          { name: `lower${n}`, length: lower, fixed: true },
          { name: `chest${n}`, length: hold, fixed: true },
          { name: `press${n}`, length: press, fixed: true },
        ]),
        { name: "locked", length: 0, fixed: true },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: [
          ...(["left", "right"] as const).map(
            (side): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
              effector: { type: "foot", side, point: "sole" },
            }),
          ),
          {
            effector: { type: "back" },
            target: {
              type: "site",
              entity: on.subject,
              site: on.point ?? "surface",
            },
            start: "lower1",
          },
        ],
        keys: [
          { time: "lower1", posture: LYING },
          { time: "end", posture: LYING },
        ],
        balance: "free",
        ends: "lying",
      }),
    ],
    limbs: [
      AutoMovieMotionHumanCustody.move<string>({
        prop,
        frame,
        lead,
        path: [
          { time: "lower1", pose: lockout },
          ...reps.flatMap((n): IAutoMovieMotionHumanCustody.IKey<string>[] => [
            { time: `chest${n}`, ...rested },
            { time: `press${n}`, ...rested },
            { time: n === count ? "locked" : `lower${n + 1}`, pose: lockout },
          ]),
        ],
        turnsAbout: supportGrip,
        recourse: [],
        support: {
          side: AutoMovieMotionHumanDominance.other(lead),
          site: supportGrip,
          freedom: { type: "fixed" },
          start: "lower1",
        },
      }),
    ],
    decisive: "locked",
  });
}

/** On the back along a bench, the thighs nearly level and the soles on the floor. */
const LYING: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: -90,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {
    ...MAT_POSES.hook.joints,
    spine: [0, 0, 0],
    chest: [0, 0, 0],
    leftUpperLeg: [5, 10, 0],
    rightUpperLeg: [5, 10, 0],
    leftLowerLeg: [115, 0, 0],
    rightLowerLeg: [115, 0, 0],
  },
};
