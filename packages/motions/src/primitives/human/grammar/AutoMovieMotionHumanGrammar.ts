import type { IAutoMovieMotionHumanGrammar } from "@automovie/interface";

/**
 * The composition grammar as data: the axes an action is decided on and the
 * operators that join actions, each with the surface that carries it. The site's
 * reference pages and its motion index print it.
 *
 * It explains the API and decides nothing: no function reads it to admit an action.
 */
export const AutoMovieMotionHumanGrammar: IAutoMovieMotionHumanGrammar = {
  axes: [
    {
      name: "base",
      carriedBy: "IAutoMovieMotionHumanComposition.base, AutoMovieMotionHumanObject.prepareSeat",
      says: "what carries the body",
    },
    {
      name: "travel",
      carriedBy: "AutoMovieMotionHumanGait, AutoMovieMotionHumanLocomotion, AutoMovieMotionHumanStep",
      says: "whether and how the body goes somewhere",
    },
    {
      name: "action",
      carriedBy:
        "IAutoMovieMotionHumanComposition, IAutoMovieMotionHumanBinding",
      says: "which composition and operands the action uses",
    },
    {
      name: "effector",
      carriedBy: "IAutoMovieMotionHumanTouchEffectors.With, hand and side parameters",
      says: "which part of the body performs it",
    },
    {
      name: "target",
      carriedBy: "IAutoMovieMotionTarget",
      says: "a region of a person, a place on an object, a point or none",
    },
    {
      name: "object",
      carriedBy: "AutoMovieMotionHumanObject, IAutoMovieMotionPerformance.IProp",
      says: "the object involved and the contact on it",
    },
    {
      name: "partner",
      carriedBy: "AutoMovieMotionHumanChain.together parts",
      says: "the role in an action done together",
    },
    {
      name: "manner",
      carriedBy: "IAutoMovieMotionManner",
      says: "effort, pace, count and hold",
    },
    {
      name: "layer",
      carriedBy: "IAutoMovieMotionHumanLayer.IInput",
      says: "what runs under everything the person does",
    },
    {
      name: "timing",
      carriedBy: "AutoMovieMotionHumanChainCore.sync, until, AutoMovieMotionHumanCue",
      says: "when, against other actions, speech and music",
    },
    {
      name: "seed",
      carriedBy: "IAutoMovieMotionPerformance.IPerformer.seed, IAutoMovieMotionManner.variation",
      says: "which take of the same composition",
    },
  ],
  operators: [
    {
      name: "sequence",
      carriedBy: "AutoMovieMotionHumanChainCore.play",
      says: "one action, then the next",
    },
    {
      name: "cut",
      carriedBy: "AutoMovieMotionHumanChainCore.until",
      says: "an action ended early inside a window it declares",
    },
    {
      name: "overlay",
      carriedBy: "AutoMovieMotionHumanChainCore.over",
      says: "two things at once with one body",
    },
    {
      name: "layer",
      carriedBy: "IAutoMovieMotionPerformance.IPerformer.layers",
      says: "something added under every action",
    },
    {
      name: "parallel",
      carriedBy: "IAutoMovieMotionPerformance.performers",
      says: "several people at once",
    },
    {
      name: "mutual",
      carriedBy: "AutoMovieMotionHumanChain.together",
      says: "one action several people do together",
    },
    {
      name: "attach",
      carriedBy: "AutoMovieMotionHumanObject.prepareSeat, AutoMovieMotionHumanObject.prop",
      says: "an action on an object's affordance",
    },
    {
      name: "sync",
      carriedBy: "AutoMovieMotionHumanChainCore.sync",
      says: "an action timed to another instant",
    },
  ],
};
