DROP TRIGGER IF EXISTS editorials_capacity;

CREATE TRIGGER editorials_capacity
BEFORE INSERT ON editorials
WHEN NEW.retired_at IS NULL AND NOT EXISTS (SELECT 1 FROM editorials WHERE slug = NEW.slug)
  AND (SELECT count(*) FROM editorials WHERE retired_at IS NULL) >= 24
BEGIN
  SELECT RAISE(ABORT, 'Editorial catalog is full');
END;
