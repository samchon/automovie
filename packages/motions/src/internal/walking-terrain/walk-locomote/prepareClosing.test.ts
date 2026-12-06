import type { AutoMovieHumanSide } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareClosing } from "./prepareClosing";

test("closes the walk on each side's own last landing", () => {
  const closing: (side: AutoMovieHumanSide, on: number) => boolean = prepareClosing({ left: 4, right: 3 });
  assert.equal(closing("left", 4), true);
  assert.equal(closing("right", 3), true);
  assert.equal(closing("left", 3), false);
  assert.equal(closing("right", 4), false);
});
