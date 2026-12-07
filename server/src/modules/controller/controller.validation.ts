
import { z } from "zod";

export const controllerAckSchema = z.object({
  junctionId: z.string().min(1, "Junction ID is required"),
  commandId: z.string().min(1, "Command ID is required"),
  status: z.enum(["ACK", "NACK", "OFFLINE"]),
});

export type ControllerAckInput = z.infer<
  typeof controllerAckSchema
>;
