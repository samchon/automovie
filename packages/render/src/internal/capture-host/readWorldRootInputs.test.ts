import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readWorldRootInputs } from "./readWorldRootInputs";

describe("readWorldRootInputs", (): void => {
  const BEFORE: string = "a".repeat(64);
  const AFTER: string = "b".repeat(64);

  test("reads each listed file's name and snapshots, dropping other members", (): void => {
    assert.deepEqual(
      readWorldRootInputs([
        { file: "src/main.ts", beforeSha256: BEFORE, afterSha256: AFTER, note: 1 },
        { file: "README.md", beforeSha256: AFTER, afterSha256: AFTER },
      ]),
      [
        { file: "src/main.ts", beforeSha256: BEFORE, afterSha256: AFTER },
        { file: "README.md", beforeSha256: AFTER, afterSha256: AFTER },
      ],
    );
  });

  test("refuses an empty, overlong or non-array list", (): void => {
    assert.equal(readWorldRootInputs([]), null);
    assert.equal(readWorldRootInputs({}), null);
    assert.equal(
      readWorldRootInputs(
        Array.from({ length: 257 }, (_: unknown, index: number) => ({
          file: `f${index}.ts`,
          beforeSha256: BEFORE,
          afterSha256: BEFORE,
        })),
      ),
      null,
    );
  });

  test("admits exactly 256 files", (): void => {
    assert.equal(
      readWorldRootInputs(
        Array.from({ length: 256 }, (_: unknown, index: number) => ({
          file: `f${index}.ts`,
          beforeSha256: BEFORE,
          afterSha256: BEFORE,
        })),
      )?.length,
      256,
    );
  });

  test("refuses a malformed entry or a name repeated ignoring case", (): void => {
    assert.equal(readWorldRootInputs([null]), null);
    assert.equal(
      readWorldRootInputs([{ file: 1, beforeSha256: BEFORE, afterSha256: AFTER }]),
      null,
    );
    assert.equal(
      readWorldRootInputs([{ file: "a.ts", beforeSha256: "x", afterSha256: AFTER }]),
      null,
    );
    assert.equal(
      readWorldRootInputs([{ file: "a.ts", beforeSha256: BEFORE, afterSha256: "x" }]),
      null,
    );
    assert.equal(
      readWorldRootInputs([
        { file: "Main.ts", beforeSha256: BEFORE, afterSha256: AFTER },
        { file: "main.ts", beforeSha256: BEFORE, afterSha256: AFTER },
      ]),
      null,
    );
  });
});
