import type { IAutoMovieInspectionPass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DEPTH_PASS } from "./DEPTH_PASS";
import { appliesPassParameter } from "./appliesPassParameter";
import { readPassSettings } from "./readPassSettings";
import { writePassSettings } from "./writePassSettings";

describe("readPassSettings", (): void => {
  const heat: Pick<IAutoMovieInspectionPass, "id" | "parameters"> = {
    id: "heat",
    parameters: [
      { type: "number", id: "limit", label: "limit", unit: "K", minimum: 0, maximum: 5000, default: 300 },
      {
        type: "choice",
        id: "ramp",
        label: "ramp",
        choices: [
          { id: "grey", label: "grey" },
          { id: "red, blue", label: "red to blue" },
        ],
        default: "grey",
      },
      { type: "switch", id: "lines", label: "lines", default: true },
    ],
  };

  test("gives every setting its default without a text", (): void => {
    assert.deepEqual(readPassSettings(heat), { limit: 300, ramp: "grey", lines: true });
    assert.equal(writePassSettings(heat, {}), null);
  });

  test("reads back what is written, leaving out the defaults at the end", (): void => {
    const cases: [IAutoMovieInspectionPass.IValues, string][] = [
      [{ limit: 12.5, ramp: "grey", lines: true }, "12.5"],
      [{ limit: 300, ramp: "red, blue", lines: true }, "300:red%2C%20blue"],
      [{ limit: 300, ramp: "grey", lines: false }, "300:grey,0"],
    ];
    for (const [values, text] of cases) {
      assert.equal(writePassSettings(heat, values), text);
      assert.deepEqual(readPassSettings(heat, text), values);
    }
  });

  test("refuses what a setting does not take, naming it", (): void => {
    const cases: [string, RegExp][] = [
      ["-1", /^Error: Inspection heat limit "-1" is not a number in K of at least 0 of at most 5000$/u],
      ["hot", /heat limit "hot" is not a number/u],
      ["1:green", /heat ramp "green" is not one of grey, red, blue/u],
      ["1:grey,maybe", /heat lines "maybe" is not on or off/u],
      ["1:grey,1,2", /gives 4 settings, and the pass takes 3/u],
    ];
    for (const [text, message] of cases)
      assert.throws((): unknown => readPassSettings(heat, text), message);
    assert.throws((): unknown => writePassSettings(heat, { cold: 1 }), /heat has no setting "cold"/u);
  });

  test("keeps the depth texts of earlier addresses", (): void => {
    assert.deepEqual(readPassSettings(DEPTH_PASS, "inverse:0.5,20"), { range: "inverse", near: 0.5, far: 20 });
    assert.equal(readPassSettings(DEPTH_PASS).range, "relative");
    const relative: IAutoMovieInspectionPass.IValues = readPassSettings(DEPTH_PASS, "relative");
    assert.equal(relative.range, "relative");
    assert.deepEqual(
      DEPTH_PASS.parameters.map((parameter: IAutoMovieInspectionPass.IParameter): boolean =>
        appliesPassParameter(parameter, relative),
      ),
      [true, false, false],
    );
  });
});
