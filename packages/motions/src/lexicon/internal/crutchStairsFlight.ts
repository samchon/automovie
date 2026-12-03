import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCrutchStairs,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { crutchHeldLeg } from "./crutchHeldLeg";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The crutch stair climb's flight and clock, shared by the law's plan and the
 * track the scene's crutch props read, so both derive every crutch frame and
 * tread from the same flight.
 */
export namespace crutchStairsFlight {
  /*
   * One crutch move: when it lifts and plants, and the level it leaves.
   */
  export interface IMove {
    /*
     * Lift, seconds since the climb's start.
     */
    start: number;

    /*
     * Plant, seconds since the climb's start.
     */
    end: number;

    /*
     * The level left.
     */
    level: number;
  }

  /*
   * The climb's resolved shape and clock.
   */
  export interface IClimb {
    /*
     * +1 going up, -1 going down.
     */
    sign: number;

    /*
     * Each riser's height, metres.
     */
    riser: number;

    /*
     * Each tread's depth, metres.
     */
    tread: number;

    /*
     * The first nosing's distance ahead of the toes, metres.
     */
    start: number;

    /*
     * Seconds before the first step: the hands take the grips.
     */
    ready: number;

    /*
     * Seconds each step takes.
     */
    step: number;

    /*
     * Each crutch move.
     */
    moves: readonly IMove[];
  }

  /*
   * The climb's shape and clock from its parameters, refused where the climb's
   * own bounds refuse: a riser above 0.35 of the hip height, a tread shorter
   * than 0.6 of the foot, a rounded count below one or a step of no time.
   * Going up the sound foot steps first, then the crutches; going down the
   * crutches first.
   * Parameter params: The climb.
   * Parameter hipHeight: The body's hip height, metres, or none for a track.
   * Parameter footLength: The body's foot length, metres, or none for a track.
   * Returns: The resolved climb.
   * On a bound the climb refuses.
   */
  export function resolve(
    params: IAutoMovieMotionHumanCrutchStairs,
    hipHeight: number | undefined,
    footLength: number | undefined,
  ): IClimb {
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole("count", params.count);
    const riser: number = params.riser ?? 0.17;
    const tread: number = params.tread ?? 0.28;
    if (hipHeight !== undefined)
      AutoMovieMotionHumanRefusal.Bound.within("riser", riser, 0, 0.35 * hipHeight, "m", "minimum");
    if (footLength !== undefined)
      AutoMovieMotionHumanRefusal.Bound.least("tread", tread, 0.6 * footLength, "m");
    const step: number = params.duration ?? 2;
    AutoMovieMotionHumanRefusal.Bound.above("seconds", step, 0, "s");
    const sign: number = (params.direction ?? "up") === "up" ? 1 : -1;
    const ready: number = step / 4;
    const moves: IMove[] = Array.from(
      { length: count },
      (_v: unknown, i: number): IMove => {
        const t: number = ready + i * step;
        return sign > 0
          ? { start: t + step / 2, end: t + step, level: i }
          : { start: t, end: t + step / 2, level: i };
      },
    );
    return {
      sign,
      riser,
      tread,
      start: params.start ?? START,
      ready,
      step,
      moves,
    };
  }

  /*
   * How far ahead of the toes, and how high from the entry floor, a level's
   * foot or tip comes down: `ON` of its tread back from the front edge.
   * Parameter climb: The climb.
   * Parameter k: The level, 0 for the entry floor.
   * Returns: The offset, metres, z ahead and y up.
   */
  export function level(climb: IClimb, k: number): IAutoMovieVector3 {
    return k === 0
      ? { x: 0, y: 0, z: 0 }
      : {
          x: 0,
          y: climb.sign * k * climb.riser,
          z: climb.start + (k - 1 + ON) * climb.tread,
        };
  }

  /*
   * The flight's profile along its climb: the entry floor, then each tread from
   * its nosing on, each a riser above (going up) or below (going down) the one
   * before.
   * Parameter climb: The climb.
   * Parameter ground: The entry floor's height, world metres.
   * Returns: The levels, nearest first, each from where it begins ahead of the
   * toes' start.
   */
  export function profile(
    climb: IClimb,
    ground: number,
  ): crutchHeldLeg.IStep[] {
    return [
      { from: -Infinity, height: ground },
      ...climb.moves.map(
        (_: IMove, i: number): crutchHeldLeg.IStep => ({
          from: climb.start + i * climb.tread,
          height: ground + climb.sign * (i + 1) * climb.riser,
        }),
      ),
    ];
  }

