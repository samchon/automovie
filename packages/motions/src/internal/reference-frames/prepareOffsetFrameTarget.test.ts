import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import { prepareOffsetFrameTarget } from "./prepareOffsetFrameTarget";

const entity = (name: string) => ({ type: "root", subject: name }) as unknown as IAutoMovieMotionFrameTarget.IEntity;
const target = { type: "offset", offset: { position: { x: 0, y: 1, z: 0 } } } as unknown as Extract<IAutoMovieMotionFrameTarget, { type: "offset" }>;
const binding = {} as IEntityBinding;

describe("prepareOffsetFrameTarget", () => {
  test("offsets a fixed base's fixed form, its shape and each timed read", () => {
    const seconds: number[] = [];
    const base: IEntityReader = {
      fixed: entity("fixed"),
      shape: entity("shape"),
      at: (film: number) => (seconds.push(film), entity("at")),
    };
    const reader: IEntityReader = prepareOffsetFrameTarget(target, () => base)(binding);
    assert.deepEqual(reader.fixed, { ...target, of: base.fixed });
    assert.deepEqual(reader.shape, { ...target, of: base.shape });
    assert.deepEqual(reader.at(0.3), { ...target, of: entity("at") });
    assert.deepEqual(seconds, [0.3]);
  });

  test("leaves a moving base unfixed", () => {
    const reader = prepareOffsetFrameTarget(target, () => ({ shape: entity("shape"), at: () => entity("at") }))(binding);
    assert.equal("fixed" in reader, false);
  });
});
