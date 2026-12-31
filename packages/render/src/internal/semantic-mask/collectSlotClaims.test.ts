import type { IAutoMovieRenderContent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { collectSlotClaims } from "./collectSlotClaims";

describe("collectSlotClaims", (): void => {
  test("claims each member that the crowd ever shows, so also the one behind a hero for a time", (): void => {
    const claims = collectSlotClaims({
      populations: [
        { id: "a", count: 5, heroes: [
          { slot: 0, actor: "always" }, { slot: 1, actor: "late", from: 2 },
          { slot: 3, actor: "early", to: 4 }, { slot: 4, actor: "between", from: 0, to: 1 },
        ] },
        { id: "b", count: 1, heroes: [] },
      ],
    } as unknown as IAutoMovieRenderContent);
    assert.deepEqual(claims.map(({ slot }) => slot), [
      ...[1, 2, 3, 4].map((index) => ({ population: "a", index })), { population: "b", index: 0 },
    ]);
    assert.equal(new Set(claims.map(({ id }) => id)).size, 5);
  });

  test("claims nothing without crowds", (): void => {
    assert.deepEqual(collectSlotClaims({} as unknown as IAutoMovieRenderContent), []);
  });
});
