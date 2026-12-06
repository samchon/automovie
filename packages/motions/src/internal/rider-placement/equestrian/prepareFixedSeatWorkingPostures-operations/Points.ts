import { prepareFixedSeatTrunk } from "../prepareFixedSeatTrunk";

export type Points = Parameters<ReturnType<ReturnType<typeof prepareFixedSeatTrunk>>>[0];
