import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { comes } from "../../../internal/statement/comes";
import { labelled } from "../../../internal/statement/labelled";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionFingerActs } from "./AutoMovieMotionFingerActs";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";

const { act, at } = labelled("SelectiveSetDown");

/** One holder that keeps one thing while it works with another one. */
export namespace AutoMovieMotionSelectiveSetDown {
  /** The two things and what becomes of each. */
  export interface IStage extends IAutoMovieMotionStart {
    /** How the thing that is kept is taken. Its grip lasts until it is stowed. */
    readonly takes: Omit<AutoMovieMotionHandling.IPickUp, keyof IAutoMovieMotionStart | "holds" | "stays">;

    /** Where in the holder it is stowed, such as under the outer digits, and how the body then stands. */
    readonly stows: Omit<AutoMovieMotionFingerActs.IChanges, "type" | "from"> & Pick<AutoMovieMotionFingerActs.IRegrasp, "stance">;

    /** When it is stowed, counted from the moment at which it is where it is carried. */
    readonly stowed: AutoMovieMotionWhen;

    /** How the second thing is taken with what is left free. Its grip lasts until it is put down. */
    readonly selects: Omit<AutoMovieMotionHandling.IPickUp, keyof IAutoMovieMotionStart | "holds" | "stays">;

    /**
     * Where the second thing is put down. With an opening here, members without their own
     * parting keep closed up to contact. The grip still carries the thing through the release.
     */
    readonly sets: Omit<AutoMovieMotionHandling.IPutDown, keyof IAutoMovieMotionStart | "grip">;
  }

  /**
   * Take a thing, stow it in the holder, take a second one with the free members and put
   * only that one down.
   *
   * @returns The act with the moments `begin`, `retained`, `stowed`, `selected`, `settled`,
   *   `leaves` and `end`.
   */
  export function stage({ until, ...props }: IStage): IAutoMovieStagingGroup {
    const { location } = props;
    // Each part owns its interruptible motion and the supports that outlast it.
    const cut = until === undefined ? {} : { until: sharedMoment("@SelectiveSetDown/cut", until) };
    return act(props, ({ takes, stows: { stance, ...grip }, stowed, selects: { closes, ...selects }, sets: { opens, returns, ...sets } }) => {
      const closing = opens !== null && closes?.parts === null ? closes : null;
      const home = returns === null ? null : { ...returns };
      return {
        moments: [
          after("retained", at("takes/contact"), 0),
          after("stowed", at("stows/end"), 0),
          after("selected", at("selects/contact"), 0),
          after("settled", at("sets/contact"), 0),
          after("leaves", at("sets/leaves"), 0),
          // A cut can cancel the return. Its planned finish still belongs to this act.
          comes("end", at("leaves"), home === null ? 0 : home.arrives),
        ],
        lasting: [
          AutoMovieMotionHandling.pickUp({
            ...takes,
            ...cut,
            id: "takes",
            location,
            from: at("begin"),
            holds: at("stows/end"),
            stays: 0,
          }),
          AutoMovieMotionFingerActs.regrasp({
            ...cut,
            id: "stows",
            location,
            from: at("takes/end"),
            arrives: stowed,
            stance,
            move: { ...grip, type: "changes", from: null },
          }),
          AutoMovieMotionHandling.pickUp({
            ...selects,
            ...cut,
            closes: closing === null ? closes : null,
            id: "selects",
            location,
            from: at("stows/end"),
            holds: at("sets/leaves"),
            stays: 0,
          }),
          ...(closing === null ? [] : [AutoMovieMotionClosing.close({
            ...closing,
            ...cut,
            id: "closes",
            location,
            from: at("selects/begin"),
            arrives: at("selects/contact"),
            closes: at("selects/lifts"),
            lasts: at("sets/contact"),
          })]),
          AutoMovieMotionHandling.putDown({
            ...sets,
            ...cut,
            opens,
            returns: home === null ? null : { ...home, arrives: at("end") },
            id: "sets",
            location,
            from: at("selects/end"),
            grip: null,
          }),
        ],
        way: [],
      };
    });
  }
}
