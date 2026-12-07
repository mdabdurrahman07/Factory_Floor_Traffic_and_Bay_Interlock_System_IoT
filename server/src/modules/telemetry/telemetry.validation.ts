import { z } from "zod";

export const telemetrySchema = z.object({
  event_id: z.string().min(1),
  junction_id: z.string().min(1),
  vehicle_id: z.string().min(1),
  vehicle_type: z.enum(["EMERGENCY", "TRUCK", "FORKLIFT", "EMPLOYEE_VEHICLE"]),
  direction: z.enum(["NORTH", "SOUTH", "EAST", "WEST"]),
  event_type: z.enum(["VEHICLE_ARRIVED", "VEHICLE_CLEARED"]),
  sequence_no: z.number().int().positive(),
  timestamp: z.coerce.date(),
});

export type TelemetryInput = z.infer<typeof telemetrySchema>;
