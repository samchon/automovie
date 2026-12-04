import { assert, test } from "../../../../../test/src/support/unit";
import { walkCadencePeriod } from "./walkCadencePeriod";

test("uses the upper middle interval when the track has an even count", () => {
  // Sorting 1, 4, 2, 3 puts 3 seconds above the midpoint of the list.
  const beats: readonly number[] = [0, 1, 5, 7, 10];
  assert.equal(walkCadencePeriod(beats), 3);
});
