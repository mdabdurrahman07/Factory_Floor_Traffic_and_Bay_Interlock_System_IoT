import app from "./app";
import { config } from "./app/config";
import { startTransitionJob } from "./jobs/transition.job";
import { prisma } from "./app/lib/prisma";

const PORT = config.port;
const main = async () => {
  try {
    await prisma.$connect();
    console.log("DB is Connected");
    await startTransitionJob();
    console.log("transactionJob is running")
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting the server:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

main();
