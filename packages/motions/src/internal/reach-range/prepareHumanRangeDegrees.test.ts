import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../../tooling/test-runner/src/support/throwsError";
import { prepareHumanRangeDegrees } from "./prepareHumanRangeDegrees";

test(
  "resolves named and explicit ranges in their axis and refuses invalid requests",
  () => {
    const ROUNDING: number = 1e-12;

    const neck: { min: number; max: number } =
      AutoMovieEngineDefaultHumanoidRom.neck!.flexion!;
    assert.ok(
      nclose(
        prepareHumanRangeDegrees("neck", "flexion")("light"),
        0.25 * neck.max,
        ROUNDING,
      ) &&
      nclose(
        prepareHumanRangeDegrees("neck", "extension")("half"),
        0.5 * neck.min,
        ROUNDING,
      ) &&
      prepareHumanRangeDegrees("neck", "extension")({
        degrees: 10,
        source: "a cue",
      }) === -10,
      "degrees from the joint's own range",
    );

    assert.ok(
      throwsError((): unknown =>
        prepareHumanRangeDegrees("neck", "flexion")({
          degrees: 500,
          source: "a cue",
        }),
      ) &&
      throwsError(
        (): unknown =>
          prepareHumanRangeDegrees("neck", "flexion")({
            degrees: 5,
            source: " ",
          }),
        "state their source",
      ) &&
      throwsError(
        (): unknown =>
          prepareHumanRangeDegrees("leftLowerLeg", "abduction")("light"),
        "has no range",
      ),
      "explicit degrees past the limit or unsourced, and a missing range, are refused",
    );

    assert.equal(prepareHumanRangeDegrees("neck", "extension")({
      type: "explicit",
      degrees: 10,
      source: "score",
    }), -10);
  },
);
