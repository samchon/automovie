import { TestValidator } from "@nestia/e2e";

import { invertConstructionRailPhase } from "../../../../../packages/engine/src/geometry/construction/internal/invertConstructionRailPhase";
import { nclose } from "../../internal/predicates";

/**
 * Construction rail phases invert on the clock of one turn.
 *
 * Scenarios:
 *
 * 1. Increasing and decreasing rails invert an interior phase on any turn.
 * 2. One complete turn in either direction returns to the clock origin.
 * 3. Equal distances between adjacent representable clocks choose the lower.
 */
export function test_engine_geometry_construction_rail_phase(): void {
  const turn: number = 4;
  const base: number = 3;

  function forward(clock: number): readonly [number, number, number] {
    return [base + clock, 1, 0];
  }
  function backward(clock: number): readonly [number, number, number] {
    return [base - clock, -1, 0];
  }
  function separated(clock: number): readonly [number, number, number] {
    return [clock < 1 ? clock : clock + 2, 1, 0];
  }

  TestValidator.predicate(
    "phase 1.25 from the origin at each signed turn",
    [0, 1, -2].every(
      (lap: number): boolean =>
        nclose(
          invertConstructionRailPhase(
            forward,
            1,
            turn,
            base + lap * turn + 1.25,
          ),
          1.25,
          1e-12,
        ) &&
        nclose(
          invertConstructionRailPhase(
            backward,
            -1,
            turn,
            base - lap * turn - 1.25,
          ),
          1.25,
          1e-12,
        ),
    ),
  );
  TestValidator.predicate(
    "a wrapped seam starts at clock zero",
    nclose(invertConstructionRailPhase(forward, 1, turn, base + turn), 0, 0) &&
      nclose(
        invertConstructionRailPhase(backward, -1, turn, base - turn),
        0,
        0,
      ),
  );
  TestValidator.predicate(
    "the lower adjacent clock wins equal representable errors",
    nclose(
      invertConstructionRailPhase(separated, 1, turn, 2),
      1 - Number.EPSILON / 2,
      0,
    ),
  );
}
