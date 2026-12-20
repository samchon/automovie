import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

/** Five stations share one field gun. The compiler schedules each change of control. */
export namespace AutoMovieMotionHumanCannon {
  type Play = AutoMovieMotionHumanAffordance.IPlay;

  interface IStation {
    gun: string;
    socket?: string;
    hand: AutoMovieHumanSide;
    manner?: IAutoMovieMotionManner;
    balance?: IAutoMovieMotionHumanBalance;
  }

  export interface IBoreInsert extends IStation {
    rammer: string;
    tip?: string;
    /**
     * Metres into the bore. Omit for the socket depth.
     *
     * @exclusiveMinimum 0
     */
    depth?: number;
  }

  export type ISponge = IBoreInsert;
  export type IRam = IBoreInsert;

  export interface ILoad extends Pick<IStation, "gun" | "socket" | "hand"> {
    charge: string;
    via?: string;
    /** Seconds from placement to open fingers. Omit for compiler grip timing. */
    releaseSeconds?: number;
  }

  export interface IPrimePrick extends IStation {
    kind: "prick";
    wire: string;
    tip?: string;
    /**
     * Metres into the vent. Omit for the socket depth.
     *
     * @exclusiveMinimum 0
     */
    depth?: number;
  }

  export interface IPrimeSeat extends Omit<ILoad, "charge"> {
    kind: "seat";
    primer: string;
  }

  export interface IPrimeCover extends IStation {
    kind: "cover";
    /**
     * Seconds the fingertips cover the vent.
     *
     * @minimum 0
     */
    hold: number;
  }

  export type IPrime = IPrimePrick | IPrimeSeat | IPrimeCover;

  export interface IPointElevate extends IStation {
    kind: "elevate";
    /** Signed screw turn in degrees. */
    turn: number;
  }

  export interface IPointTraverse extends IStation {
    kind: "traverse";
    /**
     * Seconds the hand holds the trail handspike.
     *
     * @minimum 0
     */
    hold: number;
  }

  export type IPoint = IPointElevate | IPointTraverse;

  export interface IPullLanyard extends IStation {
    /** Metres from entry. Omit to pull to the toggle stop. */
    travel?: number;
  }

  /** Sponge a field gun's bore and withdraw the staff. */
  export function sponge(p: ISponge): Play {
    return insert("sponge", p, p.rammer, p.tip ?? "sponge", "muzzle");
  }

  /** Ram the charge home and withdraw the staff. */
  export function ram(p: IRam): Play {
    return insert("ram", p, p.rammer, p.tip ?? "rammer", "muzzle");
  }

  function insert(
    name: string, p: IBoreInsert | IPrimePrick, prop: string, tip: string, socket: string,
  ): Play {
    return {
      ...AutoMovieMotionHumanAffordance.operate({
        type: "insert", prop, tip, side: p.hand, withdraw: true,
        socket: { type: "site", entity: p.gun, site: p.socket ?? socket },
        ...(p.depth === undefined ? {} : { depth: p.depth }),
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        ...(p.balance === undefined ? {} : { balance: p.balance }),
      }),
      name,
    };
  }

  /** Seat a held charge in the muzzle socket and release it. */
  export function load(p: ILoad): Play {
    const place: Play = AutoMovieMotionHumanHandling.putDown({
      type: "socket", prop: p.charge, hand: p.hand,
      onto: { prop: p.gun, point: p.socket ?? "muzzle", ...(p.via === undefined ? {} : { via: p.via }) },
      ...(p.releaseSeconds === undefined ? {} : { releaseSeconds: p.releaseSeconds }),
    });
    return {
      ...place, name: "load",
      binding: {
        ...place.binding,
        timing: {
          ...place.binding!.timing!,
          names: { placed: "ready", release: "relax" },
        },
      },
    };
  }

  /** Cover the vent, withdraw a pricking wire or leave a primer seated. */
  export function prime(p: IPrime): Play {
    switch (p.kind) {
      case "prick": return insert("prime", p, p.wire, p.tip ?? "face", "vent");
      case "seat": {
        const { kind: _kind, primer, socket, ...rest } = p;
        return {
          ...load({ ...rest, charge: primer, socket: socket ?? "vent" }),
          name: "prime",
        };
      }
      case "cover": return hold("prime", p, "vent", "indexTip");
    }
  }

  /** Turn the elevating screw or hold the trail handspike. */
  export function point(p: IPoint): Play {
    if (p.kind === "traverse") return hold("point", p, "handspike", "grip");
    return drive("point", p, "screw", { type: "turn", angle: p.turn });
  }

  /** Draw the lanyard toggle to fire the piece. */
  export function pullLanyard(p: IPullLanyard): Play {
    return drive("pullLanyard", p, "lanyard", { type: "slide", travel: p.travel ?? "forwardStop" });
  }

  function drive(
    name: string, p: IStation, site: string, mechanism: AutoMovieMotionHumanAffordance.IDrive["mechanism"],
  ): Play {
    return {
      ...AutoMovieMotionHumanAffordance.operate({
        type: "drive", grip: true, mechanism,
        target: { type: "site", entity: p.gun, site: p.socket ?? site },
        effector: { type: "hand", side: p.hand, surface: "grip" },
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        ...(p.balance === undefined ? {} : { balance: p.balance }),
      }),
      name,
    };
  }

