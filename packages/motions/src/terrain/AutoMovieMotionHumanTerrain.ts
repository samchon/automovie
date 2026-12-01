import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRegistration,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";

/**
 * Action templates that move a body over built terrain: stairs.
 *
 * Each template prepares its motion once from a bound context and returns it
 * as data; {@link AutoMovieMotionHumanTerrain.REGISTRATIONS} holds what the
 * grammar reads about each before it prepares one.
 */
export namespace AutoMovieMotionHumanTerrain {
  /**
   * Climb a flight of stairs up or down from standing before its first
   * nosing, ending with both feet on the last tread.
   *
   * Use it for any staircase, step over step (one foot per tread) or step by
   * step (both feet on each tread). For a ladder use the climbing templates;
   * for a single obstacle use `AutoMovieMotionHumanStep.over`.
   *
   * The steps are `AutoMovieMotionHumanStep.climb`'s: each foot on the middle
   * of its tread, each swing clearing every nosing, the pelvis as high as both
   * legs reach, the trunk inclined forward going up and by a walk's
   * inclination going down, at 90 steps a minute scaled by the square root of
   * the hip height, timed by `AutoMovieMotionHumanStep.climbing` and varied by
   * the manner's tempo. A foot on a tread bears on the prop `on` names, or on
   * the fixed floor when no prop is named. A `rail` names the gripping hand
   * and a bar on the fixed stair prop; the grip bears along that axis and
   * releases before the final stance.
   *
   * Cases: up a flight step over step (`direction: "up"`, `pattern:
   * "stepOverStep"`); down a flight holding the rail (`direction: "down"`,
   * `rail: { hand, bar }`); a child or an elder step by step (`pattern:
   * "stepByStep"`).
   *
   * Result: the legs and trunk over the climb; events `toeOff<n>` and
   * `treadContact<n>` per step from 1, and `arrived` (the decisive instant)
   * when the last foot lands. The head, the arms and the hands stay free, but
   * a hand on the rail is the rail's.
   *
   * Skill and seed vary the time of each intermediate step and keep the
   * arrival.
   *
   * Source: Mian, Narici, Minetti and Baltzopoulos 2007, Gait Posture 26:463
   * (stair cadence); Alexander 1984 (scaling by leg length).
   *
   * @param context The occurrence, with the flight, the pattern, the lead, the
   *   prop, the rail and the manner bound.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanStep.climbing`
   *   and `AutoMovieMotionHumanStep.climb` refuse the stairs or a rail out of
   *   reach.
   */
  export function climbStairs(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbStairs.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { manner, ...flight }: IAutoMovieMotionHumanClimbStairs.IParams =
      context.params;
    const climbed: IAutoMovieMotionHumanStep.IClimbed =
      AutoMovieMotionHumanStep.climbing(context, flight);
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        ...(manner === undefined ? {} : { manner }),
        phases: [
          { name: "climb", length: climbed.seconds, event: false },
          { name: "arrived", length: climbed.settle },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanStep.climb(context, {
          ...flight,
          phases,
          to: "arrived",
        }),
      ],
      decisive: "arrived",
      // A hand on the rail is the rail's; the other arm stays free.
      ...(flight.rail === undefined
        ? {}
        : flight.rail.hand === "left"
          ? { yields: ["head", "rightArm", "rightHand"] }
          : { yields: ["head", "leftArm", "leftHand"] }),
    });
  }

  /**
   * What the grammar reads about each terrain template before it prepares
   * one: its cuts, the channels it yields and its decisive instant's role.
   */
  export const REGISTRATIONS: readonly IAutoMovieMotionHumanRegistration<any>[] =
    [
      {
        template: climbStairs,
        descriptor: {
          name: "climbStairs",
          // The climb ends into standing or walking once both feet are on the
          // last tread.
          interrupts: AutoMovieMotionHumanCut.table({
            rows: [
              {
                target: "stand",
                window: { start: "arrived", end: 1 },
                blend: "deliberate",
              },
              {
                target: "walk",
                window: { start: "arrived", end: 1 },
                blend: "deliberate",
              },
            ],
          }),
          // The legs and trunk carry the climb; the head, arms and hands
          // remain free.
          yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
        },
      },
    ];
}
