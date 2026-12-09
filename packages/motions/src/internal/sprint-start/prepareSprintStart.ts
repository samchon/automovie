import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { SIDES } from "../reference-frames/SIDES";
import { handEffectorFrame } from "../striking-body/handEffectorFrame";
import { ATHLETICS_ACTION_NAME } from "./ATHLETICS_ACTION_NAME";
import type { ISprintSetPalm } from "./ISprintSetPalm";
import type { ISprintStartPlan } from "./ISprintStartPlan";
import { SPRINT_START_INTERRUPTS } from "./SPRINT_START_INTERRUPTS";
import { planSprintStart } from "./planSprintStart";

/**
 * Prepare the sprint set and the optional drive away from the blocks.
 *
 * The legs, trunk and contacts are the sprint plan's (`planSprintStart`).
 * Each arm is one keyed reach (`AutoMovieMotionHumanReach.arm`): it leaves the
 * hanging rest at the start, lays its palm on the line where the set's fit
 * stands its bridge by `set`, holds it through the gun, and with a drive
 * leaves the line at `release` and is back at rest by block exit. Its keys are
 * fitted once on the crouching body beneath, and minimum-jerk quintics join
 * them (Flash and Hogan 1985).
 *
 * Refuse a negative hold, a nonpositive drive or a named pair of blocks that
 * cannot support the requested foot placement.
 */
export function prepareSprintStart(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
): IAutoMovieMotionHumanPrepared {
  const planned: ISprintStartPlan = planSprintStart(context);
  const start: ReturnType<typeof planHumanAction> = planHumanAction(
    planned.plan,
    context,
  );
  const clock: IAutoMovieMotionClock = planned.clock;
  // The act's instants as phases of fixed seconds: the crouch to the set,
  // the hold to the gun, and with a drive the reaction and the drive.
  const set: number = clock.time("set");
  const gun: number = clock.time("gun");
  const release: number = planned.drives ? clock.time("release") : clock.end;
  const phases: IAutoMovieMotionHumanPhases<
    "onYourMarks" | "set" | "gun" | "release" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence<
    "onYourMarks" | "set" | "gun" | "release"
  >(context, {
    phases: [
      { name: "onYourMarks", length: set, fixed: true, event: false },
      { name: "set", length: gun - set, fixed: true },
      ...(planned.drives
        ? [
            { name: "gun" as const, length: release - gun, fixed: true },
            { name: "release" as const, length: clock.end - release, fixed: true },
          ]
        : [{ name: "gun" as const, length: clock.end - gun, fixed: true }]),
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan(start);
  const crouched: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  const arms: IAutoMovieMotionHumanPreparedPart[] = SIDES.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart => {
      const palm: ISprintSetPalm = planned.palms[side];
      return AutoMovieMotionHumanReach.arm(crouched, {
        phases,
        side,
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side },
              target: {
                type: "world",
                transform: handEffectorFrame(
                  palm.point,
                  palm.facing,
                  palm.forward,
                ),
              },
              align: "frame",
              track: "frozen",
              // A set arm bears the body near straight, past the elbow
              // flexion of daily reaches (`reach.margin`): the fit leaves
              // its extension free within the arm's length.
              margin: { type: "share", share: 1 },
            },
            start: "set",
            end: planned.drives ? "release" : "end",
          },
        ],
        ...(planned.drives ? { back: "end" as const } : {}),
        // The set's own bridge hand (`sprintStartSetHands`), the hand the
        // fit stood on the line.
        shape: "bridge",
        elbow: { type: "preset", preset: "front" },
        // The set's fit already stands the shoulders within the arms' reach.
        recourse: [],
      });
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base,
    parts: arms,
    family: ATHLETICS_ACTION_NAME,
    interrupts: SPRINT_START_INTERRUPTS,
    ...(start.decisive === undefined ? {} : { decisive: start.decisive }),
  });
}
