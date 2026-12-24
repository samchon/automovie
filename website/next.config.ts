import type { NextConfig } from "next";
import nextra from "nextra";
import fs from "node:fs";
import path from "node:path";

import { SITE_BASE } from "./src/SITE_BASE";
import { recordChunkModules } from "./src/workspace/recordChunkModules";
import {
  type IWorkspaceBundle,
  workspaceBundles,
} from "./src/workspace/workspaceBundles";

const withNextra = nextra({});

/**
 * The workspace modules the site can import. Each name loads its TypeScript
 * source inside the workspace, so Next compiles them with the site instead of
 * reading a built `lib`. `pnpm run build:prebundle` writes one file for each.
 */
const BUNDLES: readonly IWorkspaceBundle[] = workspaceBundles(process.cwd());

const config: NextConfig = {
  output: "export",
  trailingSlash: true,

  basePath: SITE_BASE,
  eslint: {
    ignoreDuringBuilds: true,
  },

  // `pnpm typecheck` checks the site's sources with ttsc, as the rest of the
  // workspace is checked, so Next does not check them a second time with
  // another compiler.
  typescript: {
    ignoreBuildErrors: true,
  },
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

    const prebundleDir: string = path.resolve(process.cwd(), ".next-workspace");
    if (!dev && fs.existsSync(prebundleDir)) {
      const aliases: Record<string, string> = {};
      for (const { specifier, file } of BUNDLES) {
        const target: string = path.join(prebundleDir, file);
        if (fs.existsSync(target)) aliases[`${specifier}$`] = target;
      }
      webpack.resolve.alias = {
        ...webpack.resolve.alias,
        ...aliases,
      };
    }

    // Workspace source imports are often extensionless. Prefer their TypeScript
    // over JavaScript emitted beside it by another workspace command.
    webpack.resolve.extensions = [
      ".ts",
      ".tsx",
      ...webpack.resolve.extensions.filter(
        (extension: string): boolean =>
          extension !== ".ts" && extension !== ".tsx",
      ),
    ];

    // `render` and `viewer` write NodeNext specifiers (`./file.js`) for their
    // TypeScript sources.
    webpack.resolve.extensionAlias = {
      ...webpack.resolve.extensionAlias,
      ".js": [".ts", ".tsx", ".js"],
    };

    // The packages' sources go through the TypeScript compiler before Next's
    // own. Next's compiler leaves a name declared in one block of a
    // namespace unresolved in a later block of the same namespace
    // (`HumanArmClearance.overshoot` failed in the browser as
    // "overshoot is not defined"); TypeScript qualifies it.
    webpack.module.rules.unshift({
      test: /\.tsx?$/,
      include: [
        path.resolve(process.cwd(), "..", "packages"),
        path.resolve(process.cwd(), "..", "gallery"),
      ],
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
              incremental: false,
              jsx: "react-jsx",
              module: "esnext",
              target: "es2022",
              sourceMap: dev,
              plugins: [],
            },
          },
        },
      ],
    });
    return webpack;
  },
};

export default withNextra(config);
