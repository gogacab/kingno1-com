import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { pool } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", async (req, res): Promise<void> => {
  try {
    await pool.query("SELECT 1");
    const data = HealthCheckResponse.parse({ status: "ok" });
    res.json(data);
  } catch (error) {
    req.log.error(
      { error: error instanceof Error ? error.message : "Unknown database error" },
      "Health check could not reach PostgreSQL",
    );
    res.status(503).json({ status: "database_unavailable" });
  }
});

export default router;
