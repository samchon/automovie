import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";

/** A resource that records its disposals into a shared log. */
function resource(name: string, log: string[], failure?: Error): { dispose(): void } {
  return {
    dispose(): void {
      log.push(name);
      if (failure !== undefined) throw failure;
    },
  };
}

describe("constructOwnedSceneResources", (): void => {
  test("transfers the produced value and disposes nothing on success", (): void => {
    const log: string[] = [];
    const value: number = constructOwnedSceneResources((own): number => {
      own(resource("a", log));
      own(resource("b", log));
      return 42;
    });
    assert.equal(value, 42);
    assert.deepEqual(log, []);
  });

  test("disposes each registered resource once, in registration order, and rethrows the cause by identity", (): void => {
    const log: string[] = [];
    const cause: Error = new Error("construction failed");
    const shared: { dispose(): void } = resource("shared", log);
    assert.throws(
      () =>
        constructOwnedSceneResources((own): never => {
          own(resource("a", log));
          own(shared);
          own(shared);
          throw cause;
        }),
      (error: unknown): boolean => error === cause,
    );
    assert.deepEqual(log, ["a", "shared"]);
  });

  test("returns each resource it was handed, so allocation and registration are one expression", (): void => {
    const log: string[] = [];
    const item: { dispose(): void } = resource("a", log);
    constructOwnedSceneResources((own): void => {
      assert.equal(own(item), item);
    });
  });

  test("attempts every disposal and reports the construction cause before disposal failures", (): void => {
    const log: string[] = [];
    const cause: Error = new Error("construction failed");
    const broken: Error = new Error("dispose failed");
    try {
      constructOwnedSceneResources((own): never => {
        own(resource("a", log, broken));
        own(resource("b", log));
        throw cause;
      });
      assert.fail("construction should have failed");
    } catch (error: unknown) {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [cause, broken]);
    }
    assert.deepEqual(log, ["a", "b"]);
  });

  test("disposes nothing and rethrows when the producer registered no resource", (): void => {
    const cause: Error = new Error("early");
    assert.throws(
      () =>
        constructOwnedSceneResources((): never => {
          throw cause;
        }),
      (error: unknown): boolean => error === cause,
    );
  });
});
