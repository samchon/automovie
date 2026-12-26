import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieMotionCarrying, AutoMovieMotionContact, AutoMovieMotionKneel } from "@automovie/motions";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { grip, offset } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const load = { ...AutoMovieArchetypeBox.REFERENCE, id: "load", load: 12 };
  return {
    actors: [{ id: "mover", x: 0, z: 0, facing: 0 }],
    props: [{ model: AutoMovieArchetypeBox.create(load, seed), start: place(0, 0, 0.5, 180) }],
    statements: [
      AutoMovieMotionKneel.crouch({
        id: "brace", body: "mover", from: START, low: "seat", braced: false,
        seconds: { lowers: 0.8, holds: 2, rises: null },
      }),
      ...(["left", "right"] as const).map((side) => AutoMovieMotionContact.hold({
        id: side, from: mark("brace/lowest"), arrives: 0.45, lasts: null, stance: FREE,
        ...grip("mover", side, offset(frame("load", "face"), side === "right" ? 0.12 : -0.12, 0, 0)),
      })),
      AutoMovieMotionCarrying.slideOnSurface({
        id: "slide", from: mark("right/contact"), lasts: 1.2, grips: [], stance: FREE,
        surface: {
          a: FLOOR, b: frame("load"),
          hold: { x: { type: "open" }, z: { type: "open" }, turnY: { type: "open" } },
        },
        way: {
          points: [{ place: { x: 0, y: 0, z: 0.5 } }, { place: { x: 0, y: 0, z: 0.78 } }],
          attitude: { type: "keyed", keys: [{ at: mark("slide/begin"), rotation: place(0, 0, 0, 180).place.rotation }] },
          pace: { type: "eased" },
        },
      }),
    ],
    end: mark("slide/end", 0.28),
    events: [
      { id: "brace/lowest", label: "Brace low" },
      { id: "right/contact", label: "Press both palms against the crate" },
      { id: "slide/end", label: "Ease the crate to a stop" },
    ],
    checks: ["Watch for a gap under the crate or slipping hands as the arms extend."],
  };
}
