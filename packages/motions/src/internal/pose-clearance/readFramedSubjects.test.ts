import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanClearanceFramed } from "./IHumanClearanceFramed";
import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";
import { readFramedSubjects } from "./readFramedSubjects";

function reader(frames: readonly IHumanClearanceFramed[], seen: number[]): IHumanClearanceFramedReader {
  return {
    profile: () => {
      throw new Error("not read");
    },
    read: (t: number): readonly IHumanClearanceFramed[] => {
      seen.push(t);
      return frames;
    },
  };
}

test("reads each framed subject at the film second, keeping an unframed one empty", () => {
  const seen: number[] = [];
  const a: readonly IHumanClearanceFramed[] = [];
  const b: readonly IHumanClearanceFramed[] = [];
  const read: ReturnType<typeof readFramedSubjects> = readFramedSubjects(
    [reader(a, seen), undefined, reader(b, seen)],
    1.5,
  );
  assert.equal(read.length, 3);
  assert.equal(read[0], a);
  assert.equal(read[1], undefined);
  assert.equal(read[2], b);
  assert.deepEqual(seen, [1.5, 1.5]);
});
