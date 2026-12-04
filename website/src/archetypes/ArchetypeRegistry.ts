import * as archetypes from "@automovie/archetypes";
import type { IAutoMovieTransform } from "@automovie/interface";

import { playgroundLeggedMove } from "../playground/package/playgroundLeggedMove";
import { playgroundVehicleDrive } from "../playground/package/playgroundVehicleDrive";
import { ARCHETYPE_FAMILY_EXPORTS } from "./ArchetypeFamilyExports.generated";

/** Stable authored IDs whose package owners are namespaces with `.create`. */
const STABLE_PRODUCER_IDS: Readonly<Record<string, string>> = {
  AutoMovieArchetypeCargoPod: "createCargoPod",
  AutoMovieArchetypeScenicContainer: "createScenicContainer",
  AutoMovieArchetypeDesktopKeyboard: "createDesktopKeyboard",
  AutoMovieArchetypeLaptop: "createLaptop",
  AutoMovieArchetypeRadio: "createRadio",
  AutoMovieArchetypeBookcase: "createBookcase",
  AutoMovieArchetypeSeat: "createSeat",
  AutoMovieArchetypeRing: "createRing",
  AutoMovieArchetypeCar: "createCar",
  AutoMovieArchetypeTransitBus: "createTransitBus",
  AutoMovieArchetypeBicycle: "createBicycle",
  AutoMovieArchetypeMotorcycle: "createMotorcycle",
  AutoMovieArchetypeBoat: "createBoat",
  AutoMovieArchetypeCamera: "createCamera",
  AutoMovieArchetypeDinghy: "createDinghy",
  AutoMovieArchetypeKayak: "createKayak",
  AutoMovieArchetypePhone: "createPhone",
  AutoMovieArchetypeRemote: "createRemote",
  AutoMovieArchetypeTablet: "createTablet",

  AutoMovieArchetypeCarriage: "createCarriage",
  AutoMovieArchetypeChariot: "createChariot",
  AutoMovieArchetypeHorseCart: "createHorseCart",
  AutoMovieArchetypeLimber: "createLimber",
  AutoMovieArchetypeRickshaw: "createRickshaw",
  AutoMovieArchetypeShoppingTrolley: "createShoppingTrolley",
  AutoMovieArchetypeWagon: "createWagon",
  AutoMovieArchetypeWheelbarrow: "createWheelbarrow",

  AutoMovieArchetypeDiscus: "createDiscus",
  AutoMovieArchetypeHammerThrow: "createHammerThrow",
  AutoMovieArchetypeJavelin: "createJavelin",
  AutoMovieArchetypeOvalBall: "createOvalBall",
  AutoMovieArchetypePuck: "createPuck",
  AutoMovieArchetypeShot: "createShot",
  AutoMovieArchetypeShuttlecock: "createShuttlecock",
  AutoMovieArchetypeSphericalBall: "createSphericalBall",

  AutoMovieArchetypeBeerTap: "createBeerTap",
  AutoMovieArchetypeKerb: "createKerb",
  AutoMovieArchetypeValve: "createValve",
  AutoMovieArchetypeAtm: "createAtm",
  AutoMovieArchetypeBollard: "createBollard",
  AutoMovieArchetypeCrosstie: "createCrosstie",
  AutoMovieArchetypeCrowdBarrier: "createCrowdBarrier",
  AutoMovieArchetypeFireHydrant: "createFireHydrant",
  AutoMovieArchetypeJerseyBarrier: "createJerseyBarrier",
  AutoMovieArchetypeLampPost: "createLampPost",
  AutoMovieArchetypePayStation: "createPayStation",
  AutoMovieArchetypeRopeStanchions: "createRopeStanchions",
  AutoMovieArchetypeSandbag: "createSandbag",
  AutoMovieArchetypeSignPost: "createSignPost",
  AutoMovieArchetypeTrafficCone: "createTrafficCone",
  AutoMovieArchetypeVendingMachine: "createVendingMachine",

  AutoMovieArchetypeBunkBed: "createBunkBed",
  AutoMovieArchetypeCrib: "createCrib",
  AutoMovieArchetypeDrawerUnit: "createDrawerUnit",
  AutoMovieArchetypeGurney: "createGurney",
  AutoMovieArchetypeHingedCabinet: "createHingedCabinet",
  AutoMovieArchetypeHospitalBed: "createHospitalBed",
  AutoMovieArchetypeMattress: "createMattress",
  AutoMovieArchetypePlatformBed: "createPlatformBed",
  AutoMovieArchetypeGolfClub: "createGolfClub",
  AutoMovieArchetypePoloMallet: "createPoloMallet",

  AutoMovieArchetypeMicrowave: "createMicrowave",
  AutoMovieArchetypeRange: "createRange",
  AutoMovieArchetypeRefrigerator: "createRefrigerator",
  AutoMovieArchetypeWashingMachine: "createWashingMachine",
  AutoMovieArchetypeBathtub: "createBathtub",
  AutoMovieArchetypeShower: "createShower",
  AutoMovieArchetypeToilet: "createToilet",
  AutoMovieArchetypeWashbasin: "createWashbasin",
  AutoMovieArchetypeBanknote: "createBanknote",
  AutoMovieArchetypeChessBoard: "createChessBoard",
  AutoMovieArchetypeChessPiece: "createChessPiece",
  AutoMovieArchetypeDie: "createDie",
  AutoMovieArchetypeGamingChip: "createGamingChip",
  AutoMovieArchetypePlayingCard: "createPlayingCard",
  AutoMovieArchetypeChopsticks: "createChopsticks",
  AutoMovieArchetypeCraftTool: "createCraftTool",
  AutoMovieArchetypeEasel: "createEasel",
  AutoMovieArchetypeFireExtinguisher: "createFireExtinguisher",
  AutoMovieArchetypeHoseLine: "createHoseLine",
  AutoMovieArchetypeFoodPortion: "createFoodPortion",
  AutoMovieArchetypeFoldingKnife: "createFoldingKnife",
  AutoMovieArchetypePalette: "createPalette",
  AutoMovieArchetypePotteryWheel: "createPotteryWheel",
  AutoMovieArchetypeScissors: "createScissors",
  AutoMovieArchetypeTorch: "createTorch",
  AutoMovieArchetypeStageJacket: "createStageJacket",
  AutoMovieArchetypeStageFootwear: "createStageFootwear",
  AutoMovieArchetypeBook: "createBook",
  AutoMovieArchetypeBroom: "createBroom",
  AutoMovieArchetypeCigarette: "createCigarette",
  AutoMovieArchetypeComb: "createComb",
  AutoMovieArchetypeForestAxe: "createForestAxe",
  AutoMovieArchetypeFork: "createFork",
  AutoMovieArchetypeHammer: "createHammer",
  AutoMovieArchetypeHandSaw: "createHandSaw",
  AutoMovieArchetypeCyclingHelmet: "createCyclingHelmet",
  AutoMovieArchetypeHat: "createHat",
  AutoMovieArchetypeLadle: "createLadle",
  AutoMovieArchetypeLipstick: "createLipstick",
  AutoMovieArchetypeMop: "createMop",
  AutoMovieArchetypePen: "createPen",
  AutoMovieArchetypeScrewdriver: "createScrewdriver",
  AutoMovieArchetypeShovel: "createShovel",
  AutoMovieArchetypeSpectacles: "createSpectacles",
  AutoMovieArchetypeSpoon: "createSpoon",
  AutoMovieArchetypeStageAtlatl: "createStageAtlatl",
  AutoMovieArchetypeStagePrimingWire: "createStagePrimingWire",
  AutoMovieArchetypeStageSling: "createStageSling",
  AutoMovieArchetypeStageSpongeRammer: "createStageSpongeRammer",
  AutoMovieArchetypeStageTrailHandspike: "createStageTrailHandspike",
  AutoMovieArchetypeStageWorm: "createStageWorm",
  AutoMovieArchetypeTissue: "createTissue",
  AutoMovieArchetypeToothbrush: "createToothbrush",
  AutoMovieArchetypeWatch: "createWatch",
  AutoMovieArchetypeAshtray: "createAshtray",
  AutoMovieArchetypeCane: "createCane",
  AutoMovieArchetypeCarryBasket: "createCarryBasket",
  AutoMovieArchetypeCookingPot: "createCookingPot",
  AutoMovieArchetypeFireTorch: "createFireTorch",
  AutoMovieArchetypeInfusionStand: "createInfusionStand",
  AutoMovieArchetypeLantern: "createLantern",
  AutoMovieArchetypeMoldedCrate: "createMoldedCrate",
  AutoMovieArchetypePendantLamp: "createPendantLamp",
  AutoMovieArchetypePlankCoffer: "createPlankCoffer",
  AutoMovieArchetypeScenicBasket: "createScenicBasket",
  AutoMovieArchetypeServingTray: "createServingTray",
  AutoMovieArchetypeStandingLamp: "createStandingLamp",
  AutoMovieArchetypeWalker: "createWalker",
  AutoMovieArchetypeStageFencingProp: "createStageFencingProp",
  AutoMovieArchetypeStageHammerProp: "createStageHammerProp",
  AutoMovieArchetypeStageLinkedProp: "createStageLinkedProp",
  AutoMovieArchetypeStageMaceProp: "createStageMaceProp",
  AutoMovieArchetypeStagePoleBladeProp: "createStagePoleBladeProp",
  AutoMovieArchetypeStagePracticeSwordProp: "createStagePracticeSwordProp",
  AutoMovieArchetypeStageShaftProp: "createStageShaftProp",
  AutoMovieArchetypeStageTwoHandedSwordProp: "createStageTwoHandedSwordProp",
  AutoMovieArchetypeShowcase: "createShowcase",
  AutoMovieArchetypeScenicShip: "createScenicShip",
  AutoMovieArchetypeCanoe: "createCanoe",
  AutoMovieArchetypePullingBoat: "createPullingBoat",
  AutoMovieArchetypeRowboat: "createRowboat",
  AutoMovieArchetypeCamel: "createCamel",
  AutoMovieArchetypeCat: "createCat",
  AutoMovieArchetypeDeer: "createDeer",
  AutoMovieArchetypeDog: "createDog",
  AutoMovieArchetypeHalter: "createHalter",
  AutoMovieArchetypeHobble: "createHobble",
  AutoMovieArchetypeLungeWhip: "createLungeWhip",
  AutoMovieArchetypeMule: "createMule",
  AutoMovieArchetypePony: "createPony",
  AutoMovieArchetypeWeaponLoop: "createWeaponLoop",
  AutoMovieArchetypeWeaponRack: "createWeaponRack",
  AutoMovieArchetypePracticeBaton: "createPracticeBaton",
  AutoMovieArchetypeCostumeCuirass: "createCostumeCuirass",
  AutoMovieArchetypeCostumeGauntlet: "createCostumeGauntlet",
  AutoMovieArchetypeCostumeGreave: "createCostumeGreave",
  AutoMovieArchetypeCostumeHelmet: "createCostumeHelmet",
  AutoMovieArchetypeCostumeMail: "createCostumeMail",
  AutoMovieArchetypeCostumeVambrace: "createCostumeVambrace",
  AutoMovieArchetypeStageBallProp: "createStageBallProp",
  AutoMovieArchetypeStageBayonet: "createStageBayonet",
  AutoMovieArchetypeStageBladeCarrier: "createStageBladeCarrier",
  AutoMovieArchetypeStageCartridgeProp: "createStageCartridgeProp",
  AutoMovieArchetypeStageCasing: "createStageCasing",
  AutoMovieArchetypeStageGrenadeProp: "createStageGrenadeProp",
  AutoMovieArchetypeStageHandBowProp: "createStageHandBowProp",
  AutoMovieArchetypeStageHolster: "createStageHolster",
  AutoMovieArchetypeStageMatchlock: "createStageMatchlock",
  AutoMovieArchetypeStagePercussionRifle: "createStagePercussionRifle",
  AutoMovieArchetypeStagePouch: "createStagePouch",
  AutoMovieArchetypeStageQuiver: "createStageQuiver",
  AutoMovieArchetypeStageRoundProp: "createStageRoundProp",
  AutoMovieArchetypeStageShaftToken: "createStageShaftToken",
  AutoMovieArchetypeStageStockBowProp: "createStageStockBowProp",
  AutoMovieArchetypeStageStoneProp: "createStageStoneProp",
  AutoMovieArchetypeDumbbell: "createDumbbell",
  AutoMovieArchetypeExerciseMat: "createExerciseMat",
  AutoMovieArchetypeClimbingRope: "createClimbingRope",
  AutoMovieArchetypeTightrope: "createTightrope",
  AutoMovieArchetypeBalancePole: "createBalancePole",
  AutoMovieArchetypeStilt: "createStilt",
  AutoMovieArchetypeRack: "createRack",
  AutoMovieArchetypeGlove: "createGlove",
  AutoMovieArchetypeIceSkate: "createIceSkate",
  AutoMovieArchetypePoolWater: "createPoolWater",
  AutoMovieArchetypePuttingGreen: "createPuttingGreen",
  AutoMovieArchetypeSnowboard: "createSnowboard",
  AutoMovieArchetypeRunnerSled: "createRunnerSled",
  AutoMovieArchetypeSurfboard: "createSurfboard",
  AutoMovieArchetypeBasketballHoop: "createBasketballHoop",
  AutoMovieArchetypeFieldGoal: "createFieldGoal",
  AutoMovieArchetypeLacrosseCrosse: "createLacrosseCrosse",
  AutoMovieArchetypeLariat: "createLariat",
  AutoMovieArchetypeTennisNet: "createTennisNet",
  AutoMovieArchetypeBowlingPin: "createBowlingPin",
  AutoMovieArchetypeVolleyballNet: "createVolleyballNet",
  AutoMovieArchetypeBugle: "createBugle",
  AutoMovieArchetypeGuitar: "createGuitar",
  AutoMovieArchetypeSideDrum: "createSideDrum",
  AutoMovieArchetypeUprightPiano: "createUprightPiano",
  AutoMovieArchetypeViolin: "createViolin",
  AutoMovieArchetypeCue: "createCue",
  AutoMovieArchetypeBaseballBat: "createBaseballBat",
  AutoMovieArchetypeCueTable: "createCueTable",
  AutoMovieArchetypeRacket: "createRacket",
  AutoMovieArchetypeCricketBat: "createCricketBat",
  AutoMovieArchetypeFieldHockeyStick: "createFieldHockeyStick",
  AutoMovieArchetypeIceHockeyStick: "createIceHockeyStick",
  AutoMovieArchetypeBowl: "createBowl",
  AutoMovieArchetypeCandle: "createCandle",
  AutoMovieArchetypeVase: "createVase",
  AutoMovieArchetypeFireRing: "createFireRing",
  AutoMovieArchetypeBar: "createBar",
  AutoMovieArchetypeBellFrame: "createBellFrame",
  AutoMovieArchetypeBoard: "createBoard",
  AutoMovieArchetypeControl: "createControl",
  AutoMovieArchetypeEscalator: "createEscalator",
  AutoMovieArchetypeMovingWalkway: "createMovingWalkway",
  AutoMovieArchetypeClimbingHold: "createClimbingHold",
  AutoMovieArchetypeLoadingTower: "createLoadingTower",
  AutoMovieArchetypeObstacle: "createObstacle",
  AutoMovieArchetypeStreetFixture: "createStreetFixture",
  AutoMovieArchetypeDoor: "createDoor",
  AutoMovieArchetypeElevator: "createElevator",

  AutoMovieArchetypeStageFittedCarrier: "createStageFittedCarrier",

  AutoMovieArchetypeDevice: "createDevice",
  AutoMovieArchetypeKeyboard: "createKeyboard",
  AutoMovieArchetypeSmoking: "createSmoking",
  AutoMovieArchetypeStationery: "createStationery",
  AutoMovieArchetypeWearable: "createWearable",

  AutoMovieArchetypeDonkey: "createDonkey",
  AutoMovieArchetypeFoal: "createFoal",
  AutoMovieArchetypeGroomingBrush: "createGroomingBrush",
  AutoMovieArchetypeBin: "createBin",
  AutoMovieArchetypeCellFront: "createCellFront",
  AutoMovieArchetypeGate: "createGate",
  AutoMovieArchetypeHandhold: "createHandhold",
  AutoMovieArchetypeHatch: "createHatch",
  AutoMovieArchetypeLadder: "createLadder",
  AutoMovieArchetypeMirror: "createMirror",
  AutoMovieArchetypeRamp: "createRamp",
  AutoMovieArchetypeRoundabout: "createRoundabout",
  AutoMovieArchetypeSaloonDoor: "createSaloonDoor",
  AutoMovieArchetypeStairs: "createStairs",
  AutoMovieArchetypeSwitch: "createSwitch",
  AutoMovieArchetypeTap: "createTap",
  AutoMovieArchetypeWall: "createWall",
  AutoMovieArchetypeWindow: "createWindow",
  AutoMovieArchetypeBarrel: "createBarrel",
  AutoMovieArchetypeConsole: "createConsole",
  AutoMovieArchetypeHighChair: "createHighChair",
  AutoMovieArchetypeLectern: "createLectern",
  AutoMovieArchetypeLoad: "createLoad",
  AutoMovieArchetypeSafe: "createSafe",
  AutoMovieArchetypeBalanceBeam: "createBalanceBeam",
  AutoMovieArchetypeBarbell: "createBarbell",
  AutoMovieArchetypeBench: "createBench",
  AutoMovieArchetypeBoxingGlove: "createBoxingGlove",
  AutoMovieArchetypeExerciseBike: "createExerciseBike",
  AutoMovieArchetypeHeavyBag: "createHeavyBag",
  AutoMovieArchetypeKettlebell: "createKettlebell",
  AutoMovieArchetypeParallelBars: "createParallelBars",
  AutoMovieArchetypePlyoBox: "createPlyoBox",
  AutoMovieArchetypePullUpBar: "createPullUpBar",
  AutoMovieArchetypeRhythmicBall: "createRhythmicBall",
  AutoMovieArchetypeRowingMachine: "createRowingMachine",
  AutoMovieArchetypeSled: "createSled",
  AutoMovieArchetypeSpringboard: "createSpringboard",
  AutoMovieArchetypeStillRings: "createStillRings",
  AutoMovieArchetypeTrampoline: "createTrampoline",
  AutoMovieArchetypeUnevenBars: "createUnevenBars",
  AutoMovieArchetypeWoodenDummy: "createWoodenDummy",
  AutoMovieArchetypeMicrophone: "createMicrophone",
  AutoMovieArchetypeRock: "createRock",
  AutoMovieArchetypeTent: "createTent",
  AutoMovieArchetypeTree: "createTree",
  AutoMovieArchetypeAxillaryCrutch: "createAxillaryCrutch",
  AutoMovieArchetypeBox: "createBox",
  AutoMovieArchetypeChoppingBlock: "createChoppingBlock",
  AutoMovieArchetypeCleaning: "createCleaning",
  AutoMovieArchetypeCrutch: "createCrutch",
  AutoMovieArchetypeDiveMask: "createDiveMask",
  AutoMovieArchetypeFeedingBottle: "createFeedingBottle",
  AutoMovieArchetypeFingerRing: "createFingerRing",
  AutoMovieArchetypeFood: "createFood",
  AutoMovieArchetypeInfant: "createInfant",
  AutoMovieArchetypeLongCane: "createLongCane",
  AutoMovieArchetypeLure: "createLure",
  AutoMovieArchetypeMedal: "createMedal",
  AutoMovieArchetypeNecklace: "createNecklace",
  AutoMovieArchetypeRake: "createRake",
  AutoMovieArchetypeScenicParadeBanner: "createScenicParadeBanner",
  AutoMovieArchetypeScenicStandard: "createScenicStandard",
  AutoMovieArchetypeScubaSet: "createScubaSet",
  AutoMovieArchetypeSledgehammer: "createSledgehammer",
  AutoMovieArchetypeSnorkel: "createSnorkel",
  AutoMovieArchetypeSpinningRod: "createSpinningRod",
  AutoMovieArchetypeSwimFin: "createSwimFin",
  AutoMovieArchetypeTableware: "createTableware",
  AutoMovieArchetypeUmbrella: "createUmbrella",
  AutoMovieArchetypeHighJump: "createHighJump",
  AutoMovieArchetypeHurdle: "createHurdle",
  AutoMovieArchetypeJumpPit: "createJumpPit",
  AutoMovieArchetypeKendoArmour: "createKendoArmour",
  AutoMovieArchetypeLandingMat: "createLandingMat",
  AutoMovieArchetypePoolEdge: "createPoolEdge",
  AutoMovieArchetypeRaceRail: "createRaceRail",
  AutoMovieArchetypeRelayBaton: "createRelayBaton",
  AutoMovieArchetypeSkateboard: "createSkateboard",
  AutoMovieArchetypeSki: "createSki",
  AutoMovieArchetypeStartingBlock: "createStartingBlock",
  AutoMovieArchetypeStartingGate: "createStartingGate",
  AutoMovieArchetypeThrowingCircle: "createThrowingCircle",
  AutoMovieArchetypeTransitionRack: "createTransitionRack",
  AutoMovieArchetypeVaultingTable: "createVaultingTable",
  AutoMovieArchetypeWaterPoloBall: "createWaterPoloBall",
  AutoMovieArchetypeWaterPoloGoal: "createWaterPoloGoal",
  AutoMovieArchetypeCanoePaddle: "createCanoePaddle",
  AutoMovieArchetypeDeck: "createDeck",
  AutoMovieArchetypeDoubleScull: "createDoubleScull",
  AutoMovieArchetypeKayakPaddle: "createKayakPaddle",
  AutoMovieArchetypePram: "createPram",
  AutoMovieArchetypeRailCarriage: "createRailCarriage",
  AutoMovieArchetypeSpacecraft: "createSpacecraft",
  AutoMovieArchetypeMagazine: "createMagazine",
  AutoMovieArchetypePolearm: "createPolearm",
  AutoMovieArchetypeShield: "createShield",

  AutoMovieArchetypeProjectile: "createProjectile",
  AutoMovieArchetypeCart: "createCart",
  AutoMovieArchetypeJumpRope: "createJumpRope",
  AutoMovieArchetypeStick: "createStick",
  AutoMovieArchetypeGoal: "createGoal",
  AutoMovieArchetypeBall: "createBall",
  AutoMovieArchetypeTool: "createTool",
  AutoMovieArchetypeLongTool: "createLongTool",
  AutoMovieArchetypeStageWeaponProp: "createStageWeaponProp",
  AutoMovieArchetypeStageBladeProp: "createStageBladeProp",
  AutoMovieArchetypeLight: "createLight",
  AutoMovieArchetypeDrinkware: "createDrinkware",
  AutoMovieArchetypeCareItem: "createCareItem",
  AutoMovieArchetypeBag: "createBag",
  AutoMovieArchetypeMobilityAid: "createMobilityAid",
  AutoMovieArchetypeVessel: "createVessel",
  AutoMovieArchetypeTray: "createTray",
  AutoMovieArchetypeInstrument: "createInstrument",
  AutoMovieArchetypeTable: "createTable",
  AutoMovieArchetypeStorage: "createStorage",
  AutoMovieArchetypeBed: "createBed",
  AutoMovieArchetypeOx: "createOx",
  AutoMovieArchetypeAppliance: "createAppliance",
  AutoMovieArchetypeMachine: "createMachine",
  AutoMovieArchetypeSanitary: "createSanitary",
  AutoMovieArchetypeSwing: "createSwing",
  AutoMovieArchetypeSeesaw: "createSeesaw",
  AutoMovieArchetypeHorse: "createHorse",
  AutoMovieArchetypeVaultingPole: "createVaultingPole",
  AutoMovieArchetypeSword: "createSword",
  AutoMovieArchetypeSiegeEngine: "createSiegeEngine",
  AutoMovieArchetypeArmour: "createArmour",
  AutoMovieArchetypeLongGun: "createLongGun",
  AutoMovieArchetypeHolster: "createHolster",
  AutoMovieArchetypeHandgun: "createHandgun",
  AutoMovieArchetypeClub: "createClub",
  AutoMovieArchetypeCannon: "createCannon",
  AutoMovieArchetypeWheelchair: "createWheelchair",
  AutoMovieArchetypeBow: "createBow",
  AutoMovieArchetypePell: "createPell",
  AutoMovieArchetypeDragged: "createDragged",
  AutoMovieArchetypeClipboard: "createClipboard",
  AutoMovieArchetypeFishingRod: "createFishingRod",
  AutoMovieArchetypeShavingRazor: "createShavingRazor",
  AutoMovieArchetypeSqueezeTube: "createSqueezeTube",

  AutoMovieArchetypeQuadruped: "createQuadruped",
  AutoMovieArchetypeJumpRopeHandle: "createJumpRopeHandle",
  AutoMovieArchetypePourVessel: "createPourVessel",
  AutoMovieArchetypeFootballFlag: "createFootballFlag",
  AutoMovieArchetypePadelCourt: "createPadelCourt",
  AutoMovieArchetypeSquashCourt: "createSquashCourt",
  AutoMovieArchetypeTableTennisTable: "createTableTennisTable",
  AutoMovieArchetypeBowlingLane: "createBowlingLane",
  AutoMovieArchetypeCricketWicket: "createCricketWicket",
  AutoMovieArchetypeLighter: "createLighter",
  AutoMovieArchetypeTableKnife: "createTableKnife",
  AutoMovieArchetypeZipperPouch: "createZipperPouch",
  AutoMovieArchetypePaper: "createPaper",
};

