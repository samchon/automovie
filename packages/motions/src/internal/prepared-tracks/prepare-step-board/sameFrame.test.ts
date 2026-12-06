import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameFrame } from "./sameFrame";

describe("sameFrame", () => {
  test("matches separately written roots and sites of one entity", () => {
    assert.equal(
      sameFrame({ type: "root", entity: "board" }, { type: "root", entity: "board" }),
      true,
    );
    assert.equal(
      sameFrame(
        { type: "site", entity: "board", site: "deck" },
        { type: "site", entity: "board", site: "deck" },
      ),
      true,
    );
  });

  test("keeps different entities, sites and kinds apart", () => {
    const pairs: [IAutoMovieMotionFrameTarget, IAutoMovieMotionFrameTarget][] = [
      [{ type: "root", entity: "board" }, { type: "root", entity: "cart" }],
      [
        { type: "site", entity: "board", site: "deck" },
        { type: "site", entity: "board", site: "nose" },
      ],
      [
        { type: "site", entity: "board", site: "deck" },
        { type: "site", entity: "cart", site: "deck" },
      ],
      [{ type: "root", entity: "board" }, { type: "site", entity: "board", site: "deck" }],
    ];
    for (const [a, b] of pairs) {
      assert.equal(sameFrame(a, b), false);
      assert.equal(sameFrame(b, a), false);
    }
  });

  test("matches a world frame only with itself, not with a copy", () => {
    const world: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    assert.equal(sameFrame(world, world), true);
    assert.equal(sameFrame(world, { ...world }), false);
  });
});
