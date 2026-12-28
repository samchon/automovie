import assert from "node:assert/strict";
import { test } from "vitest";

import { markCast } from "./markCast.ts";
import { markFormations } from "./markFormations.ts";
import { markReach } from "./markReach.ts";
import { markSessions } from "./markSessions.ts";
import { markSites } from "./markSites.ts";
import { markTouch } from "./markTouch.ts";
import { markWorkload } from "./markWorkload.ts";

const movement = "packages/kinematics/src/internal/";
const cast = movement + "span-correcting/correctSpans.ts";
const touch = "packages/geometry/src/internal/solid-travel/firstTouch.ts";
const arrangement = "packages/render/src/internal/formation-instancing/writePopulationArrangement.ts";

test("counted operations edit each original site once at either input size", () => {
  for (const size of [8, 16]) {
    const fixture = "const text = `call(x); ${other({ x })} call(x);`;\n";
    const calls = "call ( x );\n".repeat(size);
    const sites = markSites(fixture + calls);
    sites.replace("call(x)", "count(call(x))", "unexpected calls", size);
    assert.equal(sites.finish(), fixture + "count(call(x));\n".repeat(size));
    sites.replace("x);", "y);", "unexpected arguments", size);
    assert.throws(sites.finish, /Overlapping/);
  }
});

test("counted operations ignore trivia and quoted copies without accepting extra calls", async () => {
  for (const [name, create, file, original, formatted, counter] of [
    ["formations", markFormations, arrangement,
      "mesh?.setMatrixAt(index, matrix(slot, designed, point, mirrored)); instanceMatrix.needsUpdate = true;",
      "mesh ?. setMatrixAt (index,matrix(slot, designed,point,mirrored)); instanceMatrix.needsUpdate=true;",
      "formation.arrangementMatrixWrites"],
    ["cast", markCast, cast, "const found = checkMovement(timed);",
      "const found=checkMovement /* direct */ (timed);", "castCheck(checkMovement)"],
    ["reach", markReach, movement + "joint-keeping/takeOver.ts", "const { until, faded } = change;",
      "const {until,\r\n faded}=change;", 'kind: "fade"'],
    ["first-touch", markTouch, touch, "let time: number = mover!.start; let next: number = until;",
      "let time:number=mover! .start; let next:number=until;", "touch.gaps"],
    ["sessions", markSessions, "packages/compiler/src/internal/records/charge.ts",
      "store.bytes -= held.bytes; store.bytes += bytes;",
      "store .bytes-=held.bytes;store.bytes /* added */ +=bytes;", "store.chargedBytes"],
  ] as const) {
    assert.equal(await markWorkload(name, undefined, true), undefined);
    for (const size of [8, 16]) {
      const prefix = ('// ' + original + '\nconst doc = "' + original + '";\n').repeat(size);
      const result = create().instrument(file, prefix + formatted);
      assert.ok(result.startsWith(prefix), name);
      assert.equal(result.split(counter).length, 2, name);
      for (const invalid of [prefix, prefix + formatted + original])
        assert.throws(() => create().instrument(file, invalid), assert.AssertionError, name);
    }
  }
});

test("counted operations distinguish unconditional repairs and actual imports", () => {
  const rounds = movement + "leg-solving/runRounds.ts";
  const legacy = "/* isRenewed */ ++ rounds ;";
  assert.equal(markCast().instrument(rounds, legacy), legacy);
  const renewed = markCast().instrument(rounds, "if(best.isRenewed!==true) ++ rounds ;");
  assert.equal(renewed.split("castRenewal(rounds)").length, 2);
  assert.throws(() => markCast().instrument(rounds, "if (other) ++ rounds ;"));
  const keep = "packages/compiler/src/internal/records/keepOwned.ts";
  const comment = '// from "./recordHolds"';
  assert.throws(() => markSessions().instrument(keep, comment));
  const actual = 'import { recordHolds } from /* owner */ "./recordHolds";';
  assert.equal(markSessions().instrument(keep, actual), actual);
});

test("counted operations reject mixed generations and repeated owners", () => {
  const old = "mesh?.setMatrixAt(index, matrix(slot, designed, point, mirrored)); instanceMatrix.needsUpdate = true;";
  const split = "if (translateOnly && array !== undefined) {} else mesh.setMatrixAt(index, matrix(slot, designed, point, mirrored));";
  assert.throws(() => markFormations().instrument(arrangement, old + split));
  const marker = markCast();
  marker.instrument(cast, "const first = checkMovement(x);");
  assert.throws(() => marker.instrument(cast, "const second = checkMovement(y);"));
  const reach = markReach();
  reach.instrument("packages/compiler/src/index.ts", "");
  assert.throws(() => reach.instrument("packages/compiler/src/index.ts", ""));
  const mixed = markTouch();
  mixed.instrument(touch, "let time: number = mover!.start; let next: number = until;");
  mixed.instrument("packages/geometry/src/internal/solid-travel/surfaceInterval.ts",
    "const a: IAutoMovieRigidTransform = first.place(time);");
  assert.throws(mixed.finish);
});
