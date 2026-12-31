import assert from "node:assert/strict";
import * as ts from "typescript/ast";
import { API } from "typescript/sync";

import { SESSION_CALLS } from "./SESSION_CALLS.ts";

/**
 * Count selected function calls in loaded CommonJS bundles during a walk.
 * Process-wide precise coverage would disable optimization in unrelated loops.
 *
 * @param clock Read elapsed milliseconds to schedule partial reports.
 */
export function countWalkCalls(clock: () => number = () => performance.now()) {
  const names: string[] = [];
  const counts: number[] = [];
  let entries = 0;
  let checkpoint: (() => void) | undefined;
  function hit(index: number): void {
    counts[index] = counts[index]! + 1;
    if ((++entries & 4095) === 0) checkpoint?.();
  }
  function instrumentBundle(file: string, code: string, target: object): string {
    const owner = file.replaceAll("\\", "/").split("/packages/")[1];
    assert(owner && !code.includes("__walkAuditHit"));
    const api = new API();
    try {
      const parsed = api.createSourceFile(file + ".cjs", code);
      try {
        const source = parsed.sourceFile;
        const edits: { offset: number; text: string }[] = [];
        function visit(node: ts.Node, parent?: ts.Node): void {
          if (ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node) ||
              ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
            const key = (!ts.isArrowFunction(node) && node.name) ||
              (parent && (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent)) && parent.name);
            const name = key && (ts.isIdentifier(key) || ts.isStringLiteral(key)) && key.text;
            const body = node.body;
            if (body && name && SESSION_CALLS.has(name.replace(/\d+$/u, ""))) {
              const slot = names.length;
              names.push(owner + "#" + name + "@" + node.getStart(source));
              counts.push(0);
              const call = "__walkAuditHit(" + slot + ")";
              if (ts.isBlock(body)) {
                let offset = body.getStart(source) + 1;
                for (const statement of body.statements) {
                  if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
                  offset = statement.end;
                }
                edits.push({ offset, text: ";" + call + ";" });
              } else {
                edits.push({ offset: body.getStart(source), text: "(" + call + "," });
                edits.push({ offset: body.end, text: ")" });
              }
            }
          }
          node.forEachChild((child) => visit(child, node));
        }
        visit(source);
        if (!edits.length) return code;
        Object.defineProperty(target, "__walkAuditHit", { value: hit });
        // Bind before any module initializer. Keep the bundle's directive prologue.
        let start = 0;
        for (const statement of source.statements) {
          if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
          start = statement.end;
        }
        let result = code.slice(0, start) + ";const __walkAuditHit = module.__walkAuditHit;";
        for (const { offset, text } of edits.sort((a, b) => a.offset - b.offset)) {
          result += code.slice(start, offset) + text;
          start = offset;
        }
        return result + code.slice(start);
      } finally {
        parsed.dispose();
      }
    } finally {
      api.close();
    }
  }
  function snapshot(): Record<string, number> {
    return Object.fromEntries(names.flatMap((name, i) => counts[i] ? [[name, counts[i]!]] : []));
  }
  function measure<Value>(run: () => Value, partial: (calls: Record<string, number>, stack: string) => void) {
    assert(names.length && !checkpoint);
    counts.fill(0);
    entries = 0;
    let next = clock() + 10000;
    checkpoint = () => {
      const now = clock();
      if (now < next) return;
      next = now + 10000;
      partial(snapshot(), new Error("Walk audit checkpoint").stack ?? "");
    };
    try {
      return { value: run(), calls: snapshot() };
    } finally {
      checkpoint = undefined;
    }
  }
  return { instrumentBundle, measure };
}
