import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import type {
  AutoMovieBodySide,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";
import {
  AutoMovieMotionWalk,
  type AutoMovieMotionHandling,
  type AutoMovieMotionReach,
  type IAutoMovieMotionJoin,
} from "@automovie/motions";

import { FREE, type IProp, START, frame, place } from "../../catalog/stage";

export function offset(
  from: IAutoMovieFrameReference, x: number, y: number, z: number, facing = 0,
): IAutoMovieFrameOffset {
  return { type: "offset", from, by: place(x, y, z, facing).place };
}

export function point(x: number, y: number, z: number): IAutoMovieFrameOffset {
  return offset({ type: "world" }, x, y, z);
}

/** The opposite face, with the same forward direction. */
export function reverse(from: IAutoMovieFrameReference, depth = 0): IAutoMovieFrameOffset {
  return {
    type: "offset", from,
    by: { position: { x: 0, y: depth, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
  };
}

export function grip(
  actor: string, side: AutoMovieBodySide, target: IAutoMovieFrameReference, radius = 0,
): IAutoMovieMotionJoin {
  return {
    a: target, b: reverse(frame(actor, side + "Palm"), radius),
    hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
  };
}

/** A prop whose local origin is the centre of its bottom face. */
export function rest(id: string, on: IAutoMovieFrameReference): AutoMovieMotionHandling.IRest {
  return { a: on, b: reverse(frame(id)), clear: 0.04 };
}

/**
 * Dry glass standing on a wooden surface. The horizontal-plane experiment
 * reports mean static friction for this pair in doi:10.1088/1742-6596/1950/1/012033.
 */
export function glassOnWood(id: string, on: IAutoMovieFrameReference): AutoMovieMotionHandling.IRest {
  return { ...rest(id, on), friction: 0.49 };
}

export function reach(
  end: IAutoMovieFrameReference, target: IAutoMovieFrameReference, arrives: number,
): AutoMovieMotionReach.IThrough.IPlace {
  return { end, target, arrives, stance: FREE };
}

/** Keep the prop level but leave the heading to the person carrying it. */
export function level(body: string, target: IAutoMovieFrameReference, arrives: number): AutoMovieMotionReach.IThrough.IPlace {
  const upright = { type: "held", value: 0 } as const;
  return { ...reach(frame(body), target, arrives), hold: { turnX: upright, turnZ: upright } };
}

export function withdraw(body: string, side: AutoMovieBodySide): AutoMovieMotionReach.IThrough.IPlace {
  const palm = frame(body, side + "Palm");
  return reach(palm, { type: "held", frame: palm, at: START }, 0.55);
}

export function bench(seed: number): IProp {
  const model = AutoMovieArchetypeTable.create({
    id: "bench", kind: "workbench", length: 1.2, height: 0.86, depth: 0.55, mass: 42,
  }, seed);
  return {
    model: {
      ...model,
      parts: model.parts.map((part) => part.id === "top" ? { ...part, surface: "wood" } : part),
    },
    fixed: true, start: place(0, 0, 0.6),
  };
}

export function walkWith(
  body: string, carries: readonly string[], from: IAutoMovieInstantReference, distance: number,
) {
  return AutoMovieMotionWalk.walk({
    id: "walk", body, from, carries, by: "scene",
    steps: [
      { side: "left", z: distance / 3 },
      { side: "right", z: 2 * distance / 3 },
      { side: "left", z: distance },
      { side: "right", z: distance },
    ],
    seconds: 0.66, shared: 0.3, loads: 0.35, settles: 0.4,
    arms: null, on: AutoMovieMotionWalk.ROLLS, lifts: 0.05,
  });
}
