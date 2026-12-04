import { test_engine_motion_flight_loop_load as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_flight_loop_load.test";

/** Both ends are vertical and within the limit. The bottom requires two weights. */
export function test_engine_motion_flight_loop_load(): void {
  verify();
}
