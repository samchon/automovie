import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

interface IRegisteredTestModule {
  url: string;
  deregister(): void;
}

/** Make esbuild output available to Node without emitting it to disk. */
export function registerTestModule(
  file: string,
  source: string,
  format: "module" | "commonjs" = "module",
): IRegisteredTestModule {
  const url = pathToFileURL(file).href;
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      return specifier === url
        ? { url, format, shortCircuit: true }
        : next(specifier, context);
    },
    load(resolved, context, next) {
      return resolved === url
        ? { format, source, shortCircuit: true }
        : next(resolved, context);
    },
  });
  return { url, deregister: (): void => hooks.deregister() };
}
