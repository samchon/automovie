import type { IAutoMovieInspectionRequest } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitInspectionPatterns } from "./admitInspectionPatterns";
import { parseInspectionRequest } from "./parseInspectionRequest";

describe("admitInspectionPatterns", (): void => {
  test("admits matching mark kinds and drawn paths and refuses unknown kinds or unmatched paths", (): void => {
    const plain: IAutoMovieInspectionRequest = parseInspectionRequest((): undefined => undefined);
    const mesh: THREE.Mesh = new THREE.Mesh();
    const drawn = [{ path: "hero/head", object: mesh }];
    const check = admitInspectionPatterns({ ...plain, parts: ["hero/*"], marks: ["edge"] }, [], undefined);
    check(drawn, [], (): boolean => false, (): string => "hero/head", (p: string): string => p);

    assert.throws(
      (): unknown => admitInspectionPatterns({ ...plain, marks: ["nonexistent-kind"] }, [], undefined),
      /match no kind/u,
    );
    const badPath = admitInspectionPatterns({ ...plain, parts: ["missing/*"] }, [], undefined);
    assert.throws(
      (): void => badPath(drawn, [], (): boolean => false, (): string => "hero/head", (p: string): string => p),
      /match no object, mark or kind/u,
    );
  });
});
