
import assert from "node:assert/strict";
import {
  isSafeSignalMap,
  createAllRedSignals,
} from "./safety";
import {
  createInitialState,
  startTransition,
  advanceTransition,
} from "./state-machine";

const safe = {
  NORTH: "GREEN",
  SOUTH: "GREEN",
  EAST: "RED",
  WEST: "RED",
} as const;

const unsafe = {
  NORTH: "GREEN",
  SOUTH: "RED",
  EAST: "GREEN",
  WEST: "RED",
} as const;

assert.equal(isSafeSignalMap(safe), true);
assert.equal(isSafeSignalMap(unsafe), false);

const initial = createInitialState();

const yellow = startTransition(
  initial,
  "EAST",
  new Date(10000)
);

assert.equal(yellow.phase, "YELLOW");
assert.equal(yellow.desiredSignals.NORTH, "YELLOW");
assert.equal(yellow.desiredSignals.EAST, "RED");

const allRed = advanceTransition(
  yellow,
  new Date(15000)
);

assert.equal(allRed.phase, "ALL_RED");
assert.deepEqual(allRed.desiredSignals, createAllRedSignals());

const green = advanceTransition(
  allRed,
  new Date(17000)
);

assert.equal(green.phase, "IDLE");
assert.equal(green.desiredSignals.EAST, "GREEN");
assert.equal(green.desiredSignals.WEST, "GREEN");

assert.equal(isSafeSignalMap(green.desiredSignals), true);

console.log("All safety tests passed!");
