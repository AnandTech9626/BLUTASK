-- Phase 03.2 SEC-03: make audit_events append-only.
-- Purpose: prevent ordinary UPDATE/DELETE on the audit trail from any role that can
-- reach the table, as defense-in-depth. The runtime database role should additionally
-- be granted only SELECT/INSERT on audit_events when provisioning the environment.
-- Limitation: a superuser can still disable the trigger in an emergency.
CREATE FUNCTION "blutask_audit_append_only"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "audit_events_append_only"
BEFORE UPDATE OR DELETE ON "audit_events"
FOR EACH ROW EXECUTE FUNCTION "blutask_audit_append_only"();
