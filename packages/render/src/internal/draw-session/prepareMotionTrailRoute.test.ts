import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRouteAdmission } from "./IRouteAdmission";
import { ROUTE_ADMISSION } from "./ROUTE_ADMISSION";
import { prepareMotionTrailRoute } from "./prepareMotionTrailRoute";

const ROUTE: IAutoMovieInspectionTrail.IAuthoredRoute = {
  id: "walk",
  points: [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
  ],
  requestedSpeed: 1,
  effectiveSpeed: 1,
};

describe("prepareMotionTrailRoute", (): void => {
  test("exposes the producer's route and seals its admission to that same route", (): void => {
    const prepared: IRouteAdmission = prepareMotionTrailRoute(ROUTE);
    assert.equal(prepared.route, ROUTE);
    assert.equal(prepared[ROUTE_ADMISSION].route, ROUTE);
    assert.equal(prepared[ROUTE_ADMISSION].valid, true);
  });

  test("records a refused route as invalid rather than throwing", (): void => {
    assert.equal(prepareMotionTrailRoute({ ...ROUTE, points: [] })[ROUTE_ADMISSION].valid, false);
  });

  test("keeps the admission out of a JSON copy, so a copied route carries no admission", (): void => {
    assert.deepEqual(JSON.parse(JSON.stringify(prepareMotionTrailRoute(ROUTE))), { route: ROUTE });
  });
});
