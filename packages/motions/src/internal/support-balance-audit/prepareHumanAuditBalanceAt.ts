import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanSupportPatchPoint } from "../../posture/internal/prepareHumanSupportPatchPoint";
import { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";
import { prepareHumanAuditBalanceContacts } from "./prepareHumanAuditBalanceContacts";
import type { IHumanAuditBalanceContact } from "./IHumanAuditBalanceContact";

/** Read the three-point Hof margin from the bones and the prepared contact base. */
export function prepareHumanAuditBalanceAt(
  bonesAt: (t: number) => Bones,
  motion: IAutoMovieMotionHumanAuditMotion,
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (bones: Bones, t: number, before: number, after: number) => number {
  // The base of support: the planted feet's outlines and the contact point
  // of every other part bearing on the ground, whether its window is a
  // `bear` (a knee, a shin) or a `plant` (a palm laid on the floor), or
  // both feet when no window says otherwise. The instants `prepareStanding`
  // reads admit both kinds, so the base takes both.
  const grounded: readonly IHumanAuditBalanceContact[] = prepareHumanAuditBalanceContacts(
    motion,
    windows,
  ).filter((c: IHumanAuditBalanceContact): boolean => c.ground);
  const borne: readonly IHumanAuditBalanceContact[] = grounded.filter(
    (c: IHumanAuditBalanceContact): boolean => c.bear || (c.plant && c.foot === undefined),
  );
  const left: readonly IHumanAuditBalanceContact[] = grounded.filter(
    (c: IHumanAuditBalanceContact): boolean => c.plant && c.foot === "left",
  );
  const right: readonly IHumanAuditBalanceContact[] = grounded.filter(
    (c: IHumanAuditBalanceContact): boolean => c.plant && c.foot === "right",
  );
  const bearing: readonly IBorne[] = borne.map(
    (c: IHumanAuditBalanceContact): IBorne => ({
      contact: c,
      patch: prepareHumanSupportPatchPoint(body, c.contact),
    }),
  );
  const foot: ReturnType<typeof prepareReadHumanFoot> =
    prepareReadHumanFoot(body);
  const extrapolate: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
      body.measure.hipHeight,
    ),
  );
  const centre: (bones: Bones) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  return (
    bones: Bones,
    t: number,
    before: number,
    after: number,
  ): number => {
    const open: IBorne[] = bearing.filter((b: IBorne): boolean =>
      b.contact.holds(t),
    );
    const feet: AutoMovieHumanSide[] = [];
    if (
      open.length === 0 ||
      left.some((c: IHumanAuditBalanceContact): boolean => c.holds(t))
    )
      feet.push("left");
    if (
      open.length === 0 ||
      right.some((c: IHumanAuditBalanceContact): boolean => c.holds(t))
    )
      feet.push("right");
    const support: IAutoMovieVector3[] = [
      ...foot(bones).base(feet),
      ...open.map((b: IBorne): IAutoMovieVector3 => b.patch(bones)),
    ];
    const a: IAutoMovieVector3 = centre(
      before === t ? bones : bonesAt(before),
    );
    const b: IAutoMovieVector3 =
      after === before ? a : centre(after === t ? bones : bonesAt(after));
    const span: number = after - before;
    const velocity: IAutoMovieVector3 =
      span > 0
        ? {
            x: (b.x - a.x) / span,
            y: (b.y - a.y) / span,
            z: (b.z - a.z) / span,
          }
        : { x: 0, y: 0, z: 0 };
    return AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
      support,
    )(
      extrapolate(
        t === before ? a : t === after ? b : centre(bones),
        velocity,
      ),
    );
  };
}

interface IBorne {
  contact: IHumanAuditBalanceContact;
  patch: (bones: Bones) => IAutoMovieVector3;
}

type Bones = IAutoMovieResolvedBones;
