import type {
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanPartKeepClear,
} from "@automovie/interface";

/**
 * Keep both soles wholly past a line across the course, or short of it.
 *
 * World Triathlon Competition Rules 7.1(h, j) require a complete ground contact
 * of one foot past the mount line and short of the dismount line. Both soles
 * keep to that side here.
 * https://www.triathlonmanitoba.ca/wp-content/uploads/World-Triathlon_Competition-Rules_20260429.pdf
 */
export function declareLineSide<Instant extends string>(
  line: IAutoMovieMotionHumanBikeTransfer.ILine,
  side: "past" | "short",
  start: Instant,
  end: Instant,
): IAutoMovieMotionHumanPartKeepClear<Instant> {
  return {
    type: "keepClear",
    props: {
      regions: ["soleLeft", "soleRight", "heelLeft", "heelRight"],
      obstacle: {
        type: "surface",
        frame: {
          type: "proportional",
          of: {
            type: "world",
            transform: {
              position: { x: line.x, y: 0, z: line.z },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          axes: "world",
          yaw: line.heading,
          pitch: side === "past" ? 90 : -90,
        },
      },
      gap: 0,
      start,
      end,
    },
  };
}
