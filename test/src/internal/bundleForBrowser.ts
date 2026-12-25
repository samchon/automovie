import { build } from "esbuild";

/**
 * Bundle one module and everything it imports into a script for a page.
 *
 * @param entry Absolute path of the module.
 * @param name The global variable that holds its exports in the page.
 * @returns The text of the script.
 */
export async function bundleForBrowser(
  entry: string,
  name: string,
): Promise<string> {
  const { outputFiles } = await build({
    entryPoints: [entry],
    platform: "browser",
    format: "iife",
    globalName: name,
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  return outputFiles[0]!.text;
}
