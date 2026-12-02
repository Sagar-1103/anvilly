import { Router } from "../lib/router";
import {
  exchangeMobileOAuthCode,
  handleMobileOAuthCallback,
  startMobileOAuth,
} from "../controllers/auth.controller";

const authRouter = new Router();

authRouter.get("/oauth/start/:provider", startMobileOAuth);
authRouter.get("/oauth/callback/:provider", handleMobileOAuthCallback);
authRouter.post("/oauth/exchange", exchangeMobileOAuthCode);

export default authRouter;
