CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE SCHEMA IF NOT EXISTS bookme;
CREATE TABLE bookme.accounts (
  id text PRIMARY KEY, email text NOT NULL, password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin','manager','staff'))
);
CREATE UNIQUE INDEX accounts_email_unique ON bookme.accounts (lower(email));
CREATE TABLE bookme.pages (
  id text PRIMARY KEY, owner_id text NOT NULL REFERENCES bookme.accounts(id),
  slug text NOT NULL UNIQUE, title text NOT NULL, timezone text NOT NULL DEFAULT 'UTC',
  is_published boolean NOT NULL DEFAULT false
);
CREATE TABLE bookme.services (
  id text PRIMARY KEY, page_id text NOT NULL REFERENCES bookme.pages(id),
  name text NOT NULL, duration_min integer NOT NULL CHECK (duration_min BETWEEN 1 AND 1440),
  active boolean NOT NULL DEFAULT true, UNIQUE (id,page_id)
);
CREATE TABLE bookme.availability (
  id text PRIMARY KEY, page_id text NOT NULL REFERENCES bookme.pages(id),
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL, end_time time NOT NULL, CHECK (end_time > start_time)
);
CREATE TABLE bookme.blackouts (
  page_id text NOT NULL REFERENCES bookme.pages(id), date date NOT NULL,
  PRIMARY KEY(page_id,date)
);
CREATE TABLE bookme.contacts (
  id text PRIMARY KEY, owner_id text NOT NULL REFERENCES bookme.accounts(id),
  full_name text NOT NULL, email text NOT NULL, phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX contacts_owner_email_unique ON bookme.contacts(owner_id,lower(email));
CREATE TABLE bookme.bookings (
  id text PRIMARY KEY, page_id text NOT NULL REFERENCES bookme.pages(id),
  service_id text NOT NULL, contact_id text NOT NULL REFERENCES bookme.contacts(id),
  visitor_name text NOT NULL, visitor_email text NOT NULL, visitor_phone text NOT NULL DEFAULT '',
  starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')),
  manage_token text NOT NULL UNIQUE, notes text NOT NULL DEFAULT '',
  idempotency_key text, request_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(service_id,page_id) REFERENCES bookme.services(id,page_id),
  CHECK(ends_at > starts_at), UNIQUE(page_id,idempotency_key),
  EXCLUDE USING gist(page_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&) WHERE(status='confirmed')
);
CREATE TABLE bookme.email_outbox (
  sequence bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  id text PRIMARY KEY, booking_id text NOT NULL REFERENCES bookme.bookings(id),
  event text NOT NULL, payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
  attempts integer NOT NULL DEFAULT 0, available_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
