import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixture } from "../../../../../../test/src/support/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanBody } from "../../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";
import { prepareHumanTrunkPosePelvisPitch } from "../../trunk-posture/prepareHumanTrunkPosePelvisPitch";
import { BACKS } from "../../vehicle-transfers/sit-place/BACKS";
import { HUMAN_MOUNT_HOP } from "./HUMAN_MOUNT_HOP";
import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import type { IPrepareMountHangResult } from "./IPrepareMountHangResult";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { MountContext } from "./MountContext";
import { prepareHumanMountOnFrame } from "./prepareHumanMountOnFrame";
import { prepareMountHang } from "./prepareMountHang";
import { prepareMountMaterialSeatContext } from "./prepareMountMaterialSeatContext";

/**
 * The `f1` woman's anthropometric parameters from the `ride-out` gallery scene,
 * keeping only the body, head and extremity measures that shape the skeleton
 * and contact profile.
 */
const RIDE_OUT_F1_PARAMS: IAutoMovieHumanParameters = {
  body: {
    anatomy: {
      sex: "female",
      stature: 1696.9285583496094,
      chestCircumference: 856.8148732398769,
      bustPointWidth: 180.9891700744629,
      underbustCircumference: 760.4788465027519,
      backNeckToWaist: 373.85214289738786,
      acrossBackShoulderWidth: 395.6,
      sideNeckToBustPoint: 243.9493751525879,
      waistCircumference: 673.6269910921733,
      hipCircumference: 991.406328716076,
      highHipCircumference: 858.1593473761362,
      neckBaseCircumference: 356.1871228195646,
      suprasternaleHeight: 1416,
      neckCircumference: 324.92422528540664,
      upperArmLength: 312.249369415214,
      forearmLength: 210.292319416176,
      upperArmCircumference: 267.77898541765603,
      axillaryArmCircumference: 282.35967263695653,
      elbowCircumference: 227.05861308167655,
      wristCircumference: 148.656022073454,
      forearmBreadth: 82.49655577098375,
      forearmDepth: 67.47136095884878,
      wristSkinBreadth: 52.589788502267254,
      wristDepth: 43.17488227352635,
      forearmCircumference: 237.07992301196214,
      inseam: 744.5504760742188,
      kneeCircumference: 334.6398096761222,
      calfCircumference: 348.43357968836165,
      calfHeight: 343.0287456512451,
      ankleCircumference: 205.1,
      handCircumference: 187.89581494732815,
    },
  },
  head: {
    length: 190.90301035915462,
    cephalicIndex: 82.56526253266203,
    circumference: 553.55791014967,
    height: 229.6316285068193,
    faceHeight: 118.75359911912236,
    faceWidth: 126.630033866968,
    mandibularWidth: 113.70094763251657,
    minimumFrontalWidth: 100,
    mouthOpening: 48,
    mandibularLaterotrusion: 9,
    bitragionMentonArc: 312.50194475653177,
    bitragionSubnasaleArc: 296.78318468968035,
    submentalInclination: 8.970976298492682,
    subnasaleAheadOfGlabella: -5.335249310694479,
    glabellaAheadOfNasion: 4.816016521929299,
    glabellaAboveNasion: 25.601345592422163,
    pogonionAheadOfGlabella: -19.45949263859346,
    pogonionAboveMenton: 20.10835550877054,
    tragionNasionDepth: 124.70180080931877,
    tragionSubnasaleDepth: 131.36635454994232,
    tragionGnathionDepth: 143.8177512567862,
    upperLipProtrusion: 3.6512574378629834,
    lowerLipProtrusion: 4.47169057842411,
    bitragionBreadth: 144.4564155925047,
    nasalBridgeLength: 42.70782516279823,
    tragionTopOfHead: 128.61494112622827,
    upperFacialHeight: 75.52771526340307,
    upperLipHeight: 17.15872676086289,
    bitragionCoronalArc: 358.7181942079085,
    cervicalArrowApexBehindTragion: 60.6,
    cervicalArrowApexBelowTragion: 61.19,
    face: {
      eyePair: {
        left: {
          palpebralFissureLength: 32.62735103563099,
          palpebralFissureHeight: 10.710708242470588,
        },
        right: {
          palpebralFissureLength: 32.68809425581976,
          palpebralFissureHeight: 10.748003634718192,
        },
      },
      intercanthalWidth: 30.94865618955156,
      nose: {
        width: 37.19407756699884,
        height: 59.28077964136021,
        protrusion: 24.760533828875374,
      },
      mouth: {
        width: 44.5,
        upperVermilionHeight: 10.243130447829577,
        lowerVermilionHeight: 10.718911650273649,
      },
    },
    earPair: {
      left: {
        length: 62.8,
        breadth: 26.2,
        protrusion: 20.6,
      },
      right: {
        length: 63.5,
        breadth: 26.3,
        protrusion: 21.7,
      },
    },
  },
  extremities: {
    hands: {
      left: {
        palmLength: 108.67944999830151,
        handLength: 179.5,
        handBreadth: 80.04420310604661,
        thumbLength: 52.5,
      },
      right: {
        palmLength: 108.67944999805718,
        handLength: 179.5,
        handBreadth: 80.04471448169159,
        thumbLength: 52.5,
      },
    },
    feet: {
      left: {
        footLength: 244.44062881845412,
        footBreadth: 90.59831700354202,
        ankleHeight: 60.35,
      },
      right: {
        footLength: 244.44061858645776,
        footBreadth: 90.59832538837064,
        ankleHeight: 60.35,
      },
    },
  },
};

