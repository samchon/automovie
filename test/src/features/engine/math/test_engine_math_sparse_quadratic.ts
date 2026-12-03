import { AutoMovieEngineSparseQuadratic } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * Clarabel's basic_qp.rs feasible problem and numeric updates on its graph.
 *
 * Scenarios:
 * 1. The active sum and upper bound give (0.3, 0.7) and cost 1.88.
 * 2. Change P, A and the bounds. The equality fixes x+y=1 and the
 *    unconstrained minimum on that line is x=y=0.5 with cost 1.5.
 * 3. Restore the first problem after an infeasible solve.
 */
export function test_engine_math_sparse_quadratic(): void {
  const hessian = {
    rows: 2,
    columns: 2,
    start: [0, 1, 3],
    index: [0, 0, 1],
    value: [4, 1, 2],
  };
  const constraints = {
    rows: 3,
    columns: 2,
    start: [0, 2, 4],
    index: [0, 1, 0, 2],
    value: [1, 1, 1, 1],
  };
  const original = {
    hessian,
    constraints,
    linear: [1, 1],
    lower: [1, 0, 0],
    upper: [1, 0.7, 0.7],
  };
  const prepared = AutoMovieEngineSparseQuadratic.prepare(original);
  function check(
    problem: AutoMovieEngineSparseQuadratic.IProblem,
    x: number,
    y: number,
    cost: number,
  ): void {
    const solved = prepared.solve(problem);
    if (!solved.success) throw new Error(solved.type);
    TestValidator.predicate(
      "primal and objective",
      () =>
        Math.max(
          Math.abs(solved.x[0]! - x),
          Math.abs(solved.x[1]! - y),
          Math.abs(solved.cost - cost),
        ) < 1e-7,
    );
  }
  check(original, 0.3, 0.7, 1.88);
  check(
    {
      ...original,
      hessian: { ...hessian, value: [2, 0, 2] },
      constraints: { ...constraints, value: [2, 1, 2, 1] },
      lower: [2, -Infinity, -Infinity],
      upper: [2, Infinity, Infinity],
    },
    0.5,
    0.5,
    1.5,
  );
  const impossible = prepared.solve({ ...original, upper: [1, 0.2, 0.2] });
  TestValidator.predicate(
    "infeasible intersection",
    () => !impossible.success && impossible.type === "infeasible",
  );
  // Along (-t,t), the rank-one quadratic vanishes and q'x = -2t.
  const ray = prepared.solve({
    ...original,
    hessian: { ...hessian, value: [1, 1, 1] },
    linear: [1, -1],
    lower: [-Infinity, -Infinity, -Infinity],
    upper: [1, 1, Infinity],
  });
  TestValidator.predicate(
    "unbounded recession direction",
    () => !ray.success && ray.type === "unbounded",
  );
  check(original, 0.3, 0.7, 1.88);
}
