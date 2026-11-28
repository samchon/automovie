"use strict";

const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript-compiler");

const VERSION = 1;
const CAMPAIGN = 4222;
const STATEMENT_COUNT = 3;
const TYPESCRIPT_SOURCE = /^packages\/([^/]+)\/src\/.+\.(?:ts|tsx|mts|cts)$/u;

function readSdkDuplicateInventory(options = {}) {
  const root = path.resolve(options.root ?? path.join(__dirname, ".."));
  const inputs = options.sources ?? readWorkspaceSources(root);
  const sources = new Map(
    Object.entries(inputs)
      .map(([file, text]) => [portable(file), text])
      .filter(([file, text]) => isSdkSource(file, text))
      .sort(([left], [right]) => compare(left, right)),
  );
  const { program, absoluteFiles } = sourceProgram(root, sources);
  const checker = program.getTypeChecker();
  const files = new Map();
  const sourceProblems = [];
  const byFingerprint = new Map();
  const census = { bodies: 0, statementWindows: 0, namedContracts: 0 };

  for (const [file, text] of sources) {
    const source = program.getSourceFile(absoluteFiles.get(file));
    if (!source) {
      sourceProblems.push("Cannot read SDK source " + file);
      continue;
    }
    if (source.parseDiagnostics.length !== 0) {
      for (const problem of source.parseDiagnostics) {
        const line = source.getLineAndCharacterOfPosition(problem.start ?? 0).line + 1;
        sourceProblems.push(
          file + ":" + line + ": " + ts.flattenDiagnosticMessageText(problem.messageText, "\n"),
        );
      }
      continue;
    }
    const packageName = TYPESCRIPT_SOURCE.exec(file)[1];
    const imports = source.statements.flatMap((statement) => {
      if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement))
        return [];
      const specifier = statement.moduleSpecifier;
      return specifier && ts.isStringLiteral(specifier)
        ? [{
            specifier: specifier.text,
            target: resolveSource(file, specifier.text, sources) ?? null,
            typeOnly: ts.isImportDeclaration(statement)
              ? statement.importClause?.isTypeOnly === true
              : statement.isTypeOnly,
          }]
        : [];
    });
    files.set(file, { file, package: packageName, digest: digest(text), imports, consumers: [] });

    visit(source, source, file, packageName);

    function visit(node, sourceFile, relative, sdkPackage, enclosing) {
      const ownsBody = ts.isFunctionLike(node) && node.body !== undefined;
      const owner = ownsBody ? node : enclosing;
      if (ownsBody && (!ts.isBlock(node.body) || node.body.statements.length !== 0)) {
        census.bodies++;
        const bindings = declaredBindings(node, checker);
        const context = bodyContext(node, sourceFile, relative);
        const fingerprints = fingerprint([node.body], sourceFile, checker, bindings, root);
        const occurrence = address(node.body, node, sourceFile, relative, sdkPackage, fingerprints.references);
        const exact = register("exact-body", [context, fingerprints.exact], occurrence);
        const local = register("local-rename-body", [context, fingerprints.local], occurrence, exact);
        register("body-shape", [context, fingerprints.shape], occurrence, local);
      }
      if ((ts.isBlock(node) || ts.isCaseClause(node) || ts.isDefaultClause(node)) &&
          node.statements.length >= STATEMENT_COUNT) {
        for (let start = 0; start <= node.statements.length - STATEMENT_COUNT; start++) {
          census.statementWindows++;
          const window = node.statements.slice(start, start + STATEMENT_COUNT);
          const tokens = fingerprint(window, sourceFile, checker, new Map(), root);
          register("statement-window", tokens.exact,
            address(window[0], owner ?? node, sourceFile, relative, sdkPackage,
              tokens.references, window.at(-1).end));
        }
      }
      const members = ts.isInterfaceDeclaration(node)
        ? node.members
        : ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type)
          ? node.type.members
          : undefined;
      if (members?.length) {
        census.namedContracts++;
        const bases = ts.isInterfaceDeclaration(node) ? node.heritageClauses ?? [] : [];
        const namedMembers = orderContractMembers(members, sourceFile);
        const signature = [
          ...(node.typeParameters ?? []),
          ...bases,
          ...namedMembers,
        ];
        const tokens = fingerprint(signature, sourceFile, checker, new Map(), root);
        const occurrence = address(node, node, sourceFile, relative, sdkPackage, tokens.references);
        const exact = register("named-contract", tokens.local, occurrence);
        const memberShape = namedMembers.map((member) => [
          member.kind,
          member.name?.getText(sourceFile) ?? null,
          member.questionToken !== undefined,
          ts.canHaveModifiers(member) &&
            ts.getModifiers(member)?.some((modifier) => modifier.kind === ts.SyntaxKind.ReadonlyKeyword) === true,
        ]);
        register("named-contract-member-shape", memberShape, occurrence, exact);
      }
      ts.forEachChild(node, (child) => visit(child, sourceFile, relative, sdkPackage, owner));
    }
  }

  if (sourceProblems.length !== 0) throw new Error(sourceProblems.join("\n"));
  for (const record of files.values()) {
    for (const { target } of record.imports) {
      const consumers = files.get(target)?.consumers;
      if (consumers && !consumers.includes(record.file)) consumers.push(record.file);
    }
  }
  const candidateGroups = [...byFingerprint.values()]
    .filter((group) =>
      group.occurrences.length >= 2 &&
      (group.previous.size === 0 || group.previous.size >= 2),
    )
    .map(({ previous, ...group }) => ({
      ...group,
      scope: new Set(group.occurrences.map(({ package: name }) => name)).size > 1
        ? "cross-package"
        : "within-package",
    }))
    .sort((left, right) => compare(left.kind, right.kind) || compare(left.id, right.id));
  const reviews = reviewHandoff(candidateGroups, options.reviews ?? []);
  const childReceipts = (options.checkpoint?.issues ?? [])
    .filter((receipt) => receipt.parent === CAMPAIGN)
    .sort((left, right) => left.issue - right.issue);
  return {
    version: VERSION,
    compiler: ts.version,
    statementCount: STATEMENT_COUNT,
    sourceDigest: digest([...files.values()].map(({ file, digest: hash }) => [file, hash])),
    census,
    files: [...files.values()],
    candidateGroups,
    childReceipts,
    reviews,
  };

  function register(kind, value, occurrence, previous) {
    const id = kind + ":" + digest(value);
    let group = byFingerprint.get(id);
    if (!group) {
      group = { kind, id, occurrences: [], previous: new Set() };
      byFingerprint.set(id, group);
    }
    group.occurrences.push(occurrence);
    if (previous !== undefined) group.previous.add(previous);
    return id;
  }
}

