"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const ts = require("typescript-compiler");
const { describePublicExports, findLiteralDiscriminants } = require("./public-sdk-exports.cjs");
const { isInternalRoute, packageTarget, subpathRoutes } = require("./public-source-exports.cjs");

async function checkSdkPublicStructure(workspace, packed) {
  const source = readManifest(workspace, true);
  const installed = readManifest(packed, false);
  const findings = [];
  if (installed.name !== source.name)
    throw new Error("Packed package name does not match " + source.name);
  const expected = routeTable(source);
  const actual = routeTable(installed);
  const observations = [];

  for (const route of new Set([...expected.keys(), ...actual.keys()])) {
    if (route === "./package.json") continue;
    if (isInternalRoute(route)) {
      findings.push({ rule: "private-publication", route });
      continue;
    }
    if (route.includes("*")) {
      findings.push({ rule: "unsupported-export-pattern", route });
      continue;
    }
    if (!expected.has(route) || !actual.has(route)) {
      findings.push({
        rule: expected.has(route) ? "missing-packed-route" : "unexpected-packed-route",
        route,
      });
      continue;
    }
    for (const condition of ["import", "require"]) {
      const key = { route, condition };
      const configured = expected.get(route);
      const emitted = actual.get(route);
      const sourceEntry = selectTarget(configured, condition, true);
      const sourceFile = sourceEntry === undefined ? undefined : packageTarget(
        { directory: workspace, manifest: source },
        sourceEntry.startsWith("./") ? sourceEntry : "./" + sourceEntry,
      );
      const runtimeEntry = selectTarget(emitted, condition, false);
      const runtimeFile = runtimeEntry === undefined ? undefined : packedFile(packed, runtimeEntry);
      const declarationEntry = selectTarget(emitted, condition, true);
      const declarationTarget = declarationEntry === undefined ? undefined : declarationPath(declarationEntry);
      const declarationFile = declarationTarget === undefined ? undefined : packedFile(packed, declarationTarget);
      const expectedRuntime = selectTarget(configured, condition, false) !== undefined;
      if (sourceFile === undefined) {
        if (sourceEntry !== undefined) findings.push({ rule: "missing-source-entry", ...key });
        continue;
      }
      if (declarationFile === undefined) findings.push({ rule: "missing-packed-declaration", ...key });
      if (expectedRuntime && runtimeFile === undefined)
        findings.push({ rule: "missing-packed-runtime", ...key });
      observations.push({ ...key, sourceFile, declarationFile, runtimeFile });
    }
  }
  checkExecutables(workspace, source, packed, installed, findings);

  const sourceProgram = makeProgram(observations.map((entry) => entry.sourceFile), sourceOptions(workspace));
  const packedProgram = makeProgram(
    observations.flatMap((entry) => entry.declarationFile ?? []),
    { module: ts.ModuleKind.NodeNext, types: [] },
  );
  const checkedContracts = new Set();
  for (const entry of observations) {
    const key = { route: entry.route, condition: entry.condition };
    const sourceExports = describeEntry(sourceProgram, entry.sourceFile, findings, "source", key);
    const declarations = entry.declarationFile === undefined
      ? []
      : describeEntry(packedProgram, entry.declarationFile, findings, "packed", key);
    const sourceNames = byAddress(sourceExports);
    const packedNames = byAddress(declarations);
    const sourceChecker = sourceProgram.getTypeChecker();
    for (const [address, record] of sourceNames) {
      const name = record.path.join(".");
      // Each public owner and reachable member needs its own summary; an
      // inherited member is documented where it is declared.
      if (!record.inherited && declaredIn(workspace, record.target) &&
          record.target.getDocumentationComment(sourceChecker).length === 0)
        findings.push({ rule: "undocumented-public-member", ...key, name });
      const emittedRecord = packedNames.get(address);
      if (entry.declarationFile !== undefined && emittedRecord?.access !== record.access)
        findings.push({ rule: "missing-packed-export", ...key, name });
      if (record.path.length === 1 && record.access === "value" &&
          record.callSignatures.length > 0)
        findings.push({
          rule: record.namespace ? "callable-namespace" : "bare-function",
          ...key,
          name,
        });
      if (record.path.length === 1 &&
          record.target.getDeclarations()?.some((node) => inInternalSource(workspace, node)))
        findings.push({ rule: "private-publication", ...key, name });
    }
    for (const [address, record] of packedNames)
      if (sourceNames.get(address)?.access !== record.access)
        findings.push({ rule: "unexpected-packed-export", ...key, name: record.path.join(".") });

    if (!checkedContracts.has(entry.sourceFile)) {
      checkedContracts.add(entry.sourceFile);
      checkContracts(sourceProgram.getTypeChecker(), sourceExports, workspace, findings);
    }
    if (entry.declarationFile !== undefined && !checkedContracts.has(entry.declarationFile)) {
      checkedContracts.add(entry.declarationFile);
      checkContracts(packedProgram.getTypeChecker(), declarations, packed, findings);
    }
    if (entry.runtimeFile === undefined) continue;
    const provided = await runtimeNames(entry.runtimeFile, entry.condition, findings, key);
    if (provided === undefined) continue;
    for (const record of packedNames.values())
      if (record.path.length === 1 && record.access === "value" && !provided.has(record.path[0]))
        findings.push({ rule: "missing-runtime-export", ...key, name: record.path[0] });
    for (const name of provided)
      if (packedNames.get(JSON.stringify([name]))?.access !== "value")
        findings.push({ rule: "missing-export-declaration", ...key, name });
  }
  return findings;
}

