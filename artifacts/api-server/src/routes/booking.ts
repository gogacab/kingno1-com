import { Router, type IRouter } from "express";
import { CreateBookingEnquiryBody, CreateBookingEnquiryResponse, GetBookingConfigResponse } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { db, bookingEnquiriesTable } from "@workspace/db";
import { sendBookingEnquiryEmail } from "../lib/booking-email";

const router: IRouter = Router();

const bookingConfig = {
  airport: "Hirasar Airport",
  tripTypes: [
    "Airport Pickup",
    "Airport Drop",
    "One Way",
    "Round Trip",
    "Local Taxi",
    "Outstation Taxi",
  ],
  vehicleTypes: [
    { name: "Sedan", capacity: 4, luggage: "2 large bags" },
    { name: "Ertiga", capacity: 6, luggage: "3 large bags" },
    { name: "Kia Carens", capacity: 6, luggage: "4 large bags" },
    { name: "Innova Crysta", capacity: 7, luggage: "4 large bags" },
  ],
};

router.get("/booking-config", (_req, res): void => {
  res.json(GetBookingConfigResponse.parse(bookingConfig));
});

router.post("/booking-enquiries", async (req, res): Promise<void> => {
  const parsed = CreateBookingEnquiryBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.flatten() }, "Invalid booking enquiry");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [created] = await db
    .insert(bookingEnquiriesTable)
    .values({
      ...parsed.data,
      travelDate: parsed.data.travelDate.toISOString().slice(0, 10),
      reference: "PENDING",
    })
    .returning();

  const reference = `KN-${String(created.id).padStart(5, "0")}`;
  const [updated] = await db
    .update(bookingEnquiriesTable)
    .set({ reference })
    .where(eq(bookingEnquiriesTable.id, created.id))
    .returning();

  try {
    const messageId = await sendBookingEnquiryEmail(parsed.data, updated.reference);
    req.log.info(
      { reference: updated.reference, messageId },
      "Booking enquiry notification email sent",
    );
  } catch (error) {
    req.log.error(
      {
        reference: updated.reference,
        error: error instanceof Error ? error.message : "Unknown email delivery error",
      },
      "Booking enquiry saved but notification email failed",
    );
  }

  res.status(201).json(
    CreateBookingEnquiryResponse.parse({
      id: updated.id,
      reference: updated.reference,
      status: updated.status,
      receivedAt: updated.receivedAt,
    }),
  );
});

export default router;