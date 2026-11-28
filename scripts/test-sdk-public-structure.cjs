"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { checkSdkPublicStructure } = require("./check-sdk-public-structure.cjs");

async function testSdkPublicStructure() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-sdk-structure-"));
  try {
    const source = path.join(root, "workspace");
    const packed = path.join(root, "packed");
    writePositiveFixture(source, packed);
    assert.deepEqual(await checkSdkPublicStructure(source, packed), []);
    assert.deepEqual(
      require(path.join(packed, "lib", "index.cjs")).API.normalize({ count: 2 }),
      { type: "count", mode: "one", count: 2 },
    );

    writeNegativeFixture(source, packed);
    const findings = await checkSdkPublicStructure(source, packed);
    const rules = [...new Set(findings.map((finding) => finding.rule))].sort();
    assert.deepEqual(rules, [
      "anonymous-contract",
      "bare-function",
      "callable-namespace",
      "implementation-derived-contract",
      "missing-export-declaration",
      "missing-packed-declaration",
      "missing-packed-export",
      "missing-runtime-export",
      "private-publication",
      "property-presence-dispatch",
      "undiscriminated-union",
      "undocumented-public-member",
    ]);
    assert(findings.some(({ rule, name, condition }) =>
      rule === "undocumented-public-member" && name === "Expected.value" &&
      condition === "import"));
    assert(!findings.some(({ rule, name }) =>
      rule === "undocumented-public-member" && name.startsWith("API")));
    assert(findings.some(({ rule, name, condition }) =>
      rule === "callable-namespace" && name === "merged" && condition === "import"));
    assert(findings.some(({ rule, name, condition }) =>
      rule === "missing-packed-export" && name === "API.normalize" && condition === "require"));
    assert(findings.some(({ rule, name, condition }) =>
      rule === "missing-export-declaration" && name === "undeclared" && condition === "import"));
    assert(findings.some(({ rule, name, condition }) =>
      rule === "missing-runtime-export" && name === "Expected" && condition === "require"));
    assert(findings.some(({ rule, route }) =>
      rule === "missing-packed-declaration" && route === "./missing"));
    assert(findings.some(({ rule, route }) =>
      rule === "private-publication" && route === "./internal"));
  } finally {
    fs.rmSync(root, { recursive: true });
  }
}

function writePositiveFixture(source, packed) {
  const manifest = {
    name: "@automovie/sdk-structure-fixture",
    files: ["src", "lib"],
    exports: {
      ".": {
        types: "./lib/index.d.ts",
        import: "./lib/index.mjs",
        require: "./lib/index.cjs",
      },
      "./package.json": "./package.json",
    },
    bin: { fixture: "./lib/bin.cjs" },
  };
  writeTree(source, {
    "package.json": JSON.stringify({
      name: manifest.name,
      main: "./src/workspace.ts",
      files: manifest.files,
      publishConfig: { exports: manifest.exports, bin: manifest.bin },
    }),
    "tsconfig.json": JSON.stringify({
      compilerOptions: { module: "NodeNext", strict: true },
      include: ["src"],
    }),
    "src/workspace.ts": "export function workspaceOnly(): number { return 0; }",
    "src/index.ts": [
      'export { Fixture as API } from "./owner";',
      'export type { IChoice, IGrid } from "./owner";',
      'export type * from "./typesOnly";',
      'export type { TypeOnly as AliasOnly } from "./typesOnly";',
    ].join("\n"),
    "src/owner.ts": [
      'export interface ICount { type: "count"; mode: "one"; count: number; }',
      'export interface ICountRange { type: "count"; mode: "range"; from: number; to: number; }',
      'export interface IEmpty { type: "empty"; }',
      "/** A counted or empty choice. */",
      "export type IChoice = ICount | ICountRange | IEmpty;",
      "/** A mapped copy of a record. */",
      "export type IGrid<T> = { [Key in keyof T]: T[Key] };",
      "/** Raw choice admission. */",
      "export namespace Fixture {",
      "  /** Read a raw saved choice. */",
      "  export function normalize(value: unknown): IChoice {",
      '    if (typeof value === "object" && value !== null && "count" in value &&',
      '        typeof value.count === "number") return { type: "count", mode: "one", count: value.count };',
      '    return { type: "empty" };',
      "  }",
      "}",
    ].join("\n"),
    "src/typesOnly.ts": [
      "/** A class exported for its type only. */",
      "export class TypeOnly {",
      "  /** A static member reached through the type-only export. */",
      "  static x(): number { return 1; }",
      "}",
    ].join("\n"),
    "src/bin.cts": 'import { API } from "./index"; void API;',
  });
  writeTree(packed, {
    "package.json": JSON.stringify(manifest),
    "lib/index.d.ts": [
      'export { Fixture as API } from "./owner";',
      'export type { IChoice, IGrid } from "./owner";',
      'export type * from "./typesOnly";',
      'export type { TypeOnly as AliasOnly } from "./typesOnly";',
    ].join("\n"),
    "lib/owner.d.ts": [
      'export interface ICount { type: "count"; mode: "one"; count: number; }',
      'export interface ICountRange { type: "count"; mode: "range"; from: number; to: number; }',
      'export interface IEmpty { type: "empty"; }',
      "export type IChoice = ICount | ICountRange | IEmpty;",
      "export type IGrid<T> = { [Key in keyof T]: T[Key] };",
      "export declare namespace Fixture {",
      "  function normalize(value: unknown): IChoice;",
      "}",
    ].join("\n"),
    "lib/typesOnly.d.ts": "export declare class TypeOnly { static x(): number; }",
    "lib/index.mjs": [
      "export const API = {",
      "  normalize(value) {",
      '    return typeof value?.count === "number"',
      '      ? { type: "count", mode: "one", count: value.count } : { type: "empty" };',
      "  },",
      "};",
    ].join("\n"),
    "lib/index.cjs": [
      "exports.API = {",
      "  normalize(value) {",
      '    return typeof value?.count === "number"',
      '      ? { type: "count", mode: "one", count: value.count } : { type: "empty" };',
      "  },",
      "};",
    ].join("\n"),
    "lib/bin.cjs": 'require("./index.cjs");',
  });
}

