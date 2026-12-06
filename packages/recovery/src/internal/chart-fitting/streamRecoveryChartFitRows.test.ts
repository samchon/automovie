import type { IAutoMovieRecoveryChartFitRows } from "@automovie/interface";
import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { streamRecoveryChartFitRows } from "./streamRecoveryChartFitRows";

test("emits position before physical derivatives and preserves the valid prefix before refusal", (): void => {
  type Row = IAutoMovieRecoveryChartFitRows.ISample;
  const corner: Row = { u: 0, v: 0, pointMm: [1, 2, 3] };
  const tangent: NonNullable<Row["physicalJet"]> = {
    directions: [
      { du: 1, dv: 0, targetMm: [1, 0, 0] },
      { du: 0, dv: 1, targetMm: [0, 1, 0] },
    ],
  };
  const rows = [...streamRecoveryChartFitRows({ ...corner, physicalJet: tangent })];
  assert.deepStrictEqual(
    rows.map((row) => [row.kind, row.coefficients.slice(0, 5), row.mass]),
    [
      ["position", [1, 0, 0, 0, 0], 1],
      ["physical-gradient", [-3, 3, 0, 0, 0], 0],
      ["physical-gradient", [-3, 0, 0, 0, 3], 0],
    ],
    "corner stencil emits one position then two signed derivatives",
  );
  const badDerivatives: [
    string,
    NonNullable<Row["physicalJet"]>["directions"][number],
    string,
  ][] = [["zero operator", { ...tangent.directions[1], dv: 0 }, "Nonzero"]];
  for (const [name, bad, reason] of badDerivatives) {
    const pending = streamRecoveryChartFitRows({
      ...corner,
      physicalJet: { directions: [tangent.directions[0], bad] },
    });
    assert.deepStrictEqual(
      [pending.next().value, pending.next().value],
      rows.slice(0, 2),
      name + " retains the validated prefix",
    );
    assert.equal(
      throwsError(() => pending.next(), reason),
      true,
      name + " refuses the invalid row",
    );
  }
});
