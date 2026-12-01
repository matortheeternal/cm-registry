-- Package-level retirement: hides an extension from the catalog, blocks new
-- releases under its ID, and optionally points consumers at a replacement.
ALTER TABLE extensions ADD COLUMN retired INTEGER;
ALTER TABLE extensions ADD COLUMN replaced_by TEXT;
ALTER TABLE extensions ADD COLUMN retirement_notes TEXT;