function readWorkspaceSources(root) {
  const listed = execFileSync(
    "git",
    ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", "packages"],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
  const inputs = {};
  for (const file of new Set(listed.split("\0"))) {
    if (!TYPESCRIPT_SOURCE.test(file)) continue;
    const absolute = path.join(root, file);
    if (fs.existsSync(absolute)) inputs[file] = fs.readFileSync(absolute, "utf8");
  }
  return inputs;
}

function isSdkSource(file, text) {
  return TYPESCRIPT_SOURCE.test(file) &&
    !file.split("/").some((segment) => segment === ".." || segment === "node_modules") &&
    !/\.generated\.[cm]?tsx?$/u.test(file) &&
    !/^\s*(?:\/\/|\/\*+)\s*@generated\b/u.test(text);
}

function sourceProgram(root, sources) {
  const absoluteFiles = new Map([...sources.keys()].map((file) => [file, path.join(root, file)]));
  const relativeFiles = new Map([...absoluteFiles].map(([file, absolute]) => [portable(absolute), file]));
  const options = {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.Latest,
    noEmit: true,
    noLib: true,
    types: [],
  };
  const host = ts.createCompilerHost(options, true);
  host.getSourceFile = (absolute, version) => {
    const text = sources.get(relativeFiles.get(portable(absolute)));
    return text === undefined ? undefined : ts.createSourceFile(absolute, text, version, true);
  };
  host.resolveModuleNames = (specifiers, containingFile) => {
    const file = relativeFiles.get(portable(containingFile));
    return specifiers.map((specifier) => {
      const target = file === undefined ? undefined : resolveSource(file, specifier, sources);
      return target === undefined ? undefined : { resolvedFileName: absoluteFiles.get(target) };
    });
  };
  const program = ts.createProgram([...absoluteFiles.values()], options, host);
  return { program, absoluteFiles };
}

function resolveSource(file, specifier, sources) {
  let target;
  if (specifier.startsWith("."))
    target = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
  else if (specifier.startsWith("@automovie/")) {
    const [owner, ...route] = specifier.slice("@automovie/".length).split("/");
    target = ["packages", owner, "src", ...route].join("/");
  } else if (specifier === "automovie") target = "packages/cli/src";
  else return undefined;
  const stem = target.replace(/\.(?:jsx?|[cm]js)$/u, "");
  return [target, ...[".ts", ".tsx", ".mts", ".cts"].flatMap((extension) => [
    stem + extension,
    stem + "/index" + extension,
  ])].find((candidate) => sources.has(candidate));
}

/* Property order is immaterial; overloaded and computed signatures keep their order. */
function orderContractMembers(members, source) {
  if (!members.every((member) => ts.isPropertySignature(member) && !ts.isComputedPropertyName(member.name)))
    return members;
  const keys = members.map(({ name }) => name.getText(source));
  if (new Set(keys).size !== members.length) return members;
  return [...members].sort((left, right) =>
    compare(left.name.getText(source), right.name.getText(source)),
  );
}

function declaredBindings(node, checker) {
  const locals = new Map();
  function bind(name) {
    if (ts.isIdentifier(name)) {
      const symbol = checker.getSymbolAtLocation(name);
      if (symbol && !locals.has(symbol)) locals.set(symbol, locals.size);
    } else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
      for (const item of name.elements) if (ts.isBindingElement(item)) bind(item.name);
    }
  }
  function visit(current) {
    if (ts.isParameter(current) || ts.isVariableDeclaration(current)) bind(current.name);
    else if (ts.isFunctionDeclaration(current) && current.name) bind(current.name);
    ts.forEachChild(current, visit);
  }
  visit(node);
  return locals;
}

