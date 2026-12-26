import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import * as path from "node:path";

// pnpm test:integration <member> [Vitest filters and options]
const [member, ...filters]: string[] = process.argv.slice(2);
if (!member || !/^[a-z][a-z0-9-]*$/u.test(member))
  throw new Error("Expected a workspace member such as motions.");
const root: string = path.resolve(member === "config" ? member : path.join("packages", member));
const result: SpawnSyncReturns<Buffer> = spawnSync(
  process.execPath,
  [path.join(root, "node_modules/vitest/vitest.mjs"), "run", ...filters],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, AUTOMOVIE_TEST_SUITE: "integration" },
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
