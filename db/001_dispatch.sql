CREATE TABLE workspaces (
  id uuid PRIMARY KEY,
  session_hash text NOT NULL UNIQUE,
  next_number integer NOT NULL DEFAULT 1050,
  expires_at timestamptz NOT NULL
);
CREATE INDEX workspaces_expiration ON workspaces(expires_at);

CREATE TABLE couriers (
  id uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  name text NOT NULL,
  vehicle text NOT NULL CHECK (vehicle IN ('bike','moto','van')),
  UNIQUE (workspace_id, id)
);
CREATE UNIQUE INDEX courier_name ON couriers (workspace_id, lower(name));

CREATE TABLE shipments (
  id uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  number integer NOT NULL,
  command_id uuid NOT NULL,
  public_token text NOT NULL UNIQUE,
  reference text NOT NULL,
  recipient text NOT NULL,
  address text NOT NULL,
  zone text NOT NULL,
  parcels integer NOT NULL CHECK (parcels BETWEEN 1 AND 50),
  due_date date NOT NULL,
  slot text NOT NULL CHECK (slot IN ('morning','afternoon','full')),
  status text NOT NULL CHECK (status IN ('ready','assigned','transit','delivered','incident')),
  courier_id uuid,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, number),
  UNIQUE (workspace_id, command_id),
  FOREIGN KEY (workspace_id, courier_id) REFERENCES couriers(workspace_id, id),
  CHECK ((status = 'ready') = (courier_id IS NULL))
);
CREATE INDEX shipments_activity ON shipments(workspace_id, updated_at DESC);

CREATE TABLE shipment_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL,
  shipment_id uuid NOT NULL,
  command_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('prepare','assign','dispatch','deliver','incident')),
  status text NOT NULL CHECK (status IN ('ready','assigned','transit','delivered','incident')),
  detail text NOT NULL DEFAULT '',
  recorded_at timestamptz NOT NULL,
  CONSTRAINT event_command UNIQUE (shipment_id, command_id),
  FOREIGN KEY (workspace_id, shipment_id) REFERENCES shipments(workspace_id, id) ON DELETE CASCADE
);
CREATE INDEX events_for_shipment ON shipment_events(shipment_id, id DESC);
CREATE INDEX events_for_workspace ON shipment_events(workspace_id, recorded_at DESC);
