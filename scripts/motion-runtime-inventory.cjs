"use strict";

const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript-compiler");
const {
  createPublicSourceExportIndex,
} = require("./public-source-exports.cjs");
const { describePublicExports } = require("./public-sdk-exports.cjs");

const NAME = "@automovie/motions";

function readMotionRuntimeInventory(options = {}) {
  const root = path.resolve(options.root ?? path.join(__dirname, ".."));
  const entry = options.entry === undefined
    ? createPublicSourceExportIndex({ root }).entrypoints.get(NAME)?.get(".")
    : path.resolve(options.entry);
  if (entry === undefined)
    throw new Error("The Motions root has no selected public declaration");
  const packageFile = motionPackageAt(entry);
  const manifest = JSON.parse(fs.readFileSync(packageFile, "utf8"));

  const configFile = path.join(root, "config", "tsconfig.json");
  const config = ts.readConfigFile(configFile, ts.sys.readFile);
  if (config.error !== undefined)
    throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
  const parsed = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    path.dirname(configFile),
  );
  if (parsed.errors.length !== 0 && parsed.errors.some((error) => error.code !== 18003))
    throw new Error(
      parsed.errors.map((error) => ts.flattenDiagnosticMessageText(error.messageText, "\n")).join("\n"),
    );
  const program = ts.createProgram([entry], {
    ...parsed.options,
    noEmit: true,
    skipLibCheck: true,
  });
  const sourceFile = program.getSourceFile(entry);
  if (sourceFile === undefined)
    throw new Error("Cannot read the selected Motions declaration " + entry);

  const rows = describePublicExports(program.getTypeChecker(), sourceFile);
  const pathsByTarget = new Map();
  for (const row of rows) {
    if (row.access !== "value") continue;
    const names = pathsByTarget.get(row.target) ?? new Set();
    names.add(row.path.join("."));
    pathsByTarget.set(row.target, names);
  }
  const symbols = rows.map((row) => {
    const qualified = row.path.join(".");
    const declarations = (row.target.declarations ?? []).map((declaration) => {
      const file = declaration.getSourceFile();
      return {
        file: portable(path.relative(path.dirname(packageFile), file.fileName)),
        line: file.getLineAndCharacterOfPosition(declaration.getStart(file)).line + 1,
        kind: ts.SyntaxKind[declaration.kind],
      };
    });
    return {
      path: qualified,
      access: row.access,
      target: row.target.getName(),
      declarations,
      callSignatures: row.callSignatures.length,
      constructSignatures: row.constructSignatures.length,
      namespace: row.namespace,
      inherited: row.inherited,
      aliases: [...(pathsByTarget.get(row.target) ?? [])]
        .filter((name) => name !== qualified)
        .sort(),
    };
  });
  symbols.sort((left, right) =>
    left.path.localeCompare(right.path) || left.access.localeCompare(right.access),
  );
  return {
    name: manifest.name,
    version: manifest.version,
    entry: portable(path.relative(path.dirname(packageFile), entry)),
    workspaceExports: manifest.exports ?? null,
    publishedExports: manifest.publishConfig?.exports ?? manifest.exports ?? null,
    symbols,
  };
}

function motionPackageAt(entry) {
  let directory = path.dirname(entry);
  for (;;) {
    const candidate = path.join(directory, "package.json");
    if (fs.existsSync(candidate)) {
      const data = JSON.parse(fs.readFileSync(candidate, "utf8"));
      if (data.name === NAME) return candidate;
    }
    const parent = path.dirname(directory);
    if (parent === directory)
      throw new Error("The selected declaration is outside a Motions package");
    directory = parent;
  }
}

function portable(value) {
  return value.split(path.sep).join("/");
}

module.exports = { readMotionRuntimeInventory };

if (require.main === module) {
  const input = process.argv[2];
  const inventory = readMotionRuntimeInventory(
    input === undefined ? {} : { entry: input },
  );
  process.stdout.write(JSON.stringify(inventory, null, 2) + "\n");
}
