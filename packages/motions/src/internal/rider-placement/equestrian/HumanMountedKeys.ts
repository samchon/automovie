import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { addHumanSpineFlexion } from "../mount-transfers/addHumanSpineFlexion";
import { prepareHumanMountRiderLean } from "../mount-transfers/prepareHumanMountRiderLean";
import {
  humanMountedBankBank,
  humanMountedBankKey,
} from "./HumanMountedBank";
import { HumanMountedFrame, prepareHumanMountedFrameContact } from "./HumanMountedFrame";
import {
  humanMountedPathsUnarmed,
  humanMountedPathsEntered,
  prepareHumanMountedPathsHips,
  humanMountedPathsArcs,
  humanMountedPathsRested,
} from "./HumanMountedPaths";
import {
  type IHumanMountedSeatsContext,
  humanMountedSeatsAside,
  humanMountedSeatsBench,
  humanMountedSeatsBasic,
} from "./HumanMountedSeats";
import {
  humanMountedStirrupsFree,
  humanMountedStirrupsSolve,
} from "./HumanMountedStirrups";
import type { IHumanMountedKeysKeys } from "./IHumanMountedKeysKeys";

/*
 * A mounted performance's keys, solved once in the carrier contact's frame as
 * it stands at the start: each figure's key posture (`HumanMountedSeats`,
 * `HumanMountedStirrups`), its trunk leant forward as far as brings its holding
 * hands in reach (`HumanMountRider.lean`) or set by a bank seat
 * (`HumanMountedBank`), the hips at each key, each transfer's leg arcs over the
 * carrier (`HumanMountedPaths.arcs`) and the ball each foot kept on its rest
 * pivots about.
 * Parameter context: The mounted performance's context.
 * Parameter support: The carrier's reader.
 * Parameter origin: The carrier contact's frame at the start, world.
 * Parameter placed: The carrier's own frame at the start, world.
 * Parameter entry: The entry posture in the contact's frame, unarmed.
 * Parameter slack: How far the carrier strays from its stride-averaged path.
 * Parameter planted: The entry's planted feet.
 * Returns: The seat context, the keys and their transfer paths.
 */
export function HumanMountedKeys(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMounted>,
  support: IAutoMovieMotionHumanPropReader,
  origin: IAutoMovieRigidTransform,
  placed: IAutoMovieRigidTransform,
  entry: IAutoMovieMotionHumanPosture,
  slack: number,
  planted: Record<AutoMovieHumanSide, boolean>,
): IHumanMountedKeysKeys {
  function back(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(origin.rotation),
      AutoMovieEngineVector3.subtract(point, origin.position),
    );
  }
  function world(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      origin.position,
      AutoMovieEngineQuaternion.rotateVector(origin.rotation, point),
    );
  }
  const seats: IHumanMountedSeatsContext = {
    body: context.body,
    entry,
    slack,
    point: (id: string): IAutoMovieVector3 =>
      back(prepareHumanMountedFrameContact(support, id)(context.offset)),
    contact: (id: string): IAutoMovieAffordance =>
      support.prop.affordances!.find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      )!,
    clear: (a: IAutoMovieVector3, b: IAutoMovieVector3): number => {
      let least: number = Infinity;
      for (const shape of support.prop.shapes ?? [])
        least = Math.min(
          least,
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(placed)(world(a), world(b)),
        );
      return least;
    },
  };
  // A figure whose hands hold leans its trunk as far forward as brings them in reach, as the ride does (`HumanMountRider.lean`).
  const lean = prepareHumanMountRiderLean(context.body);
  const keys: IAutoMovieMotionHumanPosture[] = context.params.figures.map(
    (
      figure: IAutoMovieMotionHumanMounted.IFigure,
    ): IAutoMovieMotionHumanPosture => {
      const key: IAutoMovieMotionHumanPosture = humanMountedPathsUnarmed(
        humanMountedStirrupsFree(figure.seat)
          ? humanMountedStirrupsSolve(seats, figure.supports!, figure.seat)
          : figure.seat === "aside"
            ? humanMountedSeatsAside(seats, figure.supports!)
            : figure.seat === "bench"
              ? humanMountedSeatsBench(seats, figure.supports!)
              : figure.seat === "basic"
                ? humanMountedSeatsBasic(seats)
                : humanMountedPathsEntered(
                    context.body,
                    entry,
                    figure,
                    planted,
                  ),
      );
      const points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
      for (const side of ["left", "right"] as const) {
        const id: string | undefined =
          side === "left"
            ? figure.supports?.leftHand
            : figure.supports?.rightHand;
        if (id !== undefined) points[side] = seats.point(id);
      }
      // A bank seat sets its own trunk, kept in space; its hands take the reins where they are.
      return humanMountedBankBank(figure.seat)
        ? humanMountedBankKey(context.body, figure.seat, key)
        : addHumanSpineFlexion(key, lean(key, points));
    },
  );

  const hipsOf = prepareHumanMountedPathsHips(context.body);
  const middles: IAutoMovieVector3[] = keys.map(
    (key: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => hipsOf(key),
  );
  const arcs: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>[] =
    humanMountedPathsArcs(seats, entry, keys, context.params.figures, planted);
  // The ball each foot kept on its rest pivots about through each transfer.
  const pivots: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>[] =
    keys.map(
      (
        key: IAutoMovieMotionHumanPosture,
        i: number,
      ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> => {
        const out: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
        for (const side of ["left", "right"] as const) {
          const ball: IAutoMovieVector3 | undefined = humanMountedPathsRested(
            i === 0 ? entry : keys[i - 1]!,
            key,
            side,
          );
          if (ball !== undefined) out[side] = ball;
        }
        return out;
      },
    );
  return { seats, keys, middles, arcs, pivots };
}

export type { IHumanMountedKeysKeys } from "./IHumanMountedKeysKeys";
