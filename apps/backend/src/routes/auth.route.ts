import { Router } from "../lib/router";
import {
  loginWithDiscord,
  loginWithGithub,
  loginWithGoogle,
} from "../controllers/auth.controller";

const authRouter = new Router();

authRouter.post("/oauth/google", loginWithGoogle);
authRouter.post("/oauth/github", loginWithGithub);
authRouter.post("/oauth/discord", loginWithDiscord);

export default authRouter;
