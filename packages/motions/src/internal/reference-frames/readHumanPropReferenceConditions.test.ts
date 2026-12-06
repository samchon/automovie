import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPropReferenceConditions } from "./readHumanPropReferenceConditions";

const position = { x: 0, y: 0, z: 0 };
const rotation = { x: 0, y: 0, z: 0, w: 1 };
const frame = { position, rotation };
const declaration: { frame: IAutoMovieAffordance["frame"]; extent: null } = {
  frame: { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
};

test("uses angular and linear travel tolerances at the same film second", (): void => {
  const seconds: number[] = [];
  const prop = (subject: string): IAutoMovieMotionHumanPropReader => {
    assert.equal(subject, "fixture");
    return {
      frame: () => frame,
      prop: {
        subject, frame, points: {},
        affordances: [
          { ...declaration, id: "swing", kind: "hinge", travel: 90, parts: [] },
          { ...declaration, id: "slide", kind: "slider", travel: 1, parts: [] },
          { ...declaration, id: "sill", kind: "surface", width: 1, depth: 1 },
        ],
      },
      state(film) {
        seconds.push(film);
        return { swing: 4 + film - 3, slide: 1 + film - 3 };
      },
    };
  };
  const context = { offset: 3, subject: "reader", prop, entry: { holds: {} } };
  const angular = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
  const linear = AutoMovieEngineFilmTolerance.REFINEMENT;
  for (const [id, middle, slack] of [
    ["swing", 4, angular],
    ["slide", 1, linear],
  ] as const) {
    const query = { prop: "fixture", sites: [id], articulations: [{ id, minimum: middle, maximum: middle }] };
    assert(readHumanPropReferenceConditions(context, { ...query, time: slack / 2 }));
    assert(!readHumanPropReferenceConditions(context, { ...query, time: 2 * slack }));
  }
  assert.deepEqual(seconds, [3 + angular / 2, 3 + 2 * angular, 3 + linear / 2, 3 + 2 * linear]);
  assert(!readHumanPropReferenceConditions(context, {
    prop: "fixture", time: 0, sites: ["absent"],
  }));
  assert(!readHumanPropReferenceConditions(context, {
    prop: "fixture", time: 0, articulations: [{ id: "sill", minimum: 0, maximum: 1 }],
  }));
});
