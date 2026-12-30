CREATE TABLE "public_team" (
  "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
  "revision" INTEGER NOT NULL,
  "cards" JSONB NOT NULL
);

CREATE TABLE "team_photo" (
  "id" UUID PRIMARY KEY,
  "data" BYTEA NOT NULL
);
GRANT SELECT, INSERT, UPDATE ON public_team TO csi_app;
GRANT SELECT, INSERT, DELETE ON team_photo TO csi_app;
