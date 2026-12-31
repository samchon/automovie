import { AutoMovieMotionAnimal } from "../../../templates/locomotion/walking/AutoMovieMotionAnimal";
import { LEVEL } from "../../statement/LEVEL";
import { ORIGIN } from "../../statement/ORIGIN";
import { onPart } from "../../statement/onPart";
import { STAGE_START } from "./STAGE_START";
import { placeBox } from "./placeBox";
import { placeWalker } from "./placeWalker";
import type { playActs } from "./playActs";

/** A platform moving at 40 mm/s with a rider standing for the whole trip, the first half or none of it. */
export function platformRide(mode: "alone" | "through" | "cut"): Parameters<typeof playActs>[0] {
  const cut = { ...STAGE_START, offset: 0.5 };
  const end = { ...STAGE_START, offset: 1 };
  const platform = placeBox({
    id: "ground", half: { x: 1, y: 0.1, z: 1 }, mass: 25, at: { x: 0, y: -0.1, z: 0 },
    velocity: { x: 0, y: 0, z: 0.04 },
  });
  const feet = ["foot0", "foot1"];
  return {
    seconds: 1, gravity: 0,
    bodies: mode === "alone" ? [platform] : [platform, placeWalker({ id: "carrier", legs: 2, height: 0.52, speed: 0.04 })],
    statements: [
      {
        type: "path", id: "platform", during: { type: "interval", from: STAGE_START, to: end }, pace: { type: "keyed" },
        course: {
          type: "points", frame: onPart("ground", "top"), in: { type: "world" },
          points: [
            { at: STAGE_START, place: ORIGIN },
            { at: cut, place: { ...ORIGIN, z: 0.02 } },
            { at: end, place: { ...ORIGIN, z: 0.04 } },
          ],
          attitude: { type: "keyed", keys: [{ at: STAGE_START, rotation: LEVEL }] },
        },
      },
      ...(mode === "alone" ? [] : [AutoMovieMotionAnimal.does({
        id: "ride", from: STAGE_START, ...(mode === "cut" ? { until: cut } : {}), body: "carrier", trunk: onPart("carrier"),
        ground: onPart("ground", "top"), size: 0.52, feet,
        what: { others: [{ from: "begin", to: null }], beats: [{ name: "done", arrives: 1, trunk: { z: 0.04 / 0.52 } }] },
      })]),
    ],
  };
}
