CREATE TABLE IF NOT EXISTS booking_enquiries (
  id SERIAL PRIMARY KEY,
  reference TEXT NOT NULL,
  trip_type TEXT NOT NULL,
  pickup TEXT NOT NULL,
  destination TEXT NOT NULL,
  travel_date DATE NOT NULL,
  travel_time TEXT NOT NULL,
  passengers INTEGER NOT NULL,
  vehicle TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL DEFAULT '',
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
