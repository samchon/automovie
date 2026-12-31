import { FRAME } from "./FRAME";
import type { IFrameLoad } from "./IFrameLoad";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import type { IWrenchRates } from "./IWrenchRates";
import { addRates } from "./addRates";
import { boundWay } from "./boundWay";
import { pushRates } from "./pushRates";
import { scaleRates } from "./scaleRates";

/**
 * Add the bound of a push at a frame to what each link of a body receives of it.
 *
 * @param body Place of the body in the request.
 * @param place The frame at the begin and at the end, and how fast its origin goes.
 * @param moment The moment beside the force, or `null` for none.
 * @param out The sums by the number of the link. They are replaced.
 */
export function loadRates(
  { ways }: IFrameLoad,
  { begun, ended, links, seconds }: IRateTime,
  body: number,
  place: { readonly from: Float64Array; readonly to: Float64Array; readonly rates: IRates },
  force: IRates,
  moment: IRates | null,
  out: Map<number, IWrenchRates>,
): void {
  for (const { link, share, arm } of ways) {
    const own: ReturnType<typeof links> = links(body, link);
    const at: number = FRAME * link;
    const lever: IRates = arm !== null
      ? scaleRates(own.turn, arm)
      : boundWay(
          [begun[body]!.subarray(at, at + 3), place.from],
          [ended[body]!.subarray(at, at + 3), place.to],
          own.place,
          place.rates,
          seconds,
        ).vector;
    const pushed: IWrenchRates = pushRates(out.get(link)!, lever, scaleRates(force, share));
    out.set(
      link,
      moment ? { ...pushed, moment: addRates(pushed.moment, scaleRates(moment, share)) } : pushed,
    );
  }
}
