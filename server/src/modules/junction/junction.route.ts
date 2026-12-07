import { Router } from "express";
import { prisma } from "../../app/lib/prisma";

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

export const junctionRouter = router;
