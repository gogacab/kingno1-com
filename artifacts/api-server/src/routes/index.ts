import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bookingRouter from "./booking";
import routeRateAccessRouter from "./route-rate-access";
import routeRateOverridesRouter from "./route-rate-overrides";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(bookingRouter);
router.use(routeRateAccessRouter);
router.use(routeRateOverridesRouter);
router.use(adminRouter);

export default router;
