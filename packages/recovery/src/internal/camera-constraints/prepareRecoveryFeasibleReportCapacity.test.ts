import { AutoMovieRecoveryFeasibleCapacityError } from "../../observation/AutoMovieRecoveryFeasibleCapacityError";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryFeasibleReportCapacity } from "./prepareRecoveryFeasibleReportCapacity";

describe("prepareRecoveryFeasibleReportCapacity", (): void => {
  test("reserves report storage inside both scene and fit limits", (): void => {
    // Each retained report and its pending slot reserve 512 entries; the fit
    // keeps its own independent reserve.
    assert.deepEqual(
      prepareRecoveryFeasibleReportCapacity(4096, 2048, 1),
      { sceneEntries: 3072, fitEntries: 1536, reservedEntries: 1024 },
      "the fit's own limit",
    );
    assert.deepEqual(
      prepareRecoveryFeasibleReportCapacity(1600, 4096, 0),
      { sceneEntries: 1088, fitEntries: 1088, reservedEntries: 512 },
      "the scene's remainder",
    );
  });

  test("refuses when everything is reserved and for a zero scene", (): void => {
    let reason: string | null = null;
    try {
      prepareRecoveryFeasibleReportCapacity(2048, 2048, 3);
    } catch (error) {
      if (error instanceof AutoMovieRecoveryFeasibleCapacityError) reason = error.reason;
    }
    assert.equal(reason, "resident", "everything reserved");
    assert.throws(() => prepareRecoveryFeasibleReportCapacity(0, 2048, 0), "a zero scene");
  });
});
