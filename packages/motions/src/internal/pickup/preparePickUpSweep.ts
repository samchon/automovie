import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { readHumanArmFrameGrid } from "../arm-trajectory/readHumanArmFrameGrid";
import type { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import type { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { IPickUpSweepRun } from "./IPickUpSweepRun";
import type { IPickUpSweepUnread } from "./IPickUpSweepUnread";

/**
 * Read one arm against the body on a fine sampled grid through the given
 * instants.
 *
 * The sweep divides each step of the frame grid through the instants
 * (`readHumanArmFrameGrid`, at most 1/30 s) into eight and reads the arm at
 * every instant of the result: 240 a second or finer. A step between two
 * readings that do not cross, either of them nearer the body than the near
 * allowance, is divided into eight again, 1920 a second, and read at its end
 * before its inside. A far reading costs one arm reading, and a near one two.
 *
 * Its readers bound no motion between two instants, so it certifies no span
 * from the readings at its ends, and its guarantee is sampled only, as OMPL's
 * `DiscreteMotionValidator` checks states at a fixed resolution along a
 * motion: a crossing that begins and ends within one step goes unread,
 * 1/1920 s beside a near reading and 1/240 s between two far ones.
 *
 * A window reads its two ends and, between them, the instants of the whole
 * grid. Readers of one grid therefore read the same instants where their
 * windows overlap, so no reader refuses a motion between the reads of another
 * that passed it.
 *
 * @param tangle The arm's reading at the skin allowance.
 * @param near The arm's reading at a smaller allowance, 0 where it is clear
 *   by the difference.
 * @param place The body's collider placement.
 * @returns The sweep over ascending instants, at least one, with the reader
 *   of the bones at a second, undefined where they cannot be read, the
 *   crossings a caller tolerates, by second and reading in degrees, and the
 *   window to read, the first to the last instant when absent. It returns
 *   undefined when the arm reads clear or tolerated throughout, the first run
 *   of other crossings in time order with its deepest read, or the first
 *   instant it could not read.
 */
export function preparePickUpSweep(
  tangle: ReturnType<typeof prepareArm>,
  near: ReturnType<typeof prepareArm>,
  place: ReturnType<typeof prepareHumanColliderPlacement>,
): (
  instants: readonly number[],
  read: (time: number) => IAutoMovieResolvedBones | undefined,
  tolerated?: (time: number, degrees: number) => boolean,
  from?: number,
  to?: number,
  nearby?: Nearby,
) => IPickUpSweepRun | IPickUpSweepUnread | undefined {
  return (
    instants: readonly number[],
    read: (time: number) => IAutoMovieResolvedBones | undefined,
    tolerated?: (time: number, degrees: number) => boolean,
    from: number = instants[0]!,
    to: number = instants[instants.length - 1]!,
    nearby?: Nearby,
  ): IPickUpSweepRun | IPickUpSweepUnread | undefined => {
    let run: IPickUpSweepRun | undefined;
    let unread: number | undefined;
    function reading(time: number): IReading | undefined {
      const bones: IAutoMovieResolvedBones | undefined = read(time);
      if (bones === undefined) {
        unread = time;
        return undefined;
      }
      const placed: ReturnType<typeof place> = place(bones);
      // A reading clear at the near allowance is clear at the skin allowance.
      const close: boolean = near(bones, placed) > 0;
      const load: boolean = nearby?.(time, bones, placed) ?? false;
      return {
        time,
        bones,
        close: close || load,
        degrees: close ? tangle(bones, placed) : 0,
      };
    }
    // The first run ends at the first later reading that does not cross.
    function visit(at: IReading | undefined): boolean {
      if (at === undefined) return false;
      const { time, bones, degrees } = at;
      if (degrees <= 0 || tolerated?.(time, degrees) === true)
        return run ===
        undefined;
      if (run === undefined)
        run = { type: "run", first: time, last: time, time, degrees, bones };
      else run = degrees > run.degrees
        ? { ...run, last: time, time, degrees, bones }
        : { ...run, last: time };
      return true;
    }
    let previous: IReading | undefined = reading(from);
    let going: boolean = visit(previous);
    function next(time: number): void {
      const end: IReading | undefined = reading(time);
      // A crossing read at either end is found already, by the same
      // readings every reader of the grid takes.
      if (
        end !== undefined &&
        previous!.degrees <= 0 &&
        end.degrees <= 0 &&
        (previous!.close ||
        end.close)
      ) {
        const start: number = previous!.time;
        for (let j: number = 1; going && j < REFINED; ++j)
          going = visit(reading(start + ((time - start) * j) / REFINED));
      }
      if (going) going = visit(end);
      previous = end;
    }
    const grid: number[] = readHumanArmFrameGrid(...instants);
    if (going && from < grid[0]! && grid[0]! < to) next(grid[0]!);
    for (let k: number = 1; going && k < grid.length && grid[k -
      1]! < to; ++k) {
      const start: number = grid[k - 1]!;
      const step: number = grid[k]! - start;
      for (let j: number = 1; going && j <= READS; ++j) {
        const time: number = j === READS
          ? grid[k]!
          : start + (step * j) / READS;
        if (from < time && time < to) next(time);
      }
    }
    if (going && from < to) next(to);
    return unread === undefined ? run : { type: "unread", time: unread };
  };
}

/** The reads in each step of the frame grid: 240 a second at 30 frames a second. */
const READS: number = 8;

/** The reads in each read step beside a near reading: 1920 a second. */
const REFINED: number = 8;

type Nearby = (
  time: number,
  bones: IAutoMovieResolvedBones,
  placed: ReturnType<ReturnType<typeof prepareHumanColliderPlacement>>,
) => boolean;

/** One reading of the arm. */
interface IReading {
  /** The second read. */
  time: number;

  /** The bones read. */
  bones: IAutoMovieResolvedBones;

  /** Whether the arm comes nearer the body than the near allowance. */
  close: boolean;

  /** The reading at the skin allowance; 0 when not close. */
  degrees: number;
}
