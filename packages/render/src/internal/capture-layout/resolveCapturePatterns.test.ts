import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCaptureResolution, IAutoMovieInspectionRequest } from "@automovie/interface";

import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { resolveCapturePatterns } from "./resolveCapturePatterns";

function request(keys: Record<string, string>): IAutoMovieInspectionRequest {
  return parseInspectionRequest((key: string): string | undefined => keys[key]);
}

const PATHS: string[] = ["hero", "hero/arm", "hero/arm/hand", "lamp", "hero", "rig/armature"];

describe("resolveCapturePatterns", (): void => {
  test("resolves parts, hide, label and color patterns in that order, then the focus", (): void => {
    const resolved: IAutoMovieCaptureResolution[] = resolveCapturePatterns({
      paths: PATHS,
      request: request({ parts: "hero,missing", hide: "lamp", label: "*arm*", color: "hero/arm=ff0000" }),
      view: "front@focus=hand",
    });
    assert.deepEqual(resolved, [
      // A repeated path counts once; descendants count but are not listed.
      { role: "parts", pattern: "hero", paths: ["hero"], count: 3 },
      { role: "parts", pattern: "missing", paths: [], count: 0 },
      { role: "hide", pattern: "lamp", paths: ["lamp"], count: 1 },
      // `*arm*` matches the arm and the armature; the hand lies beneath the arm.
      { role: "label", pattern: "*arm*", paths: ["hero/arm", "rig/armature"], count: 3 },
      { role: "color", pattern: "hero/arm", paths: ["hero/arm"], count: 2 },
      { role: "focus", pattern: "hand", paths: ["hero/arm/hand"], count: 1 },
    ]);
  });

  test("adds no focus entry for a view without a focus pattern", (): void => {
    assert.deepEqual(
      resolveCapturePatterns({ paths: PATHS, request: request({}), view: "front" }),
      [],
    );
  });

  test("lists only the topmost subtrees a broad pattern matches while counting every path", (): void => {
    assert.deepEqual(
      resolveCapturePatterns({
        paths: [...PATHS, "hero/torso/section/3"],
        request: request({ parts: "**" }),
        view: "front",
      }),
      [{ role: "parts", pattern: "**", paths: ["hero", "lamp", "rig/armature"], count: 6 }],
    );
  });

  test("matches a pattern by the identity path an alias gives", (): void => {
    const resolved: IAutoMovieCaptureResolution[] = resolveCapturePatterns({
      paths: ["Hero Display", "Hero Display/arm"],
      aliases: new Map([["Hero Display", "actor-7"]]),
      request: request({ parts: "actor-7" }),
      view: "front",
    });
    assert.deepEqual(resolved, [
      { role: "parts", pattern: "actor-7", paths: ["Hero Display"], count: 2 },
    ]);
  });
});