/**
 * Stable authored IDs of producers an owner publishes beside `.create`, by
 * owner and member, so saved scenes keep their pre-namespace IDs.
 */
const STABLE_MEMBER_IDS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  AutoMovieArchetypeInstrument: {
    createCymbal: "createCymbal",
    createDrumstick: "createDrumstick",
    createViolinBow: "createViolinBow",
  },
  AutoMovieArchetypeRailCarriage: { createPlatform: "createRailPlatform" },
};

/** The website's local resolver for the installed archetype package. */
export namespace ArchetypeRegistry {
  /** A model the website can display or place. */
  export type Model = archetypes.AutoMovieArchetype<
    string,
    string,
    archetypes.AutoMovieArchetypeMass.IProperties | null
  >;

  /** A factory and only the metadata website consumers use. */
  export interface IFactory {
    /** Stable authored producer ID, or its parent ID plus a variant. */
    id: string;
    /** Source expression used in generated scene code. */
    expression: string;
    /** The actual package function. */
    call: (params: Record<string, unknown>, seed?: number) => Model;
    /** The selector parameter and supported variant IDs. */
    variant: IVariant;
    /** Parameters stated by the package for a gallery reference. */
    reference?: Record<string, unknown> | (() => Record<string, unknown>);
    /** Concrete factories exposed by a dispatcher. */
    producers: Readonly<Record<string, IFactory>>;
    /** Selector translation for legacy dispatcher variants. */
    producerVariants?: Readonly<Record<string, string>>;
  }

