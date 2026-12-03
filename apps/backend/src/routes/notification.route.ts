import { Router } from "../lib/router";
import { requireAuth } from "../middlewares/auth.middleware";
import {
  getNotificationPreferences,
  registerPushToken,
  unregisterPushToken,
  updateNotificationPreferences,
} from "../controllers/notification.controller";
import { pollActiveBuildsHandler } from "../controllers/build.controller";

const notificationRouter = new Router();

notificationRouter.post("/register", requireAuth(registerPushToken));
notificationRouter.delete("/register", requireAuth(unregisterPushToken));
notificationRouter.get("/preferences", requireAuth(getNotificationPreferences));
notificationRouter.patch("/preferences", requireAuth(updateNotificationPreferences));
notificationRouter.get("/poll-builds", pollActiveBuildsHandler);
notificationRouter.post("/poll-builds", pollActiveBuildsHandler);

export default notificationRouter;
