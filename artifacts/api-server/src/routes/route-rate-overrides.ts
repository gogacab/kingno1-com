import { Router, type IRouter } from "express";
import { ListRouteDistanceOverridesResponse } from "@workspace/api-zod";
import { asc } from "drizzle-orm";
import { db, routeRateOverridesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/route-distance-overrides", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select({
        routeSlug: routeRateOverridesTable.routeSlug,
        kilometres: routeRateOverridesTable.kilometres,
      })
      .from(routeRateOverridesTable)
      .orderBy(asc(routeRateOverridesTable.routeSlug));

    res.json(ListRouteDistanceOverridesResponse.parse(rows));
  } catch {
    req.log.error("Saved route distances could not be loaded");
    res.status(503).json({ error: "Saved route distances are temporarily unavailable." });
  }
});

export default router;
