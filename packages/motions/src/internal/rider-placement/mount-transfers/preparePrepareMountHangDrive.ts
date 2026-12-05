import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionPropDrive } from "@automovie/interface";

/*
 * The hung irons' seated key.
 */
/**
 * An iron's swing driven from one travel to another over a window of an
 * action, on the minimum-jerk share, held at its end: how a foot carries
 * its iron out as it comes into it and lets it hang back as it leaves.
 * Parameter prop: The mount's subject.
 * Parameter articulation: The swing's id.
 * Parameter window: The window's first and last action seconds.
 * Parameter duration: The action's seconds.
 * Parameter travel: The travel at the window's start and at its end.
 * Returns: The drive.
 */
export function preparePrepareMountHangDrive(
  prop: string,
  articulation: string,
  window: readonly [number, number],
  duration: number,
  travel: readonly [number, number],
): IAutoMovieMotionPropDrive {
  const [start, end]: readonly [number, number] = window;
  const span: number = end - start;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const [from, to]: readonly [number, number] = travel;
  const delta: number = to - from;
  return {
    prop,
    articulation,
    start: start / duration,
    end: Math.max(start, end) / duration,
    travel: (t: number): number =>
      from +
      delta *
        (span > 0
          ? share(Math.min(1, Math.max(0, (t - start) / span)))
          : 1),
  };
}
