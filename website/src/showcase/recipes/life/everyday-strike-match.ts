import { AutoMovieArchetypeTabletopSocialProps } from "@automovie/archetypes";
import { AutoMovieMotionFace, AutoMovieMotionAttention } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, open, pivot } from "./performer";
import { carry, inFront } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const reference = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  const head = frame("stick", "head");
  return {
    actors: [actor],
    props: [
      { model: AutoMovieArchetypeTabletopSocialProps.create({ id: "sleeve", kind: "matchbox", ...reference.matchbox }, seed) },
      { model: AutoMovieArchetypeTabletopSocialProps.create({ id: "stick", kind: "matchStick", ...reference.matchStick }, seed) },
    ],
    statements: [
      stand(body),
      carry("sleeve", "left", "sleeve"),
      carry("stick"),
      AutoMovieMotionFace.strikeMatch({
        id: "strike", from: START, arrives: 1.05, takes: 0.17, burns: 1.46, stance: FREE,
        strikes: {
          a: frame("sleeve", "strikeStrip"), b: head, hold: { ...pivot, x: open, z: open },
          way: {
            pace: { type: "even", ramp: 0.04 }, attitude: { type: "free" },
            points: [{ place: { x: 0, y: 0, z: -0.019 } }, { place: { x: 0, y: 0, z: 0.019 } }],
          },
        },
        holds: [{ end: frame("sleeve"), target: inFront(0.08, 1.21, 0.35), stance: FREE }],
        carries: { end: head, target: inFront(-0.13, 1.4, 0.38), arrives: 0.48, hold: pivot, stance: FREE },
        shakes: null, returns: [],
      }),
      AutoMovieMotionAttention.attend({
        id: "watch", body, from: mark("strike/contact"), toward: head, arrives: 0.24, follows: 0.36,
        lasts: mark("strike/leaves"),
      }),
    ],
    end: mark("strike/end", 0.32),
    events: [
      { id: "strike/contact", label: "Touch the strip" },
      { id: "strike/struck", label: "Finish the stroke" },
      { id: "strike/lit", label: "Raise the match" },
      { id: "strike/leaves", label: "End the hold" },
    ],
    checks: [
      "Look for a short stroke along the matchbox strip.",
      "Check the match head stays clear of the other hand as it rises.",
    ],
    camera: { eye: { x: -0.62, y: 1.57, z: 1.48 }, target: { x: 0, y: 1.29, z: 0.22 } },
  };
}
