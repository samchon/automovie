import { TestValidator } from "@nestia/e2e";

import { ConstructionSplitCompose as C } from "../../internal/construction/ConstructionSplitCompose";

/**
 * A top-end arch leaves both forks on the straight cut's ends and rises into
 * the host between them. The band uses the actual curved boundary.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the top-end station direction and both fork invariants.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the split realization and reads its actual band between emitted columns.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's host stations increase down the world z axis. Removing 2 mm along that axis moves the arc up by 2 mm at its centre and by 0 mm at either fork.
 * @evidence contracts/development/testing.md#distinguishing-cases Compares a cut arch with the existing open station ring at both forks and the outer arc midpoint.
 * @evidence contracts/development/testing.md#execution-ownership Uses the local analytic fixture without tessellating or reading assets.
 */
export function test_engine_geometry_split_host_arch(): void {
  const start = -Math.PI / 2;
  const plain = {
    ...C.split({ lean: 0, compose: null, host: C.roomy(), two: true }),
    seam: { startPhaseRad: start, endPhaseRad: Math.PI / 2 },
  };
  const flat = C.realize(plain);
  const arched = C.realize({
    ...plain,
    hostCut: { originPhase: start, riseMetres: 0.002 },
  });
  TestValidator.equals("flat diagnostics", flat.diagnostics, []);
  TestValidator.equals("arch diagnostics", arched.diagnostics, []);
  const before = flat.surfaces.find(({ name }) => name === "band.f.0")!;
  const after = arched.surfaces.find(({ name }) => name === "band.f.0")!;
  for (const phase of [0, Math.PI]) {
    const stock = before.jet(0, phase).p;
    const lifted = after.jet(0, phase).p;
    TestValidator.predicate(
      "held fork",
      Math.hypot(...stock.map((value, k) => value - lifted[k]!)) < 1e-8,
    );
  }
  for (const phase of [Math.PI / 5, Math.PI / 2]) {
    const rise = after.jet(0, phase).p[2] - before.jet(0, phase).p[2];
    TestValidator.predicate(
      "actual host arch rise",
      Math.abs(rise - 2 * Math.sin(phase) ** 4) < 1e-8,
    );
  }
}
