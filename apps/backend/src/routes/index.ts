import { Router } from "../lib/router";
import authRouter from "./auth.route";
import projectRouter from "./project.route";
import notificationRouter from "./notification.route";

const appRouter = new Router();

appRouter.get("/health", () => {
  return Response.json({ success: true });
});

appRouter.use("/auth", authRouter);
appRouter.use("/projects", projectRouter);
appRouter.use("/notifications", notificationRouter);

export default appRouter;