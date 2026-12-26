import { AutoMovieArchetypeDrinkware, AutoMovieArchetypeFoodPortion } from "@automovie/archetypes";
import { AutoMovieMotionHandling, AutoMovieMotionSign } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot, times } from "./performer";
import { counter } from "./counter";
import { against, home, onTable, palm } from "./handheld";
import { grasp } from "../../catalog/grasp";

export function recipe(seed: number): ISceneRecipe {
  const support = { a: offset(frame("counter", "top"), -0.19, 0, 0.09), b: against(frame("cup")), clear: 0.048 };
  const tablet = offset(frame("counter", "stack"), 0.14, 0, 0.13);
  const hand = palm("left");
  return {
    actors: [actor],
    props: [
      counter(seed),
      {
        model: AutoMovieArchetypeFoodPortion.create({
          id: "tablet", kind: "morsel", color: "#F4F1DB",
          fixed: { width: 0.012, height: 0.006, depth: 0.012, mass: 0.0005 },
        }),
        start: { in: tablet, place: place(0, 0, 0).place },
        exists: { type: "interval", from: START, to: mark("dose/end") },
      },
      {
        model: AutoMovieArchetypeDrinkware.create({
          id: "cup", kind: "glass", ...AutoMovieArchetypeDrinkware.REFERENCE.glass,
          // The reference glass holds about 350 ml at its service level.
          fullContents: 0.35, fill: 0.45,
        }, seed),
        start: { in: support.a, place: place(0, 0, 0).place },
      },
    ],
    statements: [
      stand(body),
      onTable("tabletRest", tablet, frame("tablet", "rest"), mark("pinch/lifts")),
      onTable("glassRest", support.a, frame("cup"), mark("lift/begin")),
      AutoMovieMotionHandling.pickUp({
        id: "pinch", from: START, grip: { a: frame(body, "rightIndexPad"), b: frame("tablet", "pick"), hold: pivot },
        support: null, closes: null, arrives: 0.72, loads: 0.15, holds: mark("dose/brought"),
        carry: null, stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.bring({
        id: "dose", from: mark("pinch/lifts"), stays: 0.23,
        brings: [{ end: frame("tablet"), target: frame(body, "mouth"), hold: pivot, arrives: 0.84, stance: FREE }],
      }),
      AutoMovieMotionSign.give({
        id: "swallow", from: mark("dose/brought"), body, side: "right", sign: "liftChin",
        times: times(0.31, 0.3, 0.4),
      }),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: mark("dose/end"), support,
        grip: { a: hand, b: frame("cup", "body") },
        arrives: 0.78, loads: 0.22, closes: grasp(body, "cup", "left"), holds: mark("lower/leaves"),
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
        arrives: 0.89, releases: 0.25, opens: null, returns: home("left"), stays: null, stance: FREE,
      }),
    ],
    end: mark("lower/end", 0.32),
    events: [
      { id: "pinch/contact", label: "Take the tablet" },
      { id: "dose/brought", label: "Tablet at lips" },
      { id: "swallow/shown", label: "Lift chin" },
      { id: "lift/lifts", label: "Lift the glass" },
      { id: "sip/brought", label: "Rim at lips" },
      { id: "lower/contact", label: "Back on counter" },
      { id: "lower/leaves", label: "Release" },
    ],
    checks: [
      "Check the pinch and the pause before the other hand lifts the glass.",
      "Compare the rim to the lips, then check support when the vessel lands.",
    ],
    camera: { eye: { x: 1.32, y: 1.54, z: 1.9 }, target: { x: 0, y: 1.25, z: 0.12 } },
  };
}
