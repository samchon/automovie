# packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.fieldHockeyGoal

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.IProducers.fieldHockeyGoal

This member types the saved field hockey selector and runs nothing. In `PRODUCERS` the key `fieldHockeyGoal` holds `AutoMovieArchetypeFieldGoal.create`, the same factory as for football. The factory reads the kind from the parameters it is given, not from the key it is stored under, so a caller passes `kind: "fieldHockeyGoal"` to get the FIH bands; with no kind it draws the football goal. Either way the declared posts and crossbar are compiled by the model compiler.
