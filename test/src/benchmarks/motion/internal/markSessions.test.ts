import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { test } from "vitest";

import { digest } from "./digest.ts";
import { markSessions } from "./markSessions.ts";
import { sessionTrace } from "./sessionTrace.ts";

function source(file: string): string {
  return readFileSync(resolve(__dirname, "../../../../..", file), "utf8").replaceAll("\r\n", "\n");
}

test("session accounting instruments the complete physical owner set before accepting any work", () => {
  const markers = markSessions();
  // Keep the expected owners independent of the marker's registry. Check
  // runRecord first so an old marker fails at its actual reuse boundary.
  const expected: Record<string, number> = {};
  function include(folder: string, counts: Record<string, number>): void {
    for (const [name, count] of Object.entries(counts))
      expected["packages/" + folder + "/" + name + ".ts"] = count;
  }
  include("compiler/src/internal/records", {
    runRecord: 5, workOf: 1, register: 1, keepAnswer: 1, testRecord: 2, inputHolds: 2,
    digestSelection: 2, recordHolds: 1,
    measureValue: 9, ownInput: 1, replaceOwners: 6, chargeMetadata: 3, chargeRecord: 1,
    indexParts: 1, keepValue: 1, releaseKept: 1, createSharedStore: 2, createDatabase: 2,
    lendAnswer: 1, shareLists: 8,
  });
  include("compiler/src/internal/staging-compilation", { registerPasses: 3 });
  include("kinematics/src/internal", {
    "target-solving/solveMoment": 8, "target-solving/bindPoses": 4, "target-solving/recallPoses": 2,
    "pose-solve/solvePose": 2, "pose-solve/holdPose": 1, "pose-solve/readState": 1,
    "least-work/prepareParts": 3, "least-work/prepareWantedPlaces": 5,
    "piece-joining/groupPieces": 1, "piece-joining/isSameList": 1,
    "motion-measuring/sourceCubics": 5, "motion-measuring/readCubicEvidence": 2,
    "staging-reporting/coordinateLimits": 2, "schedule-setting/stretchTimes": 1,
    "span-correcting/correctSpans": 1, "mass-leading/weighPhase": 1,
    "mass-movement/leanMass": 4, "mass-movement/layMassCourse": 2,
    "mass-movement/writeMassRecords": 1, "leg-solving/settleStep": 1, "leg-solving/runRounds": 3,
  });
  include("geometry/src/internal", { "cubic-piece/cubicRange": 1, "exact-polynomials/encloseCubicLevel": 2 });
  include("physics/src/internal/clearance", {
    readLinkDistance: 1, readSolidDistance: 1, proveOverTime: 3, sweptApart: 4,
  });
  const failures: string[] = [];
  for (const file of Object.keys(expected)) {
    try {
      const original = source(file);
      const marked = markers.instrument(file, original);
      assert.equal(marked.split("const ownerProbe = ").length, 2, file);
      assert.throws(() => markers.instrument(file, original), /Repeated session source/u);
    } catch (error) {
      failures.push(file + ": " + String(error));
    }
  }
  assert.deepEqual(failures, []);
  const { sites } = markers.finish();
  assert.deepEqual(sites, expected);
  const registerFile = "packages/compiler/src/internal/records/register.ts";
  const markedRegister = markSessions().instrument(registerFile, source(registerFile));
  assert.match(markedRegister, /pose-input[\s\S]+result = find\(request[\s\S]+pose-answer/u);
  assert.match(markedRegister, /pose-answer.*answer, version: asked\.version, serial: record\.serial, borrowed/u);
  assert.ok(markedRegister.indexOf("pose-answer") < markedRegister.indexOf("noteAsked(request, result.record)"));
  const bindFile = "packages/kinematics/src/internal/target-solving/bindPoses.ts";
  const markedBind = markSessions().instrument(bindFile, source(bindFile));
  assert.equal(markedBind.split('kind: "pose-widened"').length, 3);
  const placedFile = "packages/physics/src/internal/clearance/proveOverTime.ts";
  const markedPlaced = markSessions().instrument(placedFile, source(placedFile));
  assert.equal(markedPlaced.split('name: "clearance.poses"').length, 4);
  assert.match(markedPlaced, /if \(end !== start\) \{ ownerProbe\.publish\([^;]+; \+\+placed; \}/u);
  const measure = "packages/compiler/src/internal/records/measureValue.ts";
  const measured = markSessions().instrument(measure, source(measure));
  assert.match(measured, /"ownership.listVisits"[^;]*;\s*if \(direct\)/u);
  assert.equal(measured.split("observeBinaryCopy(ownBinary(item, store))").length, 4);
  assert.doesNotMatch(measured, /observeBinaryCopy\(kind\.create/u);
  const inputFile = "packages/compiler/src/internal/records/ownInput.ts";
  const current = source(inputFile);
  const legacy = current.replace("function ownDeclaration(", "function oldDeclaration(")
    .replace(
      /plain(?:\s*\|\|\s*\(!trial && store\.immutable\.has\(item\)\))?\s*\?\s*ownDeclaration\(item\)\s*:\s*own\(item\)/u,
      "own(item)",
    );
  for (const contents of [current, legacy]) {
    const marked = markSessions().instrument(inputFile, contents);
    for (const counter of ["listCopies", "listSlotBytes", "binaryCopies", "binaryBytes"])
      assert.equal(marked.split('name: "input.' + counter + '"').length, 2);
    for (const call of ["own(item)", "ownDeclaration(item)"])
      assert.throws(() => markSessions().instrument(inputFile, contents + "\n" + call + ";"), /Unexpected/u);
    assert.throws(() => markSessions().instrument(inputFile, contents.replace("own(item)", "other(item)")), /Unexpected/u);
  }
  const shareFile = "packages/compiler/src/internal/records/shareLists.ts";
  const legacyShare = source(shareFile).replace(
    "const left: unknown = before[i];",
    "const left: unknown = Object.getOwnPropertyDescriptor(before, i)?.value;",
  );
  const legacyMarked = markSessions().instrument(shareFile, legacyShare);
  assert.equal(legacyMarked.split('name: "ownership.descriptors"').length, 6);
});

test("session accounting charges one span correction before either horizon and preserves lazy mass reads", () => {
  const file = "packages/kinematics/src/internal/span-correcting/correctSpans.ts";
  const legacy = "const until: number = lookUntil(timed, targets);";
  const current = "const until: number = lookUntil(timed, targets, timed.cut === null ? [] : askLed(timed, step));";
  const charge = 'ownerProbe.publish({ name: "corrections.spans", amount: 1, mode: "add" });';
  const mark = (text: string) => markSessions().instrument(file, text);
  const live = mark(source(file));
  assert.equal(live.split(charge).length, 2);
  assert.ok(live.includes(charge + "\n" + current));
  for (const site of [legacy, current]) {
    const marked = mark(site.replace("lookUntil(", "lookUntil /* horizon */ (\n"));
    const body = marked.slice(0, marked.indexOf("import * as openProbe"));
    assert.equal(body.trim(), charge + "\n" + site);
    const program = stripTypeScriptTypes(body + "\nuntil");
    for (const cut of [null, 0]) {
      const events: string[] = [];
      const timed = { get cut() { events.push("cut"); return cut; } };
      const targets = [{}];
      const masses = [{}];
      const result: unknown = runInNewContext(program, {
        timed, targets, step: 3,
        ownerProbe: { publish: () => events.push("charge") },
        askLed(input: unknown, step: number) {
          events.push("mass");
          assert.equal(input, timed);
          assert.equal(step, 3);
          return masses;
        },
        lookUntil(...args: unknown[]) {
          events.push("horizon");
          assert.equal(args.length, site === legacy ? 2 : 3);
          assert.equal(args[0], timed);
          assert.equal(args[1], targets);
          if (site === current && cut === null) assert.ok(Array.isArray(args[2]) && args[2].length === 0);
          if (site === current && cut !== null) assert.equal(args[2], masses);
          return 17;
        },
      });
      assert.equal(result, 17);
      assert.deepEqual(events, site === legacy ? ["charge", "horizon"] :
        cut === null ? ["charge", "cut", "horizon"] : ["charge", "cut", "mass", "horizon"]);
    }
    for (const extra of [legacy, current, "lookUntil(timed, other);"])
      assert.throws(() => mark(site + "\n" + extra), /Unexpected/u);
  }
  for (const wrong of ["", "// " + current, JSON.stringify(legacy), current.replace("===", "!=="),
    current.replace("askLed(timed, step)", "askLed(timed, 0)")])
    assert.throws(() => mark(wrong), /Unexpected span horizon/u);
});

test("session accounting records one solve before either reuse strategy and counts only fresh searches", () => {
  const file = "packages/kinematics/src/internal/pose-solve/solvePose.ts";
  const previous = "const reused = props.rounds === 0 && previous !== undefined ? reuse(props, previous) : null;";
  const recent = "let reused: IPoseProblem | null = null;";
  const search = "const searched: ISolvedSteps = reused === null ? searchPose(problem) : settled;";
  const mark = (entry: string) => markSessions().instrument(file, entry + "\n" + search);
  for (const entry of [previous, recent]) {
    const marked = mark(entry);
    assert.match(marked, /^ownerProbe\.publish\(\{ name: "pose\.solve".*"pose-solving".*\n/u);
    assert.ok(marked.includes(entry));
    assert.match(marked, /if \(reused === null\) ownerProbe\.publish\(\{ name: "pose\.search"/u);
    assert.ok(marked.includes(search));
    assert.throws(() => mark(entry + entry), /Unexpected/u);
  }
  assert.throws(() => mark(previous + recent), /Unexpected/u);
  assert.throws(() => mark("// " + recent), /Unexpected/u);
});

test("session accounting counts the shared read once and preserves each revision's key", () => {
  const file = "packages/compiler/src/internal/records/createSharedStore.ts";
  const mark = (text: string) => markSessions().instrument(file, text);
  const old = "return entries.get(compositeKey(name, codeVersion, inputVersion));";
  const current = "return entries.get(compositeKey(name, codeVersion, inputVersion, installation),);";
  const insert = "entries.set(key, answer);";
  const live = source(file);
  const stored = "entries.set(key, { answer, loanTrace });";
  const measured = mark(live);
  assert.equal(measured.split('name: "store.insertions"').length, 2);
  assert.equal(measured.split('name: "store.insertedBytes"').length, 2);
  assert.match(measured, /"store\.insertions".*"store\.insertedBytes", amount: added,.*\nentries\.set\(key, \{ answer, loanTrace \}\);/u);
  for (const site of [old, current, current.replace("),);", "));")]) {
    const text = site.replace("entries.get(", "entries.get(\n  /* store key */ ") + "\n" + insert;
    const marked = mark(text);
    assert.equal(marked.split('name: "store.readAttempts"').length, 2);
    assert.ok(marked.replaceAll(/\s/gu, "").includes(
      'name:"store.readAttempts",amount:1,mode:"add"});' + site.replaceAll(/\s/gu, ""),
    ));
    assert.match(marked, /"store\.insertions".*"store\.insertedBytes", amount: added,.*\nentries\.set\(key, answer\);/u);
    for (const extra of [old, current])
      assert.throws(() => mark(text + "\n" + extra), /Unexpected/u);
  }
  for (const invalid of [
    live.replace("return entries.get(", "return other.get("),
    live.replace(stored, insert),
    live.replace(stored, "entries.set(key, { loanTrace, answer });"),
    live + "\n" + insert,
    live + "\n" + stored,
    live.replace("inputVersion, installation)", "installation, inputVersion)"),
    live.replace("inputVersion, installation)", "inputVersion)"),
    "// " + old + "\n" + insert,
  ]) assert.throws(() => mark(invalid), /Unexpected/u);
});

test("session accounting observes the left mass target once for a filtered or indexed way", () => {
  const file = "packages/kinematics/src/internal/mass-movement/leanMass.ts";
  const indexed = 'const there = readMassWay(way, second, "left", firstPiece, afterPiece).place;';
  const sample = (site: string) => [
    "if (aimed) way = followLoads(own, aimed);",
    site,
    "if (wished.every(Boolean)) return null;",
    "return shifts && new Map([...parted]);",
  ].join("\n");
  const filtered = 'const there: Vector = readWay(way.filter(({ stretch }) => stretch === index), second, "left"';
  const cases = [indexed, filtered + ").place;", filtered + ",).place;"];
  const note = 'sessionProbe.publish({ kind: "mass-target", value: { index, second, there } });';
  const live = markSessions().instrument(file, source(file));
  assert.ok(live.includes(indexed + "\n" + note));
  for (const site of cases) {
    const input = sample(site.replace("readWay(", "readWay /* per stretch */ (\n    "));
    const marked = markSessions().instrument(file, input);
    assert.equal(marked.split(note).length, 2);
    assert.ok(marked.includes(site + "\n" + note));
    for (const extra of cases)
      assert.throws(() => markSessions().instrument(file, input + "\n" + extra), /Unexpected/);
  }
  for (const wrong of ["", indexed.replace('"left"', '"right"'),
    indexed.replace("firstPiece, afterPiece", "afterPiece, firstPiece")])
    assert.throws(() => markSessions().instrument(file, sample(wrong)),
      /Unexpected mass target site/);
});

test("session accounting charges nested reads only on a digest miss or an uncached read", () => {
  const file = "packages/compiler/src/internal/records/inputHolds.ts";
  const digestFile = "packages/compiler/src/internal/records/digestSelection.ts";
  const markers = markSessions();
  const live = source(file);
  const marked = markers.instrument(file, live);
  assert.equal(marked.split('name: "records.inputDigests"').length, 1);
  const digestSource = source(digestFile);
  const digestMarked = markers.instrument(digestFile, digestSource);
  assert.equal(digestMarked.split('name: "records.inputDigests"').length, 3);
  assert.match(digestMarked, /if \(!selection\.digests\) return \(ownerProbe\.publish\(\{ name: "records\.inputDigests".*digestContent\(item, trial\)\);/u);
  assert.match(digestMarked, /if \(previous !== undefined\) return previous;\s*const digest = \(ownerProbe\.publish\(\{ name: "records\.inputDigests".*digestContent\(item, trial\)\);/u);
  const digest = "digestContent(item, trial)";
  for (const site of ["if (!selection.digests) return " + digest, "const digest = " + digest]) {
    assert.throws(() => markSessions().instrument(digestFile, digestSource.replace(site, "return previous")), /Unexpected site/u);
    assert.throws(() => markSessions().instrument(digestFile, digestSource + "\n" + site), /Unexpected site/u);
  }
  assert.throws(() => markSessions().instrument(file, live.replace(
    "digestSelection(request, node, read.path, item, trial)",
    "digestSelection(request, node, read.path, item)",
  )), /Unexpected site/u);
  assert.throws(() => markSessions().instrument(file,
    live + "\ndigestSelection(request, node, read.path, item, trial);"), /Unexpected site/u);
});

test("session accounting includes each dependency considered before borrowing or retaining an answer", () => {
  const root = "packages/compiler/src/internal/records/";
  const live = source(root + "recordHolds.ts");
  const measured = markSessions().instrument(root + "recordHolds.ts", live);
  assert.equal(measured.split('name: "records.edgesVisited"').length, 2);
  assert.match(measured, /ownerProbe\.publish\(\{ name: "records\.edgesVisited"[^\n]*\n\s*trial\?\.debit\("dependencies"\);/u);
  const legacy = 'record.edges.every((edge) => !edge.inner.length && (edge.type === "input"' +
    ' ? inputHolds(forest, edge, selection, false) : recordHolds(edge.record, forest, tested, selection)))';
  for (const invalid of [
    live.replace("const edge = current.record.edges[current.index++];", ""),
    live + live,
    live + legacy,
  ]) assert.throws(() => markSessions().instrument(root + "recordHolds.ts", invalid), /Unexpected site/u);
  for (const [file, code] of [
    ["recordHolds.ts", legacy],
    ["keepOwned.ts", legacy.replace("!edge.inner.length && ", "")],
  ] as const) {
    const site = "record.edges.every((edge) => ";
    const instrument = (text: string) => markSessions().instrument(root + file, text);
    const marked = instrument(code);
    assert.equal(marked.split('name: "records.edgesVisited"').length, 2);
    assert.match(marked, /record\.edges\.every\(\(edge\) => \(ownerProbe\.publish\(\{ name: "records\.edgesVisited"/u);
    assert.throws(() => instrument(code.replace(site, "record.edges.some((edge) => ")), /Unexpected site/u);
    assert.throws(() => instrument(code + code), /Unexpected site/u);
  }
});

test("session accounting counts hidden field scans only on retained data and charges prefix copies at the loop", () => {
  const file = "packages/compiler/src/internal/records/measureValue.ts";
  const original = source(file);
  const marked = markSessions().instrument(file, original);
  assert.equal(marked.split('name: "ownership.keyScans"').length, 3);
  assert.equal(marked.split('name: "ownership.descriptors"').length, 3);
  assert.match(marked, /"ownership\.prefixSlots", amount: end,.*\nconst result = new Array/u);
  const listScan = "Reflect.ownKeys(item).length !== present + 1";
  assert.throws(() => markSessions().instrument(file, original.replace(listScan, "false")), /Unexpected site/u);
  assert.throws(() => markSessions().instrument(file, original + "\n" + listScan), /Unexpected site/u);
  const recordScan = "const names = checkDescriptors ? Reflect.ownKeys(item) : Object.keys(item);";
  assert.throws(() => markSessions().instrument(file, original.replace(recordScan, "const names = Object.keys(item);")), /Unexpected site/u);
  assert.throws(() => markSessions().instrument(file, original + "\n" + recordScan), /Unexpected site/u);
  const legacyRecord = original.replace(recordScan,
    "const names = Object.keys(item);\n    if (checkDescriptors && Reflect.ownKeys(item).length !== names.length) own = prototype === null ? Object.create(null) : {};");
  const legacyMarked = markSessions().instrument(file, legacyRecord);
  assert.equal(legacyMarked.split('name: "ownership.keyScans"').length, 3);
});

test("session accounting keeps both runRecord reuse paths inside their own exception boundaries", () => {
  const file = "packages/compiler/src/internal/records/runRecord.ts";
  const live = source(file);
  // 501d used a single line per observer. Exercise it in the complete owner, including the nested try.
  const compact = live.replace(/store\.observe\?\.\(\s*(workOf\(record, "reuse", place\.forest\.revision, place\.entry\)),?\s*\);/gu,
    "store.observe?.($1);");
  assert.equal(compact.split('store.observe?.(workOf(record, "reuse",').length, 3);
  const previous = 'workOf({ ...record, key }, "execute",';
  const current = 'workOf(record, "execute",';
  const legacy = live.replace(current, previous);
  const direct = live.replace(previous, current);
  assert.notEqual(direct, legacy);
  assert.throws(() => markSessions().instrument(file, direct + "\n" + previous));
  const spaced = 'workOf(\n  record,\n  "execute",';
  const tight = 'workOf({...record,key},"execute",';
  for (const text of [legacy, direct, compact, live.replaceAll("\n", "\r\n"),
    direct.replace(current, spaced), legacy.replace(previous, tight)]) {
    const marked = markSessions().instrument(file, text);
    const blocks = marked.split("catch (error)");
    assert.match(blocks[0]!, /try \{\s*ownerProbe\.publish\(\{ name: "store.restoreAttempts".*\n\s*saved = restoreAnswer/u);
    assert.match(blocks[0]!, /store.restoredHit.*store\.observe\?\.\(\s*workOf\(.*answer: saved.answer/u);
    assert.match(blocks[1]!, /if \(shared !== undefined\) \{\s*try \{\s*ownerProbe\.publish\(\{ name: "store.sharedHit".*store\.observe\?\.\(\s*workOf\(.*answer: shared/u);
    for (const block of blocks.slice(1, 3)) assert.match(block, /^\s*\{\s*discardIfEmpty\(\);\s*throw error;/u);
    assert.equal(marked.split("record.query.execute(").length, 2);
    assert.equal(marked.split('workOf({ ...record, key, version }, "execute"').length, 2);
    for (const site of ["if (saved) {", "if (shared !== undefined) {", "saved = restoreAnswer(",
      [previous, current, spaced, tight].find((call) => text.includes(call))!,
      "return record.query.execute("]) {
      const absent = text.replace(site, "");
      assert.throws(() => markSessions().instrument(file, absent));
      assert.throws(() => markSessions().instrument(file, text + "\n" + text.slice(text.indexOf(site))));
    }
    assert.throws(() => markSessions().instrument(file,
      text.replace(/(if \(shared !== undefined\) \{\s*)try \{/u, "$1")), /sharedHit/u);
  }
});

test("session accounting reconciles component outcomes, pose evaluations and active Gram blocks independently", () => {
  const root = "packages/kinematics/src/internal/";
  const mark = (owner: string) => markSessions().instrument(root + owner, source(root + owner));
  const parts = mark("target-solving/solveMoment.ts");
  assert.match(parts, /for \(const part of order\.parts\)[^]*?"components\.visited"[^]*?bodies\.map\(body => staging.bodies\[body\]\.id\)[^]*?weighUnknowns\(\{/u);
  assert.match(parts, /if \(!before\.success\) \{ .*"components\.carryFailed".*return before;/u);
  assert.match(parts, /if \(found === null\) \{ .*"components\.solveFailed".*"target-failed".*return \{ success: false/u);
  assert.match(mark("pose-solve/readState.ts"), /"pose\.evaluations".*"pose-state".*columns: freedoms\.length/u);
  assert.match(mark("pose-solve/holdPose.ts"), /"pose\.blocks".*"pose-block".*columns: columns\.length.*\nconst gram:/u);

  const trace = sessionTrace();
  for (const unit of ["arm", "motor", "rig", "load", "other"]) trace.record("component", { unit });
  trace.record("target", { unit: "arm" });
  trace.record("pose-state", { rows: 7, columns: 5 });
  trace.record("pose-state", { rows: 6, columns: 5 });
  trace.record("pose-block", { rows: 2, columns: 3 });
  trace.record("pose-block", { rows: 3, columns: 2 });
  trace.record("wide", { unit: "arm" });
  trace.record("target", { unit: "other" });
  trace.record("target-failed", { unit: "other" });
  const work = {
    "components.visited": 5, "components.scalar": 1, "components.repeated": 1, "components.narrowed": 2,
    "components.carryFailed": 1, "components.solveFailed": 1,
    "pose.evaluations": 2, "pose.rows": 13, "pose.columns": 10,
    "pose.blocks": 2, "pose.activeRows": 5, "pose.activeColumns": 5, "pose.gramElements": 13,
  };
  const finish = (counts: Record<string, number>) => trace.finish({}, digest({}), {}, counts);
  finish(work);
  for (const key of Object.keys(work))
    assert.throws(() => finish({ ...work, [key]: 0 }), assert.AssertionError, key);
  assert.throws(() => finish({ ...work, "pose.gramElements": 25 }), /gramElements/u);
  trace.record("wide", { unit: "other" });
  assert.throws(() => finish(work), /widened/u);
});

test("session accounting distinguishes reused cubic extrema, uncovered pieces, differences and endpoint reads", () => {
  const path = "packages/kinematics/src/internal/motion-measuring/";
  const markers = markSessions();
  const marked = markers.instrument(path + "sourceCubics.ts", source(path + "sourceCubics.ts"));
  assert.match(marked, /known\?\.[^;]+\?\?\s*\(ownerProbe\.publish\(\{ name: "ranges.raw"/u);
  assert.match(marked, /return \(ownerProbe\.publish\(\{ name: "ranges.open".*curve\);/u);
  const hits = markers.instrument(path + "readCubicEvidence.ts", source(path + "readCubicEvidence.ts"));
  assert.match(hits, /return \(ownerProbe\.publish\(\{ name: "ranges.hit".*row\.raw\);/u);
  const finish = (work: Record<string, number>) => sessionTrace().finish({}, digest({}), {}, work);
  const calls = { "ranges.enclose": 3, "ranges.open": 1, "ranges.less": 5, "ranges.endpoint": 4 };
  finish({ ...calls, "ranges.raw": 2 });
  const reused = { ...calls, "ranges.lookup": 2, "ranges.raw": 1, "ranges.hit": 1 };
  finish(reused);
  finish({ ...reused, "ranges.boundOrders": 2, "ranges.boundRaw": 1, "ranges.hit": 2 });
  assert.throws(() => finish({ ...reused, "ranges.raw": 2 }), /enclosure/u);
  assert.throws(() => finish({ ...reused, "ranges.hit": 0 }), /enclosure/u);
  assert.throws(() => finish({ ...reused, "ranges.lookup": 0 }), /lookup/u);
});

test("the split lookup publishes only successful pose answers while the request is in scope", () => {
  const file = "packages/compiler/src/internal/records/register.ts";
  const raw = source(file);
  const body = raw.slice(raw.indexOf("let result: ReturnType<typeof find>;"),
    raw.indexOf("if (record.retry && frame.edges)"));
  assert.ok(body.includes("noteAsked(request, result.record)"));
  const marked = markSessions().instrument(file, body).split("import * as openProbe")[0]!;
  const failure = new Error("lookup failed");
  for (const borrowed of [false, true]) {
    for (const fail of [false, true]) {
      const seen: { kind: string; value: { version: string; borrowed?: boolean } }[] = [];
      const counters: string[] = [];
      const answer = { pose: 7 };
      const invoke = () => runInNewContext(stripTypeScriptTypes(marked) + "\nanswer;", {
        request: {}, frame: {}, query: { name: "stagingCompilation.pose" },
        key: { input: { unit: "u", props: {} } }, store: { traces: [] },
        readInput: () => ({ version: "requested" }),
        find: () => {
          if (fail) throw failure;
          return { record: { serial: 3, version: "recorded" }, answer, borrowed };
        },
        noteAsked: () => {},
        sessionProbe: { publish: (event: typeof seen[number]) => seen.push(event) },
        ownerProbe: { publish: (event: { name: string }) => counters.push(event.name) },
      });
      if (fail) assert.throws(invoke, (error: unknown) => error === failure);
      else assert.equal(invoke(), answer);
      assert.deepEqual(counters, ["pose.lookup"]);
      assert.deepEqual(seen.map(({ kind }) => kind), fail ? ["pose-input"] : ["pose-input", "pose-answer"]);
      assert.ok(seen.every(({ value }) => value.version === "requested"));
      if (!fail) assert.equal(seen[1]!.value.borrowed, borrowed);
    }
  }
});

test("link and owner byte counters preserve conditional resizes, releases and zero deltas", () => {
  const file = "packages/compiler/src/internal/records/replaceOwners.ts";
  const original = source(file);
  const marked = markSessions().instrument(file, original);
  assert.equal(marked.split('name: "store.chargedBytes"').length, 8);
  assert.equal(marked.split('name: "store.removedBytes"').length, 8);
  for (const site of [
    "store.bytes += bytes - held.bytes;",
    "store.bytes -= held.bytes;",
    "store.bytes += bytes;",
    "store.bytes += (children.size - 1) * 16;",
    "store.bytes -= (held.direct.size - 1) * 16;",
    "store.bytes -= (held.children.size - 1) * 16;",
  ]) {
    for (const changed of [original.replace(site, ""), original + "\n" + site])
      assert.throws(() => markSessions().instrument(file, changed), /Unexpected byte accounting/u);
  }
});

test("actual owner changes charge each link once and release the last reference", () => {
  const marker = markSessions();
  const bundle = ["replaceOwners", "releaseKept"].map((name) => {
    const file = "packages/compiler/src/internal/records/" + name + ".ts";
    const code = marker.instrument(file, source(file));
    return code.slice(code.indexOf("export function " + name), code.indexOf("import * as openProbe"))
      .replace("export function", "function");
  }).join("\n");
  for (const size of [8, 16]) {
    const events: { name: string; amount: number }[] = [];
    const replace: (store: object, before: Map<object, number>, after: Map<object, number>) => void =
      runInNewContext(stripTypeScriptTypes(bundle) + "\nreplaceOwners", {
        ownerProbe: { publish: (value: typeof events[number]) => events.push(value) },
      });
    const store = { bytes: 0, peak: 0, charges: new Map(), kept: new Map(), opaqueKept: new Map() };
    const root = {};
    const children = new Map<object, number>([[root, 24]]);
    for (let i = 0; i < size; ++i) children.set({}, 8);
    const empty = new Map<object, number>();
    const first = new Map([[root, 24]]);
    const larger = new Map([[root, 40]]);
    store.kept.set(root, { owners: children });
    const initial = 24 + size * (8 + 16);
    replace(store, empty, first);
    assert.equal(store.bytes, initial);
    replace(store, first, larger);
    assert.equal(store.bytes, initial + 16);
    replace(store, empty, larger);
    replace(store, larger, empty);
    assert.equal(store.bytes, initial + 16);
    replace(store, larger, first);
    assert.equal(store.bytes, initial);
    replace(store, first, empty);
    assert.equal(store.bytes, 0);
    assert.equal(store.charges.size, 0);
    assert.equal(store.peak, initial + 16);
    for (const field of ["store.chargedBytes", "store.removedBytes"])
      assert.equal(events.reduce((sum, event) => sum + (event.name === field ? event.amount : 0), 0), initial + 16);
  }
});

test("only completed copies count for repeated full and offset views", () => {
  const file = "packages/compiler/src/internal/records/measureValue.ts";
  const marked = markSessions().instrument(file, source(file));
  const start = marked.indexOf("function snapshotView(");
  const end = marked.indexOf("function visitList(", start);
  assert.ok(start >= 0 && end > start);
  const observer = marked.slice(marked.indexOf("function observeBinaryCopy("), marked.indexOf("import * as openProbe"));
  const program = stripTypeScriptTypes("let backings;\n" + marked.slice(start, end) + observer + "\nsnapshotView");
  for (const size of [8, 16]) {
    const events: { name: string; amount: number }[] = [];
    const snapshot: (view: Uint8Array) => Uint8Array = runInNewContext(program, {
      ArrayBuffer, Uint8Array, store: {}, trial: undefined,
      ownerProbe: { publish: (event: typeof events[number]) => events.push(event) },
      readView: (view: Uint8Array) => ({ buffer: view.buffer, byteLength: view.byteLength,
        byteOffset: view.byteOffset, brand: "Uint8Array" }),
      bufferByteLength: (buffer: ArrayBuffer) => buffer.byteLength,
      equalBinaries: (a: Uint8Array, b: Uint8Array) => a.every((value, i) => value === b[i]),
      ownBinary: (view: Uint8Array) => view.slice(),
      AutoMovieGeometryPlainContentOperations: { PLAIN_BUFFERS: new Map([
        ["Uint8Array", { create: (buffer: ArrayBuffer) => new Uint8Array(buffer) }],
      ]) },
    });
    const original = new Uint8Array(size);
    const first = snapshot(original);
    assert.notEqual(first.buffer, original.buffer);
    assert.equal(snapshot(new Uint8Array(original.buffer)).buffer, first.buffer);
    assert.notEqual(snapshot(new Uint8Array(size)).buffer, first.buffer);
    assert.equal(snapshot(original.subarray(1)).length, size - 1);
    original[0] = 1;
    assert.equal(snapshot(original)[0], 1);
    assert.equal(first[0], 0);
    assert.deepEqual(events.filter((event) => event.name === "ownership.binaryBytes").map((event) => event.amount),
      [size, size, size - 1, size]);
    assert.equal(events.filter((event) => event.name === "ownership.binaryCopies").length, 4);
  }
});