function bodyContext(node, source, file) {
  let contextualReceiver = false;
  function visit(current) {
    if (current.kind === ts.SyntaxKind.ThisKeyword ||
        current.kind === ts.SyntaxKind.SuperKeyword ||
        ts.isMetaProperty(current) ||
        (ts.isIdentifier(current) && current.text === "arguments"))
      contextualReceiver = true;
    if (!contextualReceiver) ts.forEachChild(current, visit);
  }
  visit(node.body);
  return [
    node.kind,
    ts.canHaveModifiers(node) &&
      (ts.getModifiers(node) ?? [])
        .map(({ kind }) => kind)
        .filter((kind) => kind === ts.SyntaxKind.AsyncKeyword || kind === ts.SyntaxKind.StaticKeyword),
    node.asteriskToken !== undefined,
    contextualReceiver ? file + "#" + ownerName(node, source) : null,
    node.parameters.map((parameter) => [
      parameter.name.kind,
      parameter.name.getText(source) === "this",
      parameter.type?.getText(source) ?? null,
      parameter.questionToken !== undefined,
      parameter.dotDotDotToken !== undefined,
      parameter.initializer?.getText(source) ?? null,
    ]),
    node.type?.getText(source) ?? null,
  ];
}

function fingerprint(nodes, source, checker, locals, root) {
  const exact = [];
  const local = [];
  const shape = [];
  const references = new Set();
  for (const node of nodes) visit(node);
  return { exact, local, shape, references: [...references].sort(compare) };

  function visit(node) {
    if (node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode)
      return;
    const children = node.getChildren(source);
    if (children.length !== 0) {
      exact.push(node.kind);
      local.push(node.kind);
      shape.push(node.kind);
      for (const child of children) visit(child);
      exact.push(-1);
      local.push(-1);
      shape.push(-1);
      return;
    }
    const text = node.getText(source);
    exact.push([node.kind, text]);
    let key = text;
    if (ts.isIdentifier(node)) {
      const symbol = checker.getSymbolAtLocation(node);
      const slot = locals.get(symbol);
      if (slot !== undefined && canRename(node)) key = ["local", slot];
      else {
        const external = externalBinding(symbol, node, checker, root);
        if (external !== undefined) {
          references.add(external);
          key = [text, external];
        }
      }
    }
    local.push([node.kind, key]);
    shape.push([node.kind, canGeneralizeLiteral(node) ? "literal" : key]);
  }
}

