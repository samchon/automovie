import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { aperture } from "./aperture";

describe("human-trace-path-layout/aperture", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const pot: IAutoMovieMotionHumanProp = {
    subject: "pot",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "rim",
        kind: "aperture",
        frame: { translation: { x: 0, y: 0.2, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
        aperture: 0.14,
      },
      {
        id: "handle",
        kind: "handle",
        frame: { translation: { x: 0.15, y: 0.1, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
      },
    ],
  };
  const context = motionActionContext(body, {}, { props: [pot] });

  test("returns the site's declared aperture in metres", () => {
    assert.equal(aperture(context, { type: "site", entity: "pot", site: "rim" }), 0.14);
  });

  test("refuses a site without an aperture or without an entity on path.radius.site", () => {
    for (const site of [
      { type: "site" as const, entity: "pot", site: "handle" },
      { type: "site" as const, site: "rim" },
    ]) {
      assert.throws(
        () => aperture(context, site),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "affordance" &&
          error.axis === "path.radius.site",
      );
    }
  });
});
