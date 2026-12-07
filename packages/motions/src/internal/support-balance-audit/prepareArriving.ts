import type { IHumanAuditBalanceContact } from "./IHumanAuditBalanceContact";
import type { ITaking } from "./ITaking";

/** Reject a hold when another contact starts bearing within it. */
export function prepareArriving(
  contacts: readonly IHumanAuditBalanceContact[],
): (t: number, until: number, feet: boolean) => boolean {
  const taking: readonly ITaking[] = contacts
    .filter((c: IHumanAuditBalanceContact): boolean => c.takes)
    .map(
      (c: IHumanAuditBalanceContact): ITaking => ({
        start: c.start,
        foot: c.foot !== undefined,
        same: contacts.filter(
          (other: IHumanAuditBalanceContact): boolean =>
            other.contact.part === c.contact.part,
        ),
      }),
    );
  return (t: number, until: number, feet: boolean): boolean =>
    until > t &&
    taking.some(
      ({ start, foot, same }: ITaking): boolean =>
        !(feet ? foot : same.some((c: IHumanAuditBalanceContact): boolean => c.holds(t))) &&
        start > t &&
        start < until,
    );
}
