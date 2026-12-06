import {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
} from "@automovie/render";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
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