  /*
   * A crutch's frame at a second: planted at its level, or on its move's path,
   * up first and then over going up, over first and then down going down,
   * clearing the nosing by `LIFT`.
   * Parameter climb: The climb.
   * Parameter start: The crutch's staged frame.
   * Returns: The reader of the frame, world metres, from the seconds since the
   * climb's start.
   */
  export function prepareFrameAt(
    climb: IClimb,
    start: IAutoMovieRigidTransform,
  ): (t: number) => IAutoMovieRigidTransform {
    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      ...AutoMovieEngineQuaternion.rotateVector(start.rotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
      y: 0,
    });
    function place(offset: IAutoMovieVector3): IAutoMovieRigidTransform {
      return {
        position: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            start.position,
            AutoMovieEngineVector3.scale(forward, offset.z),
          ),
          AutoMovieEngineVector3.scale(UP, offset.y),
        ),
        rotation: start.rotation,
      };
    }
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function clamp(v: number): number {
      return share(Math.min(1, Math.max(0, v)));
    }
    // Each move's window, its two levels and the frame its crutch rests in
    // after it.
    const legs: readonly ILeg[] = climb.moves.map(
      (move: IMove): ILeg => {
        const a: IAutoMovieVector3 = level(climb, move.level);
        const b: IAutoMovieVector3 = level(climb, move.level + 1);
        return {
          start: move.start,
          end: move.end,
          duration: move.end - move.start,
          a,
          run: b.z - a.z,
          rested: place(b),
        };
      },
    );
    const planted: IAutoMovieRigidTransform = place(level(climb, 0));
    const lift: number = climb.riser + LIFT;
    const holding: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstContaining<ILeg>
    > = AutoMovieEngineKeyframeSearch.prepareFirstContaining(legs);
    const ended: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        legs.length,
        (index: number): number => legs[index]!.end,
      );
    return (t: number): IAutoMovieRigidTransform => {
      const leg: ILeg | undefined = holding(t);
      if (leg === undefined) {
        const done: number = ended(t);
        return done === 0 ? planted : legs[done - 1]!.rested;
      }
      const s: number = (t - leg.start) / leg.duration;
      const along: number =
        climb.sign > 0 ? clamp((s - 0.3) / 0.7) : clamp(s / 0.6);
      const rise: number =
        climb.sign > 0
          ? lift * clamp(s / 0.5) - LIFT * clamp((s - 0.6) / 0.4)
          : LIFT * clamp(s / 0.3) - lift * clamp((s - 0.4) / 0.6);
      return place({
        x: 0,
        y: leg.a.y + rise,
        z: leg.a.z + leg.run * along,
      });
    };
  }

  /*
   * One crutch move: its window, its first level, the run to its second and
   * the frame after it.
   */
  interface ILeg {
    start: number;
    end: number;
    duration: number;
    a: IAutoMovieVector3;
    run: number;
    rested: IAutoMovieRigidTransform;
  }

  /*
   * How many treads the sound foot stands past for a plant window opening at a
   * second: the window of a tread opens when the foot is set down there, after
   * its step's foot stance begins (each step's start going up, its middle going
   * down).
   * Parameter climb: The climb.
   * Returns: The reader of the tread count, 0 for the entry floor, from the
   * window's opening, seconds since the climb's start.
   */
  export function prepareArrived(climb: IClimb): (t: number) => number {
    const opens: readonly number[] = climb.moves.map(
      (_: IMove, i: number): number =>
        climb.ready + i * climb.step + (climb.sign > 0 ? 0 : 0.5) * climb.step,
    );
    return AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      opens.length,
      (index: number): number => opens[index]!,
    );
  }
}

/*
 * World vertical.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * How high a crutch tip clears a nosing as it moves, metres (provisional, as
 * the crutch walk's lift).
 */
const LIFT: number = 0.04;

/*
 * The first nosing's distance ahead of the toes when the author gives none,
 * metres: the climb's own default (`climbStairsFlight.START`).
 */
const START: number = 0.05;

/*
 * Where on its tread a foot's ball and a crutch's tip come down, as a share of
 * the tread measured from its front edge back (provisional: the ball over the
 * tread's rear part, the toes inside its front edge).
 */
const ON: number = 0.7;
