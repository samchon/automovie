import type { IAutoMovieCaptionGraphemeSegmentationIdentity } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameCaptionGraphemeSegmentationIdentity } from "./sameCaptionGraphemeSegmentationIdentity";

describe("sameCaptionGraphemeSegmentationIdentity", (): void => {
  const NEUTRAL: IAutoMovieCaptionGraphemeSegmentationIdentity = {
    algorithm: "uax29",
    version: "15.1",
    granularity: "grapheme",
    locale: { kind: "locale-neutral" },
  };

  const LOCALIZED: IAutoMovieCaptionGraphemeSegmentationIdentity = {
    ...NEUTRAL,
    locale: { kind: "requested-resolved", requested: "ko", resolved: "ko-KR" },
  };

  test("matches equal identities", (): void => {
    assert.equal(sameCaptionGraphemeSegmentationIdentity(NEUTRAL, { ...NEUTRAL }), true);
    assert.equal(
      sameCaptionGraphemeSegmentationIdentity(LOCALIZED, {
        ...NEUTRAL,
        locale: { kind: "requested-resolved", requested: "ko", resolved: "ko-KR" },
      }),
      true,
    );
  });

  test("refuses another algorithm, version or locale", (): void => {
    for (const other of [
      { ...NEUTRAL, algorithm: "icu" },
      { ...NEUTRAL, version: "16.0" },
      LOCALIZED,
    ] satisfies IAutoMovieCaptionGraphemeSegmentationIdentity[])
      assert.equal(sameCaptionGraphemeSegmentationIdentity(NEUTRAL, other), false);
    for (const locale of [
      { kind: "requested-resolved", requested: "ja", resolved: "ko-KR" },
      { kind: "requested-resolved", requested: "ko", resolved: "ko" },
      { kind: "locale-neutral" },
    ] satisfies IAutoMovieCaptionGraphemeSegmentationIdentity["locale"][])
      assert.equal(
        sameCaptionGraphemeSegmentationIdentity(LOCALIZED, { ...LOCALIZED, locale }),
        false,
      );
  });
});
