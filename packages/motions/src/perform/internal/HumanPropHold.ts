import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place a rigid prop on its displayed grips. */
export namespace HumanPropHold {
  /** Prepare a socket's prop-local geometry when its offset becomes known. */
  export function prepareOffset<Live extends unknown[]>(
    offset: Offset<Live>,
  ): IPreparedContact<Live> {
    if (typeof offset === "function")
      return { read: (hand, ...live): IContact => contact(offset(hand, ...live)) };
    const fixed: IContact = contact(offset);
    return { fixed, read: (): IContact => fixed };
  }

  /** Bind fixed offsets and read moving offsets with the displayed hands. */
  export function prepareFit<Live extends unknown[]>(
    first: IPreparedContact<Live>,
    second: IPreparedContact<Live>,
  ): (
    handA: IAutoMovieRigidTransform,
    handB: IAutoMovieRigidTransform,
    ...live: Live
  ) => IAutoMovieRigidTransform {
    const a: IContact | undefined = first.fixed;
    const b: IContact | undefined = second.fixed;
    if (a !== undefined && b !== undefined) {
      const line: ILine = contacts(a, b);
      return (
        handA: IAutoMovieRigidTransform,
        handB: IAutoMovieRigidTransform,
        ..._live: Live
      ): IAutoMovieRigidTransform =>
        fit(line, a.rotation, b.rotation, handA, handB);
    }
    return (handA, handB, ...live): IAutoMovieRigidTransform => {
      const currentA: IContact = first.read(handA, ...live);
      const currentB: IContact = second.read(handB, ...live);
      return fit(
        contacts(currentA, currentB),
        currentA.rotation,
        currentB.rotation,
        handA,
        handB,
      );
    };
  }

  /** Read the selected attachment from the resolved pose. */
  export function prepareFrame(
    body: IAutoMovieMotionHumanBody,
    grip: IAutoMovieMotionHumanObject.IGrip,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform {
    return bindFrame(body, grip).frame;
  }

  /** Bind the slot shared by bone demand and attachment reads. */
  export function bindFrame(
    body: IAutoMovieMotionHumanBody,
    grip: IAutoMovieMotionHumanObject.IGrip,
  ): IFrame {
    if (grip.bone !== undefined) return bindWorn(grip.bone);
    const socket: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["gripLeft"] =
      body.surfaces.sockets[grip.side === "left" ? "gripLeft" : "gripRight"];
    const index: number = AutoMovieEngineBoneIndex[socket.bone];
    const point: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint({
      ...socket,
      point: { ...socket.point },
    });
    return {
      index,
      frame: (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => {
        const bone: IAutoMovieResolvedBone = bones[index]!;
        return { position: point(bone), rotation: { ...bone.worldRotation } };
      },
    };
  }

  /** Bind a worn attachment directly to its canonical bone slot. */
  export function bindWorn(bone: AutoMovieHumanoidBone): IFrame {
    const index: number = AutoMovieEngineBoneIndex[bone];
    return {
      index,
      frame: (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => {
        const { worldPosition, worldRotation } = bones[index]!;
        return {
          position: { ...worldPosition },
          rotation: { ...worldRotation },
        };
      },
    };
  }

  /** Compose the grip-local offset on the displayed world hand. */
  export function place(
    hand: IAutoMovieRigidTransform,
    offset: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineVector3.add(
        hand.position,
        AutoMovieEngineQuaternion.rotateVector(hand.rotation, offset.position),
      ),
      rotation: turn(hand.rotation, offset.rotation),
    };
  }
}

interface IFrame {
  index: number;
  frame: (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;
}

type Offset<Live extends unknown[]> =
  | IAutoMovieRigidTransform
  | ((hand: IAutoMovieRigidTransform, ...live: Live) => IAutoMovieRigidTransform);

interface IPreparedContact<Live extends unknown[]> {
  fixed?: IContact;
  read: (hand: IAutoMovieRigidTransform, ...live: Live) => IContact;
}

interface IContact {
  /** Socket origin in prop coordinates. */
  point: IAutoMovieVector3;

  /** Rotation from prop to socket axes. */
  rotation: IAutoMovieQuaternion;
}

interface ILine {
  middle: IAutoMovieVector3;
  direction: IAutoMovieVector3 | undefined;
}

/** Locate the socket by inverting the grip-to-prop offset. */
function contact(offset: IAutoMovieRigidTransform): IContact {
  return {
    point: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(offset.rotation),
      AutoMovieEngineVector3.scale(offset.position, -1),
    ),
    rotation: { ...offset.rotation },
  };
}

/** Keep the midpoint and admitted direction of the prop's grip line. */
function contacts(a: IContact, b: IContact): ILine {
  return {
    middle: midpoint(a.point, b.point),
    direction: direction(a.point, b.point),
  };
}

function fit(
  line: ILine,
  offsetA: IAutoMovieQuaternion,
  offsetB: IAutoMovieQuaternion,
  handA: IAutoMovieRigidTransform,
  handB: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const blended: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
    turn(handA.rotation, offsetA),
    turn(handB.rotation, offsetB),
  )(0.5);
  const between: IAutoMovieVector3 | undefined = direction(
    handA.position,
    handB.position,
  );
  const rotation: IAutoMovieQuaternion =
    line.direction === undefined || between === undefined
      ? blended
      : align(blended, line.direction, between);
  return {
    position: AutoMovieEngineVector3.subtract(
      midpoint(handA.position, handB.position),
      AutoMovieEngineQuaternion.rotateVector(rotation, line.middle),
    ),
    rotation,
  };
}

function turn(
  hand: IAutoMovieQuaternion,
  offset: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(hand, offset),
  );
}

