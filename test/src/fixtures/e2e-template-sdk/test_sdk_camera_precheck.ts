import type {
  IAutoMovieCameraError,
  IAutoMovieProductionCheck,
} from "@automovie/interface";
import assert from "node:assert/strict";
import type { SpawnSyncReturns } from "node:child_process";
import * as path from "node:path";

import { SDK_COMMAND_MODULES } from "./internal/SDK_COMMAND_MODULES";
import { sdkCommand } from "./internal/sdkCommand";

/**
 * An installed production checks a delivery camera from its authored module.
 * The post blocks the first two samples and the third is clear. The failed
 * stage retains the measured blocker, time window and subject projection.
 */
export function test_sdk_camera_precheck(): void {
  const result: SpawnSyncReturns<string> = sdkCommand({
    args: [
      "check",
      "--module",
      path.join(SDK_COMMAND_MODULES, "cameraPrecheckTargets.ts"),
      "--subject",
      "court",
      "--only",
      "camera",
      "--run",
      "--require",
      "staging",
      "--json",
    ],
    browser: false,
  });
  assert.equal(result.status, 1, result.stderr);
  const report: IAutoMovieProductionCheck.IReport = JSON.parse(result.stdout);
  assert.equal(report.blocked, true);
  assert.equal(report.items.length, 1);
  const item: IAutoMovieProductionCheck.IResult = report.items[0]!;
  assert.equal(item.state, "failed");
  assert.match(
    item.message,
    /actor\.hero.*hoop\.post.*from 0 to 0\.958\d* s.*projected bounds/u,
  );
  assert.ok(item.validation?.success === false);
  assert.equal(item.validation.errors.length, 1);
  const error: IAutoMovieCameraError =
    item.validation.errors[0] as IAutoMovieCameraError;
  assert.equal(error.domain, "camera");
  assert.equal(error.kind, "occlusion");
  assert.equal(error.shot, "wide");
  assert.equal(error.blocker, "hoop.post");
  assert.equal(error.occludedShare, 1);
  // The post hides the player to the last frame before second 1 at 24 fps.
  assert.deepEqual(error.span, { start: 0, end: 23 / 24 });
  assert.ok(error.screenBox !== undefined);
  assert.ok(Math.abs(error.screenBox.minX + 1 / 9) < 1e-12);
  assert.ok(Math.abs(error.screenBox.minY + 1 / 9) < 1e-12);
  assert.ok(Math.abs(error.screenBox.maxX - 1 / 9) < 1e-12);
  assert.ok(Math.abs(error.screenBox.maxY - 1 / 9) < 1e-12);
}
