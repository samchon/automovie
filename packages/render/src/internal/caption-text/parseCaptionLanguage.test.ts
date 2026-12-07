import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { parseCaptionLanguage } from "./parseCaptionLanguage";

describe("parseCaptionLanguage", (): void => {
  test("accepts the well-formed examples of RFC 5646 Appendix A", (): void => {
    for (const tag of [
      "de",
      "zh-Hant",
      "zh-cmn-Hans-CN",
      "zh-yue-HK",
      "sr-Latn-RS",
      "sl-rozaj-biske",
      "de-CH-1901",
      "hy-Latn-IT-arevela",
      "es-419",
      "de-Qaaa",
      "sr-Latn-QM",
      "en-US-u-islamcal",
      "zh-CN-a-myext-x-private",
      "en-a-myext-b-another",
      "de-CH-x-phonebk",
      "az-Arab-x-AZE-derbend",
      "x-whatever",
      "qaa-Qaaa-QM-x-southern",
    ])
      assert.deepEqual(
        parseCaptionLanguage(tag),
        { display: tag, comparisonKey: tag.toLowerCase() },
        tag,
      );
  });

  test("accepts grandfathered tags case-insensitively", (): void => {
    assert.deepEqual(parseCaptionLanguage("i-Klingon"), {
      display: "i-Klingon",
      comparisonKey: "i-klingon",
    });
    assert.deepEqual(parseCaptionLanguage("zh-min-nan")?.comparisonKey, "zh-min-nan");
  });

  test("refuses the malformed examples of RFC 5646 Appendix A", (): void => {
    // Two regions, a one-letter primary subtag, a repeated singleton.
    for (const tag of ["de-419-DE", "a-DE", "ar-a-aaa-b-bbb-a-ccc"])
      assert.equal(parseCaptionLanguage(tag), null, tag);
  });

  test("refuses repeated variants, empty extensions and empty private use", (): void => {
    for (const tag of ["de-DE-1901-1901", "en-a", "en-a-x-y", "en-x", "x"])
      assert.equal(parseCaptionLanguage(tag), null, tag);
  });

  test("refuses characters, empty subtags and subtags beyond eight characters", (): void => {
    for (const tag of ["", "en_US", "en--US", "en-", "en-abcdefghi", "e1", "ü"])
      assert.equal(parseCaptionLanguage(tag), null, JSON.stringify(tag));
  });

  test("places each subtag by its length and character class", (): void => {
    // An eight-letter primary language and a six-character variant after a region are admitted.
    for (const tag of ["abcdefgh", "art-lojbar", "en-US-999999", "en-a-bbb-u-co-phonebk"])
      assert.equal(parseCaptionLanguage(tag)?.comparisonKey, tag.toLowerCase(), tag);
    // A digit-led primary, a four-letter variant, three letters after a region,
    // two digits as a region and a repeated singleton have no subtag slot.
    for (const tag of ["1en", "de-DE-abcd-x-priv", "en-US-abc", "en-12", "en-u-aaa-u-bbb"])
      assert.equal(parseCaptionLanguage(tag), null, tag);
  });

  test("allows at most three extended language subtags", (): void => {
    assert.notEqual(parseCaptionLanguage("zh-aaa-bbb-ccc"), null);
    // A fourth three-letter subtag is neither an extlang, script, region nor variant.
    assert.equal(parseCaptionLanguage("zh-aaa-bbb-ccc-ddd"), null);
  });
});
