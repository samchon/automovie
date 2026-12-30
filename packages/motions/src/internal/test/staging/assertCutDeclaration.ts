import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { findStatement } from "./findStatement";

/** A cancellation stops the way alone. Planned clocks and nested actions keep their original references. */
export function assertCutDeclaration<Props extends IAutoMovieMotionStart>(
  build: (props: Props) => IAutoMovieStagingGroup,
  props: NoInfer<Props>,
): IAutoMovieStagingGroup {
  const planned = build(props);
  const way = findStatement(planned, "way", "group");
  assert.equal(way.until, undefined);
  const until = { type: "instant", id: "cut" } as const;
  const cut = build({ ...props, until });
  assert.equal(findStatement(cut, "way", "group").until, until);
  assert.deepEqual(cut, {
    ...planned,
    statements: planned.statements.map((one) => one === way ? { ...way, until } : one),
  });
  return planned;
}
