import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareTurnFrameTarget } from "./prepareTurnFrameTarget";

const entity = (name: string): IAutoMovieMotionFrameTarget.IEntity => ({
  type: "root",
  entity: name,
});
const target: Extract<IAutoMovieMotionFrameTarget, { type: "turn" }> = {
  type: "turn",
  of: entity("of"),
  from: entity("from"),
  to: entity("to"),
  degrees: 30,
};
const binding: IEntityBinding = {
  before: undefined,
  scope: {
    actor: "actor",
    reader: () => {
      throw new Error("unused");
    },
  },
  delay: 0,
};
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
