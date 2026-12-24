import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionManner,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { reachLength } from "../../internal/play/reachLength";
import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

/** Five stations share one field gun. The compiler schedules each change of control. */
export namespace AutoMovieMotionHumanCannon {
  export interface IBoreInsert extends IStation {
    rammer: string;
    tip?: string;
    /**
     * Metres into the bore. Omit for the socket depth.
     *
     * @exclusiveMinimum 0
     */
    depth?: number;
    /**
     * Seconds for the bore stroke. Omit for compiler operation timing.
     *
     * @exclusiveMinimum 0
     */
    stroke?: number;
    /**
     * Linear insertion speed along the bore axis in metres per second.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;
    /**
     * Full insert-and-withdraw cycle period in seconds.
     *
     * @exclusiveMinimum 0
     */
    cycleSeconds?: number;
  }

  export type ISponge = IBoreInsert;

  export type IRam = IBoreInsert;
  export interface ILoad extends Pick<IStation, "gun" | "socket" | "hand"> {
    charge: string;
    via?: string;
    /** Seconds or steady pace to carry the charge to the socket. Omit for compiler aimed timing. */
    carry?: IAutoMovieMotionHumanReachTiming;
    /** Seconds or steady pace to withdraw the hand after releasing. Omit for compiler aimed timing. */
    release?: IAutoMovieMotionHumanReachTiming;
    /**
     * Straight last stretch of the charge into the socket, metres.
     *
     * @minimum 0
     */
    setback: number;
    /**
     * Straight first stretch of the hand back out after releasing, metres.
     *
     * @minimum 0
     */
    retreat: number;
    /**
     * Seconds from placement to open fingers.
     *
     * @minimum 0
     */
    releaseSeconds: number;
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
    /**
     * Seconds for the vent stroke. Omit for compiler operation timing.
     *
     * @exclusiveMinimum 0
     */
    stroke?: number;
    /**
     * Linear insertion speed along the vent axis in metres per second.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;
    /**
     * Full insert-and-withdraw cycle period in seconds.
     *
     * @exclusiveMinimum 0
     */
    cycleSeconds?: number;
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
    /**
     * Seconds to close the grip on the screw handle before turning.
     *
     * @minimum 0
     */
    gripClosed: number;
    /**
     * Seconds to turn the elevating screw. Omit for compiler operation timing.
     *
     * @exclusiveMinimum 0
     */
    stroke?: number;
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
    /**
     * Seconds to close the grip on the lanyard toggle before pulling.
     *
     * @minimum 0
     */
    gripClosed: number;
    /**
     * Seconds to draw the lanyard toggle. Omit for compiler operation timing.
     *
     * @exclusiveMinimum 0
     */
    stroke?: number;
  }

  /** Sponge a field gun's bore and withdraw the staff. */
  export function sponge(p: ISponge): IAutoMovieMotionHumanPlay {
    return insert("sponge", p, p.rammer, p.tip ?? "sponge", "muzzle");
  }

  /**
   * Ram the charge home and withdraw the staff.
   *
   * The charge is one that {@link load} has left in the muzzle.
   */
  export function ram(p: IRam): IAutoMovieMotionHumanPlay {
    // @todo Waits for a loose prop that a moving contact pushes along a guide and leaves where
    // it stops. The charge then goes down the bore before the rammer's head. Until then it
    // stays in the muzzle.
    return insert("ram", p, p.rammer, p.tip ?? "rammer", "muzzle");
  }

