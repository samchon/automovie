import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";

/** Run the installed command line in the production, and give what it printed. */
export function sdkCommand(
  { args, browser, node = [], env = {} }: sdkCommand.IProps,
): SpawnSyncReturns<string> {
  const root: string = process.cwd();
  const manifest: string = createRequire(path.join(root, "package.json")).resolve(
    "automovie/package.json",
  );
  const { bin }: { bin: { automovie: string } } = JSON.parse(
    readFileSync(manifest, "utf8"),
  );
  const result: SpawnSyncReturns<string> = spawnSync(
    process.execPath,
    [...node, path.resolve(path.dirname(manifest), bin.automovie), ...args],
    {
      cwd: root,
      env: {
        ...process.env,
        ...(browser
          ? {}
          : {
              NODE_OPTIONS: undefined,
              CHROME_PATH: path.join(root, "unavailable-chromium"),
            }),
        ...env,
      },
      encoding: "utf8",
      timeout: browser ? undefined : HANG,
      windowsHide: true,
    },
  );
  assert.ifError(result.error);
  return result;
}

/** What {@link sdkCommand} takes, and where a command finds the modules of these cases. */
export namespace sdkCommand {
  /** One launch. */
  export interface IProps {
    /** The arguments of the command. */
    readonly args: readonly string[];

    /** Whether the command may start a browser. One that may not finds none. */
    readonly browser: boolean;

    /** Arguments of Node itself. */
    readonly node?: readonly string[];

    /** Variables that the launch adds to its environment. */
    readonly env?: Readonly<Record<string, string>>;
  }

  /** The folder of these modules in the production, from its root. */
  export const MODULES: string = path.join("test", "features", "sdk", "internal");
}

/** A command without a browser that still runs after this many milliseconds hangs. */
const HANG: number = 20_000;
