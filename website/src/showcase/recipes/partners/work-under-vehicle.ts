import { AutoMovieArchetypeCar, AutoMovieArchetypeExerciseMat } from "@automovie/archetypes";
import { AutoMovieMotionFloor, AutoMovieMotionReach } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { offset, point } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const height = 0.48;
  const pad = 0.045;
  return {
    actors: [{ id: "mechanic", x: -2.42, y: pad, z: 0, facing: -90 }],
    props: satin([
      {
        model: AutoMovieArchetypeCar.create({
          ...AutoMovieArchetypeCar.REFERENCE.sedan, model: "corolla", kind: "sedan", id: "car",
        }, seed),
        start: place(0, height, 0), fixed: true,
      },
      {
        model: AutoMovieArchetypeExerciseMat.create({
          id: "sled", length: 2.2, width: 0.66, thickness: pad, mass: 3,
        }, seed),
        start: place(-1.96, 0, 0, 90),
      },
    ]),
    statements: [
      AutoMovieMotionFloor.down({
        id: "lie", from: START, body: "mechanic", onto: "back", ground: frame("sled", "top"),
      }),
      AutoMovieMotionReach.bring({
        id: "slide", from: mark("lie/end"), end: frame("sled"), target: point(-0.87, 0, 0),
        arrives: 1.52, stays: null, stance: FREE,
      }),
      ...(["left", "right"] as const).map((side) => AutoMovieMotionReach.bring({
        id: side, from: mark("slide/arrival"), end: frame("mechanic", side + "Palm"),
        target: offset(frame("car"), -0.49, AutoMovieArchetypeCar.FLOOR, side === "left" ? 0.14 : -0.14),
        arrives: side === "left" ? 0.51 : 0.78, stays: null, stance: FREE,
      })),
    ],
    end: mark("right/arrival", 0.84),
    camera: { eye: { x: -2.56, y: 0.32, z: 1.48 }, target: { x: -0.68, y: 0.38, z: 0 } },
    events: [
      { id: "lie/supine", label: "Lie on the sliding pad" },
      { id: "slide/arrival", label: "Slide under the chassis" },
      { id: "right/arrival", label: "Reach with both hands" },
    ],
    checks: ["Inspect the gap above the head and the hands against the underside."],
  };
}
