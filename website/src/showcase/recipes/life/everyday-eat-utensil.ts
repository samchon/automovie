import { AutoMovieArchetypeBowl, AutoMovieArchetypeSpoon } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionReach } from "@automovie/motions";
import { type ISceneRecipe, FREE, frame, mark, place } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { chair, desk, sit } from "./furniture";
import { onTable, take } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const station = offset(frame("desk", "stack"), 0.2, 0, -0.02);
  const radius = AutoMovieArchetypeSpoon.REFERENCE.gripDiameter / 2;
  const spoon = frame("spoon", "face");
  const bowl = frame("bowl", "inside");
  return {
    actors: [actor],
    props: [
      chair(seed), desk(seed),
      { model: AutoMovieArchetypeBowl.create({ id: "bowl" }, seed), fixed: true, start: place(0, 0.74, 0.16) },
      {
        model: AutoMovieArchetypeSpoon.create({ id: "spoon", ...AutoMovieArchetypeSpoon.REFERENCE }, seed),
        // Lay the handle along the table with the bowl facing down.
        start: {
          in: station,
          place: {
            position: { x: 0, y: radius, z: 0 },
            rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          },
        },
      },
    ],
    statements: [
      sit(0.14),
      onTable("spoonRest", station, offset(frame("spoon"), 0, 0, radius), mark("takespoon/lifts")),
      take("spoon", "right", "grip", mark("sit/sits")),
      AutoMovieMotionAttention.attend({
        id: "look", body, from: mark("sit/sits"), toward: bowl, arrives: 0.26, follows: 0.42, lasts: 1.1,
      }),
      AutoMovieMotionReach.through({
        id: "scoop", from: mark("takespoon/lifts"),
        targets: [
          { end: spoon, target: offset(bowl, 0, 0.12, 0), hold: pivot, arrives: 0.54, stance: FREE },
          { end: spoon, target: offset(bowl, 0, 0.015, 0.028), hold: pivot, arrives: 0.35, stance: FREE },
          { end: spoon, target: offset(bowl, 0, 0.029, -0.031), hold: pivot, arrives: 0.3, stance: FREE },
          { end: spoon, target: offset(bowl, 0, 0.17, -0.055), hold: pivot, arrives: 0.39, stance: FREE },
          { end: spoon, target: frame(body, "mouth"), hold: pivot, arrives: 0.72, stance: FREE },
          { end: spoon, target: frame(body, "mouth"), hold: pivot, arrives: 0.38, stance: FREE },
          { end: spoon, target: offset(bowl, 0, 0.13, 0), hold: pivot, arrives: 0.79, stance: FREE },
        ],
      }),
    ],
    end: mark("scoop/end", 0.32),
    events: [
      { id: "sit/sits", label: "Sit down" },
      { id: "takespoon/contact", label: "Take spoon" },
      { id: "scoop/arrival2", label: "Scoop" },
      { id: "scoop/arrival4", label: "At the lips" },
      { id: "scoop/end", label: "Above the bowl" },
    ],
    checks: [
      "Watch the spoon clear the near edge of the bowl.",
      "Check the seated reach and the pause at the lips.",
    ],
    camera: { eye: { x: -1.42, y: 1.28, z: 1.18 }, target: { x: 0, y: 0.94, z: -0.08 } },
  };
}
