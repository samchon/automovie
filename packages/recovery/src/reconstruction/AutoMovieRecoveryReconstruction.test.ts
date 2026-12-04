import { recoveryPrismOracle as prism } from "../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryReconstruction } from "../index";

describe("AutoMovieRecoveryReconstruction.reconstructModel", () => {
  test("reconstructs the complete open-ended prism from saved sections", () => {
    const input: prism.Input = prism.makeInput(false);
    const result = reconstructWithoutChanging(input);
    assert.equal(result.type, "complete");
    prism.measure(result);
  });

  test("retains valid geometry and reports the unsupported disjoint domain", () => {
    const input: prism.Input = prism.makeInput(true);
    const result = reconstructWithoutChanging(input);
    assert.ok(result.success && result.type === "partial");
    prism.measure(result);
    assert.ok(
      result.value.unresolved.some(
        (record) =>
          Math.abs(record.beforeMm) <= 1e-12 &&
          Math.abs(record.afterMm - 2) <= 1e-12 &&
          record.reason === "General domain intentionally unsupported",
      ),
    );
  });

  test("keeps successful geometry partial when the supplied sections are a prefix", () => {
    const input: prism.Input = {
      ...prism.makeInput(false),
      coverage: {
        complete: false,
        plannedSections: 3,
        retainedSections: 2,
        sourceRangeMm: [0, 4],
        observedStationRangeMm: [0, 2],
        unobservedStationRangeMm: [2, 4],
        missingSourceRangeMm: [2, 4],
      },
    };
    const result = reconstructWithoutChanging(input);
    assert.equal(result.type, "partial");
    prism.measure(result);
  });
});

function reconstructWithoutChanging(
  input: prism.Input,
): ReturnType<typeof AutoMovieRecoveryReconstruction.reconstructModel> {
  const before: string = JSON.stringify(input);
  const result = AutoMovieRecoveryReconstruction.reconstructModel(input);
  assert.equal(JSON.stringify(input), before, "saved coefficients are unchanged");
  return result;
}
