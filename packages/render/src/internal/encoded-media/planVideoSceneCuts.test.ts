import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planVideoSceneCuts } from "./planVideoSceneCuts";

void test("writes only selected-stream cut metadata and quotes both filter path layers", () => {
  const arguments_ = planVideoSceneCuts({
    file: "scene.mp4", report: "D:reports,raw.txt", threshold: 35, streamIndex: 3,
  });
  const filter = "scdet=threshold=35,metadata=mode=select:key=lavfi.scd.time,metadata=mode=print:file=";
  const slash = "\\";
  const escapedReport = "D" + slash.repeat(2) + ":reports" + slash + ",raw.txt";
  assert.deepEqual(arguments_, [
    "-hide_banner", "-nostats", "-i", "scene.mp4", "-map", "0:3", "-an",
    "-vf", filter + escapedReport, "-f", "null", "-",
  ]);
});

void test("admits both threshold endpoints and refuses scores outside them", () => {
  const props = { file: "scene.mp4", report: "cuts.txt" };
  for (const threshold of [0, 100]) {
    const arguments_ = planVideoSceneCuts({ ...props, threshold });
    assert.equal(arguments_[arguments_.indexOf("-map") + 1], "0:v:0");
    assert.ok(arguments_[arguments_.indexOf("-vf") + 1]?.startsWith("scdet=threshold=" + threshold + ","));
  }
  for (const threshold of [-1, 101])
    assert.throws(() => planVideoSceneCuts({ ...props, threshold }), /not a score from 0 to 100/u);
});
