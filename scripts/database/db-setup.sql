-- ============================================================================
-- CSI GCET SB — One-Time Database Setup (Section 4.1)
-- Run this via psql CLI as PostgreSQL superuser (e.g. postgres) on Port 5432:
--   psql -v ON_ERROR_STOP=1 -U postgres -f scripts/database/db-setup.sql
-- Replace '<choose-locally>' with your secure local passwords before running.
-- Note: Uses psql '\c' connection switches; in GUI tools (pgAdmin), run each
-- block separately against its target database.
-- ============================================================================

\set ON_ERROR_STOP on

-- ----------------------------------------------------------------------------
-- BLOCK 1: Run while connected to the default maintenance DB ('postgres')
-- ----------------------------------------------------------------------------
CREATE ROLE csi_migrator LOGIN PASSWORD '<choose-locally>' CREATEDB;  -- schema owner & shadow DB
CREATE ROLE csi_app      LOGIN PASSWORD '<choose-locally>';           -- runtime role: DML only

CREATE DATABASE csi_gcet_dev  OWNER csi_migrator;
CREATE DATABASE csi_gcet_test OWNER csi_migrator;

-- ----------------------------------------------------------------------------
-- BLOCK 2: Switch to 'csi_gcet_dev' and configure extensions & privileges
-- ----------------------------------------------------------------------------
\c csi_gcet_dev

CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS btree_gist;
GRANT CONNECT ON DATABASE csi_gcet_dev TO csi_app;
GRANT USAGE ON SCHEMA public TO csi_app;
ALTER DEFAULT PRIVILEGES FOR ROLE csi_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO csi_app;
ALTER DEFAULT PRIVILEGES FOR ROLE csi_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO csi_app;

-- ----------------------------------------------------------------------------
-- BLOCK 3: Switch to 'csi_gcet_test' and configure extensions & privileges
-- ----------------------------------------------------------------------------
\c csi_gcet_test

CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS btree_gist;
GRANT CONNECT ON DATABASE csi_gcet_test TO csi_app;
GRANT USAGE ON SCHEMA public TO csi_app;
ALTER DEFAULT PRIVILEGES FOR ROLE csi_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO csi_app;
ALTER DEFAULT PRIVILEGES FOR ROLE csi_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO csi_app;
