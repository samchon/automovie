import type { NextConfig } from "next";
import nextra from "nextra";
import path from "node:path";

import { SITE_BASE } from "./src/SITE_BASE";
import { recordChunkModules } from "./src/workspace/recordChunkModules";
import {
  type IWorkspaceBundle,
  workspaceBundles,
} from "./src/workspace/workspaceBundles";

const withNextra = nextra({});

/** Compile each package from its workspace entry in both development and production. */
const BUNDLES: readonly IWorkspaceBundle[] = workspaceBundles(process.cwd());

const config: NextConfig = {
  output: "export",
  trailingSlash: true,

  basePath: SITE_BASE,
  images: {
    unoptimized: true,
  },
  experimental: {
    webpackMemoryOptimizations: true,
  },
  transpilePackages: [
    ...new Set(BUNDLES.map(({ name }: IWorkspaceBundle): string => name)),
  ],
  webpack: (webpack, { dev, isServer }) => {
    // `pnpm run bundles` reads which sources the pages load.
    if (!dev && !isServer)
      webpack.plugins.push(
        recordChunkModules(
          path.resolve(process.cwd(), ".next", "chunk-modules.json"),
        ),
      );

    // The packages' sources go through the TypeScript compiler before Next's
    // own. Next's compiler leaves a name declared in one block of a
    // namespace unresolved in a later block of the same namespace, so the
    // browser reports it as not defined; TypeScript qualifies it.
    webpack.module.rules.unshift({
      test: /\.tsx?$/,
      include: BUNDLES.map(({ folder }) => folder),
      exclude: [/node_modules/, /\.test\.tsx?$/],
      enforce: "pre",
      use: [
        {
          loader: "ts-loader",
          options: {
            transpileOnly: true,
            configFile: path.resolve(process.cwd(), "tsconfig.json"),
            compilerOptions: {
              noEmit: false,
              allowImportingTsExtensions: false,
              jsx: "react-jsx",
              sourceMap: dev,
            },
          },
        },
      ],
    });
    return webpack;
  },
};

export default withNextra(config);
