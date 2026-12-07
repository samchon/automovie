import { mergeConfig } from "vitest/config";

import base from "../config/vitest.config";

export default mergeConfig(base, {
  test: {
    server: {
      deps: {
        external: [
          /^#production-check-entry$/,
          /importProductionCheckEntry\.mts$/,
          /registerTestModule\.mts$/,
        ],
      },
    },
  },
});
