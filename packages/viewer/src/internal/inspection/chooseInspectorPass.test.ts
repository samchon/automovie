import type { IAutoMovieRenderPass } from "@automovie/render";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { chooseInspectorPass } from "./chooseInspectorPass";
import { readInspectorAddress } from "./readInspectorAddress";

describe("chooseInspectorPass", (): void => {
  const speed: IAutoMovieRenderPass = {
    ...{ id: "speed", label: "Speed", description: "Speed of each part." },
    parameters: [
      { type: "number", id: "limit", label: "White at", unit: "m/s", minimum: 0, default: 10 },
    ],
    apply: (): never => {
      throw new Error("Nothing is drawn.");
    },
  };

  test("takes the first pass the subject has with settings it can read", (): void => {
    for (const [address, chosen] of [
      ["passes=normal,clay", "normal"],
      ["passes=heat,clay", "clay"],
      ["passes=speed,clay&speed=5", "speed"],
      ["passes=speed,clay&speed=-1", "clay"],
      ["shade=heat", "heat"],
    ] as const)
      assert.equal(
        chooseInspectorPass(
          { passes: [speed] },
          readInspectorAddress(address),
        ),
        chosen,
        address,
      );
  });
});