function writeNegativeFixture(source, packed) {
  for (const [directory, sourceManifest] of [[source, true], [packed, false]]) {
    const file = path.join(directory, "package.json");
    const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
    const exports = sourceManifest ? manifest.publishConfig.exports : manifest.exports;
    exports["./missing"] = { types: "./lib/missing.d.ts", default: "./lib/missing.cjs" };
    exports["./internal"] = { types: "./lib/private.d.ts", default: "./lib/private.cjs" };
    fs.writeFileSync(file, JSON.stringify(manifest));
  }

  writeTree(source, {
    "src/index.ts": [
      'export { Fixture as API } from "./owner";',
      'export { bare, merged, Expected, Invalid as IInvalid, type IDerived } from "./bad";',
      'export { worker } from "./internal/worker";',
    ].join("\n"),
    "src/bad.ts": [
      "export function bare(): number { return 0; }",
      "export function merged(): number { return 1; }",
      "export namespace merged { export const version: number = 2; }",
      "export namespace Expected { export const value: number = 6; }",
      "export type Invalid = { left: string } | { right: number };",
      "export type IDerived = ReturnType<typeof implementation>;",
      "export namespace Unsafe {",
      '  export function choose(input: Invalid): string { return "left" in input ? input.left : String(input.right); }',
      "}",
      "function implementation(): number { return 3; }",
    ].join("\n"),
    "src/internal/worker.ts": "export function worker(): number { return 4; }",
    "src/missing.ts": "export namespace Missing { export const count: number = 1; }",
  });
  writeTree(packed, {
    "lib/index.d.ts": [
      "export declare const API: object;",
      "export declare function bare(): number;",
      "export declare function merged(): number;",
      "export declare namespace merged { const version: number; }",
      "export declare namespace Expected { const value: number; }",
      "export type IInvalid = { left: string } | { right: number };",
      "export type IDerived = number;",
      "export declare function worker(): number;",
    ].join("\n"),
    "lib/negative.mjs": [
      "export const API = {};",
      "export function bare() { return 0; }",
      "export function merged() { return 1; }",
      "merged.version = 2;",
      "export function worker() { return 4; }",
      "export function undeclared() { return 5; }",
    ].join("\n"),
    "lib/negative.cjs": [
      "exports.API = {};",
      "exports.bare = () => 0;",
      "exports.merged = () => 1;",
      "exports.merged.version = 2;",
      "exports.worker = () => 4;",
      "exports.undeclared = () => 5;",
    ].join("\n"),
    "lib/missing.cjs": "exports.Missing = { count: 1 };",
  });
  const manifestFile = path.join(packed, "package.json");
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  manifest.exports["."].import = "./lib/negative.mjs";
  manifest.exports["."].require = "./lib/negative.cjs";
  fs.writeFileSync(manifestFile, JSON.stringify(manifest));
}

function writeTree(directory, files) {
  for (const [relative, contents] of Object.entries(files)) {
    const file = path.join(directory, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  }
}

if (require.main === module) {
  testSdkPublicStructure().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { testSdkPublicStructure };