  /** A producer's selector. */
  export interface IVariant {
    /** `kind`, `frame`, `format`, or empty for one form. */
    key: string;
    /** Supported values, in package order. */
    values: readonly string[];
  }

  /** Metadata a producer or its owning namespace publishes for dispatch. */
  interface IFactoryMetadata {
    KINDS?: readonly string[];
    FRAMES?: readonly string[];
    FORMATS?: readonly string[];
    REFERENCE?: IFactory["reference"];
    PRODUCERS?: Readonly<Record<string, unknown>>;
    PRODUCER_VARIANTS?: Readonly<Record<string, string>>;
  }

  /** One family of actual package factories. */
  export interface IFamily {
    /** Stable group ID. */
    id: string;
    /** Factories in package export order. */
    factories: readonly IFactory[];
  }

  /** A package export associated with a stable authored root ID. */
  type IRoot = Pick<IFactory, "id" | "expression" | "call">;

  /** Registration order and direct lookup of the same installed producers. */
  interface IRegistration {
    families: { id: string; roots: IRoot[] }[];
    byId: ReadonlyMap<string, IRoot>;
    ids: readonly string[];
  }

  let registration: IRegistration | undefined;

  /** Register the installed function bindings when a factory is first requested. */
  function registered(): IRegistration {
    if (registration !== undefined) return registration;
    const byId: Map<string, IRoot> = new Map();
    const ids: string[] = [];
    const families: IRegistration["families"] = Object.entries(
      ARCHETYPE_FAMILY_EXPORTS,
    ).map(([id, names]) => {
      const roots: IRoot[] = [];
      for (const name of names) {
        // Only the stable ID tables name producers, so renaming an SDK owner cannot change a saved ID.
        const owner: unknown = Reflect.get(archetypes, name);
        if (!isRecord(owner)) continue;
        function add(id: string, member: string): void {
          const factory: unknown = Reflect.get(owner, member);
          if (!isFactory(factory)) return;
          const root: IRoot = {
            id,
            expression: `archetypes.${name}.${member}`,
            call: factory,
          };
          roots.push(root);
          ids.push(id);
          if (!byId.has(id)) byId.set(id, root);
        }
        const stableId: string | undefined = STABLE_PRODUCER_IDS[name];
        if (stableId !== undefined) add(stableId, "create");
        for (const [member, memberId] of Object.entries(
          STABLE_MEMBER_IDS[name] ?? {},
        ))
          add(memberId, member);
      }
      return { id, roots };
    });
    return (registration = { families, byId, ids });
  }

