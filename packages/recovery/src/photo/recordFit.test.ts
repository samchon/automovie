import assert from "node:assert/strict";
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

test("a record refuses values that are not in the document", async (): Promise<void> => {
  assert.equal(await recordFit(subject({ ...LAMP, shade: { width: 301 } }), { fit: FIT, parameters: LAMP }), null);
  assert.equal(await recordFit(subject(LAMP), {
    fit: { ...FIT, estimates: [{ field: "shade.depth", value: 300, foreshortening: 1 }] }, parameters: LAMP,
  }), null);
});
