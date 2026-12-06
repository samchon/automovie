import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHeldRacket } from "./readHeldRacket";

describe("readHeldRacket", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const faceTurn = AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, Math.PI / 2);

  function affordance(
    id: string,
    y: number,
    rotation = identity,
  ): IAutoMovieAffordance {
    return {
      id,
      kind: "point",
      frame: {
        translation: { x: 0, y, z: 0 },
        rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
    };
  }

  test("reads shaft length from grip to face and overrides axis and edge from sweetSpot and face directions", async () => {
    const body = await humanFixtureBody("m-average");
    const racket: IAutoMovieMotionHumanProp = {
      subject: "racket",
      frame: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
      points: {},
      affordances: [
        affordance("grip", 0, identity),
        affordance("face", 0.52, faceTurn),
        affordance("sweetSpot", 0.52, identity),
      ],
    };
    const context = motionActionContext(
      body,
      {},
      {
        props: [racket],
        holds: { right: "racket" },
        carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
      },
    );

    const tool = readHeldRacket(context, "right", "racket");
    assert.equal(tool.prop, "racket");
    assert.equal(tool.side, "right");
    assert.ok(nclose(tool.length, 0.52, 1e-12));
    assert.ok(nclose(AutoMovieEngineVector3.length(tool.axis), 1, 1e-12));
    assert.ok(nclose(AutoMovieEngineVector3.length(tool.edge), 1, 1e-12));
    assert.ok(nclose(AutoMovieEngineVector3.dot(tool.axis, tool.edge), 0, 1e-12));
    assert.ok(vclose(tool.axis, { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(vclose(tool.edge, { x: 0, y: 0, z: 1 }, 1e-12));
  });

  test("refuses when the named hand does not hold the racket at entry", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    assert.throws(
      () => readHeldRacket(context, "right", "racket"),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "prop",
    );
  });
});
