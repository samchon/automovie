import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyRenderShaderPatches } from "./applyRenderShaderPatches";

describe("applyRenderShaderPatches", (): void => {
  interface IProgram {
    edits: string[];
  }

  function edit(name: string) {
    return { apply: (program: IProgram): void => void program.edits.push(name) };
  }

  test("applies each patch to the same program in registration order", (): void => {
    const program: IProgram = { edits: [] };
    const seen: IProgram[] = [];
    applyRenderShaderPatches(
      [
        edit("first"),
        { apply: (received: IProgram): void => void seen.push(received) },
        edit("second"),
      ],
      program,
    );
    assert.deepEqual(program.edits, ["first", "second"]);
    assert.deepEqual(seen, [program]);
    assert.equal(seen[0], program);
    applyRenderShaderPatches([], program);
    assert.deepEqual(program.edits, ["first", "second"]);
  });

  test("propagates a patch's error, keeping earlier edits and skipping later patches", (): void => {
    const program: IProgram = { edits: [] };
    const failure: Error = new Error("patch failed");
    assert.throws(
      (): void =>
        applyRenderShaderPatches(
          [
            edit("before"),
            {
              apply: (): never => {
                throw failure;
              },
            },
            edit("after"),
          ],
          program,
        ),
      (error: unknown): boolean => error === failure,
    );
    assert.deepEqual(program.edits, ["before"]);
  });
});