function midpoint(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(a, b), 0.5);
}

/** Admit a direction using the fit's original minimum span in metres. */
function direction(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  return AutoMovieEngineVector3.length(span) < 1e-9
    ? undefined
    : AutoMovieEngineVector3.normalize(span);
}

/** Turn the blended grip direction towards the displayed sockets. */
function align(
  blended: IAutoMovieQuaternion,
  local: IAutoMovieVector3,
  between: IAutoMovieVector3,
): IAutoMovieQuaternion {
  // Bullet d3afe76132fc76b0f9b2359cbaef47a3766e7fbb:
  // src/LinearMath/btQuaternion.h, shortestArcQuatNormalize2 uses unit vectors.
  // Godot 7c97c297793ce4711679491d34693a5719a79ebe:
  // core/math/vector3.h, Vector3::angle_to uses atan2(|cross|, dot).
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    blended,
    local,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(along, between);
  const sine: number = AutoMovieEngineVector3.length(axis);
  const cosine: number = AutoMovieEngineVector3.dot(along, between);
  if (sine < PERPENDICULAR && cosine > 0) return blended;
  const swing: IAutoMovieQuaternion =
    sine < PERPENDICULAR
      ? AutoMovieEngineQuaternion.prepareAxisAngle(across(blended, along))(180)
      : AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.scale(axis, 1 / sine),
        )((Math.atan2(sine, cosine) * 180) / Math.PI);
  return turn(swing, blended);
}

/** Preserve the blended prop's projected up for an opposed grip line. */
function across(
  blended: IAutoMovieQuaternion,
  along: IAutoMovieVector3,
): IAutoMovieVector3 {
  function off(local: IAutoMovieVector3): IAutoMovieVector3 {
    const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      blended,
      local,
    );
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(along, AutoMovieEngineVector3.dot(v, along)),
    );
  }
  const up: IAutoMovieVector3 = off({ x: 0, y: 1, z: 0 });
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.length(up) < PERPENDICULAR
      ? off({ x: 1, y: 0, z: 0 })
      : up,
  );
}

/** Cutoff for the perpendicular component of a unit direction. */
const PERPENDICULAR: number = 1e-9;