function readManifest(directory, workspace) {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8"));
  return workspace ? { ...manifest, ...manifest.publishConfig, publishConfig: manifest.publishConfig } : manifest;
}

function routeTable(manifest) {
  if (manifest.exports !== undefined) return new Map(subpathRoutes(manifest.exports));
  return new Map([[".", {
    types: manifest.types ?? manifest.typings,
    default: manifest.main ?? "./index.js",
  }]]);
}

function selectTarget(value, condition, types) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const branch of value) {
      const target = selectTarget(branch, condition, types);
      if (target !== undefined) return target;
    }
  } else if (value !== null && typeof value === "object") {
    for (const [key, branch] of Object.entries(value)) {
      if (key !== "default" && key !== condition && key !== "node" &&
          key !== "node-addons" && !(types && key === "types")) continue;
      const target = selectTarget(branch, condition, types);
      if (target !== undefined) return target;
    }
  }
  return undefined;
}

function declarationPath(target) {
  if (target.endsWith(".mjs")) return target.slice(0, -4) + ".d.mts";
  if (target.endsWith(".cjs")) return target.slice(0, -4) + ".d.cts";
  if (target.endsWith(".js")) return target.slice(0, -3) + ".d.ts";
  return /\.d\.[cm]?ts$/u.test(target) ? target : undefined;
}

function packedFile(packed, target) {
  const file = path.resolve(packed, target);
  if (!inside(packed, file) || !fs.existsSync(file)) return undefined;
  const real = fs.realpathSync(file);
  return inside(fs.realpathSync(packed), real) && fs.statSync(real).isFile() ? real : undefined;
}

function inside(directory, file) {
  const relative = path.relative(directory, file);
  return relative !== ".." && !relative.startsWith(".." + path.sep) &&
    !path.isAbsolute(relative);
}

function checkExecutables(workspace, source, packed, installed, findings) {
  const sourceBins = binEntries(source);
  const installedBins = binEntries(installed);
  for (const name of new Set([...Object.keys(sourceBins), ...Object.keys(installedBins)])) {
    const sourceTarget = sourceBins[name];
    const installedTarget = installedBins[name];
    if (sourceTarget === undefined || installedTarget === undefined) {
      findings.push({ rule: sourceTarget === undefined ? "unexpected-packed-bin" : "missing-packed-bin", name });
      continue;
    }
    const sourcePath = sourceTarget.startsWith("./") ? sourceTarget : "./" + sourceTarget;
    if (packageTarget({ directory: workspace, manifest: source }, sourcePath) === undefined)
      findings.push({ rule: "missing-source-bin", name });
    if (packedFile(packed, installedTarget) === undefined)
      findings.push({ rule: "missing-packed-bin", name });
  }
}

function binEntries(manifest) {
  if (typeof manifest.bin === "string") return { [manifest.name.split("/").at(-1)]: manifest.bin };
  return manifest.bin ?? {};
}

function sourceOptions(workspace) {
  const config = ts.getParsedCommandLineOfConfigFile(
    path.join(workspace, "tsconfig.json"),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: throwDiagnostic },
  );
  if (config === undefined) throw new Error("Unable to read the workspace compiler configuration");
  if (config.errors.length > 0) throwDiagnostic(config.errors[0]);
  return config.options;
}

function throwDiagnostic(diagnostic) {
  throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
}

function makeProgram(files, options) {
  return ts.createProgram([...new Set(files)], {
    ...options,
    noEmit: true,
    skipLibCheck: true,
  });
}

function describeEntry(program, file, findings, stage, key) {
  const sourceFile = program.getSourceFile(file);
  const checker = program.getTypeChecker();
  if (sourceFile === undefined || checker.getSymbolAtLocation(sourceFile) === undefined) {
    findings.push({ rule: "unreadable-" + stage + "-module", ...key });
    return [];
  }
  return describePublicExports(checker, sourceFile);
}

function byAddress(records) {
  return new Map(records.map((record) => [JSON.stringify(record.path), record]));
}

function declaredIn(directory, symbol) {
  return (symbol.getDeclarations() ?? []).some((declaration) => {
    const source = declaration.getSourceFile();
    return !source.isDeclarationFile && inside(directory, source.fileName);
  });
}

function inInternalSource(directory, declaration) {
  const file = declaration.getSourceFile().fileName;
  return inside(directory, file) && isInternalRoute(
    path.relative(directory, file).split(path.sep).join("/"),
  );
}

