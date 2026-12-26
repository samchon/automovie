import { AutoMovieMotionPassage } from "@automovie/motions";

import { FLOOR, FREE, START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  const lead = frame("dancer", "leftToePads");
  const foot = frame("dancer", "rightSole");
  const fixed = { type: "held", value: 0 } as const;
  const turn = { type: "open" } as const;
  const held = { x: fixed, y: fixed, z: fixed, turnX: turn, turnY: turn, turnZ: turn };
  const passe = [
    { coordinate: { body: "dancer", of: "rightUpperLeg", axis: "flexion" }, value: 69 },
    { coordinate: { body: "dancer", of: "rightLowerLeg", axis: "flexion" }, value: 107 },
  ];
  const body = frame("dancer");
  const stance = { type: "offset", from: FLOOR, by: place(-0.1, 0, 0.04).place } as const;
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionPassage.course({
        id: "turn", from: START,
        beats: [
          { ...FREE, name: "prepare", arrives: 0.58, turns: null, sets: "begin" },
          { ...FREE, name: "lift", arrives: 0.49, turns: null, sets: "prepare", bends: passe },
          { ...FREE, name: "spin", arrives: 1.07, sets: "lift", bends: passe,
            turns: { from: "lift", frame: body, in: FLOOR, axis: { x: 0, y: 1, z: 0 }, count: 1 } },
          { ...FREE, name: "finish", arrives: 0.58, turns: null, sets: "spin" },
        ],
        contacts: [
          { a: { type: "offset", from: FLOOR, by: place(0.1, 0, 0.13).place },
            b: lead, from: "begin", to: null, sets: null, hold: held },
          { a: stance, b: foot, from: "begin", to: "prepare", sets: null },
          { a: stance, b: foot, from: "finish", to: null, sets: "spin" },
        ],
        balanced: [{ bodies: ["dancer"], from: "lift", to: "spin" }, { bodies: ["dancer"], from: "finish", to: null }],
      }),
    ],
    end: mark("turn/finish", 0.4),
    events: [
      { id: "turn/prepare", label: "Prepare to rise" },
      { id: "turn/lift", label: "Lift to passé" },
      { id: "turn/spin", label: "Complete one turn" },
      { id: "turn/finish", label: "Close the feet" },
    ],
    checks: ["Track the pivot toe throughout the turn.", "Watch the lifted knee and the recovery of balance."],
  };
}
