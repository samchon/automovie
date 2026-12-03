import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Pins the Euler disc’s precession law, support loss and stationary endpoint.
 *
 * Scenarios:
 * 1. A disc follows Moffatt’s tilt and rate exponents at shuffled film seconds.
 * 2. The rim stays on the table and precession stops when the disc goes flat.
 * 3. A disc in inviscid air retains its precession rate indefinitely.
 * 4. An off-plane spin point and an edge-on initial tilt are refused.
 */
export function test_engine_physics_prop_spin_down(): void {
  const props: AutoMovieEnginePhysicalProp.ISpinDown = {
    radius: 0.05,
    thickness: 0.002,
    mass: 0.025,
    viscosity: 1.81e-5,
    tilt: 6,
    point: { x: 2, y: 0.7, z: -1 },
    surface: {
      point: { x: 0, y: 0.7, z: 0 },
      normal: { x: 0, y: 4, z: 0 },
      friction: 0.4,
      resistance: 0,
    },
    start: 7,
  };
  const result: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
    AutoMovieEnginePhysicalProp.spinDown(props);
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEnginePhysicalProp.ISpinDownPlan = result.value;
  const alpha: number = Math.PI / 30;
  const timeScale: number = 0.025 / (1.81e-5 * 0.05);
  const collapse: number = alpha ** 3 * timeScale / (2 * Math.PI);
  const cutoff: number = (0.1 / (9 * 9.80665)) ** 0.6 * (2 * Math.PI / timeScale) ** 0.2;
  TestValidator.predicate(
    "loss of rim support",
    nclose(plan.flat, 7 + collapse - cutoff, 1e-9),
  );
  TestValidator.predicate("flat instant", plan.instants.length === 1 &&
    plan.instants[0]?.label === "flat" && plan.instants[0]?.time === plan.flat);
  const originRate: number = Math.sqrt(4 * 9.80665 / (0.05 * alpha)) / (2 * Math.PI);
  for (const fraction of [0.75, 0, 0.5, 0.75]) {
    const clock: number = 7 + collapse * fraction;
    const angle: number = alpha * (1 - fraction) ** (1 / 3);
    const frame: ReturnType<typeof plan.at> = plan.at(clock);
    const q = frame.transform.rotation;
    TestValidator.predicate(
      "precession in hertz",
      nclose(plan.rate(clock), originRate / (1 - fraction) ** (1 / 6), 1e-9),
    );
    TestValidator.predicate(
      "face tilt",
      nclose(1 - 2 * (q.x ** 2 + q.z ** 2), Math.cos(angle), 1e-9),
    );
    TestValidator.predicate(
      "rim contacts the table",
      nclose(
        frame.transform.position.y,
        0.7 + 0.05 * Math.sin(angle) + 0.001 * Math.cos(angle),
        1e-9,
      ),
    );
  }
  TestValidator.predicate("flat hold", nclose(plan.at(plan.flat + 1).transform.position.y, 0.701, 1e-9) &&
    nclose(plan.at(plan.flat).angularVelocity.y, 0, 1e-9) && plan.rate(plan.flat) === 0);
  const inviscid: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
    AutoMovieEnginePhysicalProp.spinDown({ ...props, viscosity: 0 });
  if (!inviscid.success) throw new Error(inviscid.fix);
  TestValidator.predicate(
    "steady precession without air dissipation",
    inviscid.value.flat === Infinity &&
      inviscid.value.instants.length === 0 &&
      nclose(inviscid.value.rate(7 + 100 * collapse), originRate, 1e-9),
  );
  const point: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
    AutoMovieEnginePhysicalProp.spinDown({
      ...props,
      point: { ...props.point, y: 0.70101 },
    });
  TestValidator.predicate(
    "off-plane point",
    !point.success && point.type === "apart" && point.axis === "point",
  );
  const edge: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
    AutoMovieEnginePhysicalProp.spinDown({ ...props, tilt: 90 });
  TestValidator.predicate(
    "edge-on tilt",
    !edge.success && edge.type === "tilt" && edge.axis === "tilt",
  );
}
