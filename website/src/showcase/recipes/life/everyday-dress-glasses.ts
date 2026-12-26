import { AutoMovieArchetypeSpectacles } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionSign } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, pivot, times } from "./performer";
import { onTable } from "./handheld";
import { counter } from "./counter";

export function recipe(seed: number): ISceneRecipe {
  const station = { type: "offset", from: frame("counter", "stack"), by: place(0, 0, 0.07, 180).place } as const;
  return {
    actors: [actor],
    props: [
      counter(seed),
      {
        model: AutoMovieArchetypeSpectacles.create({ id: "glasses", ...AutoMovieArchetypeSpectacles.REFERENCE }, seed),
        start: { in: station, place: place(0, 0, 0).place },
      },
    ],
    statements: [
      stand(body),
      onTable("rimRest", station, frame("glasses"), mark("rightRim/contact")),
      ...(["left", "right"] as const).map((side) => AutoMovieMotionContact.hold({
        id: side + "Rim", from: START, arrives: 0.82, lasts: mark("fit/contact", 0.13), stance: FREE,
        a: frame(body, side + "Palm"), b: frame("glasses", side + "RimGrip"), hold: pivot,
      })),
      AutoMovieMotionContact.rest({
        id: "fit", from: mark("rightRim/contact"), arrives: 1.26, lasts: null, stance: FREE,
        a: frame(body, "noseBridge"), b: frame("glasses", "wear"),
      }),
      AutoMovieMotionSign.give({
        id: "nudge", body, sign: "pushGlasses", side: "right", from: mark("rightRim/end"),
        times: times(0.46, 0.28, 0.61, 0.5, 0.48), stood: START,
      }),
    ],
    end: mark("nudge/end", 0.32),
    events: [
      { id: "leftRim/contact", label: "Take both rims" },
      { id: "fit/contact", label: "Settle the bridge" },
      { id: "rightRim/end", label: "Release the rims" },
      { id: "nudge/shown", label: "Adjust" },
    ],
    checks: [
      "Watch the two rims rise together without folding the temples.",
      "Inspect the bridge against the nose before and after the nudge.",
    ],
    camera: { eye: { x: -0.74, y: 1.47, z: 1.88 }, target: { x: 0, y: 1.28, z: 0.11 } },
  };
}
