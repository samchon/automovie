import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWeaponHeld,
  IAutoMovieMotionHumanWeaponPresent,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanWeaponHeldHand } from "./humanWeaponHeldHand";

/**
 * Read the weapon once per plan: the tool as the hand holds it, a long gun
 * refused in one hand, and the support hand's place.
 * Parameter context: The action's parameters, props and body.
 * Parameter read: How the weapon is held, by the points it is read at: as the
 * hand holds it at the action's start (`held`), or as a grip not yet taken
 * would hold it (`IHumanActionLaw.IGrip.tool`), for a grasp the action is
 * asked to judge.
 * Returns: The setup.
 * When a long gun is asked in one hand.
 */
export function humanWeaponHeldSetup(
  context: Pick<
    IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanWeaponPresent.IWield &
        Partial<Pick<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">>
    >,
    SetupContext
  >,
  read: (
    points: IAutoMovieMotionHumanStrikingHeld.IPoints,
  ) => IAutoMovieMotionHumanStrikingHeld.ITool,
): IAutoMovieMotionHumanWeaponHeld.ISetup {
  const p: IAutoMovieMotionHumanWeaponPresent.IWield &
    Partial<Pick<IAutoMovieMotionHumanWeaponPresent.IPresent, "carriage">> =
    context.params;
  const side: AutoMovieHumanSide = humanWeaponHeldHand(p);
  function found(id: string): IAutoMovieAffordance | undefined {
    return p.gun === undefined
      ? undefined
      : (context.prop(p.gun).prop.affordances ?? []).find(
          (a: IAutoMovieAffordance): boolean => a.id === id,
        );
  }
  const long: boolean = found("foreEnd") !== undefined;
  const hands: SetupHands = p.hands ?? 2;
  // A shouldered long arm is carried in one hand (the 1764 Manual
  // Exercise's Position of a Soldier under Arms); presented, it needs two.
  const shouldered: boolean = p.carriage === "shoulder";
  if (long && hands === 1 && !shouldered)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "hands",
      value: 1,
      feasible: { kind: "alternatives", values: ["2"] },
      reason: `${p.gun} is a long gun, which one hand cannot present`,
      fix: "hold it in both hands, or hold a handgun",
    });

  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = read({
    tip: p.tip ?? "muzzle",
    ...(p.from === undefined ? {} : { from: p.from }),
    edge: p.edge ?? "sight",
  });

  // The support hand: on a long gun's fore-end, where it lies from the
  // shooting hand as that hand holds the weapon; beside the shooting hand
  // on a handgun.
  const fore: IAutoMovieVector3 | undefined =
    long && p.gun !== undefined ? read({ tip: "foreEnd" }).tip : undefined;
  return {
    tool,
    long,
    slide: (found("foreEnd")?.length ?? 0) / 2,
    support:
      hands === 1 || p.gun === undefined
        ? null
        : fore !== undefined
          ? {
              offset: {
                x: AutoMovieEngineVector3.dot(fore, tool.axis),
                y: AutoMovieEngineVector3.dot(fore, tool.edge),
                z: AutoMovieEngineVector3.dot(
                  fore,
                  AutoMovieEngineVector3.cross(tool.axis, tool.edge),
                ),
              },
              handle: "axis",
            }
          : {
              offset: {
                x: 0,
                y: 0,
                z:
                  (side === "right" ? -0.3 : 0.3) * context.body.measure.hand,
              },
              handle: "edge",
            },
    arm: context.body.measure.upperArm + context.body.measure.forearm,
    ...(found("butt") === undefined
      ? {}
      : { butt: read({ tip: "butt" }).tip }),
    ...(found("cock") === undefined
      ? {}
      : {
          lock: ((): IAutoMovieMotionHumanStrikingBlade.ISupport => {
            const at: IAutoMovieVector3 = read({ tip: "cock" }).tip;
            return {
              offset: {
                x: AutoMovieEngineVector3.dot(at, tool.axis),
                y: AutoMovieEngineVector3.dot(at, tool.edge),
                z: AutoMovieEngineVector3.dot(
                  at,
                  AutoMovieEngineVector3.cross(tool.axis, tool.edge),
                ),
              },
              handle: "axis",
            };
          })(),
        }),
  };
}

/**
 * The alternatives of `SetupHands`'s site.
 */
type SetupHands = 1 | 2;

/**
 * The alternatives of `SetupContext`'s site.
 */
type SetupContext = "params" | "prop" | "body";
