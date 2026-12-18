import base from "../../config/vitest.config";
import { FEATURE_CASES } from "./vitest.config";

// The feature cases play every action and run apart from the unit suite, in CI
// by shards (`MOTION_CASE_SHARD=<index>/<count>`) and locally by `-t <name>`.
export default {
  ...base,
  test: { ...base.test, include: [FEATURE_CASES] },
};
