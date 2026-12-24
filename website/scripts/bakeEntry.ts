import { registerHooks, type ModuleHooks } from "node:module";
import { buffer } from "node:stream/consumers";
import { deserialize } from "node:v8";
import { inflateRawSync } from "node:zlib";

/**
 * Read the parent's emitted modules before loading the requested process.
 * Use Node's synchronous load hook only during startup. An unseen module,
 * including any later dynamic dependency, goes to the normal launcher.
 *
 * @see https://nodejs.org/api/module.html#moduleregisterhooksoptions
 */
async function start(): Promise<void> {
  const modules: Map<string, string> = deserialize(
    inflateRawSync(await buffer(process.stdin)),
  );
  let reused: number = 0;
  const hook: ModuleHooks = registerHooks({
    load(url, context, nextLoad) {
      const source: string | undefined = modules.get(url);
      if (source === undefined || !Array.from(context.conditions).includes("require"))
        return nextLoad(url, context);
      ++reused;
      return { format: "commonjs", source, shortCircuit: true };
    },
  });
  try {
    process.argv.splice(1, 1);
    require(process.argv[1]!);
    console.log(`  process ${process.pid} reused ${reused} emitted modules`);
  } finally {
    hook.deregister();
  }
}

void start().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
  process.disconnect?.();
});
