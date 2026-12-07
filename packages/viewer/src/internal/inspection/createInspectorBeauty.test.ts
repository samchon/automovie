import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
} from "@automovie/render";

import type { IInspectorBeauty } from "./IInspectorBeauty";
import { createInspectorBeauty } from "./createInspectorBeauty";
import { disposeInspectorBeauty } from "./disposeInspectorBeauty";

describe("createInspectorBeauty", (): void => {
  test("creates fresh film stages that release without drawing", (): void => {
    const first: IInspectorBeauty = createInspectorBeauty();
    const second: IInspectorBeauty = createInspectorBeauty();
    assert.ok(first.response instanceof AutoMovieRenderFilmResponseStage);
    assert.ok(first.indirect instanceof AutoMovieRenderFilmIndirectStage);
    assert.notEqual(first.response, second.response);
    assert.notEqual(first.indirect, second.indirect);
    disposeInspectorBeauty(first);
    disposeInspectorBeauty(second);
  });
});
