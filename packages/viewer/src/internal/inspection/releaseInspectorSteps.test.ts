import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { releaseInspectorSteps } from "./releaseInspectorSteps";

describe("releaseInspectorSteps", (): void => {
  test("releases all resources in the supplied order", (): void => {
    const released: string[] = [];
    releaseInspectorSteps([
      (): void => {
        released.push("controls");
      },
      (): void => {
        released.push("renderer");
      },
    ]);
    assert.deepEqual(released, ["controls", "renderer"]);
  });

  test("continues releasing resources before throwing the original failure", (): void => {
    const failure: Error = new Error("controls could not detach");
    const released: string[] = [];
    assert.throws(
      (): void =>
        releaseInspectorSteps([
          (): never => {
            throw failure;
          },
          (): void => {
            released.push("renderer");
          },
        ]),
      (error: unknown): boolean => error === failure,
    );
    assert.deepEqual(released, ["renderer"]);
  });

  test("reports multiple release failures in their original order", (): void => {
    const first: Error = new Error("controls could not detach");
    const last: Error = new Error("canvas could not detach");
    const released: string[] = [];
    assert.throws(
      (): void =>
        releaseInspectorSteps([
          (): never => {
            throw first;
          },
          (): void => {
            released.push("renderer");
          },
          (): never => {
            throw last;
          },
        ]),
      (error: unknown): boolean => {
        assert.ok(error instanceof AggregateError);
        assert.deepEqual(error.errors, [first, last]);
        return true;
      },
    );
    assert.deepEqual(released, ["renderer"]);
  });
});
