import { AutoMovieArchetypeChoppingBlock, AutoMovieArchetypeFoodPortion, AutoMovieArchetypeTableKnife } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionReach } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { counter } from "./counter";
import { onTable, take } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const station = offset(frame("counter", "stack"), 0.28, 0, 0.15);
  const radius = AutoMovieArchetypeTableKnife.REFERENCE.gripDiameter / 2;
  const blade = frame("knife", "face");
  const board = frame("board", "top");
  return {
    actors: [actor],
    props: [
      counter(seed),
      {
        model: AutoMovieArchetypeChoppingBlock.create({ id: "board", radius: 0.18, height: 0.035, mass: 2.8 }, seed),
        start: place(0, 0.91, 0.42), fixed: true,
      },
      {
        model: AutoMovieArchetypeFoodPortion.create({
          id: "food", kind: "piece", fixed: { width: 0.17, depth: 0.07, height: 0.025, mass: 0.24 },
        }),
        start: place(0, 0.945, 0.42), fixed: true,
      },
      {
        model: AutoMovieArchetypeTableKnife.create({ id: "knife", ...AutoMovieArchetypeTableKnife.REFERENCE }, seed),
        // The handle runs away from the actor, the blade lies flat.
        start: {
          in: station,
          place: {
            position: { x: 0, y: radius, z: 0 },
            rotation: { x: -0.5, y: -0.5, z: 0.5, w: 0.5 },
          },
        },
      },
    ],
    statements: [
      stand(body),
      onTable("knifeRest", station, offset(frame("knife"), -radius, 0, 0), mark("takeknife/lifts")),
      take("knife"),
      AutoMovieMotionContact.rest({
        id: "brace", from: START, stance: FREE, arrives: 0.82, lasts: null,
        a: offset(frame("food", "top"), 0.055, 0, 0), b: frame(body, "leftPalm"), hold: pivot,
      }),
      AutoMovieMotionReach.bring({
        id: "ready", from: mark("takeknife/lifts"), end: blade, target: offset(board, -0.05, 0.13, 0),
        hold: pivot, stance: FREE, arrives: 0.6,
      }),
      AutoMovieMotionReach.repeat({
        id: "chop", from: mark("ready/arrival"), period: { prefers: 0.63 }, count: 3, touches: [],
        places: [
          { end: blade, target: offset(board, -0.05, 0, 0), hold: pivot, share: 0.43, sets: 1 },
          { end: blade, target: offset(board, -0.05, 0.13, 0), hold: pivot, share: 1, sets: null },
        ],
      }),
    ],
    end: mark("chop/end", 0.32),
    events: [
      { id: "brace/contact", label: "Secure the ingredient" },
      { id: "ready/arrival", label: "Raise the blade" },
      { id: "chop/end", label: "Three strokes" },
    ],
    checks: [
      "Inspect the separation between the blade and the supporting hand.",
      "Check the lower point of each stroke against the board.",
    ],
    camera: { eye: { x: -0.78, y: 1.76, z: 1.37 }, target: { x: 0, y: 1.09, z: 0.37 } },
  };
}
