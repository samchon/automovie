import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/** Both ends are vertical and within the limit. The bottom requires two weights. */
export function test_engine_motion_flight_loop_load(): void {
  const props: AutoMovieEngineMotionFlight.IProps = {
    start: {
      position: { x: 0, y: 20, z: 0 },
      heading: 0,
      climb: -90,
      speed: 9.80665,
      time: 0,
    },
    acceleration: 1,
    deceleration: 1,
    legs: [{ type: "loop", radius: 9.80665, angle: 180, speed: 9.80665 }],
  };
  const limited = AutoMovieEngineMotionFlight.prepare({ ...props, load: 1.5 });
  TestValidator.equals(
    "interior peak",
    limited.success ? undefined : limited.type,
    "load",
  );
  TestValidator.predicate(
    "admit the same loop above its peak",
    AutoMovieEngineMotionFlight.prepare({ ...props, load: 2.01 }).success,
  );
}
