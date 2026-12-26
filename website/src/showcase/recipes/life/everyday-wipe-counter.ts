import { AutoMovieArchetypeCloth } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHeldTool } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { onTable } from "./handheld";
import { counter } from "./counter";

export function recipe(seed: number): ISceneRecipe {
  const surface = frame("counter", "top");
  const first = { x: 0.1, z: 0.11, when: 0.12 };
  const station = offset(surface, first.x, 0, first.z);
  return {
    actors: [actor],
    props: [
      counter(seed),
      {
        model: AutoMovieArchetypeCloth.create({
          id: "rag", model: "towel", width: 0.14, length: 0.13, thickness: 0.006, arealMass: 0.51,
          color: "#388C90",
        }, seed),
        start: { in: station, place: place(0, 0, 0).place },
      },
    ],
    statements: [
      stand(body),
      onTable("clothRest", station, frame("rag"), mark("wipe/vertex0")),
      AutoMovieMotionContact.rest({
        id: "palm", from: START, arrives: 0.65, lasts: null, stance: FREE,
        a: offset(frame("rag"), 0, 0.006, 0), b: frame(body, "rightPalm"), hold: pivot,
      }),
      AutoMovieMotionHeldTool.write({
        id: "wipe", from: mark("palm/contact"), surface, tip: frame("rag"), stance: FREE, hold: {},
        first,
        further: [
          { x: 0.26, z: 0.03, when: 0.32 }, { x: 0.35, z: 0.11, when: 0.23 },
          { x: 0.26, z: 0.18, when: 0.25 }, { x: 0.1, z: 0.11, when: 0.32 },
          { x: -0.06, z: 0.03, when: 0.32 }, { x: -0.15, z: 0.11, when: 0.23 },
          { x: -0.06, z: 0.18, when: 0.25 }, { x: 0.1, z: 0.11, when: 0.32 },
        ],
        lifts: null,
      }),
      AutoMovieMotionContact.hold({
        id: "settle", from: mark("wipe/end"), lasts: null, stance: FREE,
        a: station, b: frame("rag"),
      }),
    ],
    end: mark("wipe/end", 0.32),
    events: [
      { id: "palm/contact", label: "Palm down" },
      { id: "wipe/vertex2", label: "First loop" },
      { id: "wipe/vertex4", label: "Crossover" },
      { id: "wipe/vertex6", label: "Second loop" },
      { id: "wipe/end", label: "Centre" },
    ],
    checks: [
      "Trace a figure eight from above.",
      "Check that the cloth stays flat and the palm travels with it.",
    ],
    camera: { eye: { x: -1.05, y: 2.02, z: 1.44 }, target: { x: -0.07, y: 1.02, z: 0.33 } },
  };
}
