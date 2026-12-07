
import cron from "node-cron";
import { processExpiredTransitions } from "../modules/junction/transition.service";

let isRunning = false;

export const startTransitionJob = () => {
  cron.schedule("* * * * * *", async () => {
    if (isRunning) return;

    isRunning = true;

    try {
      await processExpiredTransitions();
    } catch (error) {
      console.error("[Transition Job] Error:", error);
    } finally {
      isRunning = false;
    }
  });

  console.log("[Transition Job] Started");
};
