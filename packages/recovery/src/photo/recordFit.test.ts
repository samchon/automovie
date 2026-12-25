import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import type { IPhotoFitEvidence } from "./IPhotoFitEvidence";
import type { IPhotoPartFit } from "./IPhotoPartFit";
import { recordFit } from "./recordFit";

interface ILamp {
  pole: { height: number };
  shade: { width: number };
  foot: { radius: number };
}
function subject(lamp: ILamp): IPhotoFitEvidence.ISubject {
  return { parameters: lamp, identity: JSON.stringify(lamp) };
}
const LAMP: ILamp = { pole: { height: 1500 }, shade: { width: 300 }, foot: { radius: 120 } };
const FIT: IPhotoPartFit = {
  scale: { type: "assumed", field: "pole.height", length: 1500, mmPerPixel: 2 }, pose: null, conditions: {},
  estimates: [{ field: "shade.width", value: 300, foreshortening: 1 }],
  omissions: [{ field: "foot.radius", reason: "landmarks" }],
};

test("a lamp's record follows edits by what each value was derived from", async (): Promise<void> => {
  const before: IPhotoFitEvidence.ISubject = subject(LAMP);
  const record: IPhotoFitEvidence | null = await recordFit(before, { fit: FIT, parameters: LAMP });
  assert.ok(record);
  assert.deepEqual(await recordFit(before, record.document), record);
  async function kept(lamp: ILamp): Promise<string[] | undefined> {
    return (await recordFit(subject(lamp), record!.document, before))?.fields.map(({ field }) => field);
  }
  assert.deepEqual(await kept({ ...LAMP, pole: { height: 1600 } }), ["foot.radius"]);
  assert.deepEqual(await kept({ ...LAMP, foot: { radius: 90 } }), ["shade.width"]);
  assert.deepEqual(await kept({ ...LAMP, shade: { width: 310 } }), ["foot.radius"]);
  assert.equal(await recordFit(subject({ ...LAMP, foot: { radius: 90 } }), record.document), null);
  assert.equal(await recordFit(before, record.document.replace("landmarks", "view")), null);
  assert.equal(await recordFit(before, "{"), null);
});

/** A record as the earlier form wrote it: no `dependsOn`, and Human parameters of version 1. */
function portrait(parameters: object, scale: string, fields: object[]): string {
  const identity: string = JSON.stringify({ schema: 1, parameters });
  const payload: object = { schema: "automovie-portrait-1", scale, fields };
  const digest: string = createHash("sha256").update(JSON.stringify([identity, payload])).digest("hex");
  return JSON.stringify({ ...payload, digest });
}

test("a portrait record of the earlier form is read into the present one", async (): Promise<void> => {
  function person(head: object, schema: number): IPhotoFitEvidence.ISubject {
    return { parameters: head, identity: JSON.stringify({ schema, parameters: { head } }) };
  }
  const head: Record<string, unknown> = { faceWidth: 140, mandibularWidth: 110, face: { nose: { width: 35 } } };
  const fields: { field: string; source: string }[] = [
    { field: "mandibularWidth", source: "projection" },
    { field: "face.nose.width", source: "domain" },
    { field: "face.mouth.upperVermilionHeight", source: "depth" },
  ];
  const text: string = portrait({ head }, "assumed", fields);
  for (const schema of [1, 2]) {
    const record: IPhotoFitEvidence | null = await recordFit(person(head, schema), text);
    assert.ok(record);
    assert.equal(record.findings, undefined);
    assert.equal(record.scale, "assumed");
    assert.deepEqual(record.fields, [
      { ...fields[0], dependsOn: ["faceWidth"] },
      { ...fields[1], dependsOn: ["faceWidth"] },
      { ...fields[2], dependsOn: [] },
    ]);
    // It is saved in the present form only.
    assert.deepEqual(await recordFit(person(head, schema), record.document), record);
    assert.equal(JSON.parse(record.document).schema, "automovie-photo-fit-1");
  }
  const wider: IPhotoFitEvidence | null = await recordFit(person({ ...head, faceWidth: 141 }, 2), text, person(head, 1));
  assert.deepEqual(wider?.fields, [{ ...fields[2], dependsOn: [] }]);
  assert.equal(await recordFit(person({ ...head, faceWidth: 141 }, 2), text), null);
  assert.equal(await recordFit(person(head, 1), text.replace("depth", "view")), null);

  const renamed: string = portrait({ head }, "measured", [{ field: "jawWidth", source: "corrected" }, fields[0]!]);
  const partial: IPhotoFitEvidence | null = await recordFit(person(head, 2), renamed);
  assert.deepEqual(partial?.fields, [{ ...fields[0], dependsOn: [] }]);
  assert.deepEqual(partial?.findings?.map(({ path, value }) => [path, value]), [["$input.fields[0].field", "jawWidth"]]);
});

test("a record refuses values that are not in the document", async (): Promise<void> => {
  assert.equal(await recordFit(subject({ ...LAMP, shade: { width: 301 } }), { fit: FIT, parameters: LAMP }), null);
  assert.equal(await recordFit(subject(LAMP), {
    fit: { ...FIT, estimates: [{ field: "shade.depth", value: 300, foreshortening: 1 }] }, parameters: LAMP,
  }), null);
});
