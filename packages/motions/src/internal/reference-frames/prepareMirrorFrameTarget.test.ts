import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareMirrorFrameTarget } from "./prepareMirrorFrameTarget";

const entity = (name: string): IAutoMovieMotionFrameTarget.IEntity => ({
  type: "root",
  entity: name,
});
const target: Extract<IAutoMovieMotionFrameTarget, { type: "mirror" }> = {
  type: "mirror",
  of: entity("of"),
  plane: entity("plane"),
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

describe("prepareMirrorFrameTarget", () => {
  test("mirrors the base in the plane on each form, both read at the same second", () => {
    const mirrored = prepareMirrorFrameTarget(target, () => reader("of", true), () => reader("plane", true))(binding);
    assert.deepEqual(mirrored.fixed, { ...target, of: entity("of.fixed"), plane: entity("plane.fixed") });
    assert.deepEqual(mirrored.shape, { ...target, of: entity("of.shape"), plane: entity("plane.shape") });
    assert.deepEqual(mirrored.at(1.5), { ...target, of: entity("of@1.5"), plane: entity("plane@1.5") });
  });

  test("stays unfixed when either the base or the plane moves", () => {
    assert.equal("fixed" in prepareMirrorFrameTarget(target, () => reader("of", false), () => reader("plane", true))(binding), false);
    assert.equal("fixed" in prepareMirrorFrameTarget(target, () => reader("of", true), () => reader("plane", false))(binding), false);
  });
});
