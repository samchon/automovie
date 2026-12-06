import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareTurnFrameTarget } from "./prepareTurnFrameTarget";

const entity = (name: string) => ({ type: "root", subject: name }) as unknown as IAutoMovieMotionFrameTarget.IEntity;
const target = { type: "turn" } as unknown as Extract<IAutoMovieMotionFrameTarget, { type: "turn" }>;
const binding = {} as IEntityBinding;
const reader = (name: string, fixed: boolean): IEntityReader => ({
  ...(fixed ? { fixed: entity(`${name}.fixed`) } : {}),
  shape: entity(`${name}.shape`),
  at: (film: number) => entity(`${name}@${film}`),
});

describe("prepareTurnFrameTarget", () => {
  test("turns the base by the two directions on each form, all three read at the same second", () => {
    const turned = prepareTurnFrameTarget(
      target,
      () => reader("of", true),
      () => reader("from", true),
      () => reader("to", true),
    )(binding);
    assert.deepEqual(turned.fixed, { ...target, of: entity("of.fixed"), from: entity("from.fixed"), to: entity("to.fixed") });
    assert.deepEqual(turned.shape, { ...target, of: entity("of.shape"), from: entity("from.shape"), to: entity("to.shape") });
    assert.deepEqual(turned.at(2), { ...target, of: entity("of@2"), from: entity("from@2"), to: entity("to@2") });
  });

  test("stays unfixed when any of the three moves", () => {
    for (const moving of [0, 1, 2]) {
      const turned = prepareTurnFrameTarget(
        target,
        () => reader("of", moving !== 0),
        () => reader("from", moving !== 1),
        () => reader("to", moving !== 2),
      )(binding);
      assert.equal("fixed" in turned, false);
    }
  });
});
