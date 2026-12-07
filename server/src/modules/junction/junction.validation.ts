
import { z } from "zod";

export const junctionCommandSchema = z.discriminatedUnion(
  "command",
  [
    z.object({
      command: z.literal("MANUAL_GREEN_REQUEST"),
      direction: z.enum(["NORTH", "SOUTH", "EAST", "WEST"]),
    }),
    z.object({
      command: z.literal("RETURN_TO_AUTOMATIC"),
    }),
  ]
);

export type JunctionCommandInput = z.infer<
  typeof junctionCommandSchema
>;
