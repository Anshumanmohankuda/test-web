-- Apply this once to storyteller-readers-test after catalog-migration.sql.
-- It adds the private R2 PDF object key; it does not modify payment/access records.
ALTER TABLE catalog_books ADD COLUMN pdf_key TEXT NOT NULL DEFAULT '';

-- Ensure these initial catalogue records exist. Down World remains Coming Soon.
INSERT OR IGNORE INTO catalog_books
(slug,title,category,description,buy_price,rent_price,rent_days,status,sort_order)
VALUES
('the-dream-past','The Dream Past','Short story','A story by Anshuman Mohankuda.',50,25,15,'draft',1),
('the-key','The Key to Two Universe','Story','A story by The Storyteller Anshuman.',50,25,15,'draft',2),
('down-world','Down World','Story','A new journey is in the making. Coming soon.',50,25,15,'coming_soon',3);
