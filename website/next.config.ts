import type { NextConfig } from "next";
import nextra from "nextra";
import fs from "node:fs";
import path from "node:path";

import { SITE_BASE } from "./src/SITE_BASE";

const withNextra = nextra({});

/**
 * The workspace packages the site bundles. Each one's `exports` points at
 * its TypeScript source inside the workspace, so Next compiles them with the
 * site instead of reading a built `lib`.
 */
const WORKSPACE_PACKAGES: string[] = [
  "@automovie/archetypes",
  "@automovie/core",
  "@automovie/geometry",
  "@automovie/physics",
  "@automovie/kinematics",
  "@automovie/film",
  "@automovie/compiler",
  "@automovie/gallery",
  "@automovie/human",
  "@automovie/interface",
  "@automovie/motions",
  "@automovie/recovery",
  "@automovie/render",
  "@automovie/viewer",
];

/** Pre-bundled workspace modules emitted by `pnpm run build:prebundle`. */
const PREBUNDLE_ALIASES: readonly [string, string][] = [
  ["@automovie/interface", "interface.mjs"],
  ["@automovie/core", "engine.mjs"],
  ["@automovie/geometry", "geometry.mjs"],
  ["@automovie/physics", "physics.mjs"],
  ["@automovie/kinematics", "kinematics.mjs"],
  ["@automovie/film", "film.mjs"],
  ["@automovie/compiler", "compiler.mjs"],
  ["@automovie/exchange", "exchange.mjs"],
  ["@automovie/human", "human.mjs"],
  ["@automovie/archetypes", "archetypes.mjs"],
  ["@automovie/motions", "motions.mjs"],
  ["@automovie/recovery", "recovery.mjs"],
  ["@automovie/recovery/photo", "recovery-photo.mjs"],
  ["@automovie/render", "render.mjs"],
  ["@automovie/viewer", "viewer.mjs"],
  ["@automovie/gallery", "gallery.mjs"],
  ["@automovie/gallery/compute", "gallery-compute.mjs"],
];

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
  transpilePackages: WORKSPACE_PACKAGES,
  webpack: (webpack, { dev }) => {
    const prebundleDir: string = path.resolve(process.cwd(), ".next-workspace");
    if (!dev && fs.existsSync(prebundleDir)) {
      const aliases: Record<string, string> = {};
      for (const [specifier, file] of PREBUNDLE_ALIASES) {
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
