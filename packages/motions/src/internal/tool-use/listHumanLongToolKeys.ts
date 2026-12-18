import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanTool,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLongToolKey } from "./IHumanLongToolKey";

/**
 * List the keys of one stroke, the first of which every stroke starts from.
 *
 * The periods and places are provisional until a swing, a dig or a rake is
 * measured.
 */
export function listHumanLongToolKeys({
  stroke,
  side,
  at,
  to,
}: IAutoMovieMotionHumanTool.ITwoHanded): readonly [
  IHumanLongToolKey,
  ...IHumanLongToolKey[],
] {
  const lead: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const leadward: 1 | -1 = lead === "left" ? 1 : -1;
  const work: IAutoMovieMotionFrameTarget = {
    type: "between",
    a: world(at),
    b: { type: "root" },
    share: 0,
    axes: "root",
  };
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "shoulder",
    side: lead,
  };
  const hips: IAutoMovieMotionFrameTarget = { type: "link", link: "hips" };
  switch (stroke) {
    case "chop":
      return [
        {
          name: "raised",
          seconds: 0.56,
          site: "grip",
          target: {
            type: "proportional",
            of: shoulder,
            axes: "heading",
            y: { metres: 0.15 },
            yaw: 150 * leadward,
            pitch: -66,
          },
          slide: 0.6,
        },
        {
          name: "contact",
          seconds: 1.04,
          site: "face",
          target: work,
          free: true,
          slide: 0.1,
        },
      ];
    case "swing":
      return [
        {
          name: "raised",
          seconds: 0.63,
          site: "grip",
          target: {
            type: "proportional",
            of: shoulder,
            axes: "heading",
            y: { metres: 0.15 },
            yaw: 150 * leadward,
            pitch: -66,
          },
          slide: 0.55,
        },
        {
          name: "contact",
          seconds: 1.17,
          site: "face",
          target: work,
          free: true,
          slide: 0.12,
        },
      ];
    case "side":
      return [
        {
          name: "raised",
          seconds: 0.56,
          site: "grip",
          target: {
            type: "proportional",
            of: shoulder,
            axes: "heading",
            y: { metres: -0.1 },
            yaw: 114 * leadward,
            pitch: -9,
          },
          slide: 0.4,
        },
        {
          name: "contact",
          seconds: 1.04,
          site: "face",
          target: work,
          free: true,
          slide: 0.15,
        },
      ];
    case "dig":
      return [
        {
          name: "raised",
          seconds: 0.45,
          site: "face",
          target: { type: "proportional", of: work, y: { metres: 0.08 }, pitch: 62 },
          slide: 0.55,
        },
        {
          name: "contact",
          seconds: 0.3,
          site: "face",
          target: { type: "proportional", of: work, pitch: 62 },
          slide: 0.55,
        },
        {
          name: "drive",
          seconds: 0.45,
          site: "face",
          target: { type: "proportional", of: work, y: { metres: -0.15 }, pitch: 62 },
          slide: 0.55,
        },
        {
          name: "lever",
          seconds: 0.6,
          site: "face",
          target: { type: "proportional", of: work, y: { metres: -0.12 }, pitch: 28 },
          slide: 0.55,
        },
        {
          name: "lift",
          seconds: 0.45,
          site: "face",
          target: {
            type: "proportional",
            of: hips,
            axes: "heading",
            y: { metres: -0.15 },
            z: { metres: 0.55 },
            pitch: 9,
          },
          slide: 0.55,
        },
        {
          name: "throw",
          seconds: 0.75,
          site: "face",
          target: {
            type: "proportional",
            of: hips,
            axes: "heading",
            toward:
              to === undefined
                ? {
                    type: "proportional",
                    of: { type: "root" },
                    axes: "heading",
                    x: { metres: leadward },
                  }
                : world(to),
            y: { metres: 0.05 },
            z: { metres: 0.7 },
            pitch: -6,
          },
          slide: 0.55,
        },
      ];
    case "rake":
      return [
        {
          name: "raised",
          seconds: 0.16,
          site: "face",
          target: {
            type: "proportional",
            of: work,
            y: { metres: 0.1 },
            z: { metres: 0.25 },
            pitch: 32,
          },
          slide: 0.5,
        },
        {
          name: "contact",
          seconds: 0.8,
          site: "face",
          target: { type: "proportional", of: work, z: { metres: 0.25 }, pitch: 32 },
          slide: 0.5,
        },
        {
          name: "pull",
          seconds: 0.24,
          site: "face",
          target: { type: "proportional", of: work, z: { metres: -0.25 }, pitch: 32 },
          slide: 0.5,
        },
        {
          name: "carry",
          seconds: 0.4,
          site: "face",
          target: {
            type: "proportional",
            of: work,
            y: { metres: 0.1 },
            z: { metres: -0.25 },
            pitch: 32,
          },
          slide: 0.5,
        },
      ];
  }
}

/** A world point as a frame. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieCoreQuaternion.identity() },
  };
}
