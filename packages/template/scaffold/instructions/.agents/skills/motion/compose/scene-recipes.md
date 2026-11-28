# Scene recipes

Compile and play a recipe with the project's installed package versions. Check their public JSDoc for argument names, available roles and defaults. Keep the choices that serve the beat and qualify changes in the delivery view.

## Hand over a mug

Stage two standing performers facing each other on the same floor, each with a free right hand. Derive their spacing for the chosen bodies from `AutoMovieMotionHumanHandover.handshake`. Create one prop with `AutoMovieArchetypeDrinkware.create({ kind: "mug" })` and keep its subject from pickup through the outcome. Place it on a support within the giver's reach. The giver holds its `body` grip and the receiver takes its `handle`.

Start each role with `AutoMovieMotionHumanChain.subject`. Let the giver pick up the mug by its `body` and the receiver raise an open right palm. Join the two chains with `AutoMovieMotionHumanChain.mutual` and `AutoMovieMotionHumanMutual.handOver`, naming the mug, its `handle` and both hands. Follow the exchange with the receiver's hold and resolve the composition with `AutoMovieMotionHumanPerformance`.

The giver releases at the played `release` event after the receiver's grip closes. Find that grip and event on the played clock and capture the interval around them. Check the giver's custody before the grip closes and the receiver's custody on both sides of the following hold. Carry the receiver's held mug into the next interval of the same film.

For a withdrawn offer, set `outcome: "withdraw"`. The mug stays with the giver and the receiver's hand stays empty. Keep the transfer pending when the receiver or the receiving grip is unavailable. Confirm reach, hand ownership and visibility again when a body, support, prop or camera changes.

The repository's [installed passage rehearsal](https://github.com/samchon/automovie/blob/master/experimental/e2e-template/installedPassageFilm.ts) runs this recipe in a generated production against packages packed from the same commit. It draws both performers and the mug from one performance and measures the receiving grip.

Choose the entrance and exit under [passage judgment](../judgment.md#before-widening). Use the [law route](../laws/authoring.md) when the beat requires mechanics that the installed actions cannot express.
