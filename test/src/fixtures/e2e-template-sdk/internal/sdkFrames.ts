import type {
  IAutoMovieDirections,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
} from "@automovie/interface";
import type { IAutoMovieMotionStance } from "@automovie/motions";

/** The frames, moments and holds that the stagings of the SDK cases name. */
export const sdkFrames = {
  /** A site, joint or part of a body, or its root. */
  on: (body: string, part?: string): IAutoMovieFrameReference =>
    part === undefined ? { type: "body", body } : { type: "body", body, frame: part },

  /** A frame metres beside another one, in its axes, and turned by degrees about its `+Y`. */
  beside: (
    from: IAutoMovieFrameReference,
    { x = 0, y = 0, z = 0, turn = 0 }: { readonly x?: number; readonly y?: number; readonly z?: number; readonly turn?: number },
  ): IAutoMovieFrameOffset => {
    const half: number = (turn * Math.PI) / 360;
    return {
      type: "offset", from,
      by: { position: { x, y, z }, rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } },
    };
  },

  /** The frame on a site that looks into it, because two surfaces that touch look at each other. */
  facing: (from: IAutoMovieFrameReference): IAutoMovieFrameOffset => ({
    type: "offset", from, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
  }),

  /** Where a frame was at a moment. */
  stood: (
    frame: IAutoMovieFrameReference,
    at: IAutoMovieInstantReference,
  ): IAutoMovieFrameReference =>
    ({ type: "held", frame, at }),

  /** A moment of an act, such as `walks/end`, and seconds after it. */
  moment: (id: string, offset?: number): IAutoMovieInstantNamed =>
    offset === undefined ? { type: "instant", id } : { type: "instant", id, offset },

  /** Everything stays as it was at a moment. */
  kept: (at: IAutoMovieInstantReference): IAutoMovieDirections => {
    const kept = { type: "kept", at } as const;
    return { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept };
  },

  /** A place that is met, and turns that may miss it by degrees. */
  near: (degrees: number): IAutoMovieDirections => {
    const met = { type: "held", value: 0 } as const;
    const turned = { type: "bounded", least: -degrees, most: degrees } as const;
    return { x: met, y: met, z: met, turnX: turned, turnY: turned, turnZ: turned };
  },

  /** A stance that asks for nothing. */
  UNSTATED: { bearings: [], balanced: [], root: null, named: [], joints: [], free: [] } satisfies IAutoMovieMotionStance,
} as const;
