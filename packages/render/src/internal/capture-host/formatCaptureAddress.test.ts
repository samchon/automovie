import assert from "node:assert/strict";
import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { describe, test } from "vitest";

import { INSPECTION_SEPARATORS } from "../inspection-identity/INSPECTION_SEPARATORS";
import { escapeInspectionName } from "../inspection-identity/escapeInspectionName";
import { formatCaptureAddress } from "./formatCaptureAddress";
import { parseCaptureAddress } from "./parseCaptureAddress";

describe("formatCaptureAddress", (): void => {
  test("writes nothing for the default request and reads it back from nothing", (): void => {
    assert.equal(formatCaptureAddress(parseCaptureAddress("")), "");
    assert.deepEqual(parseCaptureAddress("?"), parseCaptureAddress(""));
  });

  test("keeps the grammar's marks readable and reads the address back", (): void => {
    const request: IAutoMovieCapturePlanRequest = parseCaptureAddress(
      `?subject=${encodeURIComponent("a&b c")}&parts=hero/**,prop&color=hero/arm=ff8800&views=front@ortho;0,1.6,4:0,1,0&at=0.5,1.25`,
    );
    const address: string = formatCaptureAddress(request);
    assert.equal(
      address,
      "subject=a%26b%20c&at=0.5,1.25&views=front@ortho;0,1.6,4:0,1,0&parts=hero/**,prop&color=hero/arm=ff8800",
    );
    assert.deepEqual(parseCaptureAddress(address), request);
    assert.deepEqual(parseCaptureAddress(`?${address}`), request);
  });

  test("reads back a name made of any characters a query or the grammar uses", (): void => {
    for (const name of [
      "piston & rod",
      "a+b",
      "50%",
      "#1",
      "x=y",
      "q?",
      "ross 말 🐎",
      ...INSPECTION_SEPARATORS,
    ]) {
      const parts: IAutoMovieCapturePlanRequest = parseCaptureAddress(
        `parts=${encodeURIComponent(`!${escapeInspectionName(name)}`)}`,
      );
      assert.deepEqual(
        parseCaptureAddress(formatCaptureAddress(parts)),
        parts,
        name,
      );
      const subject: IAutoMovieCapturePlanRequest = parseCaptureAddress(
        `subject=${encodeURIComponent(name)}`,
      );
      assert.equal(subject.subject, name);
      assert.deepEqual(
        parseCaptureAddress(formatCaptureAddress(subject)),
        subject,
        name,
      );
    }
  });
});
