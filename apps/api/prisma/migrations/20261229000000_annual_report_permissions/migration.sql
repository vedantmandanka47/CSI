-- Override the default grants inherited from the original runtime role migration.
REVOKE UPDATE, DELETE ON annual_reports FROM csi_app;
