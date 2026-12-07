import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { readHumanFrameProp } from "./readHumanFrameProp";

describe("readHumanFrameProp", () => {
  test("returns the named prop's reader", () => {
    const reader = {} as IAutoMovieMotionHumanPropReader;
    const context: Pick<IAutoMovieMotionHumanActionContext, "prop"> = {
      prop: (subject: string) => {
        assert.equal(subject, "deck");
        return reader;
      },
    };
    assert.equal(readHumanFrameProp(context, "deck"), reader);
  });

  test("reports an unstaged prop as absent instead of throwing", () => {
    const context: Pick<IAutoMovieMotionHumanActionContext, "prop"> = {
      prop: (subject: string) => {
        throw new Error(`no prop ${subject}`);
      },
    };
    assert.equal(readHumanFrameProp(context, "ghost"), undefined);
  });
});
