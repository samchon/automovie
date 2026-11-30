import { TestValidator } from "@nestia/e2e";
import {
  AutoMovieCliProductionPage,
  type AutoMovieCliProductionPageTypes,
} from "automovie";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import type { UserConfig } from "vite" with { "resolution-mode": "import" };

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
 * 4. The generated production config factory preserves the installed browser
 *    dependency and selects only linked SDK source for forced reoptimization.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the page root, retained Vite and public callbacks, disabled fallbacks, and literal entry under a dependency directory.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the exported Vite planner for fixtures with and without production configuration and for a page under `node_modules` with parentheses. Checks the planned fields and resolves the dependency entry to the actual page.
 * @evidence contracts/development/testing.md#independent-expectations Compares the explicit Vite option records, checks the entry against literal glob metacharacters, and computes the expected `index.html` path from the fixture root with Node's path resolver.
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
  TestValidator.equals(
    "the page's configuration",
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
      optimizeDeps: { entries: ["index.html"] },
    },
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

  // 4. The public factory used by the generated production's config file.
  const configUrl: string = pathToFileURL(
    path.resolve("production", "vite.config.ts"),
  ).href;
  const three: string = path.resolve(
    "node_modules",
    "three",
    "three.module.js",
  );
  for (const linked of [[], ["@automovie/motions"]]) {
    const config: UserConfig = AutoMovieCliProductionPage.viteConfig(
      configUrl,
      (id: string): string =>
        pathToFileURL(
          id === "three"
            ? three
            : path.resolve(
                "production",
                "node_modules",
                id,
                linked.includes(id) ? "index.ts" : "index.js",
              ),
        ).href,
    );
    TestValidator.equals(
      "SDK source dependency optimization",
      config.optimizeDeps,
      {
        include: linked,
        force: linked.length !== 0,
      },
    );
    TestValidator.equals(
      "the browser's installed Three entry",
      config.resolve?.alias,
      [{ find: /^three$/, replacement: three }],
    );
    TestValidator.equals(
      "lazy initialization of published CommonJS modules",
      config.build?.commonjsOptions?.strictRequires,
      true,
    );
  }
}
