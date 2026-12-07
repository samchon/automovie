import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IPrepareMountSeatInput } from "./IPrepareMountSeatInput";
import { prepareBearsPatch } from "./prepareBearsPatch";
import { seatPrecision } from "./seatPrecision";

/*
 * Inputs and the prepared seat-domain result.
 */
/**
 * Check the deck bearing at one already selected pelvis socket. The
 * opposing features must coincide at the actual deck top and their planar
 * contact patch must contain the socket's projection.
 * Parameter input: The deck and the pelvis solids relative to the zero socket.
 * Parameter point: The selected socket in the deck's material axes, metres.
 * Returns: Whether the common contact patch supports that socket.
 */
export function prepareMountSeatBears(
  input: Pick<IPrepareMountSeatInput, "deck" | "pelvis">,
  point: IAutoMovieVector3,
): boolean {
  const { deck, pelvis } = input;
  const support: ReturnType<
    ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>
  > = AutoMovieEnginePhysics.preparePhysicalShapeBounds(deck.shape)(
    deck.pose,
  );
  return prepareBearsPatch(
    deck,
    pelvis,
    support.max.y,
    seatPrecision(support, point.y),
  )(point);
}
