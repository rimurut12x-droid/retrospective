-- The three fictional seed exhibitions (created through the app itself) stay on the wall.
UPDATE exhibitions SET is_demo = TRUE
WHERE slug IN ('sam-rivera-2026-8c9653', 'priya-nair-2026-b1de07', 'theo-laurent-2026-21afc9');
