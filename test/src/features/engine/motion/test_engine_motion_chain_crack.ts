import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainCrack,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * Pin cord input admission.
 *
 * Scenarios:
 *
 * 1. Nonpositive length, taper above one and oversize radius refuse.
 * 2. Parallel directions refuse with a zero opening sine.
 */
export function test_engine_motion_chain_crack(): void {
  const props: IAutoMovieEngineMotionChainCrack.IProps = {
    length: 2,
    density: 1,
    taper: 0.5,
    points: 3,
    start: 0,
    handle: { x: 0, y: 0, z: 0 },
    direction: { x: 0, y: 0, z: 1 },
    side: { x: 1, y: 0, z: 0 },
    speed: 1,
    radius: 0.1,
  };
  const crack = AutoMovieEngineMotionChain.crack;
  const length = crack({ ...props, length: 0 });
  const taper = crack({ ...props, taper: 2 });
  const radius = crack({ ...props, radius: 1.5 });
  const parallel = crack({ ...props, side: props.direction });
  TestValidator.predicate(
    "cord length, taper, radius and opening plane use their own axes",
    () =>
      !length.success &&
      length.type === "length" &&
      length.axis === "length" &&
      length.value === 0 &&
      !taper.success &&
      taper.type === "taper" &&
      taper.axis === "taper" &&
      taper.value === 2 &&
      !radius.success &&
      radius.type === "radius" &&
      radius.axis === "radius" &&
      radius.value === 1.5 &&
      radius.feasible?.maximum === 1 &&
      radius.feasible.unit === "m" &&
      !parallel.success &&
      parallel.type === "direction" &&
      parallel.axis === "side" &&
      parallel.value === 0,
  );
}
