import { AutoMovieArchetypeDrawerUnit } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionContact } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, pivot } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      {
        model: AutoMovieArchetypeDrawerUnit.create({
          id: "chest", kind: "chest", drawers: 3, ...AutoMovieArchetypeDrawerUnit.REFERENCE.chest,
        }, seed),
        fixed: true, start: place(-0.19, 0, 0.8, 180),
      },
    ],
    statements: [
      stand(body),
      AutoMovieMotionContact.drive({
        id: "pull", from: START, arrives: 0.75, lasts: 0.25, stance: FREE,
        a: frame("chest", "pull3"), b: frame(body, "rightPalm"), hold: pivot,
        coordinate: { body: "chest", of: "drawer3" }, pace: { type: "eased" },
        values: [
          { when: 0, value: 0 }, { when: 0.84, value: 0.24 },
          { when: 1.18, value: 0.24 }, { when: 0.87, value: 0 },
        ],
      }),
      AutoMovieMotionAttention.attend({
        id: "inspect", body, from: mark("pull/contact"), toward: frame("chest", "drawer3"),
        arrives: 0.24, follows: 0.43, lasts: mark("pull/value2"),
      }),
    ],
    end: mark("pull/end", 0.32),
    events: [
      { id: "pull/contact", label: "Take the pull" },
      { id: "pull/value1", label: "Open" },
      { id: "pull/value2", label: "Finish looking" },
      { id: "pull/value3", label: "Closed" },
    ],
    checks: [
      "Compare the pull to the right palm throughout the slide.",
      "Watch the head follow the top drawer and lift before it closes.",
    ],
    camera: { eye: { x: 1.42, y: 1.6, z: 1.68 }, target: { x: -0.07, y: 0.99, z: 0.3 } },
  };
}
