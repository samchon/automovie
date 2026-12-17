import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { performLayered } from "../layered-action/performLayered";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";

/** Seconds held seated when no hold is given. */
const HOLD: number = 30;

/** Seconds of the way down and of the way up (provisional). */
const MOVE: number = 1.5;

/** The thighs level ahead of the hips over upright shanks, the elbows soft. */
const SEATED: IAutoMovieMotionHumanExerciseKey.IShape = {
  both: { hip: 90, knee: 90, ankle: 0, raise: 5, elbow: 5 },
};

const STANDING: IAutoMovieMotionHumanExerciseKey.IShape = {
  both: { raise: 5, elbow: 5 },
};

/** Lower the back down a wall until the thighs are level, hold and rise. */
export function wallSit(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IWallSit>,
): ReturnType<typeof performLayered> {
  const { on, hold, manner }: AutoMovieMotionHumanWorkout.IWallSit =
    context.params;
  return performLayered<"enter" | "seated" | "release" | "relax" | "start" | "end">(
    context,
    {
      timing: {
        phases: [
          { name: "enter", length: MOVE },
          { name: "seated", length: hold ?? HOLD, still: true },
          { name: "release", length: MOVE },
        ],
        names: { end: "relax" },
        manner,
      },
      body: [
        AutoMovieMotionHumanBase.support({
          contacts: [
            AutoMovieMotionHumanFoot.entryContact("left"),
            AutoMovieMotionHumanFoot.entryContact("right"),
            {
              effector: { type: "region", region: "lowerBack" },
              target: on,
              start: "seated",
              end: "release",
            },
          ],
          keys: [
            { time: "seated", posture: SEATED, stop: true },
            { time: "release", posture: SEATED, stop: true },
            { time: "relax", posture: STANDING, stop: true },
          ],
          balance: "free",
          ends: "standing",
        }),
      ],
      interrupts: STANDING_WORKOUT_CUTS,
    },
  );
}
