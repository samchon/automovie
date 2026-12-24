import { execFileSync } from "node:child_process";
import path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/** Run the website's profile checks under Node, outside the workspace test loader. */
export function test_e2e_motion_profile(): void {
  execFileSync(
    process.execPath,
    ["--experimental-strip-types", "scripts/profileHost.mts"],
    {
      cwd: path.join(repositoryRoot(), "website"),
      stdio: "inherit",
    },
  );
}
