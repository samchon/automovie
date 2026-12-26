import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";
import { AutoMovieMotionContact, AutoMovieMotionHandling } from "@automovie/motions";
import { grasp } from "../../catalog/grasp";
import { FREE, START, frame } from "../../catalog/stage";
import { body, offset } from "./performer";

export function palm(side: AutoMovieBodySide = "right") {
  return frame(body, side + "Palm");
}

export function home(side: AutoMovieBodySide = "right") {
  const end = palm(side);
  return { end, target: { type: "held", frame: end, at: START } as const, arrives: 0.57, stance: FREE };
}

export function against(surface: IAutoMovieFrameReference): IAutoMovieFrameReference {
  return {
    type: "offset", from: surface,
    by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
  };
}

/** Let a work surface carry a prop in its opening attitude until the hand takes over. */
export function onTable(
  id: string,
  surface: IAutoMovieFrameReference,
  bottom: IAutoMovieFrameReference,
  until: IAutoMovieInstantReference,
) {
  const kept = { type: "kept", at: START } as const;
  return AutoMovieMotionContact.hold({
    id, from: START, lasts: until, stance: FREE, a: surface, b: bottom,
    hold: { turnX: kept, turnY: kept, turnZ: kept },
  });
}

export function take(
  thing: string,
  side: AutoMovieBodySide = "right",
  site = "grip",
  from: IAutoMovieInstantReference = START,
  holds: IAutoMovieInstantReference | null = null,
) {
  return AutoMovieMotionHandling.pickUp({
    id: "take" + thing, from, grip: { a: palm(side), b: frame(thing, site) },
    support: null, closes: grasp(body, thing, side), arrives: 0.74, loads: 0.22, holds,
    carry: null, stays: 0, stance: FREE,
  });
}

/** A prop already carried as the scene opens. */
export function carry(thing: string, side: AutoMovieBodySide = "right", site = "grip") {
  return AutoMovieMotionContact.hold({
    id: "carry" + thing, from: START, a: palm(side), b: frame(thing, site),
    stance: FREE, lasts: null,
  });
}

export function inFront(x: number, y: number, z: number) {
  return offset({ type: "world" }, x, y, z);
}
