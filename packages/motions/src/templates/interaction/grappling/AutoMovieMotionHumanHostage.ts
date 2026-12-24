import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

type Operand = contactPlay.Operand;
type Role = contactPlay.Role;
type Timing = contactPlay.Timing;

/** Paired stage actions with explicit contact and custody boundaries. */
export namespace AutoMovieMotionHumanHostage {
  export interface IDisarm extends Timing {
    defender: Omit<Role, "role">;
    armed: Omit<Role, "role">;
    weapon: string;
    handle: string;
    hand: AutoMovieHumanSide;
    armedHand: AutoMovieHumanSide;
    wrist: string;
    forearm: string;
    outcome: "taken" | "denied";
  }

  /** Only the defender publishes the custody change. */
  export function disarm(props: IDisarm): IAutoMovieMotionHumanPlay {
    return exchange(props, "defender");
  }

  /** Keep the weapon through a denial, otherwise open at the shared transfer. */
  export function yieldWeapon(props: IDisarm): IAutoMovieMotionHumanPlay {
    return exchange(props, "armed");
  }

  export interface IHold extends Timing {
    holder: Omit<Role, "role">;
    hostage: Omit<Role, "role">;
    route: IAutoMovieMotionHumanBase.IRoute;
    holds: readonly [IAutoMovieMotionHumanMeeting.ILinkHold, ...IAutoMovieMotionHumanMeeting.ILinkHold[]];
    follows: readonly [IAutoMovieMotionHumanMeeting.ILinkHold, ...IAutoMovieMotionHumanMeeting.ILinkHold[]];
    weapon?: { prop: string; point: string; target: IAutoMovieMotionFrameTarget; side: AutoMovieHumanSide };
  }

  /** Lead on the authored route with the optional held point tracking its mark. */
  export function hold(props: IHold): IAutoMovieMotionHumanPlay {
    return escort(props, "holder");
  }

  /** Follow the holder's named occurrence until both release. */
  export function held(props: IHold): IAutoMovieMotionHumanPlay {
    return escort(props, "hostage");
  }

  function exchange(
    props: IDisarm,
    role: "defender" | "armed",
  ): IAutoMovieMotionHumanPlay {
    const { defender, armed, weapon: prop, hand: side, outcome } = props;
    const participants = [
      { ...defender, role: "defender" },
      { ...armed, role: "armed" },
    ];
    const parts: Operand[] = [];
    if (role === "armed")
      parts.push(AutoMovieMotionHumanCustody.prepareCarry({
        prop, sides: [props.armedHand], start: "start", end: outcome === "taken" ? "taken" : "end",
      }));
    else {
      parts.push(
        AutoMovieMotionHumanMeeting.link({
          role: "lead",
          partner: armed.performer,
          start: "gripped",
          end: outcome,
          holds: [
            {
              kind: "grip",
              effector: { type: "hand", side, surface: "grip" },
              on: { type: "site", entity: armed.performer, site: props.wrist },
            },
            {
              kind: "grip",
              effector: {
                type: "hand",
                side: side === "left" ? "right" : "left",
                surface: "grip",
              },
              on: { type: "site", entity: armed.performer, site: props.forearm },
            },
          ],
        }),
      );
      if (outcome === "taken")
        parts.push(
          AutoMovieMotionHumanHand.close({
            side, target: { type: "site", entity: prop, site: props.handle }, start: "taken",
          }),
          AutoMovieMotionHumanCustody.transfer({
            prop, to: { type: "hand", subject: defender.performer, side }, time: "taken",
          }),
        );
    }
    const play = contactPlay("disarm", props, parts, "gripped", outcome, {
      role,
      participants,
      ...(outcome === "taken" ? { names: { armed: { taken: "released" } } } : {}),
    });
    return { ...play, law: { ...play.law, policy: { decisive: outcome } } };
  }

  function escort(
    props: IHold,
    role: "holder" | "hostage",
  ): IAutoMovieMotionHumanPlay {
    const { holder, hostage, weapon } = props;
    const participants = [
      { ...holder, role: "holder" },
      { ...hostage, role: "hostage" },
    ];
    const parts: Operand[] = [];
    if (role === "holder") {
      parts.push(Base.travel({ ...props.route, start: "held", end: "loosed" }));
      if (weapon)
        parts.push(AutoMovieMotionHumanReach.arm({
          side: weapon.side, back: "end", stages: [{
            type: "goal", start: "held", end: "loosed",
            goal: {
              effector: { type: "held", prop: weapon.prop, site: weapon.point },
              target: weapon.target, track: "live",
            },
          }],
        }));
    }
    parts.push(AutoMovieMotionHumanMeeting.link({
      start: "held", end: "loosed",
      ...(role === "holder"
        ? { role: "lead", partner: hostage.performer, holds: props.holds }
        : { role: "follow", partner: holder.performer, anchor: holder.action, holds: props.follows }),
    }));
    return contactPlay("hold", props, parts, "held", "loosed", {
      role,
      participants,
    });
  }
}
