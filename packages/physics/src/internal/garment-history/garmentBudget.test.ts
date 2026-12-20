import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMoviePhysicsGarmentBudget as Budget } from "../../soft/AutoMoviePhysicsGarmentBudget";

it("admits an exact aggregate and refuses one byte or one observation less", () => {
  const tracks: Budget.ITrack[] = [{particles:3,samples:2,copies:2},{particles:4,samples:1,copies:1}];
  const limit: Budget.ICost = {bytes:424,observations:16};
  assert.ok(Budget.check(tracks,limit).success);
  assert.ok(!Budget.check(tracks,{...limit,bytes:423}).success);
  assert.ok(!Budget.check(tracks,{...limit,observations:15}).success);
});

it("refuses a 39 GB payload without allocating it", () => {
  const result = Budget.check([{particles:16384,samples:100001,copies:1}],{bytes:39e9,observations:2e9});
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(e=>e.path),["limit.bytes"]);
});
