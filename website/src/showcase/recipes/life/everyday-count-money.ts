import { AutoMovieArchetypeBanknote } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionFingerActs, AutoMovieMotionReach } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { counter } from "./counter";
import { inFront } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const notes = ["first", "second", "third"] as const;
  const finger = frame(body, "rightIndexPad");
  const piece = (id: string, x: number): AutoMovieMotionFingerActs.ICountMoney.IPiece => ({
    grip: { a: finger, b: frame(id, "grip"), hold: pivot },
    place: { a: offset(frame("counter", "top"), x, 0, 0.08), b: frame(id, "rest"), clear: 0.025 },
    arrives: 0.63, releases: 0.16, opens: null, stance: FREE, stays: null,
    returns: { end: finger, target: frame(body, "leftPalm"), hold: pivot, arrives: 0.46, stance: FREE },
  });
  return {
    actors: [actor],
    props: [
      counter(seed),
      ...notes.map((id) => ({ model: AutoMovieArchetypeBanknote.create({ id }) })),
    ],
    statements: [
      stand(body),
      AutoMovieMotionReach.bring({
        id: "fan", from: START, end: frame(body, "leftPalm"), target: inFront(0.13, 1.24, 0.36),
        arrives: 0.7, hold: pivot, stance: FREE, stays: null,
      }),
      ...notes.map((id, index) => AutoMovieMotionContact.hold({
        id: "stack" + index, from: START, a: offset(frame(body, "leftPalm"), index * 0.012, 0.002 * index, 0),
        b: frame(id, "grip"), stance: FREE,
        lasts: index === 0 ? mark("count/begin") : mark("count/way/piece" + index + "/begin"),
      })),
      AutoMovieMotionReach.bring({
        id: "reach", from: mark("fan/arrival"), end: finger, target: frame("first", "grip"),
        arrives: 0.54, hold: pivot, stance: FREE,
      }),
      AutoMovieMotionFingerActs.countMoney({
        id: "count", from: mark("reach/arrival"),
        pieces: [piece("first", -0.08), piece("second", 0.09), piece("third", 0.26)],
      }),
    ],
    end: mark("count/end", 0.32),
    events: [
      { id: "fan/arrival", label: "Fan the notes" },
      { id: "count/counted0", label: "One" },
      { id: "count/counted1", label: "Two" },
      { id: "count/counted2", label: "Three" },
    ],
    checks: [
      "Follow each note from the left hand to the counter.",
      "Check for a separate fingertip release at every count.",
    ],
    camera: { eye: { x: -1.1, y: 1.85, z: 1.31 }, target: { x: 0, y: 1.09, z: 0.3 } },
  };
}
