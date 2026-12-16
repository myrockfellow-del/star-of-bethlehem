-- Personal shareable friend postcards sent via the North Pole Mailbox
CREATE TABLE IF NOT EXISTS friend_cards (
  id TEXT PRIMARY KEY,
  to_name TEXT NOT NULL,
  from_name TEXT NOT NULL,
  message TEXT NOT NULL,
  verse_index INTEGER NOT NULL,
  character_id TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'vellum',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_friend_cards_created_at ON friend_cards(created_at DESC);
