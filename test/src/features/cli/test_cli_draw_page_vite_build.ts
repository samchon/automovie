import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliPage } from "automovie";
import * as fs from "node:fs";
import * as path from "node:path";

/**
 * The capture host's draw page builds the published CommonJS SDK with every
 * CommonJS module wrapped (`strictRequires`), set through Vite's API, so a
 * production's plain `vite.config.ts` needs no AutoMovie setting.
 *
 * Vite applies `build.commonjsOptions` only to a build: `resolvePlugins` in
 * vite 5.4 `src/node/plugins/index.ts` resolves the build plugins, the
 * CommonJS plugin among them, only when the command is `build`. The draw page
 * is the CLI's one build; the inspector's development server pre-bundles
 * CommonJS with esbuild instead.
 *
 * Scenarios:
 *
 * 1. `AutoMovieCliPage.serveDrawPage`, given a Vite that records its calls,
 *    builds once, with `build.commonjsOptions.strictRequires` true and target
 *    ES2022, from the generated page's own `index.html`.
 * 2. Its preview serves that build's output from the same folder with no
 *    configuration file, at the page's address, and closing the page stops
 *    the server and deletes the generated folder.
 */
export async function test_cli_draw_page_vite_build(): Promise<void> {
  const builds: IBuildConfig[] = [];
  const previews: IPreviewConfig[] = [];
  let stopped: number = 0;
  const vite: IRecordingVite = {
    build: async (config: IBuildConfig): Promise<void> => {
      builds.push(config);
    },
    preview: async (config: IPreviewConfig): Promise<IPreviewServer> => {
      previews.push(config);
      return {
        resolvedUrls: null,
        httpServer: {
          close: (done: (error?: Error) => void): void => {
            ++stopped;
            done();
          },
        },
      };
    },
  };
  const page: AutoMovieCliPage.IServeDrawPageHandle =
    await AutoMovieCliPage.serveDrawPage({
      root: process.cwd(),
      module: path.join("src", "index.ts"),
      vite,
    });
  let open: boolean = true;
  try {
    // 1. One build, wrapping every CommonJS module.
    TestValidator.equals("one build", builds.length, 1);
    const build: IBuildConfig = builds[0]!;
    TestValidator.equals(
      "every CommonJS module wrapped",
      build.build.commonjsOptions,
      { strictRequires: true },
    );
    TestValidator.equals("target", build.build.target, "es2022");
    TestValidator.equals(
      "the page's own entry",
      build.build.rollupOptions.input,
      path.join(build.root, "index.html"),
    );
    TestValidator.predicate(
      "the entry is written before the build",
      fs.existsSync(build.build.rollupOptions.input),
    );

    // 2. The preview serves that build, and closing removes it.
    TestValidator.equals("one preview", previews.length, 1);
    const preview: IPreviewConfig = previews[0]!;
    TestValidator.equals(
      "the build's output, without a configuration file",
      [preview.root, preview.configFile, preview.build.outDir],
      [build.root, false, build.build.outDir],
    );
    TestValidator.equals(
      "the page's address",
      page.url,
      `http://${preview.preview.host}:${preview.preview.port}/index.html`,
    );
    open = false;
    await page.close();
    TestValidator.equals("the server stopped", stopped, 1);
    TestValidator.predicate(
      "the generated folder deleted",
      !fs.existsSync(build.root),
    );
  } finally {
    if (open) await page.close();
  }
}

/** The part of Vite the draw page calls, recorded instead of run. */
interface IRecordingVite {
  build(config: IBuildConfig): Promise<void>;
  preview(config: IPreviewConfig): Promise<IPreviewServer>;
}

/** The members of a build configuration this case reads. */
interface IBuildConfig {
  root: string;
  build: {
    outDir: string;
    target: string;
    commonjsOptions: object;
    rollupOptions: { input: string };
  };
}

/** The members of a preview configuration this case reads. */
interface IPreviewConfig {
  root: string;
  configFile: string | false;
  build: { outDir: string };
  preview: { host: string; port: number };
}

/** The preview server a recording Vite returns. */
interface IPreviewServer {
  resolvedUrls: null;
  httpServer: { close(done: (error?: Error) => void): void };
}
