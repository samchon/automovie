import { mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

export default mergeConfig(base, {
  test: {
    include: ["scripts/**/*.test.ts"],
  },
});
