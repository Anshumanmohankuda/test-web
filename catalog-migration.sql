-- Run ONLY on the separate storyteller-readers-test D1 database.
-- This migration creates a catalogue table and does not alter payment/access tables.
CREATE TABLE IF NOT EXISTS catalog_books (
 slug TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 category TEXT NOT NULL DEFAULT 'Story',
 description TEXT NOT NULL DEFAULT '',
 cover_key TEXT NOT NULL DEFAULT '',
 buy_price INTEGER NOT NULL DEFAULT 50,
 rent_price INTEGER NOT NULL DEFAULT 25,
 rent_days INTEGER NOT NULL DEFAULT 15,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','coming_soon','available','unavailable')),
 reader_url TEXT NOT NULL DEFAULT '',
 sort_order INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_catalog_books_status_order ON catalog_books(status,sort_order);
INSERT OR IGNORE INTO catalog_books(slug,title,category,description,buy_price,rent_price,rent_days,status,sort_order) VALUES
('the-dream-past','The Dream Past','Short story','A story by Anshuman Mohankuda. Enter a world shaped by imagination and emotion.',50,25,15,'draft',1),
('the-key','The Key','Story','Discover another story from The Storyteller Anshuman.',50,25,15,'draft',2),
('down-world','Down World','Story','A new journey is in the making. Coming soon.',50,25,15,'coming_soon',3);
