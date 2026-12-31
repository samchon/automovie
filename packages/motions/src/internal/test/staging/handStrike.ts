import type { IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { at } from "../../statement/at";
import { facing } from "../../statement/facing";
import { onPart } from "../../statement/onPart";
import { settled } from "../../statement/settled";
import { shifted } from "../../statement/shifted";
import { sum } from "../../statement/sum";
import { STAGE_START } from "./STAGE_START";

/** A palm strike from two planted soles, with an optional step onto the front foot. */
export function handStrike(
  front: IAutoMovieVector3,
  rear: IAutoMovieVector3,
  ahead: number,
  target: IAutoMovieFrameReference,
): IAutoMovieStagingGroup {
  const lift = at("start", 0.3);
  const plant = at("blow/turn");
  const sole = facing(onPart("person", "leftSole"));
  const floor = onPart("ground", "top");
  const spread = { distance: 0.001, angle: 0.5 };
  const height = 0.025;
  const middle = { type: "between", from: lift, to: plant, share: 0.5 } as const;
  // The ground bears a whole sole. A bare place in the world has no border and bears a point of it.
  const stands = (end: string, x: number, z: IAutoMovieStagingNumber) =>
    ({ type: "on", end: onPart("person", end), on: shifted(floor, { x, z }) }) as const;
  return AutoMovieMotionStrike.strike({
    id: "blow", from: STAGE_START, end: onPart("person", "rightPalm"), target, speed: null,
    windup: { type: "joints", joints: [
      { coordinate: { body: "person", of: "rightUpperArm", axis: "x" }, begins: 0.3, turn: -20, at: 65, share: 0.7 },
      { coordinate: { body: "person", of: "rightLowerArm", axis: "flexion" }, begins: 0.2, turn: 110, at: 40, share: 0.7 },
    ] },
    between: { a: { bodies: ["person"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.4, balanced: [], root: null, named: [],
    // A point goal alone leaves the sole free to sink on the way to the bearing.
    free: ahead === 0 ? [] : [
      {
        ...settled("swing", middle, {
          frame: sole, in: floor,
          place: { x: front.x, y: height, z: sum(front.z, { value: ahead, factor: 0.5 }) },
          facing: 0, leans: 0, tips: 0, spread,
        }, lift),
        required: true,
      },
      {
        type: "goal", id: "clear", when: { type: "interval", from: lift, to: plant }, required: true,
        aim: {
          type: "frame", frame: sole, in: floor, tolerance: spread,
          hold: {
            x: { type: "held", value: front.x }, z: { type: "open" },
            y: { type: "bounded", least: { keys: [
              { at: lift, value: 0, rate: 0 }, { at: middle, value: height, rate: 0 }, { at: plant, value: 0, rate: 0 },
            ] } },
            turnX: { type: "held", value: 0 }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 },
          },
        },
      },
    ],
    bearings: [
      // The foot that steps pushes off first.
      ...(ahead === 0
        ? [{ ...stands("leftSole", front.x, front.z), since: STAGE_START, until: null }]
        : [
            { ...stands("leftSole", front.x, front.z), since: STAGE_START, until: lift },
            { ...stands("leftSole", front.x, sum(front.z, ahead)), since: plant, until: null },
          ]),
      { ...stands("rightSole", rear.x, rear.z), since: STAGE_START, until: null },
    ],
  });
}
