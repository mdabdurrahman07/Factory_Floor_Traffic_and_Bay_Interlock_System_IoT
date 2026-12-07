import { Router } from "express";
import { telemetrySchema } from "./telemetry.validation";
import { processTelemetry } from "./telemetry.service";

const router = Router();

router.post("/events", async (req, res) => {
  try {
    const validation = telemetrySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid telemetry payload",
        errors: validation.error.flatten(),
      });
    }

    const result = await processTelemetry(validation.data);

    if (result.duplicate) {
      return res.status(200).json({
        success: true,
        message: "Duplicate event ignored",
        data: result,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Telemetry processed successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";

    const statusMap: Record<string, number> = {
      JUNCTION_NOT_FOUND: 404,
      STALE_SEQUENCE: 409,
      VEHICLE_ALREADY_WAITING: 409,
      VEHICLE_NOT_WAITING: 409,
    };

    return res.status(statusMap[message] ?? 500).json({
      success: false,
      message,
    });
  }
});

export const telemetryRouter = router;
