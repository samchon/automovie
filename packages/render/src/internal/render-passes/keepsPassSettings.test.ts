import type { IAutoMovieInspectionPass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { keepsPassSettings } from "./keepsPassSettings";

const numberParameter = (
  patch: Partial<IAutoMovieInspectionPass.INumber> = {},
): IAutoMovieInspectionPass.INumber => ({
  type: "number",
  id: "limit",
  label: "Limit",
  unit: "m",
  minimum: 0,
  maximum: 10,
  default: 5,
  ...patch,
});

const choiceParameter = (
  patch: Partial<IAutoMovieInspectionPass.IChoice> = {},
): IAutoMovieInspectionPass.IChoice => ({
  type: "choice",
  id: "mode",
  label: "Mode",
  choices: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  default: "a",
  ...patch,
});

const pass = (
  parameters: readonly IAutoMovieInspectionPass.IParameter[],
): Pick<IAutoMovieInspectionPass, "parameters"> => ({ parameters });

describe("keepsPassSettings", (): void => {
  test("accepts same settings, widened ranges, superset choices and extra parameters", (): void => {
    assert.equal(keepsPassSettings(pass([numberParameter()]), pass([numberParameter()])), true);
    assert.equal(
      keepsPassSettings(
        pass([numberParameter({ minimum: -2, maximum: 20 })]),
        pass([numberParameter()]),
      ),
      true,
    );
    assert.equal(
      keepsPassSettings(
        pass([choiceParameter({
          choices: [
            { id: "c", label: "C" },
            { id: "a", label: "A" },
            { id: "b", label: "B" },
          ],
        })]),
        pass([choiceParameter()]),
      ),
      true,
    );
    assert.equal(
      keepsPassSettings(
        pass([numberParameter(), choiceParameter()]),
        pass([numberParameter()]),
      ),
      true,
    );
    assert.equal(
      keepsPassSettings(
        pass([
          numberParameter({ minimum: undefined, maximum: undefined }),
          choiceParameter(),
        ]),
        pass([numberParameter({ minimum: 2, maximum: 8 }), choiceParameter()]),
      ),
      true,
    );
  });

  test("rejects missing, renamed, reordered, retyped or narrowed settings", (): void => {
    assert.equal(keepsPassSettings(pass([]), pass([numberParameter()])), false);
    assert.equal(
      keepsPassSettings(
        pass([numberParameter({ id: "other" })]),
        pass([numberParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([choiceParameter(), numberParameter()]),
        pass([numberParameter(), choiceParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([{ type: "switch", id: "limit", label: "Limit", default: false }]),
        pass([numberParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([numberParameter({ default: 6 })]),
        pass([numberParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([numberParameter({ minimum: 1 })]),
        pass([numberParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([numberParameter({ maximum: 9 })]),
        pass([numberParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([choiceParameter({ choices: [{ id: "a", label: "A" }] })]),
        pass([choiceParameter()]),
      ),
      false,
    );
    assert.equal(
      keepsPassSettings(
        pass([choiceParameter({ default: "b" })]),
        pass([choiceParameter()]),
      ),
      false,
    );
  });
});
