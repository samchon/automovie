import { test } from "../../../../test/src/support/unit";
import { checks } from "./test_render_scene_texture_binding_asset.test";

for (const [name, verify] of checks) test(name, verify);
