import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nameImageProfile } from "./nameImageProfile";

function ascii(text: string): number[] {
  return [...text].map((c: string): number => c.charCodeAt(0));
}

function u32be(value: number): number[] {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

function u32le(value: number): number[] {
  return [value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255];
}

function u16be(value: number): number[] {
  return [(value >>> 8) & 255, value & 255];
}

/** Minimal ICC v2 profile with a `desc` textDescriptionType tag. */
function iccV2(name: string): Uint8Array {
  const header: number[] = new Array<number>(128).fill(0);
  const tagPayload: number[] = [
    ...ascii("desc"),
    0, 0, 0, 0,
    ...u32be(name.length + 1),
    ...ascii(name),
    0,
  ];
  const offset: number = 128 + 4 + 12;
  return Uint8Array.from([
    ...header,
    ...u32be(1),
    ...ascii("desc"),
    ...u32be(offset),
    ...u32be(tagPayload.length),
    ...tagPayload,
  ]);
}

/** Minimal ICC v4 profile with a `mluc` multiLocalizedUnicodeType `desc` tag. */
function iccV4(name: string): Uint8Array {
  const header: number[] = new Array<number>(128).fill(0);
  const utf16: number[] = [...name].flatMap((c: string): number[] => u16be(c.charCodeAt(0)));
  const strOffset: number = 16 + 12;
  const tagPayload: number[] = [
    ...ascii("mluc"),
    0, 0, 0, 0,
    ...u32be(1),
    ...u32be(12),
    ...ascii("enUS"),
    ...u32be(utf16.length),
    ...u32be(strOffset),
    ...utf16,
  ];
  const offset: number = 128 + 4 + 12;
  return Uint8Array.from([
    ...header,
    ...u32be(1),
    ...ascii("desc"),
    ...u32be(offset),
    ...u32be(tagPayload.length),
    ...tagPayload,
  ]);
}

function jpegWithApp2(segments: readonly (readonly [seq: number, total: number, data: Uint8Array])[]): Uint8Array {
  const body: number[] = [0xff, 0xd8];
  for (const [seq, total, data] of segments) {
    const payload: number[] = [...ascii("ICC_PROFILE\0"), seq, total, ...data];
    body.push(0xff, 0xe2, ...u16be(payload.length + 2), ...payload);
  }
  body.push(0xff, 0xd9);
  return Uint8Array.from(body);
}

function webpWithIccp(icc: Uint8Array): Uint8Array {
  // Include an odd-sized VP8X-like chunk before ICCP to verify 2-byte RIFF padding.
  const padChunk: number[] = [...ascii("JUNK"), ...u32le(3), 1, 2, 3, 0];
  const iccpChunk: number[] = [...ascii("ICCP"), ...u32le(icc.length), ...icc, ...(icc.length & 1 ? [0] : [])];
  const payloadLength: number = 4 + padChunk.length + iccpChunk.length;
  return Uint8Array.from([
    ...ascii("RIFF"),
    ...u32le(payloadLength),
    ...ascii("WEBP"),
    ...padChunk,
    ...iccpChunk,
  ]);
}

describe("nameImageProfile", (): void => {
  test("reads JPEG APP2 ICC v2 and v4 profiles, including split segments, and ignores sRGB", (): void => {
    const p3: Uint8Array = iccV4("Display P3");
    const mid: number = Math.floor(p3.length / 2);
    const splitJpeg: Uint8Array = jpegWithApp2([
      [2, 2, p3.subarray(mid)],
      [1, 2, p3.subarray(0, mid)],
    ]);
    assert.equal(nameImageProfile(splitJpeg), 'the profile "Display P3"');
    assert.equal(
      nameImageProfile(jpegWithApp2([[1, 1, iccV2("Adobe RGB (1998)")]])),
      'the profile "Adobe RGB (1998)"',
    );
    assert.equal(
      nameImageProfile(jpegWithApp2([[1, 1, iccV2("sRGB IEC61966-2.1")]])),
      null,
    );
    assert.equal(
      nameImageProfile(jpegWithApp2([[2, 2, p3.subarray(mid)]])),
      "an embedded ICC profile",
    );
    assert.equal(nameImageProfile(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])), null);
  });

  test("reads WebP ICCP chunks with odd-chunk padding and reports nameless profiles", (): void => {
    assert.equal(
      nameImageProfile(webpWithIccp(iccV4("Display P3"))),
      'the profile "Display P3"',
    );
    assert.equal(
      nameImageProfile(webpWithIccp(iccV2("sRGB IEC61966-2.1"))),
      null,
    );
    assert.equal(
      nameImageProfile(webpWithIccp(Uint8Array.from([1, 2, 3, 4]))),
      "an embedded ICC profile",
    );
  });
});