function canRename(node) {
  const owner = node.parent;
  return !ts.isShorthandPropertyAssignment(owner) &&
    !(ts.isBindingElement(owner) && owner.propertyName === undefined &&
      ts.isObjectBindingPattern(owner.parent));
}

function canGeneralizeLiteral(node) {
  if (!ts.isNumericLiteral(node) && !ts.isBigIntLiteral(node) && !ts.isStringLiteral(node))
    return false;
  const owner = node.parent;
  return owner.name !== node &&
    !(ts.isElementAccessExpression(owner) && owner.argumentExpression === node) &&
    !ts.isComputedPropertyName(owner);
}

function externalBinding(symbol, node, checker, root) {
  if (!symbol) return undefined;
  const alias = (symbol.flags & ts.SymbolFlags.Alias) !== 0
    ? checker.getAliasedSymbol(symbol)
    : undefined;
  const declaration = (alias?.declarations ?? symbol.declarations)?.[0];
  if (!declaration || declaration === node.parent) return undefined;
  const source = declaration.getSourceFile();
  const file = portable(path.relative(root, source.fileName));
  if (!TYPESCRIPT_SOURCE.test(file)) return undefined;
  return file + "#" + ownerName(declaration, source);
}

function ownerName(node, source) {
  const names = [];
  for (let owner = node; owner && !ts.isSourceFile(owner); owner = owner.parent) {
    if (owner.name && (owner === node || ts.isModuleDeclaration(owner) ||
        ts.isClassLike(owner) || ts.isFunctionLike(owner) || ts.isVariableDeclaration(owner)))
      names.unshift(owner.name.getText(source));
    else if (ts.isFunctionLike(owner) && !ts.isVariableDeclaration(owner.parent))
      names.unshift("<anonymous@" + (source.getLineAndCharacterOfPosition(owner.getStart(source)).line + 1) + ">");
  }
  return names.join(".") || "<module>";
}

function address(node, owner, source, file, packageName, references, end = node.end) {
  const first = source.getLineAndCharacterOfPosition(node.getStart(source));
  const last = source.getLineAndCharacterOfPosition(end);
  return {
    file,
    package: packageName,
    owner: ownerName(owner, source),
    line: first.line + 1,
    column: first.character + 1,
    endLine: last.line + 1,
    endColumn: last.character + 1,
    references,
  };
}

function reviewHandoff(groups, reviews) {
  const known = new Set(groups.map(({ id }) => id));
  const reviewed = new Set();
  const matched = [];
  const unmatched = [];
  for (const review of [...reviews].sort((left, right) => compare(left.candidate, right.candidate))) {
    if (typeof review.candidate !== "string" || reviewed.has(review.candidate) ||
        typeof review.reason !== "string" || review.reason.trim() === "" ||
        (review.type === "linked-issue"
          ? !Number.isSafeInteger(review.issue) || review.issue <= 0 ||
            typeof review.owner !== "string" || review.owner.trim() === "" ||
            typeof review.witness !== "string" || review.witness.trim() === ""
          : review.type !== "intentional-difference"))
      throw new Error("Invalid duplicate review " + JSON.stringify(review));
    reviewed.add(review.candidate);
    (known.has(review.candidate) ? matched : unmatched).push(review);
  }
  return { matched, unmatched, pending: groups.filter(({ id }) => !reviewed.has(id)).map(({ id }) => id) };
}

function portable(value) {
  return value.replaceAll("\\", "/");
}

function digest(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function compare(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function readJson(file) {
  return file === undefined
    ? undefined
    : JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/u, ""));
}

module.exports = { readSdkDuplicateInventory };

if (require.main === module) {
  const [root, checkpoint, reviews] = process.argv.slice(2);
  const inventory = readSdkDuplicateInventory({
    root,
    checkpoint: readJson(checkpoint),
    reviews: readJson(reviews),
  });
  process.stdout.write(JSON.stringify(inventory, null, 2) + "\n");
}
