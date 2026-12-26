import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { counter } from "./counter";
import { against, home, palm } from "./handheld";
import { grasp } from "../../catalog/grasp";

export function recipe(seed: number): ISceneRecipe {
  const support = { a: offset(frame("counter", "top"), 0.19, 0, 0.09), b: against(frame("cup")), clear: 0.048 };
  const hand = palm("right");
  return {
    actors: [actor],
    props: [
      counter(seed),
      {
        model: AutoMovieArchetypeDrinkware.create({
          id: "cup", kind: "mug", ...AutoMovieArchetypeDrinkware.REFERENCE.mug,
          // The reference mug holds about 389 ml at its service level.
          fullContents: 0.389, fill: 0.45,
        }, seed),
        start: { in: support.a, place: place(0, 0, 0).place },
      },
    ],
    statements: [
      stand(body),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support,
        grip: { a: hand, b: frame("cup", "grip") },
        arrives: 0.78, loads: 0.22, closes: grasp(body, "cup", "right"), holds: mark("lower/leaves"),
        carry: null, stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.bring({
        id: "sip", from: mark("lift/lifts"), stays: 0.78,
        brings: [{
          end: frame("cup", "lip"), target: frame(body, "mouth"), hold: pivot, arrives: 0.89, stance: FREE,
        }],
      }),
      AutoMovieMotionHandling.putDown({
        id: "lower", from: mark("sip/end"), grip: null, place: support,
        arrives: 0.89, releases: 0.25, opens: null, returns: home("right"), stays: null, stance: FREE,
      }),
    ],
    end: mark("lower/end", 0.32),
    events: [
      { id: "lift/lifts", label: "Lift the mug" },
      { id: "sip/brought", label: "Rim at lips" },
      { id: "lower/contact", label: "Back on counter" },
      { id: "lower/leaves", label: "Release" },
    ],
    checks: [
      "Watch the fingers around the handle from pickup to release.",
      "Compare the rim to the lips, then check support when the vessel lands.",
    ],
    camera: { eye: { x: -1.32, y: 1.54, z: 1.9 }, target: { x: 0, y: 1.25, z: 0.12 } },
  };
}
