import { Router } from "express";
import { prisma } from "../../app/lib/prisma";
import { junctionCommandSchema } from "./junction.validation";
import { createJunctionCommand } from "./junction.service";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "Junction A");
    const code = String(req.body.code || "JUNCTION-A");

    const junction = await prisma.junction.create({
      data: {
        name,
        code,
        state: {
          create: {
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
          },
        },
      },
      include: { state: true },
    });

    return res.status(201).json({
      success: true,
      data: junction,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Server error",
    });
  }
});
router.post("/:id/commands", async (req, res) => {
  const parsed = junctionCommandSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid command",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const result = await createJunctionCommand(req.params.id, parsed.data);

    return res.status(202).json({
      success: true,
      data: result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";

    const status =
      message === "JUNCTION_STATE_NOT_FOUND"
        ? 404
        : message === "CONCURRENT_STATE_MODIFICATION" ||
            message === "COMMAND_ALREADY_PENDING" ||
            message === "TRANSITION_ALREADY_RUNNING"
          ? 409
          : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
});

export const junctionRouter = router;
