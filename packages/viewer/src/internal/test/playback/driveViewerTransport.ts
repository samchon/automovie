import type { AutoMovieViewerTransport } from "../../../transport/AutoMovieViewerTransport";
import type { IViewerTransportPlacement } from "../../playback/IViewerTransportPlacement";
import type { IViewerTransportState } from "../../playback/IViewerTransportState";
import { initializeViewerTransport } from "../../playback/initializeViewerTransport";

/** A transport whose wall clock moves only when told to. */
export interface IDrivenViewerTransport {
  state: IViewerTransportState;

  /** Every second and side the producer was asked for, in order. */
  placed: IViewerTransportPlacement[];

  /** Move the wall clock. */
  elapse(wallSeconds: number): void;
}

/**
 * Build a transport over 0 to 4 s at 10 frames per second, unless the options
 * say otherwise, with a recording producer and an injected wall clock.
 */
export function driveViewerTransport(
  options: Partial<AutoMovieViewerTransport.IOptions> = {},
): IDrivenViewerTransport {
  let wall: number = 5000;
  const placed: IViewerTransportPlacement[] = [];
  const state: IViewerTransportState = initializeViewerTransport({
    available: { start: 0, end: 4 },
    frameRate: { numerator: 10, denominator: 1 },
    now: (): number => wall,
    ...options,
    place: (
      second: number,
      side: IViewerTransportPlacement["side"],
    ): void | Promise<void> => {
      placed.push({ second, side });
      return options.place?.(second, side);
    },
  });
  return {
    state,
    placed,
    elapse: (wallSeconds: number): void => {
      wall += wallSeconds * 1000;
    },
  };
}
