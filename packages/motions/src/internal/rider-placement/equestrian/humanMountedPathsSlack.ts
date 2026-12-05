import type {
  IAutoMovieMotionHumanMounted,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedFrameReader } from "./IHumanMountedFrameReader";
import { humanMountedStirrupsFree } from "./HumanMountedStirrups";
import {
  prepareHumanMountedStrideLevel,
  HUMAN_MOUNTED_STRIDE_SAMPLES,
} from "./HumanMountedStride";
import type { HumanMountedTimeline } from "./HumanMountedTimeline";

/**
 * How far the carrier contact rises or falls from its stride-averaged path
 * while the performance is out of the saddle, read in world height so the
 * trajectory's own travel does not count.
 * Parameter carrier: The carrier frame reader.
 * Parameter start: The performance's start, film seconds.
 * Parameter clock: The performance's clock.
 * Parameter figures: The figures.
 * Parameter stride: The stride, seconds; none gives 0.
 * Returns: The greatest departure, metres.
 */
export function humanMountedPathsSlack(
  carrier: IHumanMountedFrameReader,
  start: number,
  clock: HumanMountedTimeline,
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  stride: number | undefined,
): number {
  let most: number = 0;
  if (stride === undefined) return most;
  const level = prepareHumanMountedStrideLevel(carrier, stride);
  figures.forEach(
    (figure: IAutoMovieMotionHumanMounted.IFigure, i: number): void => {
      if (!humanMountedStirrupsFree(figure.seat)) return;
      const figureStart: number = start + clock.starts[i]!;
      const span: number =
        clock.arrivals[i]! - clock.starts[i]! + figure.hold;
      const count: number = Math.ceil(
        (2 * HUMAN_MOUNTED_STRIDE_SAMPLES * span) / stride,
      );
      for (let k: number = 0; k <= count; ++k) {
        const t: number = figureStart + (k / count) * span;
        const averaged: IAutoMovieVector3 = level(t, { x: 0, y: 0, z: 0 });
        most = Math.max(most, Math.abs(carrier(t).position.y - averaged.y));
      }
    },
  );
  return most;
}
