import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HUMAN_SUPPORT_SCRAMBLE } from "../internal/ground-contact/support-transitions/HUMAN_SUPPORT_SCRAMBLE";
import { HUMAN_SUPPORT_SLIDE_OFF } from "../internal/ground-contact/support-transitions/HUMAN_SUPPORT_SLIDE_OFF";

/**
 * Action templates that move a person across terrain.
 *
 * Each template prepares its motion once from a bound context and returns it
 * as data, with its cuts and the channels it yields.
 */
export namespace AutoMovieMotionHumanTerrain {
  /** A level walk with one or more simultaneous media. */
  export interface IMediumWalk {
    /** The floor destination at the midpoint of the final ankles, in world metres. */
    to: IAutoMovieVector3;

    /** The floor points to pass before the destination, in world metres. */
    via?: readonly IAutoMovieVector3[];

    /** The media along the route. Omit for firm ground with no wind. */
    medium?: readonly IAutoMovieMotionHumanStep.IMedium[];
  }

  /**
   * Walk on a level route with the pace and posture adapted to its media.
   *
   * Enter standing on both feet. Wind takes world air velocity in m/s; water
   * takes depth up to the shoulders and an optional world current in m/s.
   * Water drag, snow, sand and mud slow the walk. Snow, sand and mud take
   * depths from zero to the shank length and lift each swing over the layer.
   * Ice at zero depth leaves the level gait unchanged. To stage a bearing
   * slide on ice, use {@link traverse}.
   *
   * The foot cues keep their gait seconds; `arrived` marks the end with both
   * feet planted. The head, arms and hands are available to overlays.
   *
   * @param context The standing entry, floor route and media.
   * @returns The prepared walk with its foot cues and terminal cuts.
   * @throws {AutoMovieMotionHumanRefusal} As {@link AutoMovieMotionHumanStep.locomote},
   *   including `parameter` on `medium.depth` outside the stated ranges or
   *   `medium.friction` when a friction coefficient is given.
   * @see https://doi.org/10.1371/journal.pone.0138105
   * @see https://github.com/jrouwe/JoltPhysics/blob/7f019b736a52c6ab2585583d588308cd50615292/Jolt/Physics/Body/Body.cpp#L206-L226
   * @mechanics delegated
   */
  export function mediumWalk(
    context: IAutoMovieMotionHumanActionContext<IMediumWalk>,
  ): IAutoMovieMotionHumanPrepared {
    const { to, via, medium }: IMediumWalk = context.params;
    const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
      AutoMovieMotionHumanStep.prepareLocomote(context, {
        mode: "walk",
        path: [...(via ?? []), to],
        turn: "step",
        ...(medium === undefined ? {} : { medium }),
      });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "travel" | "arrived" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: walk.end, fixed: true, event: false }],
      names: { end: "arrived" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: walk.place({ phases, start: "travel", end: "end" }),
      parts: [],
      family: "mediumWalk",
      decisive: "arrived",
      interrupts: MEDIUM_WALK_CUTS,
      yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
    });
  }

  /**
   * Transfer body weight through an ordered sequence of supported stances.
   *
   * Each stance names its bearing parts and may set its duration and arrival
   * cue. The base command places each part and emits the lift, bearing
   * and arrival cues. A stand may take over with a deliberate blend.
   * The head and arms without hand contacts remain available to overlays.
   *
   * @param context The entry and the stances with their support targets.
   * @returns The support sequence on the base command's clock.
   * @throws {AutoMovieMotionHumanRefusal} When a stance is empty, a required
   *   support is absent, or a contact cannot reach its target.
   * @mechanics delegated
   */
  export function support(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const base: IAutoMovieMotionHumanPreparedPart & {
      end: number;
    } = AutoMovieMotionHumanBase.support(context, context.params);
    const yields: AutoMovieMotionHumanChannelClaim[] = ["head"];
    if (!base.contacts.some(({ part }): boolean => part === "leftHand"))
      yields.push("leftArm", "leftHand");
    if (!base.contacts.some(({ part }): boolean => part === "rightHand"))
      yields.push("rightArm", "rightHand");
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "support", length: base.end, fixed: true, event: false },
        ],
      }),
      base,
      parts: [],
      family: "support",
      interrupts: SUPPORT_CUTS,
      yields,
    });
  }

  /**
   * Scramble onto a ledge over the palms, right knee and left foot.
   *
   * The `handsFree` cue precedes the final transfer onto both feet at
   * `stance3`. The provisional five-stance sequence lasts four seconds.
   *
   * @param context The entry facing the ledge and its reachable top edge.
   * @returns The ledge ascent row of {@link support}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link support}.
   * @mechanics delegated
   */
  export function scramble(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow>,
  ): IAutoMovieMotionHumanPrepared {
    return support({
      ...context,
      params: { ...context.params, ...HUMAN_SUPPORT_SCRAMBLE },
    });
  }

  /**
   * Slide off the edge of a surface, plant both feet on the floor and stand.
   *
   * Enter seated with both palms planted beside the seat, half a forearm and
   * hand's length behind the edge. The first two stances use the entry's
   * posture as their preference. Each stance takes one provisional second.
   *
   * @param context The seated entry facing away from the edge and its support
   *   target.
   * @returns The seated descent row of {@link support}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link support}.
   * @mechanics delegated
   */
  export function slideOff(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow>,
  ): IAutoMovieMotionHumanPrepared {
    const params: IAutoMovieMotionHumanBase.ISupportStances = {
      ...context.params,
      stances: HUMAN_SUPPORT_SLIDE_OFF.stances.map(
        (stance: IAutoMovieMotionHumanSupport.IStance, index: number):
          IAutoMovieMotionHumanSupport.IStance => {
          if (index === 2) return stance;
          const { prefer: _prefer, ...supported } = stance;
          return supported;
        },
      ),
      ends: { kind: "standing" },
    };
    return support({ ...context, params });
  }

  /** One authored footfall or bearing slide on the terrain. */
  export interface ITraverseStep extends Omit<
    IAutoMovieMotionHumanBase.IFootfall,
    "leave" | "time"
  > {
    /** Seconds from the previous landing, or from entry for the first step. */
    seconds: number;
  }

  /** The contact sequence and exit hold of a terrain traversal. */
  export interface ITraverse {
    /** Footfalls in execution order, each starting when the previous one ends. */
    steps: readonly [ITraverseStep, ...ITraverseStep[]];

    /** Seconds to hold the final stance, greater than zero. */
    settle: number;

    /** Swing clearance in metres. Omit for the walking swing's default. */
    lift?: number;

    /**
     * The fixed terrain prop that carries all plants, including the stance at
     * entry. Omit for level ground.
     */
    on?: string;
  }

  /**
   * Traverse terrain over authored footfalls, then hold the last stance.
   *
   * Enter with both feet planted. Give each footfall's contact frame with +Y
   * along the surface normal and +Z along the foot's heading. For a slope or
   * ramp, align the frame to its grade. For rough ground, a curb or stepping
   * stones, give each landing its own height and orientation in the scene.
   * Use one terrain prop for the whole sequence, with separate contact frames
   * for its patches. Author the sites and clearance around edges and gaps.
   *
   * Set a step's `slide` for a staged glide on ice with an authored endpoint
   * at the same sole height. The foot bears throughout the slide. A swing
   * releases its plant when it leaves and plants again when it lands.
   * Each step emits `footfall1`, `footfall2`, and so on in execution order.
   * `arrived` coincides with the last landing and opens the exit hold, when
   * a cut to another `traverseTerrain` may carry the stance foot.
   *
   * Times and contact frames are fixed scene cues. The upper body retains
   * its entry posture and yields the head, arms and hands to overlays.
   * Swing clearance uses the lowest sole point (Winter 1992, Phys Ther
   * 72(1):45-53), as in `AutoMovieMotionHumanBase.footwork`.
   *
   * @param context The occurrence, with its authored steps and terrain.
   * @returns The prepared traversal, with `arrived` as the decisive instant.
   * @throws {AutoMovieMotionHumanRefusal} `base` for an unplanted entry foot,
   *   `reach` for an unreachable footfall, or `parameter` for a nonpositive
   *   step or hold, invalid lift, or slide that changes the sole's height.
   *   The frame reader also refuses an unresolved support or contact target.
   * @mechanics delegated
   */
  export function traverse(
    context: IAutoMovieMotionHumanActionContext<ITraverse>,
  ): IAutoMovieMotionHumanPrepared {
    const { steps, settle, lift, on }: ITraverse = context.params;
    const movement: readonly IAutoMovieMotionHumanPhases.IPhase[] = steps.map(
      (
        step: ITraverseStep,
        index: number,
      ): IAutoMovieMotionHumanPhases.IPhase => ({
        name: `step${index + 1}`,
        length: step.seconds,
        event: false,
        fixed: true,
      }),
    );
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          ...movement,
          {
            name: "arrived",
            length: AutoMovieMotionHumanRefusal.Bound.above(
              "settle",
              settle,
              0,
              "s",
            ),
            fixed: true,
          },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.footwork(context, {
        phases,
        start: "start",
        end: "arrived",
        steps: steps.map(
          (
            { seconds: _seconds, ...step }: ITraverseStep,
            index: number,
          ): IAutoMovieMotionHumanBase.IFootfall<string> => ({
            ...step,
            time: movement[index + 1]?.name ?? "arrived",
          }),
        ),
        ...(lift === undefined ? {} : { lift }),
        ...(on === undefined ? {} : { on }),
      }),
      parts: [],
      decisive: "arrived",
      family: "traverseTerrain",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "traverseTerrain",
            window: { start: "arrived", end: 1 },
            blend: "deliberate",
            keep: ["stanceFoot"],
          },
        ],
      }),
      yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
    });
  }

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
   * @mechanics delegated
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
          { name: "climb", length: climbed.duration, event: false },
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
          end: "arrived",
        }),
      ],
      decisive: "arrived",
      // The climb ends into standing or walking once both feet are on the last
      // tread.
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
      // A hand on the rail is the rail's; the other arm stays free.
      ...(flight.rail === undefined
        ? { yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"] }
        : flight.rail.hand === "left"
          ? { yields: ["head", "rightArm", "rightHand"] }
          : { yields: ["head", "leftArm", "leftHand"] }),
    });
  }
}

/** Keep the final stance across a cut to the next action on foot. */
const MEDIUM_WALK_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: ["stand", "walk", "mediumWalk"].map(
      (target) => ({
        target,
        window: { start: "arrived", end: 1 },
        keep: ["stanceFoot"],
      }) as const,
    ),
  });

/** The historical support sequence can yield to a stand throughout the act. */
const SUPPORT_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: "anytime", blend: "deliberate" }],
  });
