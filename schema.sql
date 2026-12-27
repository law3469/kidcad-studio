-- KidCAD Studio D1 Schema
-- Run once in Cloudflare Dashboard -> D1 -> kidcad-db -> Console (or via wrangler d1 execute)
CREATE TABLE IF NOT EXISTS designs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  thumbnail TEXT DEFAULT '',
  bed_id TEXT NOT NULL DEFAULT 'toybox_luna',
  nozzle_limit INTEGER NOT NULL DEFAULT 1,
  color_mode TEXT NOT NULL DEFAULT 'parts',
  objects_json TEXT NOT NULL,
  sketch_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_designs_updated_at ON designs (updated_at DESC);
