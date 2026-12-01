import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanHandAxis,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandDirectionSource,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFrame } from "./HumanFrame";
import { HumanHandDirectionData } from "./HumanHandDirectionData";

/*
 * The world unit vector of a named direction for a hand of a performer heading
 * `yaw`.
 * Parameter side: The acting hand, which `out` and `in` mirror by.
 * Parameter yaw: The performer's heading, degrees about +Y.
 * Parameter input: The direction, on any rung.
 * Returns: The unit vector, world frame.
 * When a between joins opposite axes or its share lies outside
 * [0, 1], when explicit components are all zero, or when an explicit source
 * is empty.
 */
export function HumanHandDirection(
  side: AutoMovieHumanSide,
  yaw: number,
  input: IAutoMovieMotionHumanHand.Direction,
): IAutoMovieVector3 {
  const direction: IAutoMovieMotionHumanHandDirectionSource = sourceOf(input);
  const named: HumanHandDirectionData.IAxes =
    side === "left"
      ? HumanHandDirectionData.AXES.left
      : HumanHandDirectionData.AXES.right;
  let local: IAutoMovieVector3;
  if (direction.type === "axis") local = named[direction.axis];
  else if (direction.type === "between") {
    if (direction.share < 0 || direction.share > 1)
      throw new Error("A between share lies in [0, 1]");
    const a: IAutoMovieVector3 = named[direction.between[0]];
    const b: IAutoMovieVector3 = named[direction.between[1]];
    if (AutoMovieEngineVector3.dot(a, b) < -0.5)
      throw new Error("A direction between opposite axes is undefined");
    local = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(a, 1 - direction.share),
      AutoMovieEngineVector3.scale(b, direction.share),
    );
  } else {
    if (direction.source.trim() === "")
      throw new Error("An explicit direction states its source");
    local = {
      x: named.out.x * direction.explicit.out,
      y: direction.explicit.up,
      z: direction.explicit.forward,
    };
    if (AutoMovieEngineVector3.length(local) <= 1e-9)
      throw new Error("An explicit direction has a length");
  }
  const unit: IAutoMovieVector3 =
    direction.type === "axis" ? local : AutoMovieEngineVector3.normalize(local);
  return HumanFrame.point({ origin: { x: 0, y: 0, z: 0 }, yaw }, unit);
}

/*
 * A named direction of a hand as a world vector: how `HumanHand.Direction`, an
 * axis of the performer's floor frame, a share of the way between two axes or
 * explicit components, is read for one hand of a performer.
 */
export namespace HumanHandDirection {
  /*
   * Prepare a fixed hand's named axes for changing actual headings.
   * Parameter side: The unchanged acting hand; the ordinary right-side fallback is
   * preserved.
   * Returns: A fresh world vector for each named floor axis and requested
   * yaw in degrees. The local axis stays fixed and each query applies its
   * own heading.
   */
  export function prepare(
    side: AutoMovieHumanSide,
  ): (
    yaw: number,
    direction: AutoMovieMotionHumanHandAxis,
  ) => IAutoMovieVector3 {
    const local: HumanHandDirectionData.IAxes =
      side === "left"
        ? HumanHandDirectionData.AXES.left
        : HumanHandDirectionData.AXES.right;
    return (
      yaw: number,
      direction: AutoMovieMotionHumanHandAxis,
    ): IAutoMovieVector3 =>
      HumanFrame.point({ origin: { x: 0, y: 0, z: 0 }, yaw }, local[direction]);
  }
}

/*
 * The tagged source of a direction. An axis name is the shorthand of the axis
 * form, and the untagged geometries predate the tag; the type gives each saved
 * form the other's fields as `never`, so its own field tells them apart.
 */
function sourceOf(
  direction: IAutoMovieMotionHumanHand.Direction,
): IAutoMovieMotionHumanHandDirectionSource {
  if (typeof direction === "string") return { type: "axis", axis: direction };
  if (direction.type !== undefined) return direction;
  return direction.explicit === undefined
    ? { type: "between", between: direction.between, share: direction.share }
    : {
        type: "explicit",
        explicit: direction.explicit,
        source: direction.source,
      };
}