async function runtimeNames(file, condition, findings, key) {
  try {
    const values = condition === "import" ? await import(pathToFileURL(file).href) : require(file);
    const names = new Set(Object.keys(values));
    if (condition === "import") {
      const cjs = commonJsValue(file);
      if (cjs !== undefined && values.default === cjs) {
        names.delete("module.exports");
        if (!Object.prototype.hasOwnProperty.call(cjs, "default")) names.delete("default");
      }
    }
    return names;
  } catch (error) {
    findings.push({ rule: "unreadable-packed-runtime", ...key, detail: String(error) });
    return undefined;
  }
}

function commonJsValue(file) {
  if (file.endsWith(".mjs")) return undefined;
  const cached = require.cache[file];
  return cached === undefined ? undefined : cached.exports;
}

function checkContracts(checker, records, directory, findings) {
  const declarations = new Set();
  const sourceFiles = new Set();
  const runtime = new Set(records.filter((record) => record.access === "value")
    .map((record) => record.target));
  const visited = new Set();

  function enqueue(symbol) {
    for (const declaration of symbol.getDeclarations() ?? []) {
      if (!inside(directory, declaration.getSourceFile().fileName)) continue;
      declarations.add(declaration);
    }
  }

  for (const record of records) enqueue(record.target);
  for (const declaration of declarations) {
    sourceFiles.add(declaration.getSourceFile());
    visitSignature(declaration);
  }
  for (const source of sourceFiles)
    if (!source.isDeclarationFile) ts.forEachChild(source, visitDispatch);

  function visitSignature(node) {
    if (visited.has(node)) return;
    visited.add(node);
    if (ts.isBlock(node) || ts.isModuleDeclaration(node) ||
        ts.isPrivateIdentifier(node.name ?? node) ||
        (ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(
          (modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword ||
            modifier.kind === ts.SyntaxKind.ProtectedKeyword,
        ))) return;
    if (ts.isExpression(node) && !ts.isExpressionWithTypeArguments(node)) return;
    if (ts.isTypeLiteralNode(node) && node.members.length > 0 &&
        !(ts.isTypeAliasDeclaration(node.parent) && node.parent.type === node))
      report("anonymous-contract", node);
    if (ts.isUnionTypeNode(node) && undiscriminated(node.types, checker))
      report("undiscriminated-union", node);

    if (ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)) {
      const name = ts.isTypeReferenceNode(node) ? node.typeName : node.expression;
      const symbol = resolvedSymbol(checker, name);
      if (symbol !== undefined) enqueue(symbol);
    } else if (ts.isTypeQueryNode(node)) {
      const symbol = resolvedSymbol(checker, node.exprName);
      if (symbol !== undefined && !runtime.has(symbol) &&
          (symbol.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.ValueModule)) &&
          symbol.getDeclarations()?.some((part) => inside(directory, part.getSourceFile().fileName)))
        report("implementation-derived-contract", node);
    }
    ts.forEachChild(node, visitSignature);
  }

  function visitDispatch(node) {
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.InKeyword &&
        ts.isStringLiteral(node.left)) {
      const type = checker.getTypeAtLocation(node.right);
      const variants = type.isUnion() ? type.types.filter(objectShape) : [];
      if (variants.length > 1) {
        const name = node.left.text;
        if (variants.some((variant) => checker.getPropertyOfType(variant, name) !== undefined) &&
            variants.some((variant) => checker.getPropertyOfType(variant, name) === undefined))
          report("property-presence-dispatch", node);
      }
    }
    ts.forEachChild(node, visitDispatch);
  }

  function report(rule, node) {
    const source = node.getSourceFile();
    const location = source.getLineAndCharacterOfPosition(node.getStart(source));
    findings.push({
      rule,
      file: path.relative(directory, source.fileName).split(path.sep).join("/"),
      line: location.line + 1,
      column: location.character + 1,
    });
  }
}

function resolvedSymbol(checker, name) {
  const symbol = checker.getSymbolAtLocation(name);
  return symbol !== undefined && (symbol.flags & ts.SymbolFlags.Alias)
    ? checker.getAliasedSymbol(symbol)
    : symbol;
}

function objectShape(type) {
  return (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0 &&
    type.getCallSignatures().length === 0 && type.getConstructSignatures().length === 0;
}

function undiscriminated(nodes, checker) {
  const variants = nodes.flatMap((node) => {
    const type = checker.getTypeFromTypeNode(node);
    return type.isUnion() ? type.types : [type];
  }).filter((type) => !(type.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Never)));
  if (variants.length < 2 || !variants.every(objectShape)) return false;
  return findLiteralDiscriminants(checker, variants) === undefined;
}

if (require.main === module) {
  const [workspace, packed] = process.argv.slice(2);
  if (workspace === undefined || packed === undefined || process.argv.length !== 4) {
    console.error("Usage: node scripts/check-sdk-public-structure.cjs WORKSPACE_PACKAGE INSTALLED_PACKAGE");
    process.exitCode = 2;
  } else {
    checkSdkPublicStructure(path.resolve(workspace), path.resolve(packed)).then(
      (findings) => {
        console.log(JSON.stringify(findings, null, 2));
        if (findings.length > 0) process.exitCode = 1;
      },
      (error) => {
        console.error(error);
        process.exitCode = 2;
      },
    );
  }
}

module.exports = { checkSdkPublicStructure };
