"use strict";

const ts = require("typescript-compiler");

function describePublicExports(checker, sourceFile) {
  const module = checker.getSymbolAtLocation(sourceFile);
  if (module === undefined) return [];
  const records = [];
  const active = new Set();

  function visitModule(owner, prefix, value) {
    if (active.has(owner)) return;
    active.add(owner);
    for (const exported of checker.getExportsOfModule(owner)) {
      const target = unalias(checker, exported);
      const runtime = value && hasValueExport(checker, owner, exported, new Set());
      visit(target, [...prefix, exported.getName()], runtime);
    }
    active.delete(owner);
  }

  function visit(target, path, runtime, inherited = false) {
    const declarations = target.getDeclarations() ?? [];
    const declaration = target.valueDeclaration ?? declarations[0];
    if (declaration === undefined || declarations.every(hidden)) return;
    const namespace = (target.flags & ts.SymbolFlags.Module) !== 0;
    const type = checker.getTypeOfSymbolAtLocation(target, declaration);
    records.push({
      path,
      target,
      type,
      callSignatures: type.getCallSignatures().filter(visibleSignature),
      constructSignatures: type.getConstructSignatures().filter(visibleSignature),
      namespace,
      inherited,
      access: runtime ? "value" : "type",
    });
    const firstMember = records.length;
    if (namespace) visitModule(target, path, runtime);
    if (!(target.flags & ts.SymbolFlags.Class)) return;
    const names = new Set(
      records.slice(firstMember).filter((record) => record.path.length === path.length + 1 &&
        record.path.slice(0, -1).every((part, index) => part === path[index]))
        .map((record) => record.path.at(-1)),
    );
    visitClassMembers(target, type, path, runtime, names);
    visitClassMembers(
      target,
      checker.getDeclaredTypeOfSymbol(target),
      [...path, "prototype"],
      runtime,
      new Set(),
    );
  }

  function visitClassMembers(owner, type, path, runtime, names) {
    for (const member of checker.getPropertiesOfType(type)) {
      const name = member.getName();
      if (name === "prototype" || names.has(name)) continue;
      if (!(member.getDeclarations() ?? []).some((node) => ts.isClassLike(node.parent))) continue;
      const inherited = !(member.getDeclarations() ?? []).some(
        (node) => node.parent.name !== undefined &&
          checker.getSymbolAtLocation(node.parent.name) === owner,
      );
      const declaration = member.valueDeclaration ?? member.getDeclarations()?.[0];
      if (declaration === undefined || hidden(declaration)) continue;
      const memberType = checker.getTypeOfSymbol(member);
      records.push({
        path: [...path, name],
        target: member,
        type: memberType,
        callSignatures: memberType.getCallSignatures().filter(visibleSignature),
        constructSignatures: memberType.getConstructSignatures().filter(visibleSignature),
        namespace: false,
        inherited,
        access: runtime ? "value" : "type",
      });
    }
  }

  visitModule(module, [], true);
  return records;
}

function hidden(node) {
  return (node.name !== undefined && ts.isPrivateIdentifier(node.name)) ||
    (ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(
      (item) => item.kind === ts.SyntaxKind.PrivateKeyword ||
        item.kind === ts.SyntaxKind.ProtectedKeyword,
    )) === true;
}

function visibleSignature(signature) {
  return signature.declaration === undefined || !hidden(signature.declaration);
}

function unalias(checker, symbol) {
  return symbol.flags & ts.SymbolFlags.Alias
    ? checker.getAliasedSymbol(symbol)
    : symbol;
}

function hasValueExport(checker, owner, symbol, seen) {
  const target = unalias(checker, symbol);
  if (!(target.flags & ts.SymbolFlags.Value) || seen.has(owner)) return false;

  const visitedAliases = new Set();
  let alias = symbol;
  while (alias !== undefined && (alias.flags & ts.SymbolFlags.Alias)) {
    if (visitedAliases.has(alias)) return false;
    visitedAliases.add(alias);
    if (alias.getDeclarations()?.some(ts.isTypeOnlyImportOrExportDeclaration)) return false;
    alias = checker.getImmediateAliasedSymbol(alias);
  }

  const modules = (owner.getDeclarations() ?? []).filter(ts.isSourceFile);
  if (modules.length === 0 || symbol.getDeclarations()?.some(
    (declaration) => modules.includes(declaration.getSourceFile()),
  )) return true;

  // Star re-exports can expose a value only through a non-type-only route.
  seen.add(owner);
  for (const source of modules) {
    for (const statement of source.statements) {
      if (!ts.isExportDeclaration(statement) || statement.isTypeOnly ||
          statement.exportClause !== undefined || statement.moduleSpecifier === undefined) continue;
      const next = checker.getSymbolAtLocation(statement.moduleSpecifier);
      if (next === undefined) continue;
      const candidate = checker.getExportsOfModule(next).find(
        (item) => item.getName() === symbol.getName() && unalias(checker, item) === target,
      );
      if (candidate !== undefined && hasValueExport(checker, next, candidate, seen)) return true;
    }
  }
  return false;
}


function findLiteralDiscriminants(checker, variants) {
  const fields = variants.map((type) => {
    const row = new Map();
    for (const symbol of checker.getPropertiesOfType(type)) {
      if (symbol.flags & ts.SymbolFlags.Optional) continue;
      const field = checker.getTypeOfSymbol(symbol);
      const values = field.isUnion() ? field.types : [field];
      if (values.every((value) => value.isLiteral() ||
          (value.flags & (ts.TypeFlags.BooleanLiteral | ts.TypeFlags.Null)) !== 0))
        row.set(symbol.getName(), values.map((value) => checker.typeToString(value)));
    }
    return row;
  });
  return selectLiteralKeys(fields, new Set());
}

function selectLiteralKeys(rows, used) {
  if (rows.length < 2) return [];
  for (const key of rows[0].keys()) {
    if (used.has(key) || !rows.every((row) => row.has(key))) continue;
    const byValue = new Map();
    for (const row of rows) {
      for (const value of row.get(key)) {
        let matches = byValue.get(value);
        if (matches === undefined) byValue.set(value, matches = []);
        matches.push(row);
      }
    }
    if (![...byValue.values()].some((matches) => matches.length < rows.length)) continue;
    const remaining = new Set(used).add(key);
    const choices = [...byValue.values()].map((matches) => selectLiteralKeys(matches, remaining));
    if (choices.every((choice) => choice !== undefined))
      return [...new Set([key, ...choices.flat()])];
  }
  return undefined;
}

module.exports = { describePublicExports, findLiteralDiscriminants };
