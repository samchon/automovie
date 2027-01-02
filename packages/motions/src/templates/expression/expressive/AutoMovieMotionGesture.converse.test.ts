import type { IAutoMovieStagingNumber } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionGesture } from "./AutoMovieMotionGesture";

const ALL_KINDS: readonly AutoMovieMotionGesture.ConverseKind[] = [
  "openPalm",
  "enumerate",
  "emphasize",
  "decline",
  "indicate",
  "offer",
];

describe("AutoMovieMotionGesture.converse — pure upper-body declarations", (): void => {
  test("AutoMovieMotionGesture.ts obeys pure-declaration import and zero-algorithm boundaries", (): void => {
    const file: string = path.resolve(__dirname, "AutoMovieMotionGesture.ts");
    const source: string = fs.readFileSync(file, "utf8");
    const externalImports: string[] = Array.from(
      source.matchAll(/from\s+["']([^"']+)["']/gu),
      (m) => m[1]!,
    ).filter((spec) => !spec.startsWith("."));
    assert.deepEqual(externalImports, ["@automovie/interface"]);
    assert.equal(/\bMath\./u.test(source), false);
    assert.equal(/\bwhile\s*\(/u.test(source), false);
  });

  test.each(ALL_KINDS)("preset %s leaves root and legs untouched and passes symbolic duration unchanged", (kind): void => {
    const duration: IAutoMovieStagingNumber = {
      type: "drawn",
      law: "even",
      mean: 1.1,
      deviation: 0.3,
      per: "occurrence",
      key: `dur_${kind}`,
    };
    const group = AutoMovieMotionGesture.converse({
      id: `say_${kind}`,
      from: STAGE_START,
      body: "speaker",
      kind,
      duration,
      cycles: 2,
    });
    assert.ok(group.phasePose !== undefined);
    assert.deepEqual(group.phasePose.duration, duration);
    assert.equal(group.phasePose.chains, undefined, "converse must not claim leg chains");
    assert.equal(group.phasePose.repeat.count, 2);
    for (const beat of group.phasePose.repeat.cycle) {
      for (const key of beat.keys) {
        assert.equal(key.root, undefined, `${kind} must not write root so it layers over walks`);
        assert.equal(key.targets, undefined, `${kind} must not claim leg targets`);
        assert.ok(key.channels && key.channels.length > 0, `${kind} must emit upper-body channels`);
      }
    }
    assert.ok(group.phasePose.settle !== undefined, "returnToRest defaults to true");
  });

  test("returnToRest: false omits settle beat and hand: both addresses left and right arms", (): void => {
    const group = AutoMovieMotionGesture.converse({
      id: "bothHands",
      from: STAGE_START,
      body: "speaker",
      kind: "emphasize",
      duration: 1.2,
      hand: "both",
      returnToRest: false,
    });
    assert.equal(group.phasePose?.settle, undefined);
    const channels = group.phasePose?.repeat.cycle[0]?.keys[0]?.channels ?? [];
    assert.ok(channels.some((c) => c.of === "leftUpperArm"));
    assert.ok(channels.some((c) => c.of === "rightUpperArm"));
  });
});
