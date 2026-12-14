CREATE TABLE fp.profiles (
 owner uuid PRIMARY KEY, details jsonb NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE fp.items (
 id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES fp.profiles ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('decisions','goals','reports','notifications','trees','conversations','drafts','preferences','runs','outcomes','templates')),
 data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner,id)
);
CREATE INDEX items_by_owner ON fp.items(owner,kind,updated_at DESC);
CREATE TABLE fp.usage (
 owner uuid NOT NULL, day date DEFAULT current_date, task text NOT NULL, calls int NOT NULL CHECK(calls>0),
 PRIMARY KEY(owner,day,task)
);
CREATE TABLE fp.admins(owner uuid PRIMARY KEY REFERENCES fp.profiles ON DELETE CASCADE);
CREATE TABLE fp.jobs(
 id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES fp.profiles ON DELETE CASCADE,
 state text NOT NULL CHECK(state IN ('PENDING','RUNNING','COMPLETED','FAILED','CANCELLED')),
 request jsonb NOT NULL, result jsonb, updated_at timestamptz DEFAULT now()
);
CREATE INDEX job_history ON fp.jobs(owner,updated_at DESC);
REVOKE ALL ON SCHEMA fp FROM PUBLIC;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['profiles','items','jobs','usage','admins'] LOOP
 EXECUTE format('ALTER TABLE fp.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY own ON fp.%I USING (owner = nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid)',t);
 END LOOP;
END $$;
