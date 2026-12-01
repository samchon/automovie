import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { SwimStroke } from "./SwimStroke";
import { planSwimSurfacePaddle } from "./planSwimSurfacePaddle";
import { prepareSurfaceSwimTransfer } from "./prepareSurfaceSwimTransfer";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { surfaceSwimCycleInstants } from "../../compose/swim/surfaceSwimCycle";
import { planSurfaceSwimCycle } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_CYCLE } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_PULL } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_PROPULSIVE } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_COORDINATION } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_ROLL } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_TURN } from "../../compose/swim/surfaceSwimCycle";
import { SURFACE_SWIM_CYCLE_CLEAR } from "../../compose/swim/surfaceSwimCycle";

/*
 * Swimming on a declared water plane: treading water and the front crawl. There
 * is no fluid: the root floats at the plane, a height the author declares, and
 * the limbs cycle by joint angles with their goals released, as a swing arm
 * does (`humanArmPhraseSwing`).
 *
 * - Treading water: upright with the mouth 5 cm above the plane (provisional),
 *   the hands sculling out and in at waist depth and the legs kicking
 *   alternately (a flutter standing in for the eggbeater, whose foot speed sets
 *   the height, Sanders 1999), one cycle a second (provisional).
 * - Front crawl: prone with the hips a chest's half depth under the plane, or as
 *   much higher as the breath needs, gliding ahead at 1 m/s (provisional). The
 *   body rolls 45 degrees (provisional) about its long axis toward each arm as
 *   it recovers, a whole-body rotation about the hips (`HumanPosture.rotation`)
 *   so the pelvis keeps the stroke's own joints. The shoulder turns one way
 *   round: its abduction runs from 180 degrees overhead to 0 at the hip and
 *   back, in front of the trunk for the pull (45 degrees of flexion at its
 *   middle, the elbow bent 40) and behind it for the recovery (20 degrees of
 *   extension, the elbow bent 90 and the forearm turned 45 degrees toward the
 *   head, so the hand hangs under the elbow clear of the plane; all
 *   provisional). Each arm pulls from overhead to the hip over 60 % of the
 *   cycle and recovers over the water, elbow high, in the rest (provisional
 *   shares). The arms are apart by the propulsive share less the index of
 *   coordination, which runs from a novice's catch-up to an elite's
 *   near-opposition with the `sequencing` skill (Chollet et al. 2000 as the
 *   research reads them; `PROPULSIVE`, `COORDINATION`). Six kicks per cycle
 *   (provisional) and a breath to the right once a cycle, the head turned 70
 *   degrees (provisional) on the rolled trunk as the right arm recovers, which
 *   brings the mouth 2 cm (provisional) over the plane: there is no bow wave
 *   whose trough a real swimmer breathes in, so the body floats as high as its
 *   own mouth needs. One cycle lasts 1.4 s (provisional).
 *
 * Events: `entryRight{i}`, `entryLeft{i}` and `breath{i}` per cycle for the
 * crawl, `cycle{i}` for treading.
 *
 * The breaststroke, the backstroke and floating are keyed strokes
 * (`SwimStroke`), planned by their own table on the same plane.
 *
 * Not drafted: the eggbeater proper, entering and leaving the water.
 */
export namespace swim {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "swim";

  /*
   * Cancel table: a stroke changes at a cycle's end.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [{ target: "swim", window: "fromRelax", blend: "smooth" }],
    });

  /** Front-crawl cycle time at neutral manner, in seconds. */
  export const CYCLE: number = SURFACE_SWIM_CYCLE_CYCLE;

  /** Pulled share of the crawl cycle, in [0, 1]. */
  export const PULL: number = SURFACE_SWIM_CYCLE_PULL;

  /** Propulsive share of the crawl cycle, in [0, 1]. */
  export const PROPULSIVE: number = SURFACE_SWIM_CYCLE_PROPULSIVE;

  /** The index of coordination for the two proficiency endpoints. */
  export const COORDINATION: typeof SURFACE_SWIM_CYCLE_COORDINATION =
    SURFACE_SWIM_CYCLE_COORDINATION;

  /** Body roll toward the recovering arm, in degrees. */
  export const ROLL: number = SURFACE_SWIM_CYCLE_ROLL;

  /** Head rotation for a breath, in degrees. */
  export const TURN: number = SURFACE_SWIM_CYCLE_TURN;

  /** Mouth clearance at a surface breath, in metres. */
  export const CLEAR: number = SURFACE_SWIM_CYCLE_CLEAR;

  /**
   * Set the cue times of a tread or a front crawl without posing a swimmer.
   *
   * @param prone True for front crawl, false for treading water.
   * @param cycles Positive whole number of cycles.
   * @param period Seconds per cycle, positive.
   * @param lag Left arm's entry delay as a share of a crawl cycle. Treading
   *   does not read it.
   * @returns A clock with the action's exact cue seconds and a final relax.
   */
  export function strokes(
    prone: boolean,
    cycles: number,
    period: number,
    lag: number,
  ): IAutoMovieMotionClock {
    return motionClock(
      cycles * period,
      surfaceSwimCycleInstants(prone, cycles, period, lag),
    );
  }
  /*
   * Plan one surface action from its displayed entry on a horizontal plane.
   * A dog paddle advances along its trajectory. A falter dips and reaches a
   * breathing cue before a separately chosen recovery.
   * Parameter context: The body, entry state, water height and action
   * parameters.
   * Returns: Timed postures and played stroke or recovery cues; contacts are
   * empty.
   * When the cycle count or the turn is out of range.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanSwim.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "count",
      p.count ?? (p.kind === "falter" ? 1 : 3),
    );
    if (p.kind === "falter") AutoMovieMotionHumanRefusal.Bound.within("count", cycles, 1, 1);
    const trajectoryTurn: number = AutoMovieMotionHumanRefusal.Bound.within(
      "turn",
      p.turn ?? 0,
      p.kind === "dogPaddle" ? -90 : 0,
      p.kind === "dogPaddle" ? 90 : 0,
      "deg",
    );
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const { entry, connect } = prepareSurfaceSwimTransfer(
      context,
      modifiers.tempo,
    );
    const water: number = p.water ?? entry.root.y + m.chestHeight;

    if (p.kind === "dogPaddle" || p.kind === "falter")
      return connect(
        planSwimSurfacePaddle({
          body,
          entry,
          water,
          cycles,
          tempo: modifiers.tempo,
          turn: trajectoryTurn,
          falter: p.kind === "falter",
        }),
      );
    // The strokes written as keyed postures are planned by their own table.
    if (p.kind !== "treadWater" && p.kind !== "frontCrawl")
      return connect(
        SwimStroke.plan(
          {
            body,
            entry,
            stroke: p.kind,
            water,
            cycles,
            tempo: modifiers.tempo,
          },
          CLEAR,
        ),
      );
    return connect(
      planSurfaceSwimCycle(context, {
        entry,
        water,
        prone: p.kind === "frontCrawl",
        cycles,
        modifiers,
      }),
    );
  }
}
