CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE order_status AS ENUM ('new', 'preparing', 'delivered', 'cancelled');

CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_identifier uuid NOT NULL UNIQUE,
  room_id uuid REFERENCES rooms (id),
  device_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX devices_room_id_idx ON devices (room_id);

CREATE TABLE menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  is_available boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX menu_items_available_order_idx ON menu_items (is_available, display_order);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  room_id uuid NOT NULL REFERENCES rooms (id),
  device_id uuid NOT NULL REFERENCES devices (id),
  status order_status NOT NULL DEFAULT 'new',
  ordered_at timestamptz NOT NULL DEFAULT now(),
  idempotency_key uuid NOT NULL,
  request_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_device_idempotency_uidx UNIQUE (device_id, idempotency_key)
);

CREATE INDEX orders_status_ordered_idx ON orders (status, ordered_at);
CREATE INDEX orders_room_ordered_idx ON orders (room_id, ordered_at DESC);

CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES menu_items (id) ON DELETE SET NULL,
  item_name_snapshot text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 20),
  line_number smallint NOT NULL CHECK (line_number > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX order_items_order_id_idx ON order_items (order_id);

CREATE TABLE order_counters (
  business_date date PRIMARY KEY,
  last_value integer NOT NULL
);

INSERT INTO rooms (name, code)
VALUES
  ('ARRI Conference', 'arri'),
  ('Executive Meeting Room', 'executive');
