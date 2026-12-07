
import {
  createAllRedSignals,
  getMovementGroup,
  validateSignalMap,
  type Direction,
  type SignalMap,
} from "./safety";

export type Phase = "IDLE" | "YELLOW" | "ALL_RED";

export interface JunctionMachineState {
  desiredSignals: SignalMap;
  actualSignals: SignalMap;
  phase: Phase;
  activeDirection: Direction | null;
  transitionEndsAt: Date | null;
}

export const YELLOW_DURATION_MS = 5000;
export const ALL_RED_DURATION_MS = 2000;

export const createInitialState = (): JunctionMachineState => ({
  desiredSignals: {
    NORTH: "GREEN",
    SOUTH: "GREEN",
    EAST: "RED",
    WEST: "RED",
  },
  actualSignals: {
    NORTH: "GREEN",
    SOUTH: "GREEN",
    EAST: "RED",
    WEST: "RED",
  },
  phase: "IDLE",
  activeDirection: null,
  transitionEndsAt: null,
});

export const startTransition = (
  state: JunctionMachineState,
  target: Direction,
  now = new Date()
): JunctionMachineState => {
  if (state.phase !== "IDLE") {
    throw new Error("TRANSITION_ALREADY_RUNNING");
  }

  const targetGroup = getMovementGroup(target);

  const isAlreadyGreen = targetGroup.every(
    (direction) => state.desiredSignals[direction] === "GREEN"
  );

  if (isAlreadyGreen) {
    throw new Error("TARGET_GROUP_ALREADY_GREEN");
  }

  const yellowSignals = { ...state.desiredSignals };

  // Only the currently green movement group turns yellow.
  for (const direction of Object.keys(yellowSignals) as Direction[]) {
    if (yellowSignals[direction] === "GREEN") {
      yellowSignals[direction] = "YELLOW";
    }
  }

  validateSignalMap(yellowSignals);

  return {
    ...state,
    desiredSignals: yellowSignals,
    phase: "YELLOW",
    activeDirection: target,
    transitionEndsAt: new Date(
      now.getTime() + YELLOW_DURATION_MS
    ),
  };
};

export const advanceTransition = (
  state: JunctionMachineState,
  now = new Date()
): JunctionMachineState => {
  if (!state.transitionEndsAt || now < state.transitionEndsAt) {
    throw new Error("TRANSITION_NOT_READY");
  }

  if (state.phase === "YELLOW") {
    return {
      ...state,
      desiredSignals: createAllRedSignals(),
      phase: "ALL_RED",
      transitionEndsAt: new Date(
        now.getTime() + ALL_RED_DURATION_MS
      ),
    };
  }

  if (state.phase === "ALL_RED") {
    if (!state.activeDirection) {
      throw new Error("TARGET_DIRECTION_MISSING");
    }

    const signals = createAllRedSignals();

    for (const direction of getMovementGroup(state.activeDirection)) {
      signals[direction] = "GREEN";
    }

    validateSignalMap(signals);

    return {
      ...state,
      desiredSignals: signals,
      phase: "IDLE",
      activeDirection: null,
      transitionEndsAt: null,
    };
  }

  throw new Error("NO_ACTIVE_TRANSITION");
};