  /** Resolves the package's model-producing exports by their source family. */
  export function families(): readonly IFamily[] {
    return registered().families.map(
      ({ id, roots }): IFamily => ({
        id,
        factories: roots.map(({ id, expression, call }): IFactory =>
          record(id, expression, call),
        ),
      }),
    );
  }

  /** Resolves a saved producer ID against the installed package and aliases. */
  export function get(id: string): IFactory | undefined {
    const separator: number = id.indexOf(".");
    if (separator !== -1) {
      let found: IFactory | undefined = get(id.slice(0, separator));
      for (const part of id.slice(separator + 1).split(".")) {
        if (found === undefined || !Object.hasOwn(found.producers, part))
          return undefined;
        found = found.producers[part];
      }
      return found;
    }
    const root: IRoot | undefined = registered().byId.get(id);
    return root === undefined
      ? undefined
      : record(root.id, root.expression, root.call);
  }

  /** Every stable root and nested factory ID in the family table. */
  export function factoryIds(): string[] {
    function collect(factory: IFactory): string[] {
      return [factory.id, ...Object.values(factory.producers).flatMap(collect)];
    }
    return families().flatMap((family: IFamily) =>
      family.factories.flatMap(collect),
    );
  }

  /** Stable top-level producer IDs available through the installed package. */
  export function rootIds(): string[] {
    return [...registered().ids];
  }