  function hold(
    name: string, p: IPrimeCover | IPointTraverse, site: string, surface: "indexTip" | "grip",
  ): Play {
    const target: IAutoMovieMotionFrameTargetSite = { type: "site", entity: p.gun, site: p.socket ?? site };
    const effector = { type: "hand" as const, side: p.hand, surface };
    const reach: IAutoMovieMotionHumanPhases.Length = {
      type: "aimed",
      reach: { type: "effector", side: p.hand, limb: `${p.hand}Arm`, effector, target },
      target: 0,
    };
    return {
      name,
      law: {
        type: "human", base: { type: "entered", props: {} }, timing: { type: "input" },
        parts: [{ type: "inputs", name: "contact", over: ["base"] }],
        policy: { decisive: "ready" },
      },
      binding: {
        ...(p.balance === undefined ? {} : { balance: p.balance }),
        timing: {
          ...(p.manner === undefined ? {} : { manner: p.manner }),
          phases: [
            { name: "approach", length: reach, event: false },
            { name: "ready", length: p.hold, fixed: true },
            { name: "relax", length: reach },
          ],
          names: { relax: "strokeEnd" },
        },
        groups: { contact: [{
          type: "reachArm",
          props: {
            side: p.hand, back: "end",
            stages: [{
              type: "goal", start: "ready", end: "relax", touch: true,
              goal: { effector, target, align: "contact", track: "live" },
            }],
          },
        }] },
      },
    };
  }

  export type CrewRole = "n1" | "n2" | "n3" | "gunner" | "n4";
  export type IDrillChains = Readonly<Record<CrewRole, AutoMovieMotionHumanChainCore>>;

  export interface ICrew {
    chains: IDrillChains;
    location: IAutoMovieCompilerLocation;
    bore: IBoreInsert;
    charge: ILoad;
    vent: IPrime;
    aim: IPoint;
    lanyard: IPullLanyard;
  }

  const CREW_ROLES: readonly CrewRole[] = ["n1", "n2", "n3", "gunner", "n4"];

  function assertDistinctCrew(chains: IDrillChains): void {
    const seen = new Set<string>();
    for (const role of CREW_ROLES) {
      const subject: string = chains[role].subject;
      if (seen.has(subject))
        throw new Error(`one performer takes two cannon crew stations: ${subject}`);
      seen.add(subject);
    }
  }

  /**
   * Join the five stations after their prefixes.
   *
   * @throws {Error} When one performer takes two stations.
   */
  export function crew(p: ICrew & { duty: "sponge" | "ram" }): readonly AutoMovieMotionHumanChainCore[] {
    assertDistinctCrew(p.chains);
    const { chains, location } = p;
    return AutoMovieMotionHumanChain.together([
      { chain: chains.n1, playing: { id: p.duty, location, ...({ sponge, ram })[p.duty](p.bore) } },
      { chain: chains.n2, playing: { id: "load", location, ...load(p.charge) } },
      { chain: chains.n3, playing: { id: "prime", location, ...prime(p.vent) } },
      { chain: chains.gunner, playing: { id: "point", location, ...point(p.aim) } },
      { chain: chains.n4, playing: { id: "pullLanyard", location, ...pullLanyard(p.lanyard) } },
    ]);
  }

  export interface IDrillComposition extends ICrew {
    ramTip?: string;
    coverHold?: number;
    command?: IAutoMovieMotionPerformance.ICue;
    anchorPrefix?: string;
  }

  /**
   * Each station waits for the preceding duty to finish. A command can pin the pull.
   *
   * @throws {Error} When one performer takes two stations.
   */
  export function composeDrill(p: IDrillComposition): readonly AutoMovieMotionHumanChainCore[] {
    assertDistinctCrew(p.chains);
    const { chains, location, anchorPrefix = "" } = p;
    function play(chain: AutoMovieMotionHumanChainCore, act: Play, id: string): AutoMovieMotionHumanChainCore {
      return chain.play({ ...act, location, id: anchorPrefix + id });
    }
    function after(chain: AutoMovieMotionHumanChainCore, id: string): IAutoMovieMotionPerformance.IStart {
      return { type: "join", after: [{ performer: chain.subject, action: anchorPrefix + id }] };
    }
    const clean = play(chains.n1, sponge(p.bore), "sponge");
    const charge = play(chains.n2, load(p.charge), "load").sync(after(clean, "sponge"));
    const { tip: _spongeTip, ...ramBore } = p.bore;
    const seat = play(clean, ram({
      ...ramBore, ...(p.ramTip === undefined ? {} : { tip: p.ramTip }),
    }), "ram").sync(after(charge, "load"));
    const vent = p.coverHold === undefined ? chains.n3 : play(chains.n3, prime({
      kind: "cover", gun: p.vent.gun, hand: p.vent.hand, hold: p.coverHold,
      ...(p.vent.socket === undefined ? {} : { socket: p.vent.socket }),
    }), "cover").sync({
      type: "instant", performer: clean.subject, anchor: anchorPrefix + "sponge",
      name: "ready", calls: [], iterations: [],
    }, "ready");
    const primer = play(vent, prime(p.vent), "prime").sync(after(seat, "ram"));
    const lay = play(chains.gunner, point(p.aim), "point").sync(after(primer, "prime"));
    const fire = play(chains.n4, pullLanyard(p.lanyard), "pullLanyard").sync(after(lay, "point"));
    return [seat, charge, primer, lay, p.command ? fire.sync(p.command, "ready") : fire];
  }
}
