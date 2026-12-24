import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { ILooseCase } from "./ILooseCase";
import { readPose } from "./readPose";

/**
 * Let everything that leads stand as it does at one second, for ever.
 *
 * What acts at that second acts all the time, and what does not never does. The lists keep
 * their order, so a state means the same in both cases.
 */
export function standStill(one: ILooseCase, second: number): ILooseCase {
  function stop(curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const values: Float64Array = new Float64Array(curve.width);
    Cubic.readStagedCurve(curve, second, "right", values);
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
      read: (_second, state, out): void => outside.read(second, state, out),
      carried: (_second, state, out): void =>
        outside.carried(second, state, out),
      driven: (_second, _state, out): void => {
        out.fill(0);
      },
    };
  }
  function stopMove(
    { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  ): AutoMoviePhysicsInfluencePreparing.IMove {
    return { place: stop(place), attitude: stop(attitude) };
  }
  return {
    ...one,
    props: { ...one.props, changes: [], contacts: one.props.contacts.map((
      contact,
    ) => ({ ...contact, during: keep(contact.during) })) },
    movers: one.movers.map((mover) => ({ ...mover, move: stopMove(mover.move) })),
    shifts: one.shifts.map((shift) => ({ ...shift, move: stopMove(shift.move) })),
    rigids: one.rigids.map((rigid) => {
      const { shape: { read }, outside } = rigid;
      return {
        ...rigid,
        shape: {
          firm: true, stands: () => true,
          read: (_second: number, out: Float64Array): void => {
            read(second, out);
            // Its centre and its parts stand too.
            out.fill(0, 3, 6);
            out.fill(0, 12);
          },
        },
        outside: outside && still(outside),
      };
    }),
    holds: one.holds.map((hold) => ({
      ...hold, during: keep(hold.during), rows: hold.rows.map((
        { axis, least, most },
      ) => ({ axis, least: least && stop(least), most: most && stop(most) })),
    })),
    poses: one.poses.map((pose) => ({ ...pose, led: [], still: readPose({ ...pose, numbers: new Int32Array(pose.numbers.length).fill(-1) }, new Float64Array(0), second) })),
    locks: one.locks.map((lock) => ({ ...lock, during: keep(lock.during) })),
    laws: one.laws.map((law) => ({
      ...law,
      law: { ...law.law, during: keep(law.law.during), size: law.law.size && stop(law.law.size) },
      vary: law.vary && ((along, height): number => law.vary!(along, height, second)),
    })),
  };
}
