import type {
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../pose/AutoMovieMotionHumanTrunk";

/**
 * Declares how a body moves to music: a clock that names every beat, and the
 * moves of the hips, the knees, the ribs, the shoulders, the head and the arms
 * that fall on them.
 *
 * The clock opens half a beat ahead of the first beat and closes half a beat
 * after the last one. Every move is gone at both ends, so a groove of `count`
 * beats played again joins on to itself. The moves lie over any base: stepping
 * feet, planted feet or a seat.
 */
export namespace AutoMovieMotionHumanGroove {
  /**
   * Name the beats of a stretch of music, and the even parts of each beat.
   *
   * A tempo gives every beat the same length. A cue track places each beat on its
   * own cue, and the wait before the first cue is part of the action.
   *
   * @param props The beats, their source, and any seconds before and after them.
   * @returns The phases in order, the window of every beat and the instants of its
   *   parts.
   * @todo Waits for a rhythm of offsets on a beat track that the compiler evaluates.
   *   Then the beats are not named one by one here.
   */
  export function clock(props: IClock): ITimed {
    const { bpm, count, lock, parts = 2, opening, release } = props;
    const source: IAutoMovieMotionHumanPhases.IBeatSource | undefined = lock === undefined
      ? undefined
      : { type: "cues", entity: lock.of, event: lock.event, mode: lock.mode };
    // One part of a beat, which ends `left` parts ahead of the beat `index`.
    const length = (
      index: number,
      left: number,
    ): IAutoMovieMotionHumanPhases.Length =>
      source === undefined
        ? {
            type: "paced",
            amount: 1 / parts,
            pace: { amount: bpm, seconds: 60 },
          }
        : {
            type: "beat",
            source,
            count,
            index,
            lead: left / parts,
            closing: bpm,
          };
    const half: number = parts / 2;
    const last: string = release === undefined ? "end" : "release";

    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
    if (source !== undefined)
      phases.push({ name: "opening", length: length(0, half), fixed: true, event: false });
    else if (opening !== undefined)
      phases.push({ name: "opening", length: opening, fixed: true, event: false });
    const names: string[] = [];
    const push = (
      stem: string,
      part: number,
      index: number,
      left: number,
    ): void => {
      const name: string = part === 0 ? stem : `${stem}.${part + 1}`;
      names.push(name);
      phases.push({
        name,
        length: length(index, left),
        fixed: true,
        event: stem !== "upbeat",
      });
    };
    for (let part = 0; part < half; ++part)
      push("upbeat", part, 0, half - 1 - part);
    for (let beat = 0; beat < count; ++beat)
      // Only half of the last beat belongs to the stretch.
      for (let part = 0; part < (beat === count - 1 ? half : parts); ++part)
        push(`beat.${beat + 1}`, part, beat + 1, parts - 1 - part);
    if (release !== undefined)
      phases.push({ name: "release", length: release, fixed: true });

    // A part outside the music names no instant, so the compiler refuses what is placed there.
    const at = (part: number): string => {
      const index: number = part + half;
      return index === names.length
        ? last
        : (names[index] ?? `outside.${part}`);
    };
    const windows: IBeat[] = Array.from({ length: count }, (_, beat) => ({
      leave: at(beat * parts - half),
      time: at(beat * parts),
      close: at(beat * parts + half),
    }));
    return { phases, windows, at, parts, total: count * parts - half, last };
  }

  /**
   * Move the body to the beats of a clock.
   *
   * A move that goes one way passes its height on the beat and is gone half a beat
   * to either side. A move that alternates crosses from one side to the other from
   * beat to beat. A move with `snap` starts on the beat, is there after those
   * seconds and is held until the next beat it falls on.
   *
   * @param props The beats, how large everything is, and the moves.
   * @returns The operations, one or two for each beat a move falls on.
   * @todo Waits for a rhythm of offsets on a beat track that the compiler evaluates.
   *   Then each move is stated once with its pattern, and the hits are found there.
   */
  export function over(
    props: IOver,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    const { beats, energy, moves } = props;
    return moves.flatMap((move) => {
      const hits: IHit[] = beats
        .map((beat, index) => ({
          beat, weight: move.pattern === undefined ? 1 : move.pattern[index % move.pattern.length]!,
        }))
        .filter(({ weight }) => weight !== 0);
      return hits.flatMap((hit, index) => place(move, hits, index, {
        ...window(move, hits, index),
        peak: energy === undefined ? hit.weight : hit.weight * energy,
      }));
    });
  }

  /**
   * Raise the shoulders in turn, or both together.
   *
   * @param props The degrees a shoulder rises, and whether they take turns.
   * @returns The move.
   * @todo Waits for a goal of a point of the body in the trunk's frame that a chain of
   *   joints shares. Then the shoulder is asked to rise by a share of the body.
   */
  export function shoulders(
    props: Omit<IJoints, "type" | "angles" | "other"> & { degrees: IAutoMovieMotionHumanPose.Angle; together?: boolean },
  ): IJoints {
    const { degrees, together, ...rhythm }: typeof props = props;
    const left: IAutoMovieMotionHumanPose.Angles = {
      leftShoulder: [0, degrees, 0],
    };
    const right: IAutoMovieMotionHumanPose.Angles = {
      rightShoulder: [0, degrees, 0],
    };
    return together === true
      ? { ...rhythm, type: "joints", angles: { ...left, ...right } }
      : { ...rhythm, type: "joints", angles: left, other: right };
  }

  /**
   * Nod on the beat.
   *
   * @param props The degrees the head goes down.
   * @returns The move.
   * @todo Waits for an attitude of the head that the joints of the neck share. Then a
   *   nod names no bone.
   */
  export function nod(
    props: Omit<IJoints, "type" | "angles" | "other"> & { degrees: IAutoMovieMotionHumanPose.Angle },
  ): IJoints {
    const { degrees, ...rhythm }: typeof props = props;
    return { ...rhythm, type: "joints", angles: { head: [degrees, 0, 0] } };
  }

  /** Where the beats come from and how many there are. */
  export interface IClock {
    /**
     * Beats per minute. With a cue track, only the tempo of the stretch after a
     * lone beat.
     *
     * @exclusiveMinimum 0
     */
    bpm: number;

    /**
     * How many beats.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** The published cues the beats lie on; an even tempo when absent. */
    lock?: IAutoMovieMotionHumanDance.ILock;

    /**
     * Even parts of a beat that have an instant of their own, an even number; 2 when
     * absent, the beat and the offbeat.
     *
     * @minimum 2
     * @multipleOf 2
     */
    parts?: number;

    /**
     * Seconds ahead of the music, to take an instrument or a stance; none when
     * absent. A cue track has its own wait, so it takes none.
     */
    opening?: number;

    /** Seconds after the music, to come out of it; none when absent. */
    release?: number;
  }

  /** The instants around one beat. */
  export interface IBeat {
    /** Half a beat ahead, where the beat before closes. */
    leave: string;

    /** The beat. */
    time: string;

    /** Half a beat after it. */
    close: string;
  }

  /** A clock with every beat named. */
  export interface ITimed {
    /** The phases in order. */
    phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];

    /** The window of every beat. */
    windows: readonly IBeat[];

    /**
     * The instant of a part, counted from the first beat; the half beat ahead of it
     * has the parts below 0, and `total` is the end of the music. A part outside the
     * music gives a name the clock does not have, which the compiler refuses.
     *
     * @todo Waits for a rhythm of offsets on a beat track that the compiler evaluates.
     *   Then a part is stated as data, and this function goes.
     */
    at: (part: number) => string;

    /** The parts of a beat. */
    parts: number;

    /** The parts from the first beat to the end of the music. */
    total: number;

    /** The instant the music ends. */
    last: string;
  }

  /** The beats and what moves on them. */
  export interface IOver {
    /** The beats, as `clock` gives them. */
    beats: readonly IBeat[];

    /**
     * How much of each move is danced; all of it when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    energy?: number;

    /** The moves, which add up. */
    moves: readonly IMove[];
  }

  /** On which beats a move falls, and how suddenly. */
  export interface IRhythm {
    /**
     * How much of the move each beat gets, from 0 to 1, read over and over; a beat
     * with 0 is left out. All of it on every beat when absent.
     */
    pattern?: readonly number[];

    /** Seconds a move takes that hits on the beat and stops; a swing when absent. */
    snap?: number;
  }

  /** The hips go from side to side over planted feet. */
  export interface ISway extends IRhythm {
    type: "sway";

    /** How far to either side. */
    shift: number | Omit<IAutoMovieMotionFrameTargetProportional.IDistance, "from">;

    /** Degrees the hips turn on the way across, which draws a figure of eight; none when absent. */
    twist?: number;

    /** The side of the first beat; the left when absent. */
    first?: "left" | "right";
  }

  /** The knees give on the beat. */
  export interface IBounce extends IRhythm {
    type: "bounce";

    /** Degrees the knees bend. */
    knee: number;

    /** Degrees the trunk leans ahead with it. */
    pitch: number;
  }

  /** Joints of the trunk, the head or the arms move on the beat. */
  export interface IJoints extends IRhythm {
    type: "joints";

    /** Clinical degrees added at each joint. */
    angles: IAutoMovieMotionHumanPose.Angles;

    /** What every second hit does instead, as the other arm or the other side. */
    other?: IAutoMovieMotionHumanPose.Angles;
  }

  /** One move of a groove. */
  export type IMove = ISway | IBounce | IJoints;

  /** When one hit of a move comes and goes. */
  function window(
    move: IMove,
    hits: readonly IHit[],
    index: number,
  ): Omit<IWindow, "peak"> {
    const { beat } = hits[index]!;
    const next: IHit | undefined = hits[index + 1];
    if (move.snap !== undefined)
      return { start: beat.time, end: next?.beat.time ?? beat.close, rise: move.snap, fall: move.snap };
    const crosses: boolean = move.type === "sway" ||
      (move.type === "joints" &&
      move.other !== undefined);
    const start: string = crosses
      ? (hits[index - 1]?.beat.time ?? beat.leave)
      : beat.leave;
    const end: string = crosses ? (next?.beat.time ?? beat.close) : beat.close;
    return {
      start,
      end,
      rise: { start, end: beat.time },
      fall: { start: beat.time, end },
    };
  }

  /** One hit of a move. */
  function place(
    move: IMove, hits: readonly IHit[], index: number, hit: IWindow,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    const second: boolean = index % 2 === 1;
    switch (move.type) {
      case "sway": {
        const left: boolean = (move.first === "right") === second;
        const next: IHit | undefined = hits[index + 1];
        const { beat } = hits[index]!;
        return [
          AutoMovieMotionHumanTrunk.lean<string>({
            ...hit, toward: { type: "heading", azimuth: left ? 90 : -90 }, shift: move.shift,
          }),
          // The hips turn while they cross, so their path is a figure of eight.
          ...(move.twist === undefined || next === undefined ? [] : [
            AutoMovieMotionHumanTrunk.turn<string>({
              start: beat.time, end: next.beat.time, peak: hit.peak,
              rise: { start: beat.time, end: beat.close }, fall: { start: beat.close, end: next.beat.time },
              by: { type: "yaw", degrees: left ? -move.twist : move.twist }, share: "hips", righting: true,
            }),
          ]),
        ];
      }
      case "bounce":
        return [
          AutoMovieMotionHumanTrunk.crouch<string>({
            ...hit,
            depth: { type: "knee", degrees: move.knee },
            pitch: move.pitch,
          }),
        ];
      case "joints":
        return [
          AutoMovieMotionHumanPose.add<string>({
            ...hit,
            angles: second && move.other !== undefined
              ? move.other
              : move.angles,
          }),
        ];
    }
  }

  /** A beat a move falls on and its share of it. */
  interface IHit {
    beat: IBeat;
    weight: number;
  }

  /** The window of one hit and its weight. */
  interface IWindow {
    start: string;
    end: string;
    rise: number | { start: string; end: string };
    fall: number | { start: string; end: string };
    peak: number;
  }
}
