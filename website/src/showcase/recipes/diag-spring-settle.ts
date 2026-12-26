import { AutoMovieArchetypeScarf } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionPosture } from "@automovie/motions";
import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../catalog/stage";

/** Compare the draped ends with a rigid copy on the same turn and stop. */
export function recipe(seed: number): ISceneRecipe {
  const actors = [
    { id: "draped", x: -0.5, z: 0, facing: 0 },
    { id: "rigid", x: 0.5, z: 0, facing: 0 },
  ];
  const posture = (head: number, chest: number, lean: number) => [
    { of: "head", axis: "twist", value: head, rate: 0 },
    { of: "chest", axis: "twist", value: chest, rate: 0 },
    { of: "spine", axis: "abduction", value: lean, rate: 0 },
  ] as const;
  return {
    actors,
    props: actors.map(({ id }) => ({
      model: AutoMovieArchetypeScarf.create({
        ...AutoMovieArchetypeScarf.REFERENCE.singleLoop, id: id + "Scarf",
        ...(id === "draped" ? {
          sheet: {
            fabric: { bending: 0.00002, warp: 4000, weft: 3000 },
            source: "Authored cloth for the paired turn study.",
          },
        } : {}),
      }, seed),
    })),
    statements: actors.flatMap(({ id }) => [
      stand(id),
      AutoMovieMotionContact.hold({
        id: id + "Collar", from: START, lasts: null, stance: FREE,
        a: frame(id, "neck"), b: frame(id + "Scarf", "wear"), lead: 0,
      }),
      AutoMovieMotionPosture.play({
        id: id + "Turn", body: id, from: START, pace: { type: "keyed" },
        keys: [
          { when: 0, values: posture(0, 0, 0) },
          { when: 0.55, values: posture(-14, -10, -5) },
          { when: 0.45, values: posture(24, 15, 6) },
          { when: 2, values: posture(24, 15, 6) },
        ],
      }),
    ]),
    end: mark("drapedTurn/end"),
    events: [
      { id: "drapedTurn/key1", label: "Windup" },
      { id: "drapedTurn/key2", label: "Stop" },
      { id: "drapedTurn/end", label: "End of hold" },
    ],
    checks: ["Compare the loose and rigid scarf ends after the turn.", "Check each collar against the neck and shoulders during the hold."],
  };
}
