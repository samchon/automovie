import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import type { IndexedClothMoment } from "../soft-body-contact/IndexedClothMoment";
import type { IndexedClothSweptQuery } from "../soft-body-contact/IndexedClothSweptQuery";
import { prepareIndexedClothSweptTree } from "../soft-body-contact/prepareIndexedClothSweptTree";
import type { IStationaryGarmentSkin } from "./IStationaryGarmentSkin";
import { boundGarmentPair } from "./boundGarmentPair";
import { prepareGarmentFaceSpan } from "./prepareGarmentFaceSpan";
import { prepareGarmentSupport } from "./prepareGarmentSupport";
import { readGarmentBank } from "./readGarmentBank";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Refit one swept tree for each bank using trial snapshots, never the accepted buffers. */
export function garmentContact(
  trial: Contact.ITrial,
  skin?: IStationaryGarmentSkin,
  self: boolean = true,
): Contact.Result {
  const { cloth, wearer, activation, clearance, selfClearance, budget, timeTolerance } = trial;
  const errors: IAutoMovieGeometryError[] = [];
  function reject(path: string, reason: string): void {
    errors.push(...refuseGeometry("mesh", reason, { path }).errors);
  }
  for (const field of ["clearance", "selfClearance", "activation"] as const)
    if (!(trial[field] >= 0 && Number.isFinite(trial[field])))
      reject(field, "Expected a finite nonnegative distance.");
  if (!(timeTolerance > 0 &&
    timeTolerance <= 1))
    reject("timeTolerance", "Invalid time fraction.");
  if (!(Number.isSafeInteger(budget) &&
    budget > 0))
    reject("budget", "Expected a positive interval count.");
  const count: number = cloth.start.length / 3;
  const stream: boolean = !!wearer &&
    wearer.indices.length > cloth.indices.length;
  const { faces: clothFaces, scale: clothScale } = readGarmentBank(
    cloth,
    "cloth",
    0,
    false,
    reject,
  );
  const body = wearer && !skin
    ? readGarmentBank(wearer, "wearer", count, stream, reject)
    : undefined;
  const scale: number = Math.max(clothScale, skin?.scale ?? body?.scale ?? 1);
  if (errors.length) return { success: false, value: null, errors };
  function pack(key: "start" | "end"): Float64Array {
    if (skin) {
      const packed: Float64Array = key === "start"
        ? skin.position
        : skin.predicted;
      packed.set(cloth[key]);
      return packed;
    }
    const out: Float64Array = new Float64Array(
      cloth.start.length + (wearer?.start.length ?? 0),
    );
    out.set(cloth[key]);
    if (wearer) out.set(wearer[key], cloth.start.length);
    return out;
  }
  const position: Float64Array = pack("start");
  const stationary: boolean = cloth.start === cloth.end &&
    wearer?.start === wearer?.end;
  const moment: IndexedClothMoment = {
    position,
    predicted: stationary ? position : pack("end"),
    inverseMass: new Float64Array(0),
  };
  // Outward padding for binary64 subtraction, interpolation and distance tests.
  const guard: number = 128 * Number.EPSILON * scale;
  let report: Contact.IReport = {
    first: null,
    candidates: 0,
    intervals: 0,
    unresolved: 0,
  };
  const support: Contact.ISupport[] | undefined = trial.collectSupport
    ? []
    : undefined;
  const collect: ReturnType<typeof prepareGarmentSupport>[] | undefined = support
    ? []
    : undefined;
  function skinPair(a: number[], b: number[], i: number, j: number): void {
    report = boundGarmentPair(trial, moment, a, b, i, j, false, guard, report);
    if (support && collect && !report.first) {
      collect[i] ??=
        prepareGarmentSupport(moment.predicted, a, i, clearance, activation, guard, support);
      collect[i]!(b, j);
    }
  }
  const { sewn } = trial;
  /** Whether a corner of one face is, or will be sewn to, a corner of another. */
  const shares = (v: number, face: readonly number[]): boolean =>
    face.some((w: number): boolean => w === v || (sewn !== undefined && sewn[w] === sewn[v]));
  function inspect(bank: number[][], self: boolean): void {
    const margin: number = (self ? selfClearance : clearance) + activation + guard +
      cloth.deviation + (self ? cloth : wearer!).deviation;
    const query: IndexedClothSweptQuery = prepareIndexedClothSweptTree(bank, margin)()(
      moment,
    );
    for (const [i, a] of clothFaces.entries()) {
      if (self && i + 1 === bank.length) break;
      query(a, self ? i + 1 : 0, (j: number): void => {
        const b: number[] = bank[j]!;
        if (!self) return skinPair(a, b, i, j);
        if (a.some((v: number): boolean => shares(v, b))) {
          // Exempt the shared feature only. An opposite corner can still
          // hit the neighboring face when a hinge folds back on itself.
          // Repeated indices let the same convex test handle a point or edge.
          const freeA: number[] = a.filter((v: number): boolean => !shares(v, b));
          const freeB: number[] = b.filter((v: number): boolean => !shares(v, a));
          if (freeA.length) {
            const first: number[] = a.map((v: number): number => shares(v, b) ? freeA[0]! : v);
            report = boundGarmentPair(trial, moment, first, b, i, j, true, guard, report);
          }
          if (freeB.length) {
            const second: number[] = b.map((v: number): number => shares(v, a) ? freeB[0]! : v);
            report = boundGarmentPair(trial, moment, a, second, i, j, true, guard, report);
          }
          // Faces whose corners will all be sewn together keep no pair; a face
          // repeated with the same corners is still measured whole.
          if (freeA.length || freeB.length || a.some((v: number): boolean => !b.includes(v)))
            return;
        }
        report = boundGarmentPair(trial, moment, a, b, i, j, self, guard, report);
      });
    }
  }
  if (wearer && stream) {
    // A detailed body can have millions of triangles. Index the smaller
    // cloth bank and stream all skin triangles through that tree. Preserve
    // the cloth-first witness order independently of traversal direction.
    const margin: number = clearance +
      activation +
      guard +
      cloth.deviation +
      wearer.deviation;
    const query: IndexedClothSweptQuery = prepareIndexedClothSweptTree(clothFaces, margin)()(
      moment,
    );
    const spans = wearer.start === wearer.end
      ? clothFaces.map((face) =>
          prepareGarmentFaceSpan(moment, face, margin + guard),
        )
      : undefined;
    const triangle: number[] = [0, 0, 0];
    let other: number = 0;
    function visit(i: number): void {
      if (spans?.[i]?.(triangle)) {
        report =
          { ...report, candidates: report.candidates + 1, intervals: report.intervals + 1 };
        return;
      }
      skinPair(clothFaces[i]!, triangle, i, other);
    }
    const { indices } = wearer;
    function run(from: number, to: number): void {
      for (let j: number = from; j < to; j += 3) {
        triangle[0] = count + indices[j]!;
        triangle[1] = count + indices[j + 1]!;
        triangle[2] = count + indices[j + 2]!;
        other = j / 3;
        query(triangle, 0, visit);
      }
    }
    if (skin) skin.visit(moment.predicted, margin, run);
    else run(0, indices.length);
  } else if (body) inspect(body.faces, false);
  if (self && clothFaces.length > 1) inspect(clothFaces, true);
  if (!report.first)
    return { success: true, value: support ? { ...report, support } : report };
  return { ...refuseGeometry("measurement", "The proposed garment interval is unsafe or unresolved.",
    { path: "cloth", value: report.first, fix: "Keep the previous state and refine or correct the trial." }),
    value: report };
}
