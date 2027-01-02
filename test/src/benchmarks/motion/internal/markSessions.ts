import assert from "node:assert/strict";

import { callersOf } from "./callersOf.ts";
import { markSites } from "./markSites.ts";
import { SESSION_CHANNEL } from "./SESSION_CHANNEL.ts";

/** Observe values at their existing calls. Both versions must expose each marked site exactly once. */
export function markSessions() {
  const files = new Set<string>();
  const compiler = "packages/compiler/src/internal/records/";
  const movement = "packages/kinematics/src/internal/";
  const passes = "packages/compiler/src/internal/staging-compilation/registerPasses.ts";
  const geometry = "packages/geometry/src/internal/";
  const clearance = "packages/physics/src/internal/clearance/";
  // Each entry names a source and the number of distinct substitutions it owes.
  const expected = new Map<string, number>([
    [compiler + "workOf.ts", 1],
    [compiler + "register.ts", 1],
    [compiler + "runRecord.ts", 5],
    [compiler + "keepAnswer.ts", 1],
    [compiler + "testRecord.ts", 2],
    [compiler + "inputHolds.ts", 2],
    [compiler + "digestSelection.ts", 2],
    [compiler + "measureValue.ts", 3],
    [compiler + "ownInput.ts", 1],
    [compiler + "replaceOwners.ts", 6],
    [compiler + "chargeMetadata.ts", 3],
    [compiler + "chargeRecord.ts", 1],
    [compiler + "indexParts.ts", 1],
    [compiler + "keepValue.ts", 1],
    [compiler + "releaseKept.ts", 1],
    [compiler + "createSharedStore.ts", 2],
    [compiler + "createDatabase.ts", 2],
    [compiler + "lendAnswer.ts", 1],
    [passes, 3],
    [movement + "target-solving/solveMoment.ts", 8],
    [movement + "target-solving/bindPoses.ts", 4],
    [movement + "target-solving/recallPoses.ts", 1],
    [movement + "pose-solve/solvePose.ts", 2],
    [movement + "pose-solve/readState.ts", 1],
    [movement + "pose-solve/holdPose.ts", 1],
    [movement + "least-work/prepareParts.ts", 2],
    [movement + "least-work/prepareWantedPlaces.ts", 4],
    [movement + "piece-joining/groupPieces.ts", 1],
    [movement + "piece-joining/isSameList.ts", 1],
    [movement + "motion-measuring/sourceCubics.ts", 5],
    [movement + "staging-reporting/coordinateLimits.ts", 2],
    [movement + "schedule-setting/stretchTimes.ts", 1],
    [movement + "span-correcting/correctSpans.ts", 1],
    [geometry + "cubic-piece/cubicRange.ts", 1],
    [clearance + "readLinkDistance.ts", 1],
    [clearance + "readSolidDistance.ts", 1],
    [clearance + "proveOverTime.ts", 3],
    [movement + "mass-leading/weighPhase.ts", 1],
    [movement + "mass-movement/leanMass.ts", 4],
    [movement + "mass-movement/layMassCourse.ts", 2],
    [movement + "mass-movement/writeMassRecords.ts", 1],
    [movement + "leg-solving/settleStep.ts", 1],
    [movement + "leg-solving/runRounds.ts", 3],
  ]);
  function instrument(file: string, contents: string): string {
    let indexed: ReturnType<typeof markSites> | undefined;
    const sitesOf = () => {
      indexed ??= markSites(contents);
      return indexed;
    };
    const imports = (path: string) => contents.includes(path) && sitesOf().imports.has(path);
    if (file === compiler + "inputHolds.ts" && imports("./digestSelection"))
      expected.set(file, 2);
    if (file === compiler + "recordHolds.ts" ||
        (file === compiler + "keepOwned.ts" && !imports("./recordHolds")))
      expected.set(file, 1);
    if (file === clearance + "sweptApart.ts" ||
        (file.startsWith(clearance) && imports("./sweptApart")))
      expected.set(clearance + "sweptApart.ts", 4);
    if ((file === compiler + "shareLists.ts" ||
        (file.startsWith(compiler) && imports("./shareLists"))) &&
        !expected.has(compiler + "shareLists.ts"))
      expected.set(compiler + "shareLists.ts", 8);
    if (file.startsWith(geometry) && contents.includes("/encloseCubicLevel") &&
        [...sitesOf().imports].some((path) => path.endsWith("/encloseCubicLevel")))
      expected.set(geometry + "exact-polynomials/encloseCubicLevel.ts", 2);
    if (file === movement + "motion-measuring/readCubicEvidence.ts" ||
        file === geometry + "exact-polynomials/encloseCubicLevel.ts")
      expected.set(file, 2);
    if (!expected.has(file)) return contents;
    assert(!files.has(file), `Repeated session source ${file}`);
    const code = sitesOf();
    let extra = "";
    const sites = new Set<string>();
    const count = (name: string, amount = "1", mode = "add") =>
      `ownerProbe.publish({ name: "${name}", amount: ${amount}, mode: "${mode}" })`;
    const note = (kind: string, fields: string) =>
      `sessionProbe.publish({ kind: "${kind}", value: { ${fields} } });`;
    function replace(site: string, text: string): void {
      assert(!sites.has(site), `Repeated session site in ${file}: ${site}`);
      sites.add(site);
      code.replace(site, text, `Unexpected site in ${file}: ${site}`);
    }
    function before(site: string, kind: string, fields: string): void {
      replace(site, note(kind, fields) + "\n" + site);
    }
    function tally(site: string, name: string, amount?: string): void {
      replace(site, count(name, amount) + ";\n" + site);
    }
    function bytes(site: string, occurrences = 1): void {
      sites.add(site);
      code.replace(site, "{ const priorBytes = store.bytes; " + site +
        " const change = store.bytes - priorBytes; if (change > 0) " +
        count("store.chargedBytes", "change") + "; else if (change < 0) " +
        count("store.removedBytes", "-change") + "; }", "Unexpected byte accounting in " + file, occurrences);
    }
    switch (file) {
      case compiler + "workOf.ts": {
        const site = "return {\n    type,\n    name: record.query.name,";
        replace(site, 'if (record.query.name === "stagingCompilation.pose") ' +
          note("pose-work", "type, unit: record.key.input.unit, serial: record.serial, version: record.version, " +
            'props: record.key.input.props, prior: type === "reuse" ? record.answer : undefined') + "\n" + site);
        break;
      }
      case compiler + "register.ts": {
        const lookup = "find(request, frame, query, asked)";
        const pose = 'if (query.name === "stagingCompilation.pose") ';
        const split = "result = " + lookup + ";";
        const destructure = "const { record, answer, borrowed } = result;";
        if (code.find(split).length === 1 && code.find(destructure).length === 1) {
          expected.set(compiler + "recordHolds.ts", 1);
          assert(!sites.has(split), `Repeated session site in ${file}: ${split}`);
          sites.add(split);
          code.replace(split, pose + "{ " + count("pose.lookup") + "; " +
            note("pose-input", "unit: key.input.unit, props: key.input.props, version: asked.version") + " }" +
            "\n" + split + "\n" + pose + "{ " + destructure + " " + note("pose-answer",
              "unit: key.input.unit, answer, version: asked.version, serial: record.serial, borrowed") + " }",
            "Unexpected site in " + file + ": " + split);
          break;
        }
        assert.equal(code.find(lookup).length, 1, "Unexpected site in " + file + ": " + lookup);
        const borrowed = code.has("const { record, answer, borrowed } = " + lookup);
        const call = "const { record, answer" + (borrowed ? ", borrowed" : "") + " } = " + lookup + ";";
        expected.set(compiler + (borrowed ? "recordHolds.ts" : "keepOwned.ts"), 1);
        replace(call, pose + "{ " + count("pose.lookup") + "; " +
          note("pose-input", "unit: key.input.unit, props: key.input.props, version: asked.version") + " }" +
          "\n" + call + "\n" + pose + note("pose-answer",
            "unit: key.input.unit, answer, version: asked.version, serial: record.serial" +
            (borrowed ? ", borrowed" : "")));
        break;
      }
      case compiler + "runRecord.ts": {
        // A record about to replace an older version still carries the older
        // stamp. The diagnostic belongs to the input being executed now.
        const execution = ['workOf(record, "execute",', 'workOf({ ...record, key }, "execute",',
          'workOf({ ...record, key, }, "execute",'].filter(code.has);
        assert.equal(execution.length, 1, "Unexpected execution site in " + file);
        replace(execution[0]!, 'workOf({ ...record, key, version }, "execute",');
        tally("saved = restoreAnswer(request, record.query, version, place);", "store.restoreAttempts");
        // An external hit can replace a prior version in this same record.
        // Its key and answer are still the previous ones until keepAnswer.
        for (const [condition, answer, name] of [
          ["saved", "saved.answer", "store.restoredHit"],
          ["shared !== undefined", "shared", "store.sharedHit"],
        ] as const) {
          const boundary = condition === "saved" ? "" : "try { ";
          const original = "if (" + condition + ") { " + boundary + 'store.observe?.(workOf(record, "reuse",';
          assert(code.has(original), "Unexpected external reuse site: " + name);
          const current = '{ ...record, key: asked?.live ?? record.key, version, answer: ' + answer + ' }';
          replace(original, original.replace("store.observe", count(name) + "; store.observe")
            .replace("workOf(record,", 'workOf(record.query.name === "stagingCompilation.pose" ? ' + current + " : record,"));
        }
        const run = "record.query.execute(request.context, liveKey, before?.value)";
        replace("return " + run + ";", "const executedPose = " + run + ";\n" +
          'if (record.query.name === "stagingCompilation.pose") ' +
          note("pose-executed", "unit: liveKey.input.unit, props: liveKey.input.props, answer: executedPose, version") +
          "\nreturn executedPose;");
        break;
      }
      case compiler + "testRecord.ts": {
        const miss = "if (!holds(request, record, place)) {";
        if (code.has(miss)) {
          replace(miss, miss + "\n" + count("records.invalidated") + ";");
          const edge = "edgeHolds(request, edge, layOver(request, place, edge.inner))";
          replace(edge, "(" + count("records.edgesVisited") + ", " + edge + ")");
          break;
        }
        const changed = "if (step.changed) {";
        replace(changed, changed + "\n" + count("records.invalidated") + ";");
        tally('request.store.activeTrial?.debit("dependencies");', "records.edgesVisited");
        break;
      }
      case compiler + "recordHolds.ts":
      case compiler + "keepOwned.ts": {
        // Borrowing and retention share this walk. Count even the first rejecting edge.
        const visit = "record.edges.every((edge) => ";
        const probe = count("records.edgesVisited");
        const debit = 'trial?.debit("dependencies");';
        if (file === compiler + "recordHolds.ts" && code.has(debit)) {
          assert(!code.has(visit) && code.has("const edge = current.record.edges[current.index++];"),
            "Unexpected site in " + file + ": iterative dependency walk");
          tally(debit, "records.edgesVisited");
          break;
        }
        assert.equal(code.find(visit).length, 1, "Unexpected site in " + file + ": " + visit);
        if (file === compiler + "recordHolds.ts" && code.has(visit + "{"))
          replace(visit + "{", visit + "{\n" + probe + ";");
        else if (file === compiler + "recordHolds.ts")
          replace(visit + "!edge.inner.length", visit + "(" + probe + ", !edge.inner.length)");
        else
          replace(visit + '(edge.type === "input"', visit + "(" + probe + ', edge.type === "input"');
        break;
      }
      case compiler + "inputHolds.ts": {
        tally("const group: ICollection | undefined = forest.collections.get(", "records.inputsVisited");
        tally("const key: PropertyKey | undefined = selectChild(item, read.path[i]!, request, trial);", "records.pathSteps");
        const digest = "Plain.digestPlainContent(item)";
        if (imports("./digestSelection")) {
          assert(!code.has(digest) &&
            code.find("digestSelection(request, node, read.path, item, trial)").length === 1,
            "Unexpected site in " + file + ": nested digest");
          expected.set(file, 2);
          break;
        }
        const starts = code.has("function nestedDigest(")
          ? ["if (!request.digests) return ", "const digest = "]
          : ["? "];
        expected.set(file, 2 + starts.length);
        assert.equal(code.find(digest).length, starts.length, "Unexpected site in " + file + ": " + digest);
        for (const start of starts)
          replace(start + digest, start + "(" + count("records.inputDigests") + ", " + digest + ")");
        break;
      }
      case compiler + "digestSelection.ts": {
        const digest = "digestContent(item, trial)";
        assert.equal(code.find(digest).length, 2, "Unexpected site in " + file + ": " + digest);
        for (const start of ["if (!selection.digests) return ", "const digest = "])
          replace(start + digest, start + "(" + count("records.inputDigests") + ", " + digest + ")");
        break;
      }
      case compiler + "keepAnswer.ts":
        replace("shared[SHARED_STORE].write(",
          'if (record.edges.length) throw new Error("Shared declaration-dependent answer");\n' +
          count("store.writeAttempts") + ";\nshared[SHARED_STORE].write(");
        break;
      case compiler + "shareLists.ts": {
        const descriptors = code.has("Object.getOwnPropertyDescriptor(before, i)")
          ? ["item, 0", "next, key", "parent, key", "before, i", "after, i"]
          : ["item, 0", "next, key", "parent, key", "after, i"];
        expected.set(file, descriptors.length + 4);
        for (const args of descriptors) {
          const call = "Object.getOwnPropertyDescriptor(" + args + ")";
          replace(call, "(" + count("ownership.descriptors") + ", " + call + ")");
        }
        for (const name of ["before", "after", "next"]) {
          const call = "Reflect.ownKeys(" + name + ")";
          replace(call, "(" + count("ownership.keyScans") + ", " + call + ")");
        }
        const loop = "for (let i: number = 0; i < after.length; ++i) {";
        replace(loop, loop + "\n" + count("ownership.comparedSlots") + ";");
        break;
      }
      case compiler + "ownInput.ts": {
        // Both paths finish at this assignment. Projected lists retain their identity.
        const copied = code.has("function ownDeclaration(")
          ? (code.has("const copy: unknown = plain || (!trial && store.immutable.has(item))")
              ? "const copy: unknown = plain || (!trial && store.immutable.has(item))\n      ? ownDeclaration(item)\n      : own(item);"
              : "const copy: unknown = plain ? ownDeclaration(item) : own(item);")
          : "const copy: unknown = own(item);";
        assert.equal(code.find("own(item)").length, 1, "Unexpected input ownership count");
        assert.equal(code.find("ownDeclaration(item)").length, code.has("function ownDeclaration(") ? 1 : 0,
          "Unexpected projected ownership count");
        replace(copied, copied + "\nif (Array.isArray(item) && copy !== item) { " +
          count("input.listCopies") + "; " + count("input.listSlotBytes", "8 * item.length") +
          "; } else if (ArrayBuffer.isView(copy) || copy instanceof ArrayBuffer) { " +
          count("input.binaryCopies") + "; " + count("input.binaryBytes", "copy.byteLength") + "; }");
        break;
      }
      case compiler + "replaceOwners.ts":
        bytes("store.bytes -= held.bytes;");
        bytes("store.bytes += bytes;");
        bytes("store.bytes += bytes - held.bytes;");
        bytes("store.bytes += (children.size - 1) * 16;", 2);
        bytes("store.bytes -= (held.direct.size - 1) * 16;");
        bytes("store.bytes -= (held.children.size - 1) * 16;");
        break;
      case compiler + "chargeMetadata.ts":
        bytes("store.bytes -= held.bytes;");
        bytes("store.bytes += bytes;");
        bytes("store.bytes = previous;");
        break;
      case compiler + "chargeRecord.ts":
        bytes("store.bytes += bytes - (record.metadataBytes ?? 0);");
        break;
      case compiler + "indexParts.ts":
        bytes("store.bytes += slots;");
        break;
      case compiler + "keepValue.ts":
        bytes("store.bytes += bytes;");
        break;
      case compiler + "releaseKept.ts":
        bytes("store.bytes -= kept.metadataBytes ?? 0;");
        break;
      case compiler + "createSharedStore.ts": {
        // Older stores key only by query and versions. A partitioned store
        // must include its installation in the one lookup we charge.
        assert.equal(code.find("entries.get(").length, 1, "Unexpected shared store lookup count");
        const read = "return entries.get(compositeKey(name, codeVersion, inputVersion" +
          (code.has("installation") ? ", installation)" : ")");
        tally(read + (code.has(read + ",);") ? ",);" : ");"), "store.readAttempts");
        assert.equal(code.find("entries.set(").length, 1, "Unexpected shared store insertion count");
        const insert = code.has("loanTrace") ? "entries.set(key, { answer, loanTrace });" : "entries.set(key, answer);";
        replace(insert, count("store.insertions") + "; " + count("store.insertedBytes", "added") + ";\n" + insert);
        break;
      }
      case compiler + "measureValue.ts":
        if (code.has("options?.lists?.get(item)")) {
          expected.set(file, 6);
          if (!expected.has(compiler + "shareLists.ts"))
            expected.set(compiler + "shareLists.ts", 8);
          if (code.has("function copyPrefix(") || code.has("Reflect.ownKeys(item)")) {
            expected.set(file, 9);
            tally("const result = new Array<unknown>(item.length);", "ownership.prefixSlots", "end");
            replace("Reflect.ownKeys(item).length !== present + 1",
              "(" + count("ownership.keyScans") + ", Reflect.ownKeys(item)).length !== present + 1");
            const recordScan = "const names = checkDescriptors ? Reflect.ownKeys(item) : Object.keys(item);";
            if (code.has(recordScan))
              replace(recordScan,
                "const names = checkDescriptors ? (" + count("ownership.keyScans") + ", Reflect.ownKeys(item)) : Object.keys(item);");
            else
              replace("Reflect.ownKeys(item).length !== names.length",
                "(" + count("ownership.keyScans") + ", Reflect.ownKeys(item)).length !== names.length");
          }
          for (const key of ["i", "name"]) {
            const site = "Object.getOwnPropertyDescriptor(item, " + key + ")";
            replace(site, "(" + count("ownership.descriptors") + ", " + site + ")");
          }
          const site = "walked.set(item, previous);";
          replace(site, count("ownership.sharedLists") + "; " +
            count("ownership.sharedListSlotBytes", "8 * item.length") + "; " + site);
        }
        replace("const size: number = bytes - before;",
          "if (Array.isArray(item) && own !== item) { " + count("ownership.listCopies") +
          "; " + count("ownership.listSlotBytes", "8 * item.length") + "; }\nconst size: number = bytes - before;");
        {
          const copy = "ownBinary(item, store)";
          sites.add(copy);
          code.replace(copy, "observeBinaryCopy(" + copy + ")", "Unexpected binary copy sites in " + file, 3);
          extra += "\nfunction observeBinaryCopy(copy) { " +
            count("ownership.binaryCopies") + "; " +
            count("ownership.binaryBytes", "copy.byteLength") + "; return copy; }\n";
        }
        // A number in a list may be charged without a visit. Both forms count each slot once.
        if (code.has("if (direct) {"))
          tally("if (direct) {", "ownership.listVisits");
        else tally(code.has('const next: unknown =\n        typeof part === "number"')
          ? 'const next: unknown =\n        typeof part === "number" ? count(part) : visit(part);\n      if (own !== undefined) {'
          : "const next: unknown = visit(part);\n      if (own !== undefined) {", "ownership.listVisits");
        break;
      case compiler + "lendAnswer.ts":
        replace("lent.set(item, copy);",
          "if (ArrayBuffer.isView(copy) || copy instanceof ArrayBuffer) { " +
          count("exports.binaryCopies") + "; " + count("exports.binaryBytes", "copy.byteLength") +
          "; }\nelse if (Array.isArray(copy)) { " + count("exports.listCopies") + "; " +
          count("exports.listSlotBytes", "8 * copy.length") + "; }\nlent.set(item, copy);");
        break;
      case compiler + "createDatabase.ts":
        replace("active = undefined;", count("store.peakBytes", "store.peak", "peak") +
          ";\n" + count("store.retainedBytes", "store.bytes", "set") + ";\nactive = undefined;");
        replace("store.bytes = 0;", "{ " + count("store.removedBytes", "store.bytes") +
          "; store.bytes = 0; " + count("store.retainedBytes", "0", "set") + "; }");
        break;
      case passes: {
        const supplied = "const { boundReach, ...input } = props;";
        replace(supplied, count("pose.supplied") + "; " + note("pose-supplied", "unit, props") + "\n" + supplied);
        const custom = [
          'context.service("stagingCompilation.pose", AutoMovieKinematicsPoseSolve.solve, staged(context, props))',
          'context.service("stagingCompilation.pose", solveOnce, staged(context, props))',
        ].filter(code.has);
        assert.equal(custom.length, 1, "Unexpected site in " + file + ": pose custom");
        replace("return " + custom[0]! + ";", "{ " + count("pose.custom") + "; " + note("pose-custom", "unit, props") +
          " const answer = " + custom[0]! + "; " + note("pose-returned", "unit, answer") + " return answer; }");
        const call = "solvePose(context, { unit, props: input })";
        replace("return " + call + ";", "const answer = " + call + "; " +
          note("pose-returned", "unit, answer") + " return answer;");
        break;
      }
      case movement + "target-solving/bindPoses.ts": {
        const binding = "const goal = repeatedGoal(props);";
        replace(binding, count("pose.bound") + "; " + note("pose-bound", "unit, asked, props") + "\n" + binding);
        replace("? previous.answer", "? (" + count("pose.localHit") +
          ', sessionProbe.publish({kind: "pose-local", value: {unit, props, answer: previous.answer}}), previous.answer)');
        const result = "answer.value === null ? answer : { ...answer, value: widen(answer.value) }";
        if (code.has("return " + result + ";")) {
          expected.set(file, 3);
          replace("return " + result + ";", "const returned = " + result + "; " +
            note("pose-widened", "unit, answer: returned") + " return returned;");
          break;
        }
        replace("if (answer.success) return { ...answer, ...warnings, value: widen(answer.value) };",
          "if (answer.success) { const returned = { ...answer, ...warnings, value: widen(answer.value) }; " +
          note("pose-widened", "unit, answer: returned") + " return returned; }");
        replace("return answer.value === null ? { ...answer, ...warnings, errors } : " +
          "{ ...answer, ...warnings, errors, value: widen(answer.value) };",
          "{ if (answer.value === null) return { ...answer, ...warnings, errors }; " +
          "const returned = { ...answer, ...warnings, errors, value: widen(answer.value) }; " +
          note("pose-widened", "unit, answer: returned") + " return returned; }");
        break;
      }
      case movement + "pose-solve/solvePose.ts": {
        const entries = [
          "const reused = props.rounds === 0 && previous !== undefined",
          "let reused: IPoseProblem | null = null;",
        ].filter(code.has);
        assert.equal(entries.length, 1, "Unexpected pose reuse entry in " + file);
        const entry = entries[0]!;
        replace(entry, count("pose.solve") + "; " + note("pose-solving", "props") + "\n" + entry);
        replace("const searched: ISolvedSteps = reused === null",
          count("pose.variables", "problem.freedoms.length") +
          "; if (reused === null) " + count("pose.search") + ";\nconst searched: ISolvedSteps = reused === null");
        break;
      }
      case movement + "target-solving/recallPoses.ts":
        tally("const last = known.get(unit);", "components.lookups");
        if (code.has("components.push(prior)")) {
          expected.set(file, 2);
          const hit = "return { success: true, value: prior.answer };";
          replace(hit, count("components.hit") + "; " +
            note("component-hit", "unit, asked, answer: prior.answer") + hit);
        }
        break;
      case movement + "pose-solve/readState.ts": {
        const result = "return {\n    pose,\n    scene,\n    rows,\n    misses,";
        replace(result, "const rowCount = rows.reduce((total, group) => total + group.length, 0);\n" +
          count("pose.evaluations") + "; " + count("pose.rows", "rowCount") + "; " +
          count("pose.columns", "freedoms.length") + "; " +
          note("pose-state", "rows: rowCount, columns: freedoms.length") + "\n" + result);
        break;
      }
      case movement + "pose-solve/holdPose.ts": {
        const allocation = "const gram: Float64Array = new Float64Array(m * m);";
        replace(allocation, count("pose.blocks") + "; " + count("pose.activeRows", "m") + "; " +
          count("pose.activeColumns", "columns.length") + "; " + count("pose.gramElements", "m * m") +
          "; " + note("pose-block", "rows: m, columns: columns.length") + "\n" + allocation);
        break;
      }
      case movement + "least-work/prepareParts.ts":
        replace("??= rig(body);", "??= (" + count("requirements.rig") + ", rig(body));");
        replace("??= statement(n);", "??= (" + count("requirements.statement") + ", statement(n));");
        if (code.has("next.wantedOf.origin")) {
          expected.set(file, 3);
          tally("const now = next.wantedOf.origin(number, slot);", "requirements.originChecks");
        }
        break;
      case movement + "piece-joining/groupPieces.ts":
        tally("const { body } = piece;", "requirements.groupedPieces");
        break;
      case movement + "piece-joining/isSameList.ts":
        replace("one === b[index]", "(" + count("requirements.listComparisons") + ", one === b[index])");
        break;
      case movement + "least-work/prepareWantedPlaces.ts":
        tally("const stated = own.get(", "requirements.slotLookups");
        tally("if (!own.has(name)) own.set(name, one);", "requirements.directEntries");
        tally("const frame = frameOf(one.statement, one.target);", "requirements.indexEntries");
        if (code.has("const found: IWanted | null = source(number, target);")) {
          expected.set(file, 5);
          tally("const known: IWanted | null | undefined = row.get(target);", "requirements.slotVisits");
          tally("const middle = Math.floor((low + high) / 2);", "requirements.predecessorChecks");
        } else
          replace("=> statement < number", "=> (" + count("requirements.predecessorChecks") + ", statement < number)");
        break;
      case movement + "motion-measuring/sourceCubics.ts": {
        if (code.has("known?.("))
          expected.set(movement + "motion-measuring/readCubicEvidence.ts", 2);
        replace("return curve;", "return (" + count("ranges.open") + ", curve);");
        const endpoint = "read: (second, side) => {";
        replace(endpoint, endpoint + "\n" + count("ranges.endpoint") + ";");
        const raw = "cubicRange(curve, 0, 0, end - start, order)";
        replace(raw, "(" + count("ranges.raw") + ", " + raw + ")");
        for (const [key, args] of [["enclose", "start, end"], ["less", "start, end, bound"]] as const) {
          const site = key + ": (" + args + ") => {";
          replace(site, site + "\n" + count("ranges." + key) + ";");
        }
        break;
      }
      case movement + "staging-reporting/coordinateLimits.ts": {
        const raw = "AutoMovieGeometryCubicPieceOperations.cubicRange(cubic, 0, 0, seconds, order)";
        replace(raw, "(" + count("ranges.boundRaw") + ", " + raw + ")");
        tally("const own: IBounds = bounds[order]!;", "ranges.boundOrders");
        if (!code.has("readCubicEvidence(")) {
          expected.set(file, 4);
          const query = "const evidence = ranges?.get(";
          replace(query, "if (ranges) " + count("ranges.lookup") + ";\n" + query);
          replace("? evidence.raw", "? (" + count("ranges.hit") + ", evidence.raw)");
        }
        break;
      }
      case movement + "motion-measuring/readCubicEvidence.ts":
        tally("const row: ICubicEvidence | undefined = ranges.get(", "ranges.lookup");
        replace("return row.raw;", "return (" + count("ranges.hit") + ", row.raw);");
        break;
      case geometry + "exact-polynomials/encloseCubicLevel.ts":
        tally("const first: number = coefficients[offset + order]!;", "roots.level");
        // Beside every exact isolation stands whether its question is the first of its kind in the run.
        // A question asked again counts under its callers, which own the lost answer.
        replace("const initial: IMotionKeyFraction = subtractMotionKeyFractions(",
          count("roots.exact") + ";\nconst asked = JSON.stringify([" +
          "[0, 1, 2, 3].map(power => coefficients[offset + power]), " +
          "seconds, level, order, measureOrder, bound && Array.from(bound)]);\n" +
          "if (!askedRoots.has(asked)) { askedRoots.add(asked); " + count("roots.first") + "; }\n" +
          'else ownerProbe.publish({ name: "roots.again " + callersOf(new Error("asked again").stack), amount: 1, mode: "add" });\n' +
          "const initial: IMotionKeyFraction = subtractMotionKeyFractions(");
        extra = "\nconst askedRoots = new Set<string>();\n" + callersOf.toString() + "\n";
        break;
      case geometry + "cubic-piece/cubicRange.ts":
        tally("const c1: number = coefficients[offset + 1]!;", "ranges.all");
        break;
      case clearance + "readLinkDistance.ts":
        tally("const { trial, held, best } = work;", "clearance.linkDistance");
        break;
      case clearance + "readSolidDistance.ts":
        tally("const { trial, found } = work;", "clearance.solidDistance");
        break;
      case clearance + "proveOverTime.ts": {
        const entry = [
          "const { props, links, pairs, closed, open: gape, findings, work, shapes } = walk;",
          "const { props, links, pairs, closed, open: gape, findings, work } = walk;",
        ].filter(code.has);
        assert.equal(
          entry.length,
          1,
          `Unexpected site in ${file}: proveOverTime entry`,
        );
        tally(entry[0]!, "clearance.overTime");
        const placed = "++placed;";
        assert(!sites.has(placed), `Repeated session site in ${file}: ${placed}`);
        sites.add(placed);
        code.replace(placed, "{ " + count("clearance.poses") + "; " + placed + " }",
          "Unexpected site in " + file + ": " + placed, 3);
        tally("const reading: IClearanceEnd = readClearanceEnd(", "clearance.endpoints");
        break;
      }
      case clearance + "sweptApart.ts":
        tally("if (cutoff >= Number.MAX_VALUE", "clearance.sweepAttempts");
        tally("const distance: number = Math.abs(places[i + axis]!", "clearance.axes");
        tally("widths.fill(Infinity, slot, slot + 3);", "clearance.projections");
        replace("return true;", "return (" + count("clearance.sweepExclusions") + ", true);");
        break;
      case movement + "schedule-setting/stretchTimes.ts":
        tally("if (solve === null) return", "clock.stretchAttempts");
        break;
      case movement + "span-correcting/correctSpans.ts": {
        const horizons = [
          "const until: number = lookUntil(timed, targets);",
          "const until: number = lookUntil(timed, targets, timed.cut === null ? [] : askLed(timed, step));",
        ].filter(code.has);
        assert.equal(horizons.length, 1, "Unexpected span horizon in " + file);
        assert.equal(code.find("lookUntil(").length, 1, "Unexpected lookUntil calls in " + file);
        tally(horizons[0]!, "corrections.spans");
        break;
      }
      case movement + "target-solving/solveMoment.ts": {
        const visit = "const weights: ReturnType<typeof weighUnknowns> = weighUnknowns({";
        replace(visit, count("components.visited") + "; " + note("component",
          "unit: props.unit, second: props.second, side: props.side, " +
          "bodies: bodies.map(body => staging.bodies[body].id), statements: part.statements.length") + "\n" + visit);
        replace("if (!before.success) return before;",
          "if (!before.success) { " + count("components.carryFailed") + "; return before; }");
        const failed = "if (found === null)\n      return { success: false, value: null, errors: findingsOf(solved) };";
        replace(failed, "if (found === null) { " + count("components.solveFailed") + "; " +
          note("target-failed", "unit: props.unit, second: props.second, side: props.side") +
          " return { success: false, value: null, errors: findingsOf(solved) }; }");
        replace("parts.push(known);", "parts.push((" + count("components.scalar") + ", known));");
        replace("parts.push(again);", "parts.push((" + count("components.repeated") + ", again));");
        replace("return placeCarried({", count("components.carried") + "; " +
          count("components.carriedBodies", "carried.length") + ";\nreturn placeCarried({");
        {
          const narrow = "const { props: asked, widen } = narrowPose({";
          replace(narrow, count("components.narrowed") + "; " + note("target",
            "unit: props.unit, second: props.second, side: props.side, columns: part.unknowns, " +
            "addresses: Array.from(part.statements, n => staging.statements[n].address), near: pose") + "\n" + narrow);
        }
        before(
          "take(part, found);",
          "wide",
          "unit: props.unit, second: props.second, side: props.side, solved: parts[parts.length - 1]",
        );
        break;
      }
      case movement + "mass-leading/weighPhase.ts":
        before(
          "return {\n    success: true,\n    value: {\n      phase,\n      interval,\n      mass: first.value.mass,",
          "weighed",
          "phase, interval, bodies, reaches: reaches.value, rise: rise?.value, contacts, inner: inner.value, applied",
        );
        break;
      case movement + "mass-movement/leanMass.ts": {
        const prefix = 'const there: Vector = readWay(way.filter(({ stretch }) => stretch === index), second, "left"';
        const variants = [
          prefix + ",).place;",
          prefix + ").place;",
          'const there = readWay(way, second, "left", firstPiece, afterPiece).place;',
          'const there = readMassWay(way, second, "left", firstPiece, afterPiece).place;',
        ].filter(code.has);
        assert.equal(variants.length, 1, "Unexpected mass target site");
        const site = variants[0]!;
        replace(
          site,
          site + "\n" + note("mass-target", "index, second, there"),
        );
        before("if (wished.every(", "mass-wishes", "wished");
        before(
          "return shifts && new Map([...parted]",
          "mass-shifts",
          "moving, gains, shifts",
        );
        const loads = [
          "if (aimed) way = followLoads(own, aimed);",
          "way = tightenTurning(own, aimed, way, protectedRanges ? transfers : undefined, meets);",
        ].filter(code.has);
        assert.equal(loads.length, 1, "Unexpected mass loads site");
        before(
          loads[0]!,
          "mass-loads",
          "own, laid, aimed, rising: rising?.seconds",
        );
        break;
      }
      case movement + "mass-movement/layMassCourse.ts":
        replace("return { place: AutoMovieGeometryVector3.add(a.place, b.place), rate: AutoMovieGeometryVector3.add(a.rate, b.rate) };",
          "const point = { place: AutoMovieGeometryVector3.add(a.place, b.place), rate: AutoMovieGeometryVector3.add(a.rate, b.rate) };\n" +
          note("mass-point", "second, side, z: point.place.z, rate: point.rate.z") + "\nreturn point;");
        before(
          "const isInside = (second: number): boolean =>",
          "mass-times",
          "level: level.seconds, height: height.seconds, eased: eased.seconds",
        );
        break;
      case movement + "mass-movement/writeMassRecords.ts":
        before(
          "const middle: number = from + (to - from) / 2;",
          "mass-piece",
          "phase, piece, from, to, first, last",
        );
        break;
      case movement + "leg-solving/settleStep.ts":
        before("return {\n      success: true,\n      value: {\n        score,",
          "opening", "isMoved, isAsked, isLedAnew, pairs: pairs.grown, previous: lists.grown, grown, " +
          "larger: larger.map(one => one.interval), prior: lists.masses, asked: tipped.asked, violations: tipped.violations");
        break;
      case movement + "leg-solving/runRounds.ts": {
        before(
          "let best: Round = first.value;",
          "initial-round",
          "score: first.value.score, open: first.value.open, renewed: first.value.isRenewed",
        );
        const comparison = [
          "if (compareScores(next.value.score, best.score) >= 0)",
          "const order = compareScores(next.value.score, best.score);",
        ].filter(code.has);
        assert.equal(comparison.length, 1, "Unexpected repair comparison site");
        before(
          comparison[0]!,
          "repair",
          "rounds, score: next.value.score, open: next.value.open, renewed: next.value.isRenewed",
        );
        before("if (!isNearer &&", "accepted", "rounds, isNearer");
        break;
      }
      default:
        throw new Error("Missing session transformation for " + file);
    }
    assert.equal(sites.size, expected.get(file), "Missing session site in " + file);
    assert(!code.has("sessionProbe") && !code.has("ownerProbe"), `Already marked ${file}`);
    files.add(file);
    return code.finish() + extra +
      `\nimport * as openProbe from "node:diagnostics_channel";\nconst sessionProbe = openProbe.channel("${SESSION_CHANNEL}");\nconst ownerProbe = openProbe.channel("automovie.benchmark.owner");\n`;
  }
  return {
    instrument,
    finish() {
      const missing = [...expected.keys()].filter((file) => !files.has(file));
      assert.deepEqual(missing, [], "Missing session observation sites: " + missing.join(", "));
      return { sessions: true, sites: Object.fromEntries(expected) };
    },
  };
}
