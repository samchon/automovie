// Webpack pre-loader that transpiles workspace TypeScript sources with esbuild.
// Next's own compiler leaves a name declared in one block of a namespace
// unresolved in a later block of the same namespace; esbuild qualifies merged
// namespace members natively without installing legacy TypeScript 5.x.
"use strict";

const esbuild = require("esbuild");

module.exports = function esbuildWorkspaceLoader(source) {
  const callback = this.async();
  const options = typeof this.getOptions === "function" ? this.getOptions() : {};
  const isTsx = this.resourcePath.endsWith(".tsx");
  esbuild
    .transform(source, {
      loader: isTsx ? "tsx" : "ts",
      jsx: "automatic",
      target: "es2022",
      format: "esm",
      sourcefile: this.resourcePath,
      sourcemap: options.sourceMap === true ? "external" : false,
    })
    .then(
      (result) => {
        callback(
          null,
          result.code,
          result.map ? JSON.parse(result.map) : undefined,
        );
      },
      (error) => callback(error),
    );
};
