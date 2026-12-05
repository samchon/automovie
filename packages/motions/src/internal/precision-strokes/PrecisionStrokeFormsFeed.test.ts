import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { PrecisionStrokeFormsAddress } from "./PrecisionStrokeFormsAddress";
import { PrecisionStrokeFormsFeed } from "./PrecisionStrokeFormsFeed";
import { humanPrecisionSportVolleyballSpike } from "./humanPrecisionSportVolleyballSpike";

/** How far the feed's stance may lie from the one asked, metres. */
const CONTACT: number = 1e-3;

describe("PrecisionStrokeFormsFeed", () => {
  let body: IAutoMovieMotionHumanBody;
  // The feed of the spike from the stance toward the shot, 2 m high.
  let ball: IAutoMovieVector3;
  before(async () => {
    body = await humanFixtureBody("m-average");
    ball = PrecisionStrokeFormsFeed({ ...spike(), at: stance, height: 2, toward });
  });

  /** A bare-hand spike facing +Z, its row registered by importing it. */
  const spike = () =>
    ({ body, row: humanPrecisionSportVolleyballSpike.name, side: "right", yaw: 0, radius: 0.105 }) as const;
  const stance: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
  const toward: IAutoMovieVector3 = { x: 1, y: 0, z: 12 };

  test("places the ball at the asked height where the address of it is the stance", () => {
    assert.equal(ball.y, 2);
    const addressed: IAutoMovieVector3 = PrecisionStrokeFormsAddress({ ...spike(), ball, toward });
    assert.ok(Math.hypot(addressed.x - stance.x, addressed.z - stance.z) <= CONTACT);
  });

  test("moves the ball with a horizontal move of the stance and the shot together", () => {
    const moved: IAutoMovieVector3 = PrecisionStrokeFormsFeed({
      ...spike(),
      at: { x: stance.x - 3, y: 0, z: stance.z + 1.5 },
      height: 2,
      toward: { x: toward.x - 3, y: 0, z: toward.z + 1.5 },
    });
    assert.ok(Math.abs(moved.x - (ball.x - 3)) <= CONTACT);
    assert.ok(Math.abs(moved.z - (ball.z + 1.5)) <= CONTACT);
  });

  test("refuses a row no stroke registered on the row", () => {
    assert.throws(
      (): unknown => PrecisionStrokeFormsFeed({ ...spike(), row: "unregistered", at: stance, height: 2, toward }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "row",
    );
  });
});
