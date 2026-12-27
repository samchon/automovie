import { AutoMovieHumanGarmentWearer } from "@automovie/human";
import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieResolvedRig, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";

import { assure } from "../staging/assure";

/**
 * Metres round the solids of a link, half way to the joint of the next one, as a tape lies
 * across it.
 */
export function girthOfLink({ rig }: Pick<IAutoMovieResolvedRig, "rig">, [link, next]: readonly [link: string, next: string]): number {
  const solids: readonly IAutoMovieRigSolid[] | undefined = rig.links.find(({ id }) => id === link)?.solids;
  const joint = rig.joints?.find(({ parent, child }) => parent === link && child === next);
  assure(solids !== undefined && joint !== undefined, `no joint leads from ${link} to ${next}`);
  // A tape lies level, so the link hangs straight down.
  const rotation: IAutoMovieQuaternion = hanging(joint.frame.position);
  const shell = AutoMovieHumanGarmentWearer.profile({
    segments: [{ bone: link, neutral: { position: { x: 0, y: 0, z: 0 }, rotation }, shapes: solids.filter(isShape) }],
  });
  assure(shell.success, () => JSON.stringify(shell));
  const taped = AutoMovieHumanGarmentWearer.section(
    { positions: shell.value.positions, indices: shell.value.indices, joints: {} },
    AutoMovieGeometryQuaternion.rotateVector(rotation, AutoMovieGeometryVector3.scale(joint.frame.position, 0.5)),
  );
  assure(taped.success, () => JSON.stringify(taped));
  const { frontLeft, frontRight, backLeft, backRight } = taped.value;
  return frontLeft + frontRight + backLeft + backRight;
}

function isShape(solid: IAutoMovieRigSolid): solid is IAutoMoviePhysicalShape {
  return solid.kind === "capsule" || solid.kind === "hull" || solid.kind === "box" || solid.kind === "sphere";
}

/** The least turn that brings a direction, which does not point straight up, to straight down. */
function hanging({ x, y, z }: IAutoMovieVector3): IAutoMovieQuaternion {
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return AutoMovieGeometryQuaternion.normalize({ x: z / length, y: 0, z: -x / length, w: 1 - y / length });
}
