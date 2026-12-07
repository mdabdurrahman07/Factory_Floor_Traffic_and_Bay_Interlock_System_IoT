
export type Direction = "NORTH" | "SOUTH" | "EAST" | "WEST";

export type Signal = "RED" | "YELLOW" | "GREEN";

export type SignalMap = Record<Direction, Signal>;

export const createAllRedSignals = (): SignalMap => ({
  NORTH: "RED",
  SOUTH: "RED",
  EAST: "RED",
  WEST: "RED",
});

export const isSafeSignalMap = (signals: SignalMap): boolean => {
  const northSouthGreen =
    signals.NORTH === "GREEN" || signals.SOUTH === "GREEN";

  const eastWestGreen =
    signals.EAST === "GREEN" || signals.WEST === "GREEN";

  return !(northSouthGreen && eastWestGreen);
};

export const validateSignalMap = (signals: SignalMap): void => {
  if (!isSafeSignalMap(signals)) {
    throw new Error("CONFLICTING_GREEN_SIGNALS");
  }
};

export const getOppositeGroup = (
  direction: Direction
): Direction[] => {
  return direction === "NORTH" || direction === "SOUTH"
    ? ["EAST", "WEST"]
    : ["NORTH", "SOUTH"];
};

export const getMovementGroup = (
  direction: Direction
): Direction[] => {
  return direction === "NORTH" || direction === "SOUTH"
    ? ["NORTH", "SOUTH"]
    : ["EAST", "WEST"];
};
