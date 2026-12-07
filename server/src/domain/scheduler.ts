
import type { Direction } from "./safety";

export type VehicleType =
  | "EMERGENCY"
  | "TRUCK"
  | "FORKLIFT"
  | "EMPLOYEE_VEHICLE";

export interface WaitingVehicle {
  vehicleId: string;
  direction: Direction;
  vehicleType: VehicleType;
  arrivedAt: Date;
}

export interface DirectionScore {
  direction: Direction;
  score: number;
  queueSize: number;
}

const PRIORITY: Record<VehicleType, number> = {
  EMERGENCY: 1000,
  TRUCK: 60,
  FORKLIFT: 30,
  EMPLOYEE_VEHICLE: 10,
};

export const calculateDirectionScores = (
  vehicles: WaitingVehicle[],
  lastServedAt: Partial<Record<Direction, Date>>,
  now = new Date()
): DirectionScore[] => {
  const directions: Direction[] = [
    "NORTH",
    "SOUTH",
    "EAST",
    "WEST",
  ];

  return directions.map((direction) => {
    const queue = vehicles.filter(
      (vehicle) => vehicle.direction === direction
    );

    const queueSize = queue.length;

    const highestPriority = queue.reduce(
      (max, vehicle) =>
        Math.max(max, PRIORITY[vehicle.vehicleType]),
      0
    );

    const oldestArrival = queue.reduce(
      (oldest, vehicle) =>
        Math.min(oldest, vehicle.arrivedAt.getTime()),
      now.getTime()
    );

    const waitMinutes = queueSize
      ? (now.getTime() - oldestArrival) / 60000
      : 0;

    const lastServed = lastServedAt[direction]?.getTime();

    const starvationMinutes = lastServed
      ? (now.getTime() - lastServed) / 60000
      : queueSize ? 5 : 0;

    const score =
      queueSize * 10 +
      highestPriority +
      Math.min(waitMinutes * 2, 100) +
      Math.min(starvationMinutes * 3, 150);

    return {
      direction,
      queueSize,
      score,
    };
  });
};

export const selectNextDirection = (
  vehicles: WaitingVehicle[],
  lastServedAt: Partial<Record<Direction, Date>>
): Direction | null => {
  if (vehicles.length === 0) return null;

  const scores = calculateDirectionScores(
    vehicles,
    lastServedAt
  );

  return scores
    .filter((item) => item.queueSize > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.direction.localeCompare(b.direction);
    })[0].direction;
};
