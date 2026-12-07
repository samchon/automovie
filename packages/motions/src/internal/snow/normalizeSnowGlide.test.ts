import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSurface } from "@automovie/interface";

import { normalizeSnowGlide } from "./normalizeSnowGlide";

const BASE: IAutoMovieMotionHumanSurface.ISnowGlideBase = {
  duration: 2.5,
  speed: 4,
  grade: 8,
  slope: "piste",
};

const EDGE: IAutoMovieMotionHumanSurface.IBladeEdge = {
  degrees: 15,
  pivots: {
    left: { x: 0.03, y: -0.05, z: 0 },
    right: { x: -0.03, y: -0.05, z: 0 },
  },
};

const EDGE_TRANSFER: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer = {
  first: EDGE,
  next: { ...EDGE, degrees: -15 },
  time: 1.25,
  counter: 12,
};

const NORDIC: IAutoMovieMotionHumanSurface.INordicStroke = {
  hand: "right",
  on: "pole-r",
  grip: "handle",
  window: { start: 0.3, end: 1.2 },
  kick: 0.4,
};

describe("normalizeSnowGlide", () => {
  test("returns an already tagged glide unchanged by reference", () => {
    const tagged: IAutoMovieMotionHumanSurface.ISnowGlideParams = {
      ...BASE,
      type: "alpine",
      edgeTransfer: EDGE_TRANSFER,
    };
    assert.equal(normalizeSnowGlide(tagged), tagged);
  });

  test("tags untagged alpine, nordic and plain glides from their distinguishing fields", () => {
    const alpine = normalizeSnowGlide({ ...BASE, edgeTransfer: EDGE_TRANSFER });
    assert.equal(alpine.type, "alpine");
    assert.equal(alpine.edgeTransfer, EDGE_TRANSFER);
    assert.equal(alpine.duration, BASE.duration);

    const nordic = normalizeSnowGlide({ ...BASE, nordic: NORDIC });
    assert.equal(nordic.type, "nordic");
    assert.equal(nordic.nordic, NORDIC);

    const plain = normalizeSnowGlide({ ...BASE });
    assert.equal(plain.type, "plain");
    assert.equal(plain.speed, BASE.speed);
    assert.equal(plain.slope, BASE.slope);
  });
});
