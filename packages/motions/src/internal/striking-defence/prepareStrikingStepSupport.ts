import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IStrikingStepSupport } from "./IStrikingStepSupport";

/** Continue an entry step's supports until their authored landing. */
export function prepareStrikingStepSupport(
  context: IAutoMovieMotionHumanActionContext,
): IStrikingStepSupport | undefined {
  const { body, entry } = context;
  const from: IAutoMovieMotionHumanEntryState["from"] = entry.from;
  if (
    from === undefined ||
    (from.family !== "step" && from.family !== "punch") ||
    from.share >= 1
  )
    return undefined;
  const { left, right } = entry.feet;
  if (left.planted && right.planted) return undefined;
  const bearing: AutoMovieHumanSide | undefined = left.planted
    ? "left"
    : right.planted
      ? "right"
      : undefined;

  // The lower of the heel and ball is the sole's floor contact height.
  const heels: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPoint>>
  > = {
    left: prepareHumanFootPoint(body, "left", "heel")(),
    right: prepareHumanFootPoint(body, "right", "heel")(),
  };
  const balls: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPoint>>
  > = {
    left: prepareHumanFootPoint(body, "left", "ball")(),
    right: prepareHumanFootPoint(body, "right", "ball")(),
  };
  function soleHeight(
    side: AutoMovieHumanSide,
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ): number {
    return Math.min(heels[side](foot).y, balls[side](foot).y);
  }
  const floor: number =
    bearing === undefined ? 0 : soleHeight(bearing, entry.feet[bearing]);
  const landings: IStrikingStepSupport["landings"] = {};
  for (const side of ["left", "right"] as const) {
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    if (foot.planted) continue;
    landings[side] = {
      ankle: {
        ...foot.ankle,
        y: foot.ankle.y + floor - soleHeight(side, foot),
      },
      rotation: foot.rotation,
    };
  }
  const rise: Record<AutoMovieHumanSide, number> = {
    left: left.ankle.y - (landings.left?.ankle.y ?? left.ankle.y),
    right: right.ankle.y - (landings.right?.ankle.y ?? right.ankle.y),
  };
  return {
    bearing,
    landings,
    prepareRise: (
      side: AutoMovieHumanSide,
      touchdown: number,
    ): ((t: number) => number) =>
      prepareEntryStepSettlement(rise[side], touchdown),
  };
}

function prepareEntryStepSettlement(
  rise: number,
  touchdown: number,
): (t: number) => number {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    touchdown <= t ? 0 : rise * (1 - share(t / touchdown));
}