function hangOnStockHorse(
  body: IAutoMovieMotionHumanBody,
): IPrepareMountHangResult {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({});
  const placement: IAutoMovieMotionHumanObject.IPlacement = {
    at: { x: 0, y: 0, z: 0 },
    yaw: 90,
  };
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "horse",
    horse,
    placement,
  );
  const seat: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.prepareSeat(horse, undefined, "horse")(
      placement,
    );
  const propReader: IAutoMovieMotionHumanPropReader = {
    prop,
    frame: (): IAutoMovieRigidTransform => prop.frame,
    snapshot: (): IAutoMovieMotionHumanPropReader.ISnapshot => ({
      frame: prop.frame,
      posed: {
        affordances: prop.affordances ?? [],
        shapes: prop.shapes ?? [],
      },
    }),
    state: (): Readonly<Record<string, number>> => ({}),
  };
  const context: MountContext = {
    body,
    offset: 0,
    prop: (): IAutoMovieMotionHumanPropReader => propReader,
  };
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: -0.6 },
    90,
  );
  const start: IAutoMovieVector3 = seatedPrepareSocket(body)(standing);
  const pelvisPitch: ReturnType<typeof prepareHumanTrunkPosePelvisPitch> =
    prepareHumanTrunkPosePelvisPitch();
  const final: typeof BACKS.upright = BACKS.upright;
  function finalFrame(): IHumanMountOnFrameFrame {
    return {
      root: standing.root,
      yaw: 90,
      pitch: pelvisPitch(final.pitch) + (seat.pitch ?? 0),
      roll: seat.roll ?? 0,
      joints:
        final.joints.hips === undefined ? {} : { hips: final.joints.hips },
    };
  }
  const material: IPrepareMountMaterialSeatContext | undefined =
    prepareMountMaterialSeatContext(context, seat, finalFrame);
  assert.ok(material !== undefined, "material seat context binds stock horse");
  const nominal: (t: number) => IHumanMountOnFrameFrame =
    prepareHumanMountOnFrame({
      body,
      seat,
      start,
      goal: material.goal,
      climb: 2,
      hop: HUMAN_MOUNT_HOP * body.measure.thigh,
      yaw: 90,
      turn: 0,
      final,
    });
  const end: IHumanMountOnFrameFrame = nominal(2);
  return prepareMountHang(
    body,
    material,
    { ...end, limbs: {} },
    (
      state: Readonly<Record<string, number>>,
    ): IPrepareMountMaterialSeatContext | undefined =>
      prepareMountMaterialSeatContext(context, seat, finalFrame, state),
  );
}

describe("prepareMountHang", (): void => {
  test("admits the stock standing horse mount for f1 (ride-out) with straddled leather sizing", (): void => {
    const canonical: IAutoMovieHumanCanonicalBody.IBody =
      AutoMovieHumanCanonicalBody.prepare(RIDE_OUT_F1_PARAMS, {
        mass: 63,
        id: "f1",
      });
    const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      canonical.skeleton,
      canonical.profile,
    );
    const result: IPrepareMountHangResult = hangOnStockHorse(body);
    assert.ok(result.success, result.success ? "admitted" : result.reason);
    assert.equal(result.value.leathers.left.length, 1);
    assert.equal(result.value.leathers.right.length, 1);
    const leftLeather: number =
      result.value.state[result.value.leathers.left[0]!]!;
    const rightLeather: number =
      result.value.state[result.value.leathers.right[0]!]!;
    assert.ok(
      Math.abs(leftLeather - rightLeather) <= 1e-6,
      `symmetric leathers: ${leftLeather} vs ${rightLeather}`,
    );
    assert.ok(
      leftLeather <= 0.01,
      `straddled f1 leather does not over-lengthen below default drop: ${leftLeather}`,
    );
    assert.equal(result.value.key.feet.left.planted, true);
    assert.equal(result.value.key.feet.right.planted, true);
  });

  test("admits the stock standing horse mount for canonical m-average and f-small riders", async (): Promise<void> => {
    for (const name of humanFixture.NAMES) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      const result: IPrepareMountHangResult = hangOnStockHorse(body);
      assert.ok(
        result.success,
        `${name}: ${result.success ? "admitted" : result.reason}`,
      );
      assert.equal(result.value.key.feet.left.planted, true, `${name} left`);
      assert.equal(result.value.key.feet.right.planted, true, `${name} right`);
    }
  });
});
