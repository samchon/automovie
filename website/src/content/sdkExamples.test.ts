import * as archetypes from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { test } from "vitest";

import { failureLine } from "../smoke/siteFailure";

test("Website failure details identify each case without copying private input", () => {
  const person = { type: "person", index: 4, stage: "scene", measurement: { massKg: 74 } } as const;
  assert.equal(failureLine(person), "Cast member 5 was omitted at scene");
  assert.equal(failureLine({ type: "motion", id: "scarf-turn" }), "Motion export failed for scarf-turn");
  assert.equal(failureLine({ type: "smoke", index: 0, problems: 2 }), "Smoke case 1 reported 2 problems");
  assert.equal(failureLine({ type: "smoke", index: 2 }), "Smoke case 3 stopped before completion");
  const injected = JSON.parse('{"type":"motion","id":"private input"}');
  assert.equal(failureLine(injected), "Motion export failed for an unknown motion");
});

function example(page: string): string {
  const mdx = readFileSync(join(__dirname, "docs/sdk", page + ".mdx"), "utf8");
  const blocks = [...mdx.matchAll(/^```ts\r?\n([\s\S]*?)^```\s*$/gm)];
  assert.equal(blocks.length, 1, page);
  return blocks[0]![1]!;
}

/** Run the checked-in examples against the same public modules as the site. */
function execute(source: string): unknown[][] {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const output: unknown[][] = [];
  const run = new Function("require", "exports", "console", outputText);
  run((name: string) => {
    if (name === "@automovie/archetypes") return archetypes;
    if (name === "@automovie/compiler") return { AutoMovieCompiler };
    assert.fail(name);
  }, {}, {
    log: (...values: unknown[]) => output.push(values),
    warn: console.warn,
    error: (errors: unknown) => assert.fail(JSON.stringify(errors)),
  });
  return output;
}

function checkBench(source: string): void {
  const output = execute(source);
  assert.equal(output.length, 1);
  const [min, max] = output[0] as { y: number; z: number }[];
  assert.ok(Math.abs(max!.y - min!.y - 0.92) < 1e-9, "workbench height");
  assert.ok(Math.abs(max!.z - min!.z - 0.635) < 1e-9, "workbench depth");
}

test("the workbench of the compiler page has the size that the page states", () => {
  checkBench(example("compiler"));
});

test("Check the rendered SDK guide and retain diagnostics at each site failure", () => {
  const source = example("compiler");
  assert.throws(() => checkBench(source.replace("height: 0.92", "height: 0.82")), /workbench height/);
});

test("the mug of the archetypes page has the sites that the page names", (): void => {
  const output = execute(example("models") + `
    import { AutoMovieCompiler } from "@automovie/compiler";
    const compiler = new AutoMovieCompiler();
    try {
      const sites = compiler.model.product(mug, { type: "affordances" });
      if (!sites.success) console.error(sites.errors);
      console.log(...sites.value.map(({ id }) => id));
    } finally {
      compiler.close();
    }
  `);
  for (const id of ["grip", "lip"]) assert.ok(output[0]?.includes(id), id);
});

test("SDK docs route environments to @automovie/environments instead of retired archetype exports", (): void => {
  for (const page of ["index", "models"]) {
    const mdx = readFileSync(join(__dirname, "docs/sdk", `${page}.mdx`), "utf8");
    assert.ok(mdx.includes("@automovie/environments"), `${page}.mdx links @automovie/environments`);
    assert.doesNotMatch(mdx, /\bAutoMovieArchetypeEnvironment\b/u, `${page}.mdx omits retired export`);
  }
});