  /** Builds through the same lookup used for readiness and gallery rendering. */
  export function build(
    id: string,
    params: Record<string, unknown>,
    seed?: number,
  ): Model {
    const found: IFactory | undefined = get(id);
    if (found === undefined)
      throw new Error(
        `The installed @automovie/archetypes has no producer named ${id}`,
      );
    return found.call(params, seed);
  }

  /**
   * Resolve a trajectory's displayed expression and matching live constructor.
   *
   * @throws {Error} When the producer has no native vehicle trajectory.
   */
  export function trajectory(id: string): ITrajectory {
    if (!Object.hasOwn(TRAJECTORIES, id))
      throw new Error(`"${id}" does not supply a vehicle trajectory.`);
    return TRAJECTORIES[id]!;
  }

  /** Paired native trajectory dispatch. */
  export interface ITrajectory {
    /** Expression a scene page shows. */
    expression: string;
    /** The same constructor used by live playback. */
    build: (
      model: object,
      trajectory: archetypes.AutoMovieArchetypeTrajectory.ITrajectory,
    ) => IRide;
  }

  /**
   * A ride on the film clock, read the same whether a vehicle law or an
   * archetype ride plans it.
   */
  export interface IRide {
    /** The ride at a film second. */
    at: (seconds: number) => ISample;

