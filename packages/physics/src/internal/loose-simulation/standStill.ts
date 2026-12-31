import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import { readOpen } from "./readOpen";
import { readPose } from "./readPose";

/**
 * Seconds in which a hold that is still open closes at most, while everything comes to rest. Nobody sees that time.
 * It is a choice, short beside the time that everything gets to settle.
 */
const SHUTS: number = 1 / 2;

/**
 * Let everything that leads stand as it does at one second, for ever.
 *
 * What acts at that second acts all the time, and what does not never does. The lists keep
 * their order, so a state means the same in both cases. A hold that is still open there begins to close at that second.
 */
export function standStill(one: ILooseCase, second: number): ILooseCase {
  function stop(curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const values: Float64Array = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", values);
    return {
      kind: curve.kind,
      width: curve.width,
      times: Float64Array.of(second, second + 1),
      coefficients: Float64Array.from(
        [...values].flatMap((value) => [value, 0, 0, 0]),
      ),
    };
  }
  function keep(
    { start, end }: IAutoMovieMotionInterval,
  ): IAutoMovieMotionInterval {
    return second >= start && second < end
      ? { start: -Infinity, end: Infinity }
      : { start: Infinity, end: Infinity };
  }
  /** What acts at the second, for ever. What it does by itself in motion does not happen. */
  function still(
    outside: AutoMoviePhysicsInfluencePreparing.IReader,
  ): AutoMoviePhysicsInfluencePreparing.IReader {
    let frozenForce: Float64Array | null = null;
    if (outside.even && outside.limits.length === 0) {
      frozenForce = new Float64Array(6);
      const unitState: Float64Array = new Float64Array(STATE);
      unitState[6] = 1;
      outside.read(second, unitState, frozenForce);
    }
    return {
      jumps: [],
      pushes: [],
      even: outside.even,
      limits: outside.limits.map(({ statement, type, over }) => ({
        statement,
        type,
        over: (_second, state): number => over(second, state),
      })),
      release: (statement) => still(outside.release(statement)),
      read:
        frozenForce !== null
          ? (_second, _state, out): void => {
              out.set(frozenForce!);
            }
          : (_second, state, out): void => outside.read(second, state, out),
    };
  }
  function stopEnd(end: ILooseEnd): ILooseEnd {
    const { along, made } = end;
    return {
      ...end,
      ...(along ? { along: { ...along, at: stop(along.at) } } : {}),
      ...(made
        ? {
            made: {
              ...made,
              members: made.members.map((member) => ({
                ...member,
                end: stopEnd(member.end),
              })),
            },
          }
        : {}),
    };
  }
  function stopMove(
    { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  ): AutoMoviePhysicsInfluencePreparing.IMove {
    return { place: stop(place), attitude: stop(attitude) };
  }
  return {
    ...one,
    props: { ...one.props, changes: [],
      supports: one.props.supports?.flatMap((support) => {
        if (second < support.during.start + (support.closes ?? 0) || second >= support.during.end) return [];
        const positions: Float64Array | null = support.read(second, "after")?.slice() ?? null;
        return [{ ...support, during: keep(support.during), closes: 0, read: () => positions }];
      }),
      contacts: one.props.contacts.map((
      contact,
    ) => ({ ...contact, during: keep(contact.during) })) },
    movers: one.movers.map((mover) => ({ ...mover, move: stopMove(mover.move) })),
    shifts: one.shifts.map((shift) => ({ ...shift, move: stopMove(shift.move) })),
    rigids: one.rigids.map((rigid) => {
      const { shape: { read }, outside } = rigid;
      const frozenShape: Float64Array = new Float64Array(15);
      read(second, frozenShape);
      // Its centre and its parts stand too.
      frozenShape.fill(0, 3, 6);
      frozenShape.fill(0, 12);
      return {
        ...rigid,
        shape: {
          firm: true,
          stands: () => true,
          read: (_second: number, out: Float64Array): void => {
            out.set(frozenShape);
          },
        },
        outside: outside && still(outside),
      };
    }),
    holds: one.holds.map((hold) => ({
      ...hold,
      ...(readOpen(hold, second) > 0 && second >= hold.during.start
        ? { during: { ...keep(hold.during), start: second }, closes: Math.min(SHUTS, hold.closes!) }
        : { during: keep(hold.during), closes: undefined }),
      a: stopEnd(hold.a),
      b: stopEnd(hold.b),
      ...(hold.over ? { over: hold.over.map(stopEnd) } : {}),
      ...(hold.yields ? { yields: { ...hold.yields, size: hold.yields.size && stop(hold.yields.size) } } : {}),
      rows: hold.rows.map((
        { axis, least, most },
      ) => ({ axis, least: least && stop(least), most: most && stop(most) })),
    })),
    poses: one.poses.map((pose) => ({ ...pose, led: [], still: readPose({ ...pose, numbers: new Int32Array(pose.numbers.length).fill(-1) }, new Float64Array(0), second) })),
    locks: one.locks.map((lock) => ({ ...lock, during: keep(lock.during) })),
    drives: one.drives.map((drive) => ({ ...drive, during: keep(drive.during), wanted: stop(drive.wanted) })),
    pushes: one.pushes.flatMap(({ law, at, axes }) => (law.type === "impulse"
      ? []
      : [{ law: { ...law, during: keep(law.during), size: law.size && stop(law.size) }, at: stopEnd(at), axes: stopEnd(axes) }])),
    laws: one.laws.map((law) => ({
      ...law,
      law:
        law.law.type === "fluid"
          ? {
              ...law.law,
              during: keep(law.law.during),
              size: law.law.size && stop(law.law.size),
              ...(law.law.level ? { level: stop(law.law.level) } : {}),
            }
          : {
              ...law.law,
              during: keep(law.law.during),
              size: law.law.size && stop(law.law.size),
            },
      frame: stopEnd(law.frame),
      vary: law.vary && ((along, height): number => law.vary!(along, height, second)),
      wave: law.wave && ((_second, place, frame): void => law.wave!(second, place, frame)),
    })),
  };
}
