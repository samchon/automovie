import { AutoMovieArchetypeUmbrella } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionReach, AutoMovieMotionWalk } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { carry, inFront } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      {
        model: AutoMovieArchetypeUmbrella.create({
          id: "umbrella", model: "classic", ...AutoMovieArchetypeUmbrella.REFERENCE,
        }, seed),
      },
    ],
    statements: [
      stand(body, mark("open/end")),
      carry("umbrella"),
      AutoMovieMotionReach.bring({
        id: "raise", from: START, stance: FREE, end: frame("umbrella"), target: inFront(-0.16, 1.31, 0.35),
        arrives: 0.94, stays: mark("open/end"),
      }),
      AutoMovieMotionContact.drive({
        id: "open", from: mark("raise/arrival"), arrives: 0.48, lasts: 0.23, stance: FREE,
        a: frame("umbrella", "runner"), b: frame(body, "leftPalm"), hold: pivot,
        coordinate: { body: "umbrella", of: "runner" },
        values: [{ when: 0, value: 0 }, { when: 0.8, value: 0.21 }], pace: { type: "eased" },
      }),
      AutoMovieMotionWalk.walk({
        id: "walk", from: mark("open/end"), body, by: "scene", carries: ["umbrella"],
        steps: [{ side: "left", z: 0.42 }, { side: "right", z: 0.96 }, { side: "left", z: 1.48 }, { side: "right", z: 1.48 }],
        seconds: 0.6, shared: 0.24, loads: 0.34, settles: 0.38, on: AutoMovieMotionWalk.ROLLS,
        lifts: 0.065, arms: null,
      }),
      AutoMovieMotionReach.bring({
        id: "tilt", from: mark("walk/begin"), stance: FREE,
        end: frame("umbrella"), target: offset(frame(body, "chest"), -0.15, -0.03, 0.29),
        hold: { turnX: { type: "held", value: 12 } }, arrives: 0.83, stays: null,
      }),
    ],
    end: mark("walk/settled", 0.32),
    events: [
      { id: "raise/arrival", label: "Raise the handle" },
      { id: "open/contact", label: "Catch the runner" },
      { id: "open/value1", label: "Spread the canopy" },
      { id: "tilt/arrival", label: "Tilt into the wind" },
      { id: "walk/settled", label: "Stop" },
    ],
    checks: [
      "Follow the free hand up the shaft as the ribs spread.",
      "Inspect the canopy above the head during the tilted walk.",
    ],
    camera: { eye: { x: -2.73, y: 1.36, z: 3.2 }, target: { x: 0, y: 1.12, z: 0.73 } },
  };
}