    /** The ride's named instants: the trajectory's and any its support adds. */
    instants: readonly IInstant[];
  }

  /** One film second of a ride. */
  export interface ISample {
    /** The vehicle's world frame. */
    placement: IAutoMovieTransform;

    /** Its articulations' travels, by articulation id. */
    state: Partial<Record<string, number>>;

    /**
     * The moved archetype a ride poses beyond its articulations, such as an
     * animal's stride drawn at its legged plan's pose; absent for a vehicle
     * law's ride, whose state alone moves the archetype at rest.
     */
    archetype?: archetypes.AutoMovieArchetype<string, string>;
  }

  /** A ride's named instant. */
  export interface IInstant {
    /** What happens then. */
    label: string;

    /** Its film second. */
    seconds: number;
  }

  /** Each expression sits beside the live implementation it describes. */
  const TRAJECTORIES: Readonly<Record<string, ITrajectory>> = {
    createCar: {
      expression: "AutoMovieMotionVehicle.drive",
      build: (model, trajectory) => {
        const car = model as Parameters<
          typeof archetypes.AutoMovieArchetypeCar.vehicle
        >[0];
        return playgroundVehicleDrive(
          car,
          archetypes.AutoMovieArchetypeCar.vehicle(car),
          trajectory,
        );
      },
    },
    createBicycle: {
      expression: "AutoMovieMotionVehicle.drive",
      build: (model, trajectory) => {
        const bicycle = model as Parameters<
          typeof archetypes.AutoMovieArchetypeBicycle.vehicle
        >[0];
        return playgroundVehicleDrive(
          bicycle,
          archetypes.AutoMovieArchetypeBicycle.vehicle(bicycle),
          trajectory,
        );
      },
    },
    createMotorcycle: {
      expression: "AutoMovieMotionVehicle.drive",
      build: (model, trajectory) => {
        const machine = model as Parameters<
          typeof archetypes.AutoMovieArchetypeMotorcycle.vehicle
        >[0];
        return playgroundVehicleDrive(
          machine,
          archetypes.AutoMovieArchetypeMotorcycle.vehicle(machine),
          trajectory,
        );
      },
    },
    createHorse: {
      expression: "AutoMovieMotionLegged.move",
      build: (model, trajectory) =>
        playgroundLeggedMove(
          model as archetypes.AutoMovieArchetype<string, string>,
          trajectory,
        ),
    },
    createPony: {
      expression: "AutoMovieMotionLegged.move",
      build: (model, trajectory) =>
        playgroundLeggedMove(
          model as archetypes.AutoMovieArchetype<string, string>,
          trajectory,
        ),
    },
    createCart: {
      expression: "AutoMovieArchetypeRide.along",
      build: (model, trajectory) =>
        archetypeRide(
          archetypes.AutoMovieArchetypeRide.along(
            model as Parameters<
              typeof archetypes.AutoMovieArchetypeRide.along
            >[0],
            trajectory,
          ),
        ),
    },
  };

