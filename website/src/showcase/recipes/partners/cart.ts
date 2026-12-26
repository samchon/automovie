import { AutoMovieMotionContact, AutoMovieMotionReach } from "@automovie/motions";

import { FLOOR, FREE, START, frame, mark } from "../../catalog/stage";
import { grip, offset, walkWith } from "./handling";

/** The wheel tread stays on the floor while the hands lead the handles. */
export function pushCart(wheels: readonly string[], diameter: number, rise: number) {
  const handle = frame("cart", "leftGrip");
  const start = { type: "held", frame: handle, at: START } as const;
  const distance = 1.1;
  const take = mark("left/contact");
  const depart = rise === 0 ? take : mark("raise/arrival");
  return [
    ...wheels.map((wheel) => AutoMovieMotionContact.roll({
      id: wheel, from: START, a: FLOOR, b: frame("cart", wheel + "#tread"), way: null, lasts: null,
    })),
    ...(["left", "right"] as const).map((side) => AutoMovieMotionContact.hold({
      id: side, from: START, arrives: 0.7, lasts: null, stance: FREE,
      ...grip("porter", side, frame("cart", side + "Grip"), diameter / 2),
    })),
    ...(rise === 0 ? [] : [
      AutoMovieMotionReach.bring({
        id: "raise", from: take, end: handle, target: offset(start, 0, rise, 0),
        arrives: 0.6, stance: FREE,
      }),
    ]),
    walkWith("porter", [], depart, distance),
    AutoMovieMotionReach.bring({
      id: "forward", from: depart, end: handle, target: offset(start, 0, rise, distance),
      arrives: mark("walk/settled"), stance: FREE,
    }),
    ...(rise === 0 ? [] : [
      AutoMovieMotionReach.bring({
        id: "lower", from: mark("walk/settled"), end: handle, target: offset(start, 0, 0, distance),
        arrives: 0.7, stays: null, stance: FREE,
      }),
    ]),
  ];
}
