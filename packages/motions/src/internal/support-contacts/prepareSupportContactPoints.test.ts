import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { prepareSupportContactPoints } from "./prepareSupportContactPoints";

test("a raised stance bears through both soles, below the toe joints", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const top: IAutoMovieVector3 = { x: 0, y: 0.425, z: 0.5 };
  const stood: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(top, 0);
  const points: IAutoMovieVector3[] = prepareSupportContactPoints(body, [
    { contact: { part: "leftFoot", kind: "bear", target: "on" }, at: top },
    { contact: { part: "rightFoot", kind: "bear", target: "on" }, at: top },
  ])(stood);
  for (const point of points)
    assert.ok(
      Math.abs(point.y - top.y) <= AutoMovieEngineFilmTolerance.SITE,
      `foot contact is ${point.y - top.y} m above the table`,
    );
});
