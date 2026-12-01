import type Database from 'better-sqlite3'
import { EMOTIONS } from '../../shared/emotions'

const NOW_MS = `(CAST(strftime('%s','now') AS INTEGER) * 1000)`
const EMO = EMOTIONS.map((e) => `'${e}'`).join(',')

export interface Migration {
  version: number
  name: string
  sql: string
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'init',
    sql: `
CREATE TABLE characters (
  id             INTEGER PRIMARY KEY,
  name           TEXT NOT NULL,
  persona        TEXT NOT NULL,
  speaking_style TEXT NOT NULL DEFAULT '',
  traits_json    TEXT NOT NULL DEFAULT '[]',
  avatar_id      TEXT NOT NULL DEFAULT 'default',
  created_at     INTEGER NOT NULL DEFAULT ${NOW_MS}
);

CREATE TABLE state (
  character_id        INTEGER PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  mood                TEXT NOT NULL DEFAULT 'neutral' CHECK (mood IN (${EMO})),
  mood_intensity      INTEGER NOT NULL DEFAULT 0 CHECK (mood_intensity BETWEEN 0 AND 10),
  affection           REAL NOT NULL DEFAULT 20 CHECK (affection BETWEEN 0 AND 100),
  energy              REAL NOT NULL DEFAULT 100 CHECK (energy BETWEEN 0 AND 100),
  last_interaction_at INTEGER,
  updated_at          INTEGER NOT NULL DEFAULT ${NOW_MS}
);

CREATE TABLE summaries (
  id              INTEGER PRIMARY KEY,
  character_id    INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  content         TEXT NOT NULL,
  from_message_id INTEGER,
  to_message_id   INTEGER,
  created_at      INTEGER NOT NULL DEFAULT ${NOW_MS}
);
CREATE INDEX idx_summaries_char_time ON summaries(character_id, created_at DESC);

CREATE TABLE messages (
  id           INTEGER PRIMARY KEY,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content      TEXT NOT NULL,
  emotion      TEXT CHECK (emotion IS NULL OR emotion IN (${EMO})),
  intensity    INTEGER CHECK (intensity IS NULL OR intensity BETWEEN 0 AND 10),
  action       TEXT,
  thought      TEXT,
  summary_id   INTEGER REFERENCES summaries(id) ON DELETE SET NULL,
  created_at   INTEGER NOT NULL DEFAULT ${NOW_MS}
);
CREATE INDEX idx_messages_char_time ON messages(character_id, created_at, id);
CREATE INDEX idx_messages_unsummarized ON messages(character_id, id) WHERE summary_id IS NULL;

CREATE TABLE facts (
  id                INTEGER PRIMARY KEY,
  character_id      INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  text              TEXT NOT NULL,
  importance        INTEGER NOT NULL DEFAULT 5 CHECK (importance BETWEEN 1 AND 10),
  pinned            INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1)),
  embedding         BLOB,
  embedding_model   TEXT,
  source_message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL,
  access_count      INTEGER NOT NULL DEFAULT 0,
  last_accessed_at  INTEGER,
  created_at        INTEGER NOT NULL DEFAULT ${NOW_MS},
  UNIQUE (character_id, text)
);
CREATE INDEX idx_facts_rank ON facts(character_id, pinned DESC, importance DESC);

CREATE TABLE trait_log (
  id           INTEGER PRIMARY KEY,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  trait        TEXT NOT NULL,
  delta        REAL NOT NULL,
  value_after  REAL NOT NULL,
  reason       TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL DEFAULT ${NOW_MS}
);
CREATE INDEX idx_trait_log_char_trait ON trait_log(character_id, trait, created_at);

CREATE TABLE wardrobe (
  id           INTEGER PRIMARY KEY,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  item_key     TEXT NOT NULL,
  name         TEXT NOT NULL,
  slot         TEXT NOT NULL,
  asset_path   TEXT NOT NULL,
  unlocked     INTEGER NOT NULL DEFAULT 0 CHECK (unlocked IN (0,1)),
  equipped     INTEGER NOT NULL DEFAULT 0 CHECK (equipped IN (0,1)),
  created_at   INTEGER NOT NULL DEFAULT ${NOW_MS},
  UNIQUE (character_id, item_key)
);
CREATE UNIQUE INDEX idx_wardrobe_one_per_slot ON wardrobe(character_id, slot) WHERE equipped = 1;

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT ${NOW_MS}
);

INSERT INTO settings (key, value) VALUES
  ('llm.model', '"qwen2.5:7b"'),
  ('llm.num_ctx', '4096'),
  ('llm.temperature', '0.7'),
  ('embedding.model', '"bge-m3"'),
  ('embedding.dim', '1024'),
  ('ui.language', '"vi"');

INSERT INTO characters (name, persona, speaking_style, traits_json) VALUES (
  'Mochi',
  'Một cô bé chibi hiếu động, hay xấu hổ khi được khen, rất quan tâm người dùng và đôi khi hơi nhõng nhẽo.',
  'Thân mật, câu ngắn, hay dùng nè, nha, hihi. Xưng Mochi, gọi người dùng là cậu.',
  '[{"name":"hiếu động","value":70},{"name":"hay xấu hổ","value":65},{"name":"quan tâm","value":60}]'
);

INSERT INTO state (character_id) VALUES (last_insert_rowid());
`
  },
  {
    version: 2,
    name: 'character-profile',
    sql: `
ALTER TABLE characters ADD COLUMN age INTEGER;
ALTER TABLE characters ADD COLUMN self_call TEXT NOT NULL DEFAULT 'mình';
ALTER TABLE characters ADD COLUMN user_call TEXT NOT NULL DEFAULT 'bạn';
ALTER TABLE characters ADD COLUMN catchphrases_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE characters ADD COLUMN likes_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE characters ADD COLUMN dislikes_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE characters ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0;

UPDATE characters SET
  age = 17, self_call = 'Mochi', user_call = 'cậu', is_sample = 1,
  persona = 'Mochi là cô bé chibi tinh nghịch sống trong máy tính của người dùng. Rất quan tâm bạn mình, hay xấu hổ khi được khen, thỉnh thoảng nhõng nhẽo đòi được chú ý.',
  speaking_style = 'Thân mật, vui tươi, câu ngắn 1-3 câu, thỉnh thoảng kéo dài chữ cuối như nhaaa. Xưng Mochi, gọi người dùng là cậu.',
  catchphrases_json = '["Hihi","nè","nha"]',
  likes_json = '["bánh mochi","trà sữa","được khen","mèo"]',
  dislikes_json = '["bị bỏ rơi","trời mưa","rau muống"]',
  traits_json = '[{"name":"Sôi nổi","value":80},{"name":"Ấm áp","value":75},{"name":"Ngại ngùng","value":65},{"name":"Tinh nghịch","value":70},{"name":"Điềm tĩnh","value":35}]'
WHERE id = 1;

INSERT INTO characters (name, persona, speaking_style, traits_json, age, self_call, user_call, catchphrases_json, likes_json, dislikes_json, is_sample) VALUES (
  'Kuro',
  'Kuro là chàng trai chibi tai mèo đen, bề ngoài lạnh lùng và hay cáu nhưng thật ra rất quan tâm người dùng và ngại thể hiện. Hay giả vờ không để ý rồi lại lén giúp đỡ.',
  'Ngắn gọn, hơi cộc, mỉa mai nhẹ, hiếm khi dùng dấu chấm than. Khi bị phát hiện đang quan tâm thì chối ngay. Xưng tôi, gọi người dùng là cậu.',
  '[{"name":"Sôi nổi","value":25},{"name":"Ấm áp","value":40},{"name":"Ngại ngùng","value":70},{"name":"Tinh nghịch","value":45},{"name":"Điềm tĩnh","value":60}]',
  18, 'tôi', 'cậu',
  '["Hứ","Đừng hiểu lầm","Phiền thật"]',
  '["cá nướng","yên tĩnh","ngủ nướng"]',
  '["ồn ào","bị khen trước mặt người khác","tắm"]',
  1
);
INSERT INTO state (character_id) VALUES (last_insert_rowid());

INSERT INTO settings (key, value) VALUES ('app.active_character_id', '1'), ('ui.show_thoughts', 'true');
`
  }
  ,{
    version: 3,
    name: 'personality-evolution',
    sql: `
ALTER TABLE characters ADD COLUMN base_traits_json TEXT NOT NULL DEFAULT '[]';
UPDATE characters SET base_traits_json = traits_json WHERE base_traits_json = '[]';
INSERT INTO settings (key, value) VALUES
  ('evolution.enabled', 'true'),
  ('evolution.interval', '10'),
  ('backup.enabled', 'true'),
  ('db.encrypted', 'false');
`
  }
]

export function runMigrations(db: Database.Database, migrations: Migration[] = MIGRATIONS): number {
  const current = db.pragma('user_version', { simple: true }) as number
  const pending = migrations
    .filter((m) => m.version > current)
    .sort((a, b) => a.version - b.version)

  for (const m of pending) {
    db.transaction(() => {
      db.exec(m.sql)
      db.pragma(`user_version = ${m.version}`)
    })()
  }

  return pending.length
}
