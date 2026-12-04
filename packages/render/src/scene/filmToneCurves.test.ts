import { describe, test } from "../../../../test/src/support/unit";
import { checks } from "./test_render_scene_tone_curves.test";

describe("film tone curves", (): void => {
  for (const [name, verify] of checks) test(name, verify);
});