  /** An archetype ride as the shared ride reader. */
  function archetypeRide(
    ride: archetypes.AutoMovieArchetypeRide.IRide<string, string>,
  ): IRide {
    return {
      at: (seconds: number): ISample => {
        const sample: archetypes.AutoMovieArchetypeRide.ISample<
          string,
          string
        > = ride.at(seconds);
        return {
          placement: sample.placement,
          state: sample.archetype.state,
          archetype: sample.archetype,
        };
      },
      instants: ride.instants.map(({ label, time }) => ({ label, seconds: time })),
    };
  }

  /** Find the namespace metadata by the function used in dispatcher tables. */
  const NAMESPACE_OWNERS: ReadonlyMap<IFactory["call"], string> = new Map(
    Object.keys(STABLE_PRODUCER_IDS).flatMap(
      (name: string): [IFactory["call"], string][] => {
        const owner: unknown = Reflect.get(archetypes, name);
        if (!isRecord(owner)) return [];
        const create: unknown = Reflect.get(owner, "create");
        return isFactory(create) ? [[create, name]] : [];
      },
    ),
  );

  /** Reads exact producer metadata and child factory references. */
  function record(
    id: string,
    expression: string,
    factory: IFactory["call"],
  ): IFactory {
    const owner: string | undefined = NAMESPACE_OWNERS.get(factory);
    const table: string =
      owner === undefined ? expression : `archetypes.${owner}`;
    const metadata: IFactoryMetadata = factoryMetadata(
      owner === undefined ? factory : Reflect.get(archetypes, owner),
    );
    const variant: IVariant =
      metadata.KINDS !== undefined
        ? { key: "kind", values: metadata.KINDS }
        : metadata.FRAMES !== undefined
          ? { key: "frame", values: metadata.FRAMES }
          : metadata.FORMATS !== undefined
            ? { key: "format", values: metadata.FORMATS }
            : { key: "", values: [] };
    const producers: Record<string, IFactory> = {};
    for (const [name, child] of Object.entries(metadata.PRODUCERS ?? {}))
      if (isFactory(child))
        producers[name] = record(
          `${id}.${name}`,
          `${table}.PRODUCERS[${JSON.stringify(name)}]`,
          child,
        );
    return {
      id,
      expression: owner === undefined ? expression : `${table}.create`,
      call: factory,
      variant,
      ...(metadata.REFERENCE === undefined
        ? {}
        : { reference: metadata.REFERENCE }),
      producers,
      ...(metadata.PRODUCER_VARIANTS === undefined
        ? {}
        : { producerVariants: metadata.PRODUCER_VARIANTS }),
    };
  }

