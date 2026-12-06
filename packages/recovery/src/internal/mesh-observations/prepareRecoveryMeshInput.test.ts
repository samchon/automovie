import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryMeshInput } from "./prepareRecoveryMeshInput";

describe("prepareRecoveryMeshInput", (): void => {
  test("borrows registered triangle buffers and preserves millimetre coordinates", (): void => {
    // The source geometry is already registered in millimetres; applying the
    // supplied registration matrix again would move the triangle.

    type Input = Parameters<typeof prepareRecoveryMeshInput>[0];
    function makeInput(): Input {
      return {
        registration: {
          units: "mm",
          frame: "registered-triangle",
          handedness: "right-handed",
          sourceToRegistered: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4, 5, 6, 1],
          evaluatedPose: "fixed",
          componentPolicy: "all-evaluated",
          uncertainty: ["visibility is caller supplied"],
        },
        verticesMm: [
          [4, 5, 6],
          [7, 5, 6],
          [4, 7, 6],
        ],
        triangles: [[0, 1, 2]],
        policy: {
          axis: [0, 1, 0],
          reference: [1, 0, 0],
          stepMm: 1,
          toleranceMm: 0.01,
          chordToleranceMm: 0.01,
          maxSections: 16,
          maxSpans: 16,
          exactCoordinateAliases: false,
          sourceOrientationSign: 1,
          cornerDegrees: 45,
        },
      };
    }
    const input: Input = makeInput();
    const original: string = JSON.stringify(input);
    const admitted: ReturnType<typeof prepareRecoveryMeshInput> =
      prepareRecoveryMeshInput(input);
    assert.equal(
      admitted.type,
      "complete",
      "registered triangle admitted",
    );
    assert.equal(admitted.success, true);
    assert.equal(
      admitted.value.observation.verticesMm === input.verticesMm &&
        admitted.value.observation.triangles === input.triangles &&
        admitted.value.registration === input.registration,
      true,
      "coordinates and topology are borrowed without a second transform",
    );
    assert.deepStrictEqual(
      JSON.stringify(input),
      original,
      "registration and geometry stay unchanged",
    );
  });
});
