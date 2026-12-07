
import { Router } from "express";
import { StatusCodes } from "http-status-codes";
import { controllerAckSchema } from "./controller.validation";
import { handleControllerAck } from "./controller.service";

const router = Router();

router.post("/ack", async (req, res) => {
  const parsed = controllerAckSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Invalid request body",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const result = await handleControllerAck(parsed.data);

    return res.status(StatusCodes.OK).json({
      success: true,
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    const statusCode =
      message === "JUNCTION_STATE_NOT_FOUND"
        ? StatusCodes.NOT_FOUND
        : message === "STALE_OR_INVALID_COMMAND"
          ? StatusCodes.CONFLICT
          : StatusCodes.INTERNAL_SERVER_ERROR;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
});

export const controllerRouter = router;
