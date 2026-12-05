import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";
import { prepareHumanAuditBalanceContacts } from "./prepareHumanAuditBalanceContacts";
import type { IHumanAuditBalanceContact } from "./IHumanAuditBalanceContact";

/** Admit contacts that stay bearing continuously until the requested end. */
export function prepareHumanAuditStanding(
  motion: IAutoMovieMotionHumanAuditMotion,
  windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (t: number, until?: number) => boolean {
  const contacts: readonly IHumanAuditBalanceContact[] = prepareHumanAuditBalanceContacts(motion, windows);
  const arriving: (t: number, until: number, feet: boolean) => boolean =
    prepareArriving(contacts);
  const planted: readonly IHumanAuditBalanceContact[] = contacts.filter(
    (c: IHumanAuditBalanceContact): boolean => c.plant,
  );
  const feet: readonly (readonly IHumanAuditBalanceContact[])[] = [
    planted.filter((c: IHumanAuditBalanceContact): boolean => c.foot === "left"),
    planted.filter((c: IHumanAuditBalanceContact): boolean => c.foot === "right"),
  ];
  return (t: number, until: number = t): boolean => {
    // A part bearing on the ground besides the feet (a knee, a palm): the
    // body is read while every open window bears on the ground and one of
    // them is such a part, its base those contacts and the planted feet.
    const open: IHumanAuditBalanceContact[] = contacts.filter((c: IHumanAuditBalanceContact): boolean =>
      c.holds(t),
    );
    if (open.some((c: IHumanAuditBalanceContact): boolean => c.bear))
      return (
        open.every(
          (c: IHumanAuditBalanceContact): boolean =>
            c.ground &&
            (c.bear || c.plant) &&
            (until <= t || c.end >= until),
        ) && !arriving(t, until, false)
      );
    if (until > t) {
      if (arriving(t, until, true)) return false;
      for (const plants of feet) {
        // How long this foot stays planted from the instant on, through
        // plant windows that follow one another without a gap.
        let kept: number = t;
        for (let grown: boolean = true; grown && kept < until; ) {
          grown = false;
          for (const plant of plants)
            if (plant.start <= kept && kept < plant.end) {
              kept = plant.end;
              grown = true;
            }
        }
        if (kept < until) return false;
      }
    }
    let left: boolean = false;
    let right: boolean = false;
    for (const c of open) {
      if (c.foot === undefined || !c.plant || !c.ground) return false;
      if (c.foot === "left") left = true;
      else right = true;
    }
    return left && right;
  };
}

/** Reject a hold when another contact starts bearing within it. */
function prepareArriving(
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

interface ITaking {
  /**
   * Its first film second.
   */
  start: number;

  /**
   * Whether it is a foot's.
   */
  foot: boolean;

  /**
   * The windows of the same part.
   */
  same: readonly IHumanAuditBalanceContact[];
}
