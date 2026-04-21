import { app } from "./app.js";
import { getConfig, getLogger } from "@ghostos/shared";

const config = getConfig();
const logger = getLogger({ component: "api-server" });

app.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, "GhostOS API listening");
});
