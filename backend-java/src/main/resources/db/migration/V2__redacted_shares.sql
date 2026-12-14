CREATE TABLE fp.shares (
 digest bytea PRIMARY KEY, owner uuid NOT NULL REFERENCES fp.profiles ON DELETE CASCADE,
 id uuid NOT NULL UNIQUE, snapshot jsonb NOT NULL, expires timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX share_expiry ON fp.shares(expires);
ALTER TABLE fp.shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY share_owner ON fp.shares USING(owner=nullif(current_setting('request.jwt.claim.sub',true),'')::uuid);
