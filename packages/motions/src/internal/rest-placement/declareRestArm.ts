import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { AKIMBO_TURN } from "./AKIMBO_TURN";

/** One arm's way to its rest place and the bend and shape it is held with. */
export function declareRestArm(
  side: AutoMovieHumanSide,
  place: Exclude<IAutoMovieMotionHumanRest.Place, "side" | "crossed">,
  other: IAutoMovieMotionHumanRest.Place,
): IAutoMovieMotionHumanPartReachArm<"lowered" | "placed" | "end">["props"] {
  switch (place) {
    case "pocket":
      return {
        side,
        shape: "flat",
        elbow: { type: "preset", preset: "tucked" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: {
                type: "site",
                site: side === "left" ? "pocketFrontLeft" : "pocketFrontRight",
              },
            },
            start: "placed",
            end: "end",
          },
        ],
      };
    case "hip":
      return {
        side,
        shape: "flat",
        elbow: { type: "preset", preset: "akimbo" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: {
                type: "proportional",
                of: {
                  type: "site",
                  site: side === "left" ? "hipLeft" : "hipRight",
                },
                // One habit for both hands, and each hand its own trial of it.
                yaw:
                  side === "left"
                    ? { type: "range", range: AKIMBO_TURN, repeat: 0 }
                    : {
                        type: "range",
                        range: {
                          ...AKIMBO_TURN,
                          novice: -AKIMBO_TURN.novice,
                          elite: -AKIMBO_TURN.elite,
                        },
                        repeat: 1,
                      },
              },
              align: "contact",
            },
            start: "placed",
            end: "end",
          },
        ],
      };
    case "claspedFront":
      return {
        side,
        shape: "flat",
        elbow: { type: "preset", preset: "front" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: { type: "place", name: "clasp", side },
              align: "contact",
            },
            start: "placed",
            end: "end",
          },
        ],
      };
    case "claspedBehind":
      return {
        side,
        shape: "flat",
        elbow: { type: "preset", preset: "behind" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "grip" },
              target: { type: "place", name: "hang", side },
            },
            start: "lowered",
          },
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "handBack" },
              // The fingers lie across the back, each hand's toward the other.
              target: {
                type: "proportional",
                of: {
                  type: "site",
                  site: side === "left" ? "lowerBack" : "palmLeft",
                },
                yaw: side === "left" ? -90 : 180,
              },
              align: "contact",
              freedom: {
                type: "slab",
                normal: { x: 0, y: 1, z: 0 },
                of: {
                  type: "site",
                  site: side === "left" ? "lowerBack" : "palmLeft",
                },
              },
            },
            start: "placed",
            end: "end",
          },
        ],
      };
    case "behindHead":
      return {
        side,
        shape: "flat",
        elbow: { type: "preset", preset: "raised" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: { type: "place", name: "behindHead", side },
              align: "contact",
            },
            start: "placed",
            end: "end",
          },
        ],
      };
    case "chinRest":
      return {
        side,
        shape: "fist",
        elbow: { type: "preset", preset: "forward" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "fist" },
              target:
                other === "chinRest"
                  ? { type: "place", name: "chinOnFists", side }
                  : { type: "site", site: "chin" },
              align: "contact",
            },
            start: "placed",
            end: "end",
          },
        ],
      };
    case "elbowSupport":
      return {
        side,
        shape: "relaxed",
        elbow: { type: "preset", preset: "folded" },
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: {
                type: "site",
                site: side === "left" ? "elbowRight" : "elbowLeft",
              },
              align: "contact",
            },
            start: "placed",
            end: "end",
          },
        ],
      };
  }
}
