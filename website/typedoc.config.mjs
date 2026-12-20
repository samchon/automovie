// @ts-check

/**
 * The API reference of every library package, generated into `public/api/` so the
 * export serves it at `/api/`. Each package is documented from its
 * `src/index.ts` under its own name.
 *
 * @type {Partial<import("typedoc").TypeDocOptions>}
 */
const config = {
  name: "AutoMovie API",
  entryPointStrategy: "packages",
  entryPoints: ["../packages/*"],
  // The `automovie` command is a program and `core` is retired, so both are left out.
  exclude: ["../packages/cli", "../packages/core"],
  packageOptions: {
    entryPoints: ["src/index.ts"],
    skipErrorChecking: true,
    excludePrivate: true,
    excludeInternal: true,
    sourceLinkTemplate:
      "https://github.com/samchon/automovie/blob/master/{path}#L{line}",
    validation: { notExported: false, invalidLink: false },
  },
  out: "./public/api",
  readme: "none",
  hideGenerator: true,
  githubPages: false,
  navigationLinks: {
    Docs: "https://automovie.dev/docs/",
    GitHub: "https://github.com/samchon/automovie",
  },
  validation: { notExported: false, invalidLink: false },
};
export default config;
