import { describe, test } from "../../../../test/src/support/unit";
import { checks } from "./test_render_scene_inspection_coverage_key.test";

describe("inspection obligations", (): void => {
  for (const [name, verify] of checks) test(name, verify);
});
