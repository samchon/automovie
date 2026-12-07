import { prepareFirstHumanBinding } from "../reference-frames/prepareFirstHumanBinding";
import type { IAgainst } from "./IAgainst";
import type { IExternalSubject } from "./IExternalSubject";
import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";
import type { IMeasuredPart } from "./IMeasuredPart";
import type { IReadExternalSubject } from "./IReadExternalSubject";
import { preparePartExternalAgainst as prepareExternalAgainst } from "./preparePartExternalAgainst";

export function preparePartExternal(
  part: IMeasuredPart,
  subjects: readonly (IHumanClearanceFramedReader | undefined)[],
): readonly (IReadExternalSubject | undefined)[] {
  return subjects.map((subject): IReadExternalSubject | undefined => {
    if (subject === undefined) return undefined;
    const fixed: () => readonly IAgainst[] | null = prepareFirstHumanBinding(
      (): readonly IAgainst[] | null => {
        const profile: ReturnType<IHumanClearanceFramedReader["profile"]> = subject.profile();
        return profile === undefined
          ? null
          : prepareExternalAgainst(part, profile);
      },
    );
    return (framed): IExternalSubject => ({
      framed,
      against: fixed() ?? prepareExternalAgainst(part, framed),
    });
  });
}