  /** Seat a held charge in the muzzle socket and release it. */
  export function load(p: ILoad): IAutoMovieMotionHumanPlay {
    const place: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanHandling.putDown(
      {
        type: "socket",
        prop: p.charge,
        hand: p.hand,
        onto: {
          prop: p.gun,
          point: p.socket ?? "muzzle",
          ...(p.via === undefined ? {} : { via: p.via }),
        },
        ...(p.carry === undefined ? {} : { carry: p.carry }),
        ...(p.release === undefined ? {} : { release: p.release }),
        setback: p.setback,
        retreat: p.retreat,
        releaseSeconds: p.releaseSeconds,
      },
    );
    return {
      ...place,
      name: "load",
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
  export function prime(p: IPrime): IAutoMovieMotionHumanPlay {
    switch (p.kind) {
      case "prick":
        return insert("prime", p, p.wire, p.tip ?? "face", "vent");
      case "seat": {
        const { kind: _kind, primer, socket, ...rest } = p;
        return {
          ...load({ ...rest, charge: primer, socket: socket ?? "vent" }),
          name: "prime",
        };
      }
      case "cover":
        return hold("prime", p, "vent", "indexTip");
    }
  }

  /**
   * Turn the elevating screw or hold the trail handspike.
   *
   * The screw lays the barrel by its own lead. The hand on the handspike goes wherever the
   * trail goes.
   */
  export function point(p: IPoint): IAutoMovieMotionHumanPlay {
    // @todo Waits for a prop on the ground that the hands on it turn about where it rests. The
    // trail then goes round with the handspike, and `traverse` takes the degrees it is heaved.
    if (p.kind === "traverse") return hold("point", p, "handspike", "grip");
    return drive("point", p, "screw", { type: "turn", angle: p.turn });
  }

  /**
   * Draw the lanyard toggle to fire the piece.
   *
   * The piece fires at `strokeEnd`. Start its recoil and its shot, which are
   * `AutoMovieMotionCannon`, at that second.
   */
  export function pullLanyard(p: IPullLanyard): IAutoMovieMotionHumanPlay {
    // @todo Waits for an object whose own law starts at an instant of a performer. The recoil and
    // the shot then start at `strokeEnd` by its name.
    return drive("pullLanyard", p, "lanyard", {
      type: "slide",
      travel: p.travel ?? "forwardStop",
    });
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

  /** Join the five stations after their prefixes, one performer to a station. */
  export function crew(
    p: ICrew & { duty: "sponge" | "ram" },
  ): readonly AutoMovieMotionHumanChainCore[] {
    const { chains, location } = p;
    return AutoMovieMotionHumanChain.together([
      {
        chain: chains.n1,
        playing: { id: p.duty, location, ...({ sponge, ram })[p.duty](p.bore) },
      },
      { chain: chains.n2, playing: { id: "load", location, ...load(p.charge) } },
      { chain: chains.n3, playing: { id: "prime", location, ...prime(p.vent) } },
      {
        chain: chains.gunner,
        playing: { id: "point", location, ...point(p.aim) },
      },
      {
        chain: chains.n4,
        playing: { id: "pullLanyard", location, ...pullLanyard(p.lanyard) },
      },
    ]);
  }

  export interface IDrillComposition extends ICrew {
    ramTip?: string;
    coverHold?: number;
    command?: IAutoMovieMotionPerformance.ICue;
    anchorPrefix?: string;
  }
  /** Each station waits for the preceding duty to finish. A command can pin the pull. */
  export function composeDrill(
    p: IDrillComposition,
  ): readonly AutoMovieMotionHumanChainCore[] {
    const { chains, location, anchorPrefix = "" } = p;
    function play(
      chain: AutoMovieMotionHumanChainCore,
      act: IAutoMovieMotionHumanPlay,
      id: string,
    ): AutoMovieMotionHumanChainCore {
      return chain.play({ ...act, location, id: anchorPrefix + id });
    }
    function after(
      chain: AutoMovieMotionHumanChainCore,
      id: string,
    ): IAutoMovieMotionPerformance.IStart {
      return {
        type: "join",
        after: [{ performer: chain.subject, action: anchorPrefix + id }],
      };
    }
    const clean = play(chains.n1, sponge(p.bore), "sponge");
    const charge = play(chains.n2, load(p.charge), "load").sync(
      after(clean, "sponge"),
    );
    const { tip: _spongeTip, ...ramBore } = p.bore;
    const seat = play(clean, ram({
      ...ramBore, ...(p.ramTip === undefined ? {} : { tip: p.ramTip }),
    }), "ram").sync(after(charge, "load"));
    const vent = p.coverHold === undefined ? chains.n3 : play(chains.n3, prime({
      kind: "cover", gun: p.vent.gun, hand: p.vent.hand, hold: p.coverHold,
      ...(p.vent.socket === undefined ? {} : { socket: p.vent.socket }),
      ...("reach" in p.vent && p.vent.reach !== undefined ? { reach: p.vent.reach } : {}),
      ...("relax" in p.vent && p.vent.relax !== undefined ? { relax: p.vent.relax } : {}),
    }), "cover").sync({
      type: "instant", performer: clean.subject, anchor: anchorPrefix + "sponge",
      name: "ready", calls: [], iterations: [],
    }, "ready");
    const primer = play(vent, prime(p.vent), "prime").sync(after(seat, "ram"));
    const lay = play(chains.gunner, point(p.aim), "point").sync(
      after(primer, "prime"),
    );
    const fire = play(chains.n4, pullLanyard(p.lanyard), "pullLanyard").sync(
      after(lay, "point"),
    );
    return [
      seat,
      charge,
      primer,
      lay,
      p.command ? fire.sync(p.command, "ready") : fire,
    ];
  }

  interface IStation {
    gun: string;
    socket?: string;
    hand: AutoMovieHumanSide;
    /** Seconds or steady pace from entry to the station site. Omit for compiler aimed timing. */
    reach?: IAutoMovieMotionHumanReachTiming;
    /** Seconds or steady pace to withdraw the hand. Omit to match `reach`. */
    relax?: IAutoMovieMotionHumanReachTiming;
    manner?: IAutoMovieMotionManner;
    balance?: IAutoMovieMotionHumanBalance;
  }

  function insert(
    name: string, p: IBoreInsert | IPrimePrick, prop: string, tip: string, socket: string,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanAffordance.operate({
        type: "insert", prop, tip, side: p.hand, outcome: { type: "withdraw" },
        socket: { type: "site", entity: p.gun, site: p.socket ?? socket },
        ...(p.depth === undefined ? {} : { depth: p.depth }),
        ...(p.reach === undefined ? {} : { reach: p.reach }),
        ...(p.stroke === undefined ? {} : { stroke: p.stroke }),
        ...(p.speed === undefined ? {} : { speed: p.speed }),
        ...(p.cycleSeconds === undefined ? {} : { cycleSeconds: p.cycleSeconds }),
        ...(p.relax === undefined ? {} : { relax: p.relax }),
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        ...(p.balance === undefined ? {} : { balance: p.balance }),
      }),
      name,
    };
  }

  function drive(
    name: string,
    p: IPointElevate | IPullLanyard,
    site: string,
    mechanism: AutoMovieMotionHumanAffordance.IDrive["mechanism"],
  ): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanAffordance.operate({
        type: "drive", mechanism, gripClosed: p.gripClosed,
        target: { type: "site", entity: p.gun, site: p.socket ?? site },
        effector: { type: "hand", side: p.hand, surface: "grip" },
        ...(p.reach === undefined ? {} : { reach: p.reach }),
        ...(p.stroke === undefined ? {} : { stroke: p.stroke }),
        ...(p.relax === undefined ? {} : { relax: p.relax }),
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        ...(p.balance === undefined ? {} : { balance: p.balance }),
      }),
      name,
    };
  }

