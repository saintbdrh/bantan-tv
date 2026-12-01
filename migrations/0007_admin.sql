-- Admin page: site settings editable without a deploy, and a daily page-view count.

-- Small key/value store for settings the admin page changes (e.g. hero_movie_ids).
CREATE TABLE IF NOT EXISTS site_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,          -- JSON
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

-- One row per Ulaanbaatar day and page. visitors counts browsers seen for the
-- first time that day (a day cookie), not people.
CREATE TABLE IF NOT EXISTS page_views_daily (
  day      TEXT NOT NULL,            -- YYYY-MM-DD, Asia/Ulaanbaatar
  path     TEXT NOT NULL,
  views    INTEGER NOT NULL DEFAULT 0,
  visitors INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);
