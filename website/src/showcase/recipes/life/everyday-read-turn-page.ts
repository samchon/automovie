import { AutoMovieArchetypeBook } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionContact, AutoMovieMotionFingerActs } from "@automovie/motions";
import { type ISceneRecipe, FREE, frame, mark, place } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { chair, desk, sit } from "./furniture";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      chair(seed), desk(seed),
      {
        model: AutoMovieArchetypeBook.create({ id: "book", ...AutoMovieArchetypeBook.REFERENCE }, seed),
        fixed: true,
        start: { ...place(-0.065, 0.74, 0.16, 180), values: [{ of: "hinge", value: 180 }] },
      },
    ],
    statements: [
      sit(0.15),
      AutoMovieMotionContact.hold({
        id: "steady", from: mark("sit/sits"), arrives: 0.74, lasts: null, stance: FREE,
        a: frame(body, "leftPalm"), b: frame("book", "grip"), hold: pivot,
      }),
      AutoMovieMotionAttention.attend({
        id: "scan", from: mark("sit/sits"), body, toward: offset(frame("book"), 0, 0.014, 0.026),
        arrives: 0.39, follows: 0.48, lasts: 0.85,
      }),
      AutoMovieMotionAttention.eyes({
        id: "line", body, from: mark("scan/end"), toward: frame("book", "page-edge"), arrives: 0.48, lasts: 0.42,
      }),
      AutoMovieMotionFingerActs.turnPage({
        id: "turn", from: mark("line/arrival"), stance: FREE, arrives: 0.58, turns: 1.28, returns: null,
        grip: { a: frame(body, "rightIndexPad"), b: frame("book", "page-edge"), hold: pivot },
        hinge: { body: "book", of: "page" }, angle: 180, pace: { type: "eased" },
      }),
    ],
    end: mark("turn/end", 0.6),
    events: [
      { id: "steady/contact", label: "Steady the spine" },
      { id: "line/arrival", label: "End of line" },
      { id: "turn/held", label: "Catch page edge" },
      { id: "turn/turned", label: "Page down" },
    ],
    checks: [
      "Check the separate leaf against the open book.",
      "Follow the fingertip over the spine while the other hand stays put.",
    ],
    camera: { eye: { x: -0.62, y: 1.82, z: 1.29 }, target: { x: 0, y: 0.96, z: -0.04 } },
  };
}
