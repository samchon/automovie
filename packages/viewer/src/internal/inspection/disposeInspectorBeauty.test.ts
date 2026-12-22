import assert from "node:assert/strict";
import { test } from "vitest";

import type { IInspectorBeauty } from "./IInspectorBeauty";
import { createInspectorBeauty } from "./createInspectorBeauty";
import { disposeInspectorBeauty } from "./disposeInspectorBeauty";

test("releases the indirect stage when the response stage fails to release", (): void => {
  const beauty: IInspectorBeauty = createInspectorBeauty();
  const failure: Error = new Error("response");
  const released: string[] = [];
  beauty.response.dispose = (): void => {
    released.push("response");
    throw failure;
  };
  beauty.indirect.dispose = (): void => {
    released.push("indirect");
  };
  assert.throws(
    (): void => disposeInspectorBeauty(beauty),
    (error: unknown): boolean => error === failure,
  );
  assert.deepEqual(released, ["response", "indirect"]);
});
