import { createVitestConfig } from "@automovie/config";
import { mergeConfig } from "vitest/config";

export default mergeConfig(createVitestConfig(), {
  test: {
    include: ["scripts/**/*.test.ts"],
  },
});
