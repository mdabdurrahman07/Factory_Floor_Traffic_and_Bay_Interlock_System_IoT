import express, { Request, Response, type Application } from "express";
import httpStatus from "http-status-codes";
const app: Application = express();
// Basic route
app.get("/", async (req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: "Welcome Factory Floor Traffic & Bay Interlock System",
  });
});

export default app;