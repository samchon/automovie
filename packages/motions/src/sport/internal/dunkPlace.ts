import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { DunkData } from "./DunkData";

/*
 * Where a dunk's body goes, read on the ring and the body at the plant: each
 * hand's bar, the root's place hanging from them and the landing place.
 *
 * A lone hand hooks the ring's front bar (`rim`); two hands each hook the side
 * bar (`rimLeft`, `rimRight`) nearer its shoulder. Hanging, the root lies
 * straight below the grip (the bars' midpoint for two) by the arm's reach
 * from the shoulder joint to the fingers' grip and the shoulder's height above
 * the root at the plant, `hangOut` toward the court; the feet land `landOut`
 * farther out at the plant's root height.
 * Parameter context: The dunk's context at the plant.
 * Parameter props: The hoop, the hooking hands, the measured hand and the
 * two placements.
 * Returns: The places.
 */
export function dunkPlace(
  context: IAutoMovieMotionHumanActionContext,
  props: dunkPlace.IProps,
): dunkPlace.IPlace {
  const { hoop, sides, lead } = props;
  const site = (name: string): IAutoMovieMotionFrameTargetSite => ({
    type: "site",
    entity: hoop,
    site: name,
  });
  const at = (target: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 });

  // The ring's front bar: +Y toward the court and +X along the ring.
  const rim: IAutoMovieRigidTransform = at(site("rim"));
  const court: IAutoMovieVector3 = level(
    AutoMovieEngineQuaternion.rotateVector(rim.rotation, { x: 0, y: 1, z: 0 }),
  );
  const across: IAutoMovieVector3 = level(
    AutoMovieEngineQuaternion.rotateVector(rim.rotation, { x: 1, y: 0, z: 0 }),
  );
  const bars: Map<AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite> =
    new Map();
  if (sides.length === 1) bars.set(sides[0]!, site("rim"));
  else {
    const shoulder = (side: AutoMovieHumanSide): IAutoMovieVector3 =>
      at({ type: "link", link: `${side}UpperArm` }).position;
    const left: IAutoMovieVector3 = at(site("rimLeft")).position;
    const nearer: boolean =
      AutoMovieEngineVector3.distance(shoulder("left"), left) <=
      AutoMovieEngineVector3.distance(shoulder("right"), left);
    bars.set("left", site(nearer ? "rimLeft" : "rimRight"));
    bars.set("right", site(nearer ? "rimRight" : "rimLeft"));
  }

  // The body at the plant: the root, the shoulder above it and the arm's reach.
  const root: IAutoMovieVector3 = at({ type: "root" }).position;
  const joint = (link: string): IAutoMovieVector3 =>
    at({ type: "link", link: `${lead}${link}` }).position;
  const shoulder: IAutoMovieVector3 = joint("UpperArm");
  const reach: number =
    AutoMovieEngineVector3.distance(shoulder, joint("LowerArm")) +
    AutoMovieEngineVector3.distance(joint("LowerArm"), joint("Hand")) +
    AutoMovieEngineVector3.distance(joint("Hand"), joint("MiddleProximal"));
  const grip: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    sides
      .map(
        (side: AutoMovieHumanSide): IAutoMovieVector3 =>
          at(bars.get(side)!).position,
      )
      .reduce(
        (sum: IAutoMovieVector3, point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(sum, point),
        { x: 0, y: 0, z: 0 },
      ),
    1 / sides.length,
  );
  const hung: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: grip.x, y: grip.y - reach - (shoulder.y - root.y), z: grip.z },
    AutoMovieEngineVector3.scale(court, props.hangOut),
  );
  const landed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: hung.x, y: root.y, z: hung.z },
    AutoMovieEngineVector3.scale(court, props.landOut),
  );
  return {
    bars,
    root,
    hung,
    landed,
    across,
    sole: (side: AutoMovieHumanSide): IAutoMovieVector3 =>
      at({ type: "link", link: `${side}Foot` }).position,
  };
}
export namespace dunkPlace {
  /*
   * The dunk's hang-base stances on its places: at `load` and `takeoff` the
   * plant (both feet, or the stride's plant foot with the swing leg free),
   * loaded then extended; at `grab` and `letGo` the hands hooked on their
   * bars, the feet free; at `land` the feet on the floor a hip's breadth apart
   * across the court line with the hands free, the knees giving; at `end` the
   * same feet upright.
   * Parameter place: The dunk's places.
   * Parameter props: The hooking hands and the stride's plant foot, absent for
   * a jump stop.
   * Returns: The stances.
   */
  export function stances(
    place: IPlace,
    props: {
      sides: readonly AutoMovieHumanSide[];
      plant?: AutoMovieHumanSide;
      feetApart: number;
    },
  ): IAutoMovieMotionHumanBase.IHangStance<string>[] {
    const floor = (
      side: AutoMovieHumanSide,
      point: IAutoMovieVector3,
    ): IAutoMovieMotionHumanBase.IHold => ({
      effector: { type: "foot", side },
      target: { type: "surface", under: point },
    });
    const plant: AutoMovieHumanSide | undefined = props.plant;
    const planted: readonly IAutoMovieMotionHumanBase.IHold[] =
      plant !== undefined
        ? [floor(plant, place.sole(plant))]
        : FEET.map(
            (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold =>
              floor(side, place.sole(side)),
          );
    const swing: readonly IAutoMovieMotionHumanBase.IHoldEffector[] =
      plant !== undefined
        ? [{ type: "foot", side: plant === "left" ? "right" : "left" }]
        : [];
    const ring: readonly IAutoMovieMotionHumanBase.IHold[] = props.sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold => ({
        effector: { type: "hand", side },
        target: place.bars.get(side)!,
        kind: "grip",
      }),
    );
    const feet: readonly IAutoMovieMotionHumanBase.IHold[] = FEET.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold =>
        floor(
          side,
          AutoMovieEngineVector3.add(
            place.landed,
            AutoMovieEngineVector3.scale(
              place.across,
              ((side === "left" ? 1 : -1) * props.feetApart) / 2,
            ),
          ),
        ),
    );
    return [
      {
        at: "load",
        holds: planted,
        free: swing,
        prefer: plant !== undefined ? DunkData.driven(plant, false) : DunkData.LOADED,
      },
      {
        at: "takeoff",
        holds: planted,
        free: swing,
        prefer: plant !== undefined ? DunkData.driven(plant, true) : DunkData.EXTENDED,
      },
      {
        at: "grab",
        holds: ring,
        free: planted.map(
          (
            hold: IAutoMovieMotionHumanBase.IHold,
          ): IAutoMovieMotionHumanBase.IHoldEffector => hold.effector,
        ),
        prefer: DunkData.HANGING,
      },
      { at: "letGo", holds: ring, prefer: DunkData.HANGING },
      {
        at: "land",
        holds: feet,
        free: props.sides.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHoldEffector => ({
            type: "hand",
            side,
          }),
        ),
        prefer: DunkData.LANDING,
      },
      { at: "end", holds: feet, prefer: DunkData.UPRIGHT },
    ];
  }

  /*
   * What a dunk's places are read from.
   */
  export interface IProps {
    /*
     * The hoop's entity subject.
     */
    hoop: string;

    /*
     * The hands that hook the ring.
     */
    sides: readonly AutoMovieHumanSide[];

    /*
     * The hand the arm is measured on.
     */
    lead: AutoMovieHumanSide;

    /*
     * How far toward the court the root hangs from the grip, metres.
     */
    hangOut: number;

    /*
     * How much farther toward the court the feet land, metres.
     */
    landOut: number;
  }

  /*
   * A dunk's places, world metres.
   */
  export interface IPlace {
    /*
     * Each hooking hand's bar.
     */
    bars: ReadonlyMap<AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite>;

    /*
     * The root at the plant.
     */
    root: IAutoMovieVector3;

    /*
     * The root hanging from the ring.
     */
    hung: IAutoMovieVector3;

    /*
     * The landing's middle between the feet, at the plant's root height.
     */
    landed: IAutoMovieVector3;

    /*
     * The level direction along the ring's front, across the court line.
     */
    across: IAutoMovieVector3;

    /*
     * A foot's place at the plant.
     */
    sole: (side: AutoMovieHumanSide) => IAutoMovieVector3;
  }
}

/*
 * Both feet.
 */
const FEET: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * A direction laid level and made unit.
 */
function level(direction: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize({
    x: direction.x,
    y: 0,
    z: direction.z,
  });
}
