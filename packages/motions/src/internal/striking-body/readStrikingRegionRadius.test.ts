import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readStrikingRegionRadius } from "./readStrikingRegionRadius";

describe("readStrikingRegionRadius", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("returns the positive physical radius declared on a body surface region", () => {
    const radius: number = readStrikingRegionRadius(body, "sternum");
    assert.equal(radius, body.surfaces.regions.sternum.radius);
    assert.ok(radius > 0);
  });

  test("throws when a region lacks a declared radius", () => {
    const stripped: IAutoMovieMotionHumanBody = {
      ...body,
      surfaces: {
        ...body.surfaces,
        regions: {
          ...body.surfaces.regions,
          sternum: { ...body.surfaces.regions.sternum, radius: undefined },
        },
      },
    };
    assert.throws(
      () => readStrikingRegionRadius(stripped, "sternum"),
      /no extent/,
    );
  });
});
