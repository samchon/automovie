import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import type { IPhotoFaceFit } from "../../photo/fit";

/** Keep field provenance without recording coordinates, pose or image scale. */
export async function photoPortraitEvidence(
  author: Photo.IAdmission,
  input: IPhotoFaceFit | string,
  previous?: Photo.IAdmission,
): Promise<Photo.IPortraitEvidence | null> {
  function read(head: unknown, field: string): unknown {
    let current = head;
    for (const key of field.split(".")) {
      if (
        !current ||
        typeof current !== "object" ||
        !Object.hasOwn(current, key)
      )
        return undefined;
      current = Reflect.get(current, key);
    }
    return current;
  }
  const allowed = new Set<string>([
    "faceWidth",
    "mandibularWidth",
    "face.intercanthalWidth",
    "face.eyePair.left.palpebralFissureLength",
    "face.eyePair.left.palpebralFissureHeight",
    "face.eyePair.right.palpebralFissureLength",
    "face.eyePair.right.palpebralFissureHeight",
    "face.nose.width",
    "face.mouth.width",
    "face.mouth.upperVermilionHeight",
    "face.mouth.lowerVermilionHeight",
  ]);
  const sources = new Set([
    "projection",
    "depth",
    "view",
    "lips",
    "scale",
    "landmarks",
    "domain",
  ]);
  let scale: Photo.IPortraitEvidence["scale"];
  const fields: Photo.IPortraitEvidence["fields"] = [];
  if (typeof input === "string") {
    let data: unknown;
    try {
      data = JSON.parse(input);
    } catch {
      return null;
    }
    if (!data || typeof data !== "object" || !("scale" in data) ||
      !(data.scale === null ||
        data.scale === "measured" ||
        data.scale === "assumed") ||
      !("fields" in
        data) || !Array.isArray(data.fields) || data.fields.length > allowed.size)
      return null;
    scale = data.scale;
    for (const row of data.fields) {
      if (
        !row ||
        typeof row !== "object" ||
        !allowed.delete(row.field) ||
        !sources.has(row.source)
      )
        return null;
      fields.push({ field: row.field, source: row.source });
    }
  } else {
    scale = input.scale?.type ?? null;
    for (const { field, value } of input.estimates) {
      if (!allowed.delete(field) || scale === null) return null;
      if (
        read(author.parameters.head, field) !== value ||
        read(input.head, field) !== value
      )
        return null;
      fields.push({ field, source: "projection" });
    }
    for (const { field, reason } of input.omissions) {
      if (!allowed.delete(field) || !sources.has(reason)) return null;
      if (read(author.parameters.head, field) !== read(input.head, field))
        return null;
      fields.push({ field, source: reason });
    }
  }
  async function save(identity: string, rows: typeof fields): Promise<string> {
    const payload = { schema: "automovie-portrait-1", scale, fields: rows };
    const bytes = new TextEncoder().encode(JSON.stringify([identity, payload]));
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (byte) => byte.toString(16).padStart(2, "0")).join("");
    return JSON.stringify({ ...payload, digest });
  }
  if (typeof input !== "string")
    return { scale, fields, document: await save(author.identity, fields) };
  const prior = previous ?? author;
  if (await save(prior.identity, fields) !== input) return null;
  if (prior.identity === author.identity)
    return { scale, fields, document: input };
  const before = prior.parameters.head;
  const after = author.parameters.head;
  if (scale === "assumed" && before.faceWidth !== after.faceWidth) return null;
  const retained = fields.filter(
    ({ field }) => read(before, field) === read(after, field),
  );
  if (!retained.length) return null;
  return {
    scale,
    fields: retained,
    document: await save(author.identity, retained),
  };
}
