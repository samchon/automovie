import { assert, test } from "../../../../../test/src/support/unit";

import { PICKUP_CUTS } from "./PICKUP_CUTS";

test("an interrupted pickup can leave before closure or carry after the lift", (): void => {
  const stand = PICKUP_CUTS.stand!;
  const walk = PICKUP_CUTS.walk!;

  assert.deepEqual(stand.map(({ window }) => window), [
    { start: 0, end: "gripClosed" },
    { start: "lifted", end: 1 },
  ]);
  assert.deepEqual(stand.map(({ keep }) => keep), [undefined, ["grip"]]);
  assert.deepEqual(walk.map(({ window, keep }) => ({ window, keep })), [
    { window: { start: "lifted", end: 1 }, keep: ["grip"] },
  ]);
});
