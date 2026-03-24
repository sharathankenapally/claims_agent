import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import claimsRouter from "./claims/index.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/claims", claimsRouter);

export default router;
