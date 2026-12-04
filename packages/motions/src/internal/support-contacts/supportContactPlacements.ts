import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";
import type { ISupportContactStance } from "./ISupportContactStance";
import { limbOf } from "../../compose/locomotion/limbOf";

/*
 * The stances with each contact marked by the stance it was set down in: a
 * part bearing in the stance before on the same target and in the same way
 * bears on from it, and one that bore in none, or that the stance sets down
 * anew (`step`), is set down in that stance. An authored contact is matched to
 * its record here alone; every later reading takes the record's identity.
 * Parameter stances: The authored stances.
 * Returns: The stances with placed contacts.
 */
export function supportContactPlacements(
  stances: readonly IAutoMovieMotionHumanSupport.IStance[],
): ISupportContactStance[] {
  const out: ISupportContactStance[] = [];
  let identities: number = 0;
  for (let i: number = 0; i < stances.length; ++i) {
    const before: readonly ISupportContactPlaced[] = out[i - 1]?.contacts ?? [];
    const contacts: ISupportContactPlaced[] = [];
    for (const c of stances[i]!.contacts) {
      const alike = (p: ISupportContactPlaced): boolean =>
        p.part === c.part &&
        p.kind === c.kind &&
        p.socket === c.socket &&
        (p.inset ?? 0) === (c.inset ?? 0) &&
        sameTarget(p.target, c.target);
      const was: ISupportContactPlaced | undefined =
        c.step === true ? undefined : before.find(alike);
      const known: ISupportContactPlaced | undefined =
        was ??
        contacts.find(
          (p: ISupportContactPlaced): boolean => p.placed === i && alike(p),
        );
      contacts.push({
        ...c,
        placed: known?.placed ?? i,
        identity: known?.identity ?? identities++,
        limb: limbOf(c.part),
      });
    }
    out.push({ ...stances[i]!, contacts });
  }
  return out;
}

function sameTarget(
  a: IAutoMovieMotionHumanSupport.IContact["target"],
  b: IAutoMovieMotionHumanSupport.IContact["target"],
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined || a === "on" || b === "on")
    return false;
  switch (a.kind) {
    case "person":
      return (
        b.kind === a.kind && a.subject === b.subject && a.region === b.region
      );
    case "self":
      return b.kind === a.kind && a.region === b.region;
    case "prop":
      return b.kind === a.kind && a.subject === b.subject && a.point === b.point;
    case "point":
      return (
        b.kind === a.kind &&
        a.frame === b.frame &&
        sameVector(a.at, b.at) &&
        sameVector(a.normal, b.normal)
      );
    case "none":
      return b.kind === a.kind && a.line === b.line && a.range === b.range;
  }
}

function sameVector(
  a: IAutoMovieVector3 | undefined,
  b: IAutoMovieVector3 | undefined,
): boolean {
  return (
    a === b ||
    (a !== undefined &&
      b !== undefined &&
      a.x === b.x &&
      a.y === b.y &&
      a.z === b.z)
  );
}