  /** A producer the registry can call. */
  function isFactory(value: unknown): value is IFactory["call"] {
    return typeof value === "function";
  }

  /** Reads recognized metadata safely from a producer or producer namespace. */
  function factoryMetadata(value: unknown): IFactoryMetadata {
    if (
      (typeof value !== "function" && typeof value !== "object") ||
      value === null
    )
      return {};
    const owner: object = value;
    const kinds: unknown = Reflect.get(owner, "KINDS");
    const frames: unknown = Reflect.get(owner, "FRAMES");
    const formats: unknown = Reflect.get(owner, "FORMATS");
    const reference: unknown = Reflect.get(owner, "REFERENCE");
    const producers: unknown = Reflect.get(owner, "PRODUCERS");
    const producerVariants: unknown = Reflect.get(owner, "PRODUCER_VARIANTS");
    return {
      ...(isStringArray(kinds) ? { KINDS: kinds } : {}),
      ...(isStringArray(frames) ? { FRAMES: frames } : {}),
      ...(isStringArray(formats) ? { FORMATS: formats } : {}),
      ...(isReference(reference) ? { REFERENCE: reference } : {}),
      ...(isRecord(producers) ? { PRODUCERS: producers } : {}),
      ...(isStringRecord(producerVariants)
        ? { PRODUCER_VARIANTS: producerVariants }
        : {}),
    };
  }

  /** Whether a value is a non-array object with string-keyed properties. */
  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** Whether a value contains only string values. */
  function isStringArray(value: unknown): value is readonly string[] {
    return (
      Array.isArray(value) &&
      value.every((item: unknown) => typeof item === "string")
    );
  }

  /** Whether a value maps string keys to string values. */
  function isStringRecord(
    value: unknown,
  ): value is Readonly<Record<string, string>> {
    return (
      isRecord(value) &&
      Object.values(value).every((item: unknown) => typeof item === "string")
    );
  }

  /** Whether a value can be used as a producer's gallery reference. */
  function isReference(
    value: unknown,
  ): value is NonNullable<IFactory["reference"]> {
    return typeof value === "function" || isRecord(value);
  }
}
