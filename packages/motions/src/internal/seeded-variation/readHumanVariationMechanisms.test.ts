import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readHumanVariationMechanisms } from "./readHumanVariationMechanisms";

describe("readHumanVariationMechanisms", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const played: IAutoMovieMotionHumanVariation.IDiscipline = {
    name: "played",
    ranges: [],
    mechanisms: {},
  };
  const given: IAutoMovieMotionHumanVariation.IDiscipline = {
    name: "given",
    ranges: [],
    mechanisms: {},
  };

  test("reads the given discipline's mechanisms over the played one's", () => {
    assert.equal(
      readHumanVariationMechanisms({ ...context, discipline: played }, given),
      given.mechanisms,
    );
  });

  test("falls back to the played discipline", () => {
    assert.equal(
      readHumanVariationMechanisms({ ...context, discipline: played }, undefined),
      played.mechanisms,
    );
  });

  test("reads none without a discipline or its mechanisms", () => {
    const { discipline: _discipline, ...bare } = context;
    assert.equal(readHumanVariationMechanisms(bare, undefined), undefined);
    assert.equal(
      readHumanVariationMechanisms(bare, { name: "plain", ranges: [] }),
      undefined,
    );
  });
});
