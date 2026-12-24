import type { IPhotoFitEvidence } from "../../photo/IPhotoFitEvidence";
import type { IPhotoPartFit } from "../../photo/IPhotoPartFit";
import { digestPhotoRecord } from "./digestPhotoRecord";
import { readPhotoField } from "./readPhotoField";
import { restorePhotoRecord } from "./restorePhotoRecord";

/** Bind the sources of a fit to a document, or carry a saved record across an edit. */
export async function recordPhotoFit(
  subject: IPhotoFitEvidence.ISubject,
  input: IPhotoFitEvidence.IFit | string,
  previous?: IPhotoFitEvidence.ISubject,
): Promise<IPhotoFitEvidence | null> {
  if (typeof input === "string") {
    const prior: IPhotoFitEvidence.ISubject = previous ?? subject;
    const saved: IPhotoFitEvidence | null = await restorePhotoRecord(
      prior,
      input,
    );
    if (saved === null || prior.identity === subject.identity) return saved;
    const kept: IPhotoFitEvidence.IField[] = saved.fields.filter((
      { field, dependsOn }: IPhotoFitEvidence.IField,
    ): boolean =>
      [field, ...dependsOn].every((path: string): boolean =>
        readPhotoField(prior.parameters, path) === readPhotoField(subject.parameters, path)));
    return kept.length === 0
      ? null
      : digestPhotoRecord(subject.identity, saved.scale, kept);
  }
  const { fit, parameters } = input;
  const scale: IPhotoPartFit["scale"] = fit.scale;
  const base: string[] = scale?.type === "assumed" ? [scale.field] : [];
  const fields: IPhotoFitEvidence.IField[] = [];
  for (const { field, value, learned } of fit.estimates) {
    if (scale === null || readPhotoField(parameters, field) !== value)
      return null;
    fields.push({
      field,
      source: learned ? "corrected" : "projection",
      dependsOn: base,
    });
  }
  for (const { field, reason } of fit.omissions)
    // Whether a value fits its limits depends on the scale. The other checks do not.
    fields.push({ field, source: reason, dependsOn: reason === "domain" ? base : [] });
  const unbound: boolean = fields.some((
    { field, dependsOn }: IPhotoFitEvidence.IField,
  ): boolean =>
    [field, ...dependsOn].some((path: string): boolean =>
      readPhotoField(subject.parameters, path) !== readPhotoField(parameters, path)));
  if (
    unbound ||
    new Set(fields.map((
    { field }: IPhotoFitEvidence.IField,
  ): string => field)).size < fields.length
  )
    return null;
  return digestPhotoRecord(subject.identity, scale?.type ?? null, fields);
}
