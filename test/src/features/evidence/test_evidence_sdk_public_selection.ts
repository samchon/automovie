import { createEvidenceConfig } from "@automovie/config";
import assert from "node:assert/strict";

/**
 * Package claims select public declarations by their source depth.
 *
 * Scenarios:
 *
 * 1. The default configuration checks documentation, types and functions in root
 *    and topic TypeScript files.
 * 2. A type-only package can select multiple source extensions while keeping the
 *    same depth for each.
 */
export function test_evidence_sdk_public_selection(): void {
  const standard = createEvidenceConfig();
  assert.equal(standard.severity, "error");
  assert.deepEqual(
    standard.claims.map(({ name, symbol, files }) => ({ name, symbol, files })),
    [
      {
        name: "documentation",
        symbol: undefined,
        files: ["src/*.ts", "src/*/*.ts"],
      },
      { name: "types", symbol: "type", files: ["src/*.ts", "src/*/*.ts"] },
      {
        name: "functions",
        symbol: "function",
        files: ["src/*.ts", "src/*/*.ts"],
      },
    ],
  );

  const selected = createEvidenceConfig({
    scope: "types",
    extensions: ["ts", "tsx", "mts", "cts"],
  });
  const expected: string[] = [
    "src/*.ts",
    "src/*/*.ts",
    "src/*.tsx",
    "src/*/*.tsx",
    "src/*.mts",
    "src/*/*.mts",
    "src/*.cts",
    "src/*/*.cts",
  ];
  assert.deepEqual(
    selected.claims.map(({ name, symbol, files }) => ({ name, symbol, files })),
    [
      { name: "documentation", symbol: undefined, files: expected },
      { name: "types", symbol: "type", files: expected },
    ],
  );
}
