import { Router, type IRouter } from "express";
import {
  SubmitRouteRateAccessBody,
  SubmitRouteRateAccessResponse,
} from "@workspace/api-zod";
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

  try {
    const messageId = await sendRouteRateAccessEmail(parsed.data);
    req.log.info(
      { routeSlug: parsed.data.routeSlug, messageId },
      "Route rate access email sent",
    );
    res.json(SubmitRouteRateAccessResponse.parse({ sent: true }));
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
