import type { IAutoMovieMotionPropLaunch } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { retimeHumanLaunch } from "./retimeHumanLaunch";

function launch(time: number, continues?: IAutoMovieMotionPropLaunch): IAutoMovieMotionPropLaunch {
  return {
    prop: "ball",
    time,
    point: { x: 0, y: 1.2, z: 0.3 },
    velocity: { x: 0, y: 3, z: 6 },
    ...(continues === undefined ? {} : { continues }),
  };
}

test("moves a launch by the offset and keeps its flight", () => {
  assert.deepEqual(retimeHumanLaunch(launch(0.4), 2), launch(2.4));
  assert.deepEqual(retimeHumanLaunch(launch(0.5), -0.25), launch(0.25));
});

test("moves every launch the flight continues into by the same offset", () => {
  const authored: IAutoMovieMotionPropLaunch = launch(0.5, launch(1, launch(1.5)));
  assert.deepEqual(retimeHumanLaunch(authored, 3), launch(3.5, launch(4, launch(4.5))));
  // The authored chain is left as it was.
  assert.deepEqual(authored, launch(0.5, launch(1, launch(1.5))));
});
