import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanCrutchWalk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

/*
 * The crutch walk's clock and each crutch's trajectory over its stations, shared by
 * the law's plan and the track the scene's crutch props read, so both derive
 * every crutch frame from the same stations.
 */
export namespace crutchWalkTrajectory {
  /*
   * The crutch's visible lift as it swings forward, metres (provisional, as the
   * aided walk's).
   */
  export const LIFT: number = 0.04;

  /*
   * The share of each station the crutches take to advance before the body
   * swings (provisional: the crutches lead, the swing follows).
   */
  export const ADVANCE: number = 1 / 3;

  /*
   * One crutch advance: when it lifts, when its tip plants, and its two floor
   * frames.
   */
  export interface IAdvance {
    /*
     * Lift begins, action seconds.
     */
    from: number;

    /*
     * The tip plants, action seconds.
     */
    to: number;

    /*
     * The floor frames before and after.
     */
    floor: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
  }

  /*
   * The crutches' common clock: when the grip is settled and each station's
   * advance and swing.
   */
  export interface IClock {
    /*
     * The opening stance's seconds, a quarter of the first station's.
     */
    ready: number;

    /*
     * Each station's crutch advance window and its body swing's end, action
     * seconds.
     */
    stations: readonly IStationClock[];
  }

  /*
   * One station's instants, action seconds.
   */
  export interface IStationClock {
    /*
     * The crutches lift.
     */
    lift: number;

    /*
     * The crutches plant.
     */
    plant: number;

    /*
     * The feet land.
     */
    land: number;
  }

