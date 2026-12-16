import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Each meeting yields to a stand, touch or walk after the hand relaxes. */
export function humanHighFiveCuts(): ReturnType<typeof defineHumanCuts> {
  return defineHumanCuts({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "touch", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
    ],
  });
}
