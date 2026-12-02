import {
  AutoMovieEngineKeyframeSearch,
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
    start: number;

    /*
     * The tip plants, action seconds.
     */
    end: number;

    /* Seconds from lift to plant. */
    duration: number;

    /*
     * The floor frames before and after.
     */
    floor: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];

    /*
     * The position between the floor frames at a blend.
     */
    position: (blend: number) => IAutoMovieVector3;

    /*
     * The rotation between the floor frames at a blend.
     */
    rotation: (blend: number) => IAutoMovieQuaternion;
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
    const ready: number = params.stations[0]!.duration / 4;
    const stations: IStationClock[] = [];
    let start: number = ready;
    for (let i: number = 0; i < params.stations.length; ++i) {
      const station: IAutoMovieMotionHumanAidWalk.IStation =
        params.stations[i]!;
      if (station.duration <= 0)
        return refuse("stations", i, "the station time must be positive");
      stations.push({
        lift: start,
        plant: start + ADVANCE * station.duration,
        land: start + station.duration,
      });
      start += station.duration;
    }
    return { ready, stations };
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
    const turn: IAutoMovieQuaternion = turnAbout(station.turn ?? 0);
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
    const floors: readonly IAutoMovieRigidTransform[] = params.stations.map(
      (station: IAutoMovieMotionHumanAidWalk.IStation): IAutoMovieRigidTransform =>
        stationed(start, centre, station),
    );
    return floors.map(
      (next: IAutoMovieRigidTransform, i: number): IAdvance => {
        const before: IAutoMovieRigidTransform = i === 0 ? start : floors[i - 1]!;
        const lift: number = timing.stations[i]!.lift;
        const plant: number = timing.stations[i]!.plant;
        return {
          start: lift,
          end: plant,
          duration: plant - lift,
          floor: [before, next],
          position: AutoMovieEngineVector3.prepareLerp(
            before.position,
            next.position,
          ),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(
            before.rotation,
            next.rotation,
          ),
        };
      },
    );
  }

  /*
   * A crutch's frame at an action second: planted, or on one minimum-jerk
   * advance between plants (Flash and Hogan 1985), lifted `LIFT` at its
   * middle.
   * Parameter moves: The crutch's advances.
   * Parameter start: Its staged frame.
   * Returns: The reader of the frame, world metres, from the seconds since the
   * walk's start.
   */
  export function prepareFrameAt(
    moves: readonly IAdvance[],
    start: IAutoMovieRigidTransform,
  ): (t: number) => IAutoMovieRigidTransform {
    const holding: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstContaining<IAdvance>
    > = AutoMovieEngineKeyframeSearch.prepareFirstContaining(moves);
    const ended: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        moves.length,
        (index: number): number => moves[index]!.end,
      );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const advancing: ReturnType<typeof prepareAdvancing> =
      prepareAdvancing(share);
    return (t: number): IAutoMovieRigidTransform => {
      const move: IAdvance | undefined = holding(t);
      if (move === undefined) {
        const done: number = ended(t);
        return done === 0 ? start : moves[done - 1]!.floor[1];
      }
      const ratio: number = (t - move.start) / move.duration;
      return advancing(move, ratio, share(ratio));
    };
  }

  /* Prepare the grip chords so a hand samples only the active crutch frame. */
  export function prepareGripOffset(
    moves: readonly IAdvance[],
    grip: IAutoMovieVector3,
  ): (t: number) => IAutoMovieVector3 {
    const legs: readonly IGripped[] = moves.map(
      (move: IAdvance): IGripped => ({
        ...move,
        chord: AutoMovieEngineVector3.prepareLerp(
          placePoint(move.floor[0], grip),
          placePoint(move.floor[1], grip),
        ),
      }),
    );
    const holding: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstContaining<IGripped>
    > = AutoMovieEngineKeyframeSearch.prepareFirstContaining(legs);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const advancing: ReturnType<typeof prepareAdvancing> =
      prepareAdvancing(share);
    return (t: number): IAutoMovieVector3 => {
      const leg: IGripped | undefined = holding(t);
      if (leg === undefined) return STILL;
      const ratio: number = (t - leg.start) / leg.duration;
      const blend: number = share(ratio);
      return AutoMovieEngineVector3.subtract(
        placePoint(advancing(leg, ratio, blend), grip),
        leg.chord(blend),
      );
    };
  }

  /* One advance with the lerp of its grip between the floor frames. */
  interface IGripped extends IAdvance {
    chord: (blend: number) => IAutoMovieVector3;
  }
}

/* The shared frame between the two planted poses of one advance. */
function prepareAdvancing(
  share: (u: number) => number,
): (
  move: crutchWalkTrajectory.IAdvance,
  ratio: number,
  blend: number,
) => IAutoMovieRigidTransform {
  return (
    move: crutchWalkTrajectory.IAdvance,
    ratio: number,
    blend: number,
  ): IAutoMovieRigidTransform => {
    const position: IAutoMovieVector3 = move.position(blend);
    return {
      position: {
        ...position,
        y:
          position.y +
          crutchWalkTrajectory.LIFT * share(2 * Math.min(ratio, 1 - ratio)),
      },
      rotation: move.rotation(blend),
    };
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

/*
 * The turn about the world vertical by degrees.
 */
const turnAbout: (angle: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle(UP);
