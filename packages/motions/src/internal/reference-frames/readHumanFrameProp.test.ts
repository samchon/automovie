import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
