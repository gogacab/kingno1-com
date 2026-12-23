import { Router, type IRouter } from "express";
import {
  AdminLoginBody,
  AdminLoginResponse,
  AdminLogoutResponse,
  GetAdminSessionResponse,
  ListAdminRouteRateOverridesResponse,
  UpdateAdminRouteRateOverrideBody,
  UpdateAdminRouteRateOverrideParams,
  UpdateAdminRouteRateOverrideResponse,
} from "@workspace/api-zod";
import { asc } from "drizzle-orm";
import { db, routeRateOverridesTable } from "@workspace/db";
import {
  adminCredentialsMatch,
  clearAdminSessionCookie,
  createAdminSessionToken,
  getAdminSession,
  isAdminAuthConfigured,
  requireAdmin,
  setAdminSessionCookie,
} from "../lib/admin-auth";

const router: IRouter = Router();

function serializeOverride(
  row: typeof routeRateOverridesTable.$inferSelect,
) {
  return {
    routeSlug: row.routeSlug,
    kilometres: row.kilometres,
    rates: {
      sedan: row.sedan,
      ertiga: row.ertiga,
      kiaCarens: row.kiaCarens,
      innovaCrysta: row.innovaCrysta,
    },
    updatedAt: row.updatedAt.toISOString(),
  };
}

router.get("/admin/session", (req, res): void => {
  res.setHeader("Cache-Control", "no-store");
  if (!isAdminAuthConfigured()) {
    res.status(503).json({ error: "Admin sign-in is not configured." });
    return;
  }

  const session = getAdminSession(req);
  if (!session) {
    res.status(401).json({ error: "Admin sign-in required." });
    return;
  }

  res.json(
    GetAdminSessionResponse.parse({
      email: session.email,
      expiresAt: session.expiresAt,
    }),
  );
});

router.post("/admin/login", (req, res): void => {
  res.setHeader("Cache-Control", "no-store");
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid admin email and password." });
    return;
  }

  if (!isAdminAuthConfigured()) {
    res.status(503).json({ error: "Admin sign-in is not configured." });
    return;
  }

  if (!adminCredentialsMatch(parsed.data.email, parsed.data.password)) {
    req.log.warn("Admin sign-in rejected");
    res.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  const session = createAdminSessionToken();
  if (!session) {
    res.status(503).json({ error: "Admin sign-in is not configured." });
    return;
  }

  setAdminSessionCookie(res, session.token, session.maxAge);
  req.log.info("Admin signed in");
  res.json(
    AdminLoginResponse.parse({
      email: session.email,
      expiresAt: session.expiresAt,
    }),
  );
});

router.post("/admin/logout", (_req, res): void => {
  res.setHeader("Cache-Control", "no-store");
  clearAdminSessionCookie(res);
  res.json(AdminLogoutResponse.parse({ loggedOut: true }));
});

router.get(
  "/admin/route-rate-overrides",
  requireAdmin,
  async (req, res): Promise<void> => {
    try {
      const rows = await db
        .select()
        .from(routeRateOverridesTable)
        .orderBy(asc(routeRateOverridesTable.routeSlug));
      res.json(ListAdminRouteRateOverridesResponse.parse(rows.map(serializeOverride)));
    } catch {
      req.log.error("Saved route values could not be loaded");
      res.status(503).json({ error: "Saved route values are temporarily unavailable." });
    }
  },
);

router.put(
  "/admin/route-rate-overrides/:routeSlug",
  requireAdmin,
  async (req, res): Promise<void> => {
    const params = UpdateAdminRouteRateOverrideParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid route identifier." });
      return;
    }

    const body = UpdateAdminRouteRateOverrideBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Enter a valid distance and all four fares." });
      return;
    }

    const routeSlug = params.data.routeSlug;
    const values = {
      routeSlug,
      kilometres: body.data.kilometres,
      sedan: body.data.rates.sedan,
      ertiga: body.data.rates.ertiga,
      kiaCarens: body.data.rates.kiaCarens,
      innovaCrysta: body.data.rates.innovaCrysta,
    };
    let saved: typeof routeRateOverridesTable.$inferSelect | undefined;
    try {
      [saved] = await db
        .insert(routeRateOverridesTable)
        .values(values)
        .onConflictDoUpdate({
          target: routeRateOverridesTable.routeSlug,
          set: {
            kilometres: values.kilometres,
            sedan: values.sedan,
            ertiga: values.ertiga,
            kiaCarens: values.kiaCarens,
            innovaCrysta: values.innovaCrysta,
            updatedAt: new Date(),
          },
        })
        .returning();
    } catch {
      req.log.error({ routeSlug }, "Route values could not be saved");
      res.status(503).json({ error: "Route values are temporarily unavailable." });
      return;
    }

    if (!saved) {
      res.status(500).json({ error: "Could not save route values." });
      return;
    }

    req.log.info({ routeSlug }, "Route fares updated");
    res.json(
      UpdateAdminRouteRateOverrideResponse.parse(serializeOverride(saved)),
    );
  },
);

export default router;
