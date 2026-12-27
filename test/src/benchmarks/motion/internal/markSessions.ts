import assert from "node:assert/strict";

import { SESSION_CHANNEL } from "./SESSION_CHANNEL.ts";

/** Observe values at their existing calls. Both versions must expose each marked site exactly once. */
export function markSessions() {
  const files = new Set<string>();
  const compiler = "packages/compiler/src/internal/records/";
  const movement = "packages/kinematics/src/internal/";
  function instrument(file: string, contents: string): string {
    let source = contents.replaceAll("\r\n", "\n");
    const note = (kind: string, fields: string) =>
      `sessionProbe.publish({ kind: "${kind}", value: { ${fields} } });`;
    function replace(site: string, text: string): void {
      assert.equal(
        source.split(site).length,
        2,
        `Unexpected site in ${file}: ${site}`,
      );
      source = source.replace(site, () => text);
    }
    function before(site: string, kind: string, fields: string): void {
      replace(site, note(kind, fields) + "\n" + site);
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
        const call = "const { record, answer } = find(request, frame, query, asked);";
        const pose = 'if (query.name === "stagingCompilation.pose") ';
        replace(call, pose + note("pose-input", "unit: key.input.unit, props: key.input.props, version: asked.version") +
          "\n" + call + "\n" + pose + note("pose-answer", "unit: key.input.unit, answer, version: asked.version, serial: record.serial"));
        break;
      }
      case compiler + "runRecord.ts": {
        const run = "record.query.execute(request.context, liveKey, before?.value)";
        replace("return " + run + ";", "const executedPose = " + run + ";\n" +
          'if (record.query.name === "stagingCompilation.pose") ' +
          note("pose-executed", "unit: liveKey.input.unit, answer: executedPose, version") + "\nreturn executedPose;");
        break;
      }
      case movement + "target-solving/solveMoment.ts":
        before("const { props: asked, widen } = narrowPose({", "target",
          "unit: props.unit, second: props.second, side: props.side, columns: part.unknowns, " +
          "addresses: Array.from(part.statements, n => staging.statements[n].address), near: pose");
        before(
          "take(part, found);",
          "wide",
          "unit: props.unit, second: props.second, side: props.side, solved: parts[parts.length - 1]",
        );
        break;
      case movement + "mass-leading/weighPhase.ts":
        before(
          "return {\n    success: true,\n    value: {\n      phase,\n      interval,\n      mass: first.value.mass,",
          "weighed",
          "phase, interval, bodies, reaches: reaches.value, rise: rise?.value, contacts, inner: inner.value, applied",
        );
        break;
      case movement + "mass-movement/leanMass.ts": {
        const site = 'const there: Vector = readWay(way.filter(({ stretch }) => stretch === index), second, "left").place;';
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
        before(
          "if (aimed) way = followLoads(own, aimed);",
          "mass-loads",
          "own, laid, aimed, rising: rising?.seconds",
        );
        break;
      }
      case movement + "mass-movement/layMassCourse.ts":
        replace("return { place: V.add(a.place, b.place), rate: V.add(a.rate, b.rate) };",
          "const point = { place: V.add(a.place, b.place), rate: V.add(a.rate, b.rate) };\n" +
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
        before("return {\n      success: true,\n      value: {\n        score: scoreMovement(timed.staging, checked),",
          "opening", "isMoved, isAsked, isLedAnew, pairs: pairs.grown, previous: lists.grown, grown, " +
          "larger: larger.map(one => one.interval), prior: lists.masses, asked: tipped.asked, violations: tipped.violations");
        break;
      case movement + "leg-solving/runRounds.ts":
        before(
          "let best: Round = first.value;",
          "initial-round",
          "score: first.value.score, open: first.value.open, renewed: first.value.isRenewed",
        );
        before(
          "if (compareScores(next.value.score, best.score) >= 0) break;",
          "repair",
          "rounds, score: next.value.score, open: next.value.open, renewed: next.value.isRenewed",
        );
        before("if (!isNearer &&", "accepted", "rounds, isNearer");
        break;
      default:
        return contents;
    }
    assert(!contents.includes("sessionProbe"), `Already marked ${file}`);
    files.add(file);
    return source +
      `\nimport { channel as openProbe } from "node:diagnostics_channel";\nconst sessionProbe = openProbe("${SESSION_CHANNEL}");\n`;
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 10, "Missing session observation sites");
      return { sessions: true };
    },
  };
}