  function hold(
    name: string, p: IPrimeCover | IPointTraverse, site: string, surface: "indexTip" | "grip",
  ): IAutoMovieMotionHumanPlay {
    const target: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: p.gun,
      site: p.socket ?? site,
    };
    const effector = { type: "hand" as const, side: p.hand, surface };
    const reach: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: {
        type: "effector",
        side: p.hand,
        limb: `${p.hand}Arm`,
        effector,
        target,
      },
      target: 0,
    };
    const approachLength: IAutoMovieMotionHumanPhases.Length = reachLength(
      p.reach,
      reach,
    );
    const relaxLength: IAutoMovieMotionHumanPhases.Length = p.relax === undefined
      ? approachLength
      : reachLength(p.relax, reach);
    return {
      name,
      law: {
        type: "human",
        base: AutoMovieMotionHumanBase.entered(),
        timing: { type: "input" },
        parts: [{ type: "inputs", name: "contact", over: ["base"] }],
        policy: { decisive: "ready" },
      },
      binding: {
        ...(p.balance === undefined ? {} : { balance: p.balance }),
        timing: {
          ...(p.manner === undefined ? {} : { manner: p.manner }),
          phases: [
            { name: "approach", length: approachLength, event: false },
            { name: "ready", length: p.hold, fixed: true },
            { name: "relax", length: relaxLength },
          ],
          names: { relax: "strokeEnd" },
        },
        groups: {
          contact: [
            AutoMovieMotionHumanReach.arm({
              side: p.hand,
              back: "end",
              ...(surface === "indexTip" ? { shape: "point" as const } : {}),
              stages: [
                {
                  type: "goal",
                  start: "ready",
                  end: "relax",
                  touch: true,
                  goal: { effector, target, align: "contact", track: "live" },
                },
              ],
            }),
          ],
        },
      },
    };
  }
}
