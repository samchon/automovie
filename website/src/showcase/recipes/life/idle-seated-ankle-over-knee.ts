import { AutoMovieMotionContact, AutoMovieMotionReach, AutoMovieMotionSeat } from "@automovie/motions";
import { type ISceneRecipe, FLOOR, FREE, START, frame, mark } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { chair } from "./furniture";

export function recipe(seed: number): ISceneRecipe {
  const seat = offset(frame("chair", "seat"), 0, 0, -0.16);
  const transfer = mark("start", 2.05);
  const kept = { type: "kept", at: transfer } as const;
  const ankle = frame(body, "rightFoot");
  const thigh = frame(body, "leftThighFront");
  return {
    actors: [actor],
    props: [
      chair(seed),
    ],
    statements: [
      AutoMovieMotionSeat.sit({ id: "sit", body, from: START, on: seat, until: transfer, seconds: 1.65 }),
      AutoMovieMotionContact.bear({
        id: "seated", from: transfer, pose: FREE, balanced: [body], lasts: null,
        ends: [
          { a: seat, b: frame(body, "seat"), hold: pivot },
          { a: FLOOR, b: frame(body, "leftSole"), hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept } },
        ],
      }),
      AutoMovieMotionReach.through({
        id: "cross", from: transfer,
        targets: [
          { end: ankle, target: offset(thigh, -0.22, 0.16, 0.09), hold: pivot, arrives: 0.86, stance: FREE },
          { end: ankle, target: offset(thigh, 0, 0.12, 0.08), hold: pivot, arrives: 0.58, stance: FREE },
        ],
      }),
      AutoMovieMotionContact.rest({
        id: "rest", from: mark("cross/end"), a: offset(thigh, 0, 0, 0.08), b: offset(ankle, 0, -0.041, 0),
        arrives: 0.37, lasts: 1.6, stance: FREE, hold: pivot,
      }),
      ...(["left", "right"] as const).map((side) => AutoMovieMotionContact.rest({
        id: side + "Hand", from: mark("rest/contact"), arrives: 0.54, lasts: null, stance: FREE,
        a: frame(body, side + "ThighFront"), b: frame(body, side + "Palm"), hold: pivot,
      })),
    ],
    end: mark("rest/end", 0.01),
    events: [
      { id: "sit/sits", label: "Seated" },
      { id: "cross/arrival0", label: "Clear the knee" },
      { id: "rest/contact", label: "Ankle on thigh" },
      { id: "leftHand/contact", label: "Hands at rest" },
    ],
    checks: [
      "Inspect the right ankle and left thigh for overlap from the front and side.",
      "Watch the seat and left foot support the transfer as the knee opens.",
    ],
    camera: { eye: { x: -1.39, y: 1.29, z: 1.92 }, target: { x: 0, y: 0.78, z: -0.13 } },
  };
}
