import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertInspectorReports } from "./assertInspectorReports";

describe("assertInspectorReports", (): void => {
  const read = (): number => 1;

  test("takes any names of the subject's own", (): void => {
    assertInspectorReports("engine");
    assertInspectorReports("engine", [
      { id: "boiler.pressure", read },
      { id: "boiler.water", read },
    ]);
  });

  test("refuses a name twice and a name of the inspector", (): void => {
    assert.throws(
      (): void =>
        assertInspectorReports("engine", [
          { id: "boiler.pressure", read },
          { id: "boiler.pressure", read },
        ]),
      /"boiler\.pressure" twice/,
    );
    assert.throws(
      (): void =>
        assertInspectorReports("engine", [{ id: "automovie.facts", read }]),
      /the inspector's own/,
    );
  });
});
