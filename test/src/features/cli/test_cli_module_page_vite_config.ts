import { TestValidator } from "@nestia/e2e";
import {
  AutoMovieCliProductionPage,
  type AutoMovieCliProductionPageTypes,
} from "automovie";
import { deepStrictEqual } from "node:assert";
import * as path from "node:path";
import * as vite from "vite";

/**
 * The Vite configuration of a written module page serves the page from its own
 * folder with the production's configuration, and names the page as the
 * dependency scanner's entry in a form Vite resolves without its
 * `node_modules`-skipping glob.
 *
 * Scenarios:
 *
 * 1. A page with a configuration file and a public folder gives its folder as the
 *    root, both of them unchanged, warnings only, the screen kept, and
 *    `index.html` as the only scan entry.
 * 2. A page of a production with neither gives `false` for both, as Vite reads "no
 *    configuration file" and "no public folder".
 * 3. The entry holds none of the characters that make Vite treat it as a glob, and
 *    resolved against the root it is the page's own `index.html`, even when the
 *    folder lies under `node_modules` and holds parentheses.
 * 4. A production's Three installation is shared by its subject and the SDK.
 *    Vite keeps the production's own deduplicated packages and conditions.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the page root, retained production options, disabled fallbacks, literal scanner entry and shared Three installation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the exported planner with and without production configuration, resolves the entry under a folder with parentheses and passes its options to Vite's merger.
 * @evidence contracts/development/testing.md#independent-expectations Compares the explicit Vite options, resolves the expected page entry with Node and requires the merged config to retain the production's package and condition alongside Three.
 */
export function test_cli_module_page_vite_config(): void {
  // 1. A production with a configuration file and a public folder.
  const folder: string = path.resolve(
    "production",
    "node_modules",
    ".cache",
    "automovie",
    "inspect-1-2",
  );
  deepStrictEqual(
    AutoMovieCliProductionPage.planViteConfig({
      folder,
      configFile: path.resolve("production", "vite.config.ts"),
      publicDir: path.resolve("production", "public"),
    }),
    {
      root: folder,
      configFile: path.resolve("production", "vite.config.ts"),
      publicDir: path.resolve("production", "public"),
      logLevel: "warn",
      clearScreen: false,
      resolve: { dedupe: ["three"] },
      optimizeDeps: { entries: ["index.html"] },
    },
    "the page's configuration",
  );

  // 2. A production with neither.
  const bare: AutoMovieCliProductionPageTypes.ViteConfig =
    AutoMovieCliProductionPage.planViteConfig({
      folder,
      configFile: false,
      publicDir: false,
    });
  TestValidator.equals(
    "no configuration file and no public folder",
    [bare.configFile, bare.publicDir],
    [false, false],
  );

  // 3. The entry is a plain name that resolves to the page.
  const awkward: string = path.resolve(
    "Program Files (x86)",
    "production",
    "node_modules",
    ".cache",
    "automovie",
    "draw-1-2",
  );
  const entries: string[] = AutoMovieCliProductionPage.planViteConfig({
    folder: awkward,
    configFile: false,
    publicDir: false,
  }).optimizeDeps.entries;
  TestValidator.predicate(
    "no glob character",
    entries.every((entry: string): boolean => !/[*?[\]{}()!]/u.test(entry)),
  );
  TestValidator.equals(
    "the page's own index.html",
    entries.map((entry: string): string => path.resolve(awkward, entry)),
    [path.join(awkward, "index.html")],
  );

  // 4. Vite adds Three to the production's resolver settings.
  deepStrictEqual(
    vite.mergeConfig(
      { resolve: { dedupe: ["react"], conditions: ["production-custom"] } },
      bare,
    ).resolve,
    { dedupe: ["react", "three"], conditions: ["production-custom"] },
    "the production's resolver options and a shared Three package",
  );
}
