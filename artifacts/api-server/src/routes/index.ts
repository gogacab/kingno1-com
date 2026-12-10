import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bookingRouter from "./booking";
import routeRateAccessRouter from "./route-rate-access";

const router: IRouter = Router();

router.use(healthRouter);
router.use(bookingRouter);
router.use(routeRateAccessRouter);

export default router;
