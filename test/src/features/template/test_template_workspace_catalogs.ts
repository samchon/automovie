import { AutoMovieTemplateScaffold } from "@automovie/template";
import assert from "node:assert/strict";
import path from "node:path";
import { parse } from "yaml";

import { repositoryRoot } from "../internal/repositoryRoot";

/**
 * A production added to an older workspace resolves all its catalog references
 * and keeps the workspace's own dependencies, comments and installation
 * policy.
 *
 * Scenarios:
 *
 * 1. Registry pins, catalog links and overrides supply the appropriate
 *    resolutions.
 * 2. Aliases in either direction keep unrelated catalogs, overrides and a snapshot
 *    of all catalogs unchanged.
 * 3. A repeated add preserves the file's bytes. Absent catalogs are filled and
 *    malformed settings fail.
 * 4. A workspace that keeps its default catalog at the top level gains the
 *    member's third-party entries there and no second default catalog.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names catalog completion, dependency provenance, retained YAML aliases and policy, repeatability and malformed-input refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public scaffold's workspace renderer with registry, catalog-link and override fixtures. Reads every catalog reference of a generated member, checks existing workspace data and comments, verifies byte preservation on a repeat call and asserts that malformed catalogs throw.
 * @evidence contracts/development/testing.md#independent-expectations Requires a registry range or the literal local SDK path for each missing package according to the supplied provenance. Compares retained aliases, pins, workspace glob and build policy with their original fixture values, and compares the repeated CRLF file byte for byte.
 */
export function test_template_workspace_catalogs(): void {
  const directory: string = path.join(repositoryRoot(), "sample-workspace");
  const files: Record<string, string> = AutoMovieTemplateScaffold.create({
    name: "member",
    kind: "workspace-production",
  });
  const manifest: {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  } = JSON.parse(files["package.json"]!);
  const dependencies: Record<string, string> = {
    ...manifest.dependencies,
    ...manifest.devDependencies,
  };
  function complete(source: string): string {
    return AutoMovieTemplateScaffold.renderWorkspace({
      type: "complete",
      directory,
      source,
    });
  }
  for (const kind of ["production", "workspace"] as const) {
    const canonical: string = AutoMovieTemplateScaffold.renderWorkspace({
      type: "create",
      kind,
    });
    assert.equal(canonical, AutoMovieTemplateScaffold.renderWorkspace(kind));
    assert.equal(
      canonical,
      AutoMovieTemplateScaffold.create({ name: "catalogs", kind })[
        "pnpm-workspace.yaml"
      ],
    );
    assert.deepEqual(
      parse(canonical).packages,
      kind === "workspace"
        ? ["movies/shorts/*", "movies/series/*", "packages/*"]
        : undefined,
    );
  }
  for (const mode of ["registry", "catalog", "override"] as const) {
    const engine: string =
      mode === "catalog" ? "link:../packages/engine" : "1.2.3";
    const source: string = [
      "# keep the workspace owner's choices",
      "packages: [movies/shorts/*]",
      "pinned: &pinned",
      `  "@automovie/engine": ${engine}`,
      "catalogs:",
      "  automovie: *pinned",
      "  unrelated: *pinned",
      "  samchon: { ttsc: 1.0.0 }",
      "allowBuilds: { sharp: false }",
      ...(mode === "override"
        ? ["overrides:", '  "@automovie/engine": link:../packages/engine']
        : []),
      "",
    ].join("\n");
    const result: string = complete(source);
    assert.equal(
      result,
      AutoMovieTemplateScaffold.renderWorkspace({ directory, source }),
    );
    assert.equal(
      result,
      AutoMovieTemplateScaffold.renderWorkspace({
        type: undefined,
        directory,
        source,
      }),
    );
    const settings = parse(result);
    for (const [name, reference] of Object.entries(dependencies))
      assert.ok(
        settings.catalogs[reference.slice("catalog:".length) || "default"][
          name
        ],
        name,
      );
    for (const name of ["archetypes", "motions"]) {
      const key: string = `@automovie/${name}`;
      assert.equal(dependencies[key], "catalog:automovie");
      const spec: string = settings.catalogs.automovie[key];
      if (mode === "registry") assert.match(spec, /^\^\d+/u);
      else assert.equal(spec, `link:../packages/${name}`);
    }
    assert.equal(settings.catalogs.automovie["@automovie/engine"], engine);
    assert.equal(settings.catalogs.samchon.ttsc, "1.0.0");
    assert.deepEqual(settings.catalogs.unrelated, {
      "@automovie/engine": engine,
    });
    assert.deepEqual(settings.packages, ["movies/shorts/*"]);
    assert.deepEqual(settings.allowBuilds, { sharp: false });
    assert.deepEqual(settings.overrides, parse(source).overrides);
    assert.ok(result.includes("# keep the workspace owner's choices"));
    const crlf: string = result.replaceAll("\n", "\r\n");
    assert.equal(complete(crlf), crlf);
  }
  assert.ok(
    parse(complete("packages: []\n")).catalogs.automovie["@automovie/motions"],
  );
  const anchored = parse(
    complete(
      [
        "catalogs: &all",
        "  automovie: &sdk {}",
        "  unrelated: *sdk",
        "overrides: *sdk",
        "originalCatalogs: *all",
      ].join("\n"),
    ),
  );
  assert.deepEqual(anchored.overrides, {});
  assert.deepEqual(anchored.catalogs.unrelated, {});
  assert.deepEqual(anchored.originalCatalogs, { automovie: {}, unrelated: {} });
  assert.ok(anchored.catalogs.automovie["@automovie/archetypes"]);
  for (const source of [
    "catalogs: [",
    "catalogs: []",
    "catalogs: { automovie: false }",
  ])
    assert.throws(() => complete(source));

  // 4. A top-level default catalog is completed in place.
  const topLevel = parse(complete("catalog:\n  three: 0.1.0\n"));
  assert.equal(topLevel.catalog.three, "0.1.0");
  for (const [name, reference] of Object.entries(dependencies))
    if (reference === "catalog:") assert.ok(topLevel.catalog[name], name);
  assert.equal(topLevel.catalogs.default, undefined);
  assert.ok(topLevel.catalogs.automovie["@automovie/engine"]);
}
