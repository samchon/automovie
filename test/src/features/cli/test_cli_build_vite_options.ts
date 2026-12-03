import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliBuild, AutoMovieCliPage } from "automovie";
import * as path from "node:path";

/**
 * `automovie build` bundles a production's own page with the production's
 * Vite, setting through Vite's API only the bundling options the capture draw
 * page builds with, so a production's plain `vite.config.ts` needs no
 * AutoMovie setting and its `pnpm run build` cannot drift from the draw page.
 *
 * Scenarios:
 *
 * 1. `AutoMovieCliBuild.build`, given a Vite that records its calls, builds
 *    once at the production's root with no other top-level member, so Vite
 *    reads the production's config file, entry and output folder, and sets
 *    only target ES2022 and `build.commonjsOptions.strictRequires`. It
 *    resolves to 0.
 * 2. Those options equal the draw page's build options from
 *    `AutoMovieCliPage.serveDrawPage`, member for member.
 * 3. Any argument is refused before Vite is called, naming the token and
 *    `vite.config.ts` as where build options belong.
 * 4. A failed Vite build rejects with a message naming the production and
 *    Vite's error as its cause.
 */
export async function test_cli_build_vite_options(): Promise<void> {
  const root: string = process.cwd();
  const builds: IBuildConfig[] = [];
  const recording: IRecordingVite = {
    build: async (config: IBuildConfig): Promise<void> => {
      builds.push(config);
    },
    preview: async (): Promise<IPreviewServer> => ({
      resolvedUrls: null,
      httpServer: {
        close: (done: (error?: Error) => void): void => done(),
      },
    }),
  };

  // 1. One build at the production's root with only the SDK's options.
  const status: number = await AutoMovieCliBuild.build({
    root,
    args: [],
    vite: recording,
  });
  TestValidator.equals("status", status, 0);
  TestValidator.equals("one build", builds.length, 1);
  TestValidator.equals("the production's own configuration", builds[0], {
    root,
    build: { target: "es2022", commonjsOptions: { strictRequires: true } },
  });

  // 2. The same options the draw page builds with.
  const page: AutoMovieCliPage.IServeDrawPageHandle =
    await AutoMovieCliPage.serveDrawPage({
      root,
      module: path.join("src", "index.ts"),
      vite: recording,
    });
  await page.close();
  TestValidator.equals("one draw page build", builds.length, 2);
  const draw: IBuildConfig = builds[1]!;
  TestValidator.equals(
    "the draw page's bundling options",
    [draw.build.target, draw.build.commonjsOptions],
    [builds[0]!.build.target, builds[0]!.build.commonjsOptions],
  );

  // 3. Arguments are refused before Vite runs.
  const refusal: string = await message(
    AutoMovieCliBuild.build({
      root,
      args: ["--outDir", "out"],
      vite: recording,
    }),
  );
  TestValidator.predicate(
    "the refusal names the tokens and the config file",
    refusal.includes('"--outDir" "out"') && refusal.includes("vite.config.ts"),
  );
  TestValidator.equals("no build after a refusal", builds.length, 2);

  // 4. Vite's failure is the cause.
  const failure: Error = new Error("Rollup failed to resolve import");
  let caught: unknown = null;
  try {
    await AutoMovieCliBuild.build({
      root,
      args: [],
      vite: {
        build: async (): Promise<void> => {
          throw failure;
        },
      },
    });
  } catch (error) {
    caught = error;
  }
  TestValidator.predicate(
    "the failure names the production and keeps Vite's error",
    caught instanceof Error &&
      caught.message.includes(root) &&
      caught.cause === failure,
  );
}

/** The message a refused promise rejects with. */
async function message(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("expected a refusal");
}

/** The part of Vite the build and draw page call, recorded instead of run. */
interface IRecordingVite {
  build(config: IBuildConfig): Promise<void>;
  preview(config: object): Promise<IPreviewServer>;
}

/** The members of a build configuration this case reads. */
interface IBuildConfig {
  root: string;
  build: {
    target: string;
    commonjsOptions: object;
  };
}

/** The preview server a recording Vite returns. */
interface IPreviewServer {
  resolvedUrls: null;
  httpServer: { close(done: (error?: Error) => void): void };
}
