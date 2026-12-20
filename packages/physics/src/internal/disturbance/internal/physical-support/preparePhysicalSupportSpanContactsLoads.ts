import type { PhysicalSupportSpanContacts } from "../../physics/contact/PhysicalSupportSpanContacts";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";
import { meanPhysicalSupportSpanContacts } from "./meanPhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsSplit } from "./preparePhysicalSupportSpanContactsSplit";

export function preparePhysicalSupportSpanContactsLoads(
  contacts: readonly PhysicalSupportSpanContacts.IContact[],
): (
  pivot: PhysicalSupportSpanContacts.ILoadsPivot,
) => PhysicalSupportSpanContacts.ILoad[] {
  const split: (pivot: IPhysicalSupportSpanContactsSplitPivot) => number[] = preparePhysicalSupportSpanContactsSplit(
    contacts.map(meanPhysicalSupportSpanContacts),
  );
  return (
    pivot: PhysicalSupportSpanContacts.ILoadsPivot,
  ): PhysicalSupportSpanContacts.ILoad[] => {
    const shares: number[] = split(pivot);
    return contacts.map(
      (
        contact: PhysicalSupportSpanContacts.IContact,
        i: number,
      ): PhysicalSupportSpanContacts.ILoad => ({
        bone: contact.bone,
        share: shares[i]!,
      }),
    );
  };
}