  /*
   * Refuse a crutch or route setting with its reason.
   * Parameter axis: The refused setting.
   * Parameter value: Its value.
   * Parameter reason: Why it is refused.
   * Returns: Never; it throws.
   * Always, an affordance refusal with the staging fix.
   */
  export function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis,
      value,
      reason,
      fix: "stage both crutches on the floor beside the body, each with a grip and a tip, and give stations",
    });
  }

  /*
   * The common clock of a crutch walk's stations: an opening stance of a
   * quarter of the first station, then per station the crutches' advance over
   * `ADVANCE` of its time and the body's swing over the rest.
   * Parameter params: The walk.
   * Returns: The clock.
   * When there is no station, or a station is not finite
   * or has no positive time.
   */
  export function clock(params: IAutoMovieMotionHumanCrutchWalk): IClock {
    if (params.stations.length === 0)
      return refuse("stations", 0, "a crutch walk needs at least one station");
    const ready: number = params.stations[0]!.seconds / 4;
    let t: number = ready;
    return {
      ready,
      stations: params.stations.map(
        (
          station: IAutoMovieMotionHumanAidWalk.IStation,
          i: number,
        ): IStationClock => {
          if (station.seconds <= 0)
            return refuse("stations", i, "the station time must be positive");
          const at: IStationClock = {
            lift: t,
            plant: t + ADVANCE * station.seconds,
            land: t + station.seconds,
          };
          t += station.seconds;
          return at;
        },
      ),
    };
  }

  /*
   * A frame carried rigidly with the walker from its entry pose to a station:
   * displaced by the station's `x` and `z` and turned by its `turn` about the
   * pivot, p' = p + d + (R - I)(p - pivot).
   * Parameter start: The entry frame.
   * Parameter pivot: The point the turn is about, world metres.
   * Parameter station: The station, or none for the entry frame itself.
   * Returns: The carried frame.
   */
  export function stationed(
    start: IAutoMovieRigidTransform,
    pivot: IAutoMovieVector3,
    station: IAutoMovieMotionHumanAidWalk.IStation | undefined,
  ): IAutoMovieRigidTransform {
    if (station === undefined) return start;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      UP,
      station.turn ?? 0,
    );
    return {
      position: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(pivot, { x: station.x, y: 0, z: station.z }),
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(start.position, pivot),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(turn, start.rotation),
    };
  }

  /*
   * The named tip in a crutch's displayed frame, in world metres. The origin of
   * a tip-rooted crutch already names this point.
   */
  export function tipAt(
    frame: IAutoMovieRigidTransform,
    localTip?: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return localTip === undefined
      ? frame.position
      : placePoint(frame, localTip);
  }

  /* A crutch's declared points in its own frame. */
  export interface ISites {
    grip: IAutoMovieVector3;
    tip: IAutoMovieVector3;
  }

  /* Read the sites of a crutch whose named tip stands on the entered floor. */
  export function stagedSites(
    side: AutoMovieHumanSide,
    subject: string,
    start: IAutoMovieRigidTransform,
    affordances: readonly IAutoMovieAffordance[],
    ground: number,
  ): ISites {
    const grip: IAutoMovieAffordance | undefined = affordances.find(
      (site: IAutoMovieAffordance): boolean => site.id === "grip",
    );
    const tip: IAutoMovieAffordance | undefined = affordances.find(
      (site: IAutoMovieAffordance): boolean => site.id === "tip",
    );
    if (grip === undefined || tip === undefined)
      return refuse(side, subject, "a crutch declares a grip and a tip");
    if (Math.abs(tipAt(start, tip.frame.translation).y - ground) > FLOOR)
      return refuse(
        side,
        subject,
        "the crutch does not start on its tip on the floor",
      );
    return { grip: grip.frame.translation, tip: tip.frame.translation };
  }

  /* A raised floor fits the toe joint at its displayed height above the sole. */
  export function footOnFloor(
    toe: IAutoMovieVector3,
    ground: number,
  ): IAutoMovieVector3 {
    return { ...toe, y: ground <= HUMAN_FOOT_BEARING ? 0 : toe.y };
  }

  /*
   * The point a crutch turns about at each station: the walk's entry station
   * (`origin`), or the crutch's own tip on the floor when the walk gives none.
   * Parameter start: The crutch's staged frame.
   * Parameter params: The walk.
   * Parameter localTip: The named tip in the crutch's frame, or its origin.
   * Returns: The pivot, world metres.
   */
  export function pivot(
    start: IAutoMovieRigidTransform,
    params: IAutoMovieMotionHumanCrutchWalk,
    localTip?: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return params.origin ?? tipAt(start, localTip);
  }

  /*
   * One crutch's advances over the walk, from its staged frame: each station's
   * advance moves it from the frame the station before left it in to its carry
   * to this station.
   * Parameter start: The crutch's staged frame.
   * Parameter params: The walk.
   * Parameter timing: The walk's clock.
   * Parameter localTip: The named tip in the crutch's frame, or its origin.
   * Returns: One advance per station.
   */
  export function advances(
    start: IAutoMovieRigidTransform,
    params: IAutoMovieMotionHumanCrutchWalk,
    timing: IClock,
    localTip?: IAutoMovieVector3,
  ): IAdvance[] {
    const centre: IAutoMovieVector3 = pivot(start, params, localTip);
    let old: IAutoMovieRigidTransform = start;
    return params.stations.map(
      (station: IAutoMovieMotionHumanAidWalk.IStation, i: number): IAdvance => {
        const next: IAutoMovieRigidTransform = stationed(
          start,
          centre,
          station,
        );
        const move: IAdvance = {
          from: timing.stations[i]!.lift,
          to: timing.stations[i]!.plant,
          floor: [old, next],
        };
        old = next;
        return move;
      },
    );
  }

  /*
   * A crutch's frame at an action second: planted, or on one minimum-jerk
   * advance between plants (Flash and Hogan 1985), lifted `LIFT` at its
   * middle.
   * Parameter moves: The crutch's advances.
   * Parameter start: Its staged frame.
   * Parameter seconds: Seconds since the walk's start.
   * Returns: The frame, world metres.
   */
  export function frameAt(
    moves: readonly IAdvance[],
    start: IAutoMovieRigidTransform,
    seconds: number,
  ): IAutoMovieRigidTransform {
    let stable: IAutoMovieRigidTransform = start;
    for (const move of moves) {
      if (seconds <= move.from) return stable;
      if (seconds < move.to) {
        const share: number = (seconds - move.from) / (move.to - move.from);
        return advancing(
          move,
          share,
          AutoMovieEngineMotionSampling.minimumJerkShare(share),
        );
      }
      stable = move.floor[1];
    }
    return stable;
  }

  /* Prepare the grip chords so a hand samples only the active crutch frame. */
  export function prepareGripOffset(
    moves: readonly IAdvance[],
    grip: IAutoMovieVector3,
  ): (seconds: number) => IAutoMovieVector3 {
    const chords: Array<readonly [IAutoMovieVector3, IAutoMovieVector3]> =
      moves.map(
        (move: IAdvance): readonly [IAutoMovieVector3, IAutoMovieVector3] => [
          placePoint(move.floor[0], grip),
          placePoint(move.floor[1], grip),
        ],
      );
    return (seconds: number): IAutoMovieVector3 => {
      const index: number = moves.findIndex(
        (move: IAdvance): boolean => seconds > move.from && seconds < move.to,
      );
      if (index < 0) return STILL;
      const move: IAdvance = moves[index]!;
      const share: number = (seconds - move.from) / (move.to - move.from);
      const blend: number =
        AutoMovieEngineMotionSampling.minimumJerkShare(share);
      return AutoMovieEngineVector3.subtract(
        placePoint(advancing(move, share, blend), grip),
        AutoMovieEngineVector3.lerp(...chords[index]!, blend),
      );
    };
  }
}

/* The shared frame between the two planted poses of one advance. */
function advancing(
  move: crutchWalkTrajectory.IAdvance,
  share: number,
  blend: number,
): IAutoMovieRigidTransform {
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    move.floor[0].position,
    move.floor[1].position,
    blend,
  );
  return {
    position: {
      ...position,
      y:
        position.y +
        crutchWalkTrajectory.LIFT *
          AutoMovieEngineMotionSampling.minimumJerkShare(
            2 * Math.min(share, 1 - share),
          ),
    },
    rotation: AutoMovieEngineQuaternion.slerp(
      move.floor[0].rotation,
      move.floor[1].rotation,
      blend,
    ),
  };
}

function placePoint(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
  );
}

/* How far a staged crutch tip may stand off the floor, metres. */
const FLOOR: number = 0.01;

/* A planted grip is already on its support chord. */
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * World vertical.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
