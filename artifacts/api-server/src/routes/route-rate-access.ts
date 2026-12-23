import { Router, type IRouter } from "express";
import {
  SubmitRouteRateAccessBody,
  SubmitRouteRateAccessResponse,
} from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { db, routeRateOverridesTable } from "@workspace/db";
import { sendRouteRateAccessEmail } from "../lib/route-rate-access-email";

const router: IRouter = Router();

router.post("/route-rate-access", async (req, res): Promise<void> => {
  const parsed = SubmitRouteRateAccessBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn(
      { errors: parsed.error.flatten() },
      "Invalid route rate access request",
    );
    res.status(400).json({ error: "Enter a valid 10-digit mobile number and route." });
    return;
  }

  let override: typeof routeRateOverridesTable.$inferSelect | undefined;
  try {
    [override] = await db
      .select()
      .from(routeRateOverridesTable)
      .where(eq(routeRateOverridesTable.routeSlug, parsed.data.routeSlug))
      .limit(1);
  } catch {
    req.log.error(
      { routeSlug: parsed.data.routeSlug },
      "Saved route values could not be loaded for an enquiry",
    );
    res.status(503).json({
      error: "Route pricing is temporarily unavailable. Please try again.",
    });
    return;
  }
  const distanceKm = override?.kilometres ?? parsed.data.distanceKm;
  const rates = override
    ? {
        sedan: override.sedan,
        ertiga: override.ertiga,
        kiaCarens: override.kiaCarens,
        innovaCrysta: override.innovaCrysta,
      }
    : parsed.data.rates;
  const emailInput = { ...parsed.data, distanceKm, rates };

  try {
    const messageId = await sendRouteRateAccessEmail(emailInput);
    req.log.info(
      { routeSlug: parsed.data.routeSlug, messageId },
      "Route rate access email sent",
    );
    res.json(
      SubmitRouteRateAccessResponse.parse({
        sent: true,
        kilometres: distanceKm,
        rates,
      }),
    );
  } catch (error) {
    req.log.error(
      {
        routeSlug: parsed.data.routeSlug,
        error: error instanceof Error ? error.message : "Unknown email delivery error",
      },
      "Route rate access email failed",
    );
    res.status(502).json({
      error: "We could not send your route request. Please try again.",
    });
  }
});

export default router;
