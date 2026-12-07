import express, { Request, Response, type Application } from "express";
import httpStatus from "http-status-codes";
import { telemetryRouter } from "./modules/telemetry/telemetry.route";
import { junctionRouter } from "./modules/junction/junction.route";
import { controllerRouter } from "./modules/controller/controller.route";
const app: Application = express();
app.use(express.json());
// others routes
app.use("/api/telemetry", telemetryRouter);
app.use("/api/junctions", junctionRouter);
app.use("/api/controller", controllerRouter);
// Basic route
app.get("/", async (req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: "Welcome Factory Floor Traffic & Bay Interlock System",
  });
});

export default app;
