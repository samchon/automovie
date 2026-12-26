import { AutoMovieArchetypeLandingMat } from "@automovie/archetypes";
import { AutoMovieMotionFloor, AutoMovieMotionReaction } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const fall = mark("stumble/stands");
  const up = mark("fall/supine", 0.65);
  const ground = { type: "offset", from: frame("pad", "top"), by: place(0, 0, 0.32).place } as const;
  return {
    actors: [{ id: "performer", x: 0, y: 0.16, z: 0.5, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeLandingMat.create({ id: "pad", length: 3.8, width: 2, height: 0.16, mass: 20 }, seed),
      start: place(0, 0, -0.1), fixed: true,
    }],
    statements: [
      AutoMovieMotionReaction.stagger({
        id: "stumble", from: START, until: fall, body: "performer", way: { x: 0, z: -1 },
        steps: [{ side: "left", goes: 0.3 }, { side: "right", goes: 0.3 }],
        notices: 0.3, tips: 0.22, swings: 0.14, settles: 0.23, tipShare: 0.4, lift: 0.04,
      }),
      AutoMovieMotionReaction.fall({
        id: "fall", from: fall, until: up, body: "performer", ground, notices: 0.09,
        onto: "back", seated: 0.58, rolls: 0.34, supine: 0.37, rollLean: -45,
      }),
      AutoMovieMotionFloor.up({ id: "recover", from: up, body: "performer", ground, stood: fall, off: "back" }),
    ],
    end: mark("recover/stands", 0.47),
    events: [
      { id: "stumble/tipped", label: "Lose balance" },
      { id: "fall/seated", label: "Seat meets the pad" },
      { id: "fall/supine", label: "Back settles" },
      { id: "recover/props", label: "Push through the hands" },
      { id: "recover/stands", label: "Stand again" },
    ],
    checks: ["Check the head and back approach the pad in sequence.", "Inspect hand and heel support on the way up."],
    camera: { eye: { x: 3.75, y: 1.3, z: 0.79 }, target: { x: 0, y: 0.93, z: -0.14 } },
  };
}
