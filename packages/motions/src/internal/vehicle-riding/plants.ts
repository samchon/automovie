import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartFootPlant,
} from "@automovie/interface";

/** Fit both feet to their own live material sites for the full action. */
export function plants(
  feet: IAutoMovieMotionHumanBase.IFeet,
  point: "sole" | "ball",
): readonly IAutoMovieMotionHumanPartFootPlant<"start" | "end">[] {
  return [
    {
      type: "footPlant",
      props: {
        side: "left",
        target: feet.left,
        point,
        start: "start",
        end: "end",
        track: "live",
        fall: 0,
      },
    },
    {
      type: "footPlant",
      props: {
        side: "right",
        target: feet.right,
        point,
        start: "start",
        end: "end",
        track: "live",
        fall: 0,
      },
    },
  ];
}
