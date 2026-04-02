use rusqlite::{Connection, Result, params};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use once_cell::sync::Lazy;
use chrono::Utc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClipboardItem {
    pub id: i64,
    pub content: String,
    pub content_type: String,
    pub language: Option<String>,
    pub formatted_content: Option<String>,
    pub raw_content: String,
    pub created_at: String,
    pub last_used_at: String,
    pub use_count: i64,
    pub score: f64,
    pub is_pinned: bool,
    pub session_id: Option<i64>,
    pub tags: Option<Vec<String>>,
    pub domain: Option<String>,
    pub preview: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Session {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    pub created_at: String,
    pub item_count: i64,
    pub color: Option<String>,
    pub icon: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub max_history: i64,
    pub global_shortcut: String,
    pub launch_at_startup: bool,
    pub show_in_tray: bool,
    pub auto_format_code: bool,
    pub clean_urls: bool,
    pub normalize_whitespace: bool,
    pub pro_license: Option<String>,
    pub sync_enabled: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            max_history: 500,
            global_shortcut: "Ctrl+Shift+V".to_string(),
            launch_at_startup: false,
            show_in_tray: true,
            auto_format_code: true,
            clean_urls: true,
            normalize_whitespace: true,
            pro_license: None,
            sync_enabled: false,
        }
    }
}

pub static DB: Lazy<Mutex<Connection>> = Lazy::new(|| {
    let db_path = get_db_path();
    let conn = Connection::open(&db_path).expect("Failed to open database");
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;")
        .expect("Failed to set pragmas");
    initialize_schema(&conn).expect("Failed to initialize schema");
    Mutex::new(conn)
});

fn get_db_path() -> std::path::PathBuf {
    let home = std::env::var("HOME")
        .or_else(|_| std::env::var("USERPROFILE"))
        .unwrap_or_else(|_| ".".to_string());
    let dir = std::path::PathBuf::from(home).join(".clipmind");
    std::fs::create_dir_all(&dir).expect("Failed to create data directory");
    dir.join("clipboard.db")
}

fn initialize_schema(conn: &Connection) -> Result<()> {
    conn.execute_batch("
        CREATE TABLE IF NOT EXISTS clipboard_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            content_type TEXT NOT NULL DEFAULT 'text',
            language TEXT,
            formatted_content TEXT,
            raw_content TEXT NOT NULL,
            created_at TEXT NOT NULL,
            last_used_at TEXT NOT NULL,
            use_count INTEGER NOT NULL DEFAULT 0,
            score REAL NOT NULL DEFAULT 0.0,
            is_pinned INTEGER NOT NULL DEFAULT 0,
            session_id INTEGER REFERENCES sessions(id) ON DELETE SET NULL,
            tags TEXT,
            domain TEXT,
            preview TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_clipboard_last_used ON clipboard_items(last_used_at DESC);
        CREATE INDEX IF NOT EXISTS idx_clipboard_score ON clipboard_items(score DESC);
        CREATE INDEX IF NOT EXISTS idx_clipboard_pinned ON clipboard_items(is_pinned);

        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            created_at TEXT NOT NULL,
            color TEXT,
            icon TEXT
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        INSERT OR IGNORE INTO settings (key, value) VALUES
            ('max_history', '500'),
            ('global_shortcut', 'Ctrl+Shift+V'),
            ('launch_at_startup', 'false'),
            ('show_in_tray', 'true'),
            ('auto_format_code', 'true'),
            ('clean_urls', 'true'),
            ('normalize_whitespace', 'true'),
            ('pro_license', ''),
            ('sync_enabled', 'false');
    ")?;
    Ok(())
}

fn compute_score(use_count: i64, last_used_at: &str) -> f64 {
    let now = Utc::now().timestamp() as f64;
    let last_used = chrono::DateTime::parse_from_rfc3339(last_used_at)
        .map(|dt| dt.timestamp() as f64)
        .unwrap_or(now);
    let age_hours = (now - last_used) / 3600.0;
    let recency_score = 1.0 / (1.0 + age_hours / 24.0);
    let frequency_score = (use_count as f64).ln_1p();
    recency_score * 0.4 + frequency_score * 0.6
}

pub fn get_clipboard_history(limit: i64, offset: i64, search: Option<&str>) -> Result<Vec<ClipboardItem>> {
    let conn = DB.lock().unwrap();
    let sql = if search.is_some() {
        "SELECT id, content, content_type, language, formatted_content, raw_content,
                created_at, last_used_at, use_count, score, is_pinned, session_id, tags, domain, preview
         FROM clipboard_items
         WHERE content LIKE ?1 OR domain LIKE ?1 OR language LIKE ?1
         ORDER BY is_pinned DESC, last_used_at DESC
         LIMIT ?2 OFFSET ?3"
    } else {
        "SELECT id, content, content_type, language, formatted_content, raw_content,
                created_at, last_used_at, use_count, score, is_pinned, session_id, tags, domain, preview
         FROM clipboard_items
         ORDER BY is_pinned DESC, last_used_at DESC
         LIMIT ?1 OFFSET ?2"
    };

    let mut stmt = conn.prepare(sql)?;

    let search_pattern = search.map(|s| format!("%{}%", s));

    let rows = if let Some(ref pattern) = search_pattern {
        stmt.query_map(params![pattern, limit, offset], row_to_item)?
            .collect::<Result<Vec<_>>>()?
    } else {
        stmt.query_map(params![limit, offset], |row| {
            row_to_item_no_search(row)
        })?
        .collect::<Result<Vec<_>>>()?
    };

    Ok(rows)
}

fn row_to_item(row: &rusqlite::Row) -> Result<ClipboardItem> {
    let tags_str: Option<String> = row.get(12)?;
    let tags = tags_str.as_deref().map(|s| {
        s.split(',').filter(|t| !t.is_empty()).map(|t| t.trim().to_string()).collect()
    });
    Ok(ClipboardItem {
        id: row.get(0)?,
        content: row.get(1)?,
        content_type: row.get(2)?,
        language: row.get(3)?,
        formatted_content: row.get(4)?,
        raw_content: row.get(5)?,
        created_at: row.get(6)?,
        last_used_at: row.get(7)?,
        use_count: row.get(8)?,
        score: row.get(9)?,
        is_pinned: row.get::<_, i64>(10)? != 0,
        session_id: row.get(11)?,
        tags,
        domain: row.get(13)?,
        preview: row.get(14)?,
    })
}

fn row_to_item_no_search(row: &rusqlite::Row) -> Result<ClipboardItem> {
    row_to_item(row)
}

pub fn insert_clipboard_item(
    raw_content: &str,
    content: &str,
    content_type: &str,
    language: Option<&str>,
    formatted_content: Option<&str>,
    domain: Option<&str>,
    preview: Option<&str>,
) -> Result<ClipboardItem> {
    let conn = DB.lock().unwrap();
    let now = Utc::now().to_rfc3339();
    let score = compute_score(1, &now);

    conn.execute(
        "INSERT INTO clipboard_items
         (content, content_type, language, formatted_content, raw_content, created_at, last_used_at, use_count, score, is_pinned, domain, preview)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8, 0, ?9, ?10)",
        params![content, content_type, language, formatted_content, raw_content, now, now, score, domain, preview],
    )?;
    let id = conn.last_insert_rowid();

    // Prune old items if over limit
    let max_history: i64 = conn
        .query_row("SELECT value FROM settings WHERE key='max_history'", [], |r| r.get::<_, String>(0))
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(500);

    conn.execute(
        "DELETE FROM clipboard_items WHERE id IN (
            SELECT id FROM clipboard_items WHERE is_pinned=0
            ORDER BY score ASC, last_used_at ASC
            LIMIT MAX(0, (SELECT COUNT(*) FROM clipboard_items) - ?1)
         )",
        params![max_history],
    )?;

    Ok(ClipboardItem {
        id,
        content: content.to_string(),
        content_type: content_type.to_string(),
        language: language.map(|s| s.to_string()),
        formatted_content: formatted_content.map(|s| s.to_string()),
        raw_content: raw_content.to_string(),
        created_at: now.clone(),
        last_used_at: now,
        use_count: 1,
        score,
        is_pinned: false,
        session_id: None,
        tags: None,
        domain: domain.map(|s| s.to_string()),
        preview: preview.map(|s| s.to_string()),
    })
}

pub fn delete_clipboard_item(id: i64) -> Result<()> {
    let conn = DB.lock().unwrap();
    conn.execute("DELETE FROM clipboard_items WHERE id=?1", params![id])?;
    Ok(())
}

pub fn pin_clipboard_item(id: i64, pinned: bool) -> Result<()> {
    let conn = DB.lock().unwrap();
    conn.execute(
        "UPDATE clipboard_items SET is_pinned=?1 WHERE id=?2",
        params![pinned as i64, id],
    )?;
    Ok(())
}

pub fn increment_use_count(id: i64) -> Result<()> {
    let conn = DB.lock().unwrap();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE clipboard_items SET use_count=use_count+1, last_used_at=?1 WHERE id=?2",
        params![now, id],
    )?;
    // Recalculate score
    let (use_count, last_used_at): (i64, String) = conn.query_row(
        "SELECT use_count, last_used_at FROM clipboard_items WHERE id=?1",
        params![id],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    let score = compute_score(use_count, &last_used_at);
    conn.execute("UPDATE clipboard_items SET score=?1 WHERE id=?2", params![score, id])?;
    Ok(())
}

pub fn get_item_raw_content(id: i64) -> Result<String> {
    let conn = DB.lock().unwrap();
    conn.query_row(
        "SELECT raw_content FROM clipboard_items WHERE id=?1",
        params![id],
        |r| r.get(0),
    )
}

pub fn find_item_by_content(raw_content: &str) -> Result<Option<i64>> {
    let conn = DB.lock().unwrap();
    let result = conn.query_row(
        "SELECT id FROM clipboard_items WHERE raw_content=?1 LIMIT 1",
        params![raw_content],
        |r| r.get::<_, i64>(0),
    );
    match result {
        Ok(id) => Ok(Some(id)),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(e) => Err(e),
    }
}

pub fn get_sessions() -> Result<Vec<Session>> {
    let conn = DB.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT s.id, s.name, s.description, s.created_at, s.color, s.icon,
                COUNT(c.id) as item_count
         FROM sessions s
         LEFT JOIN clipboard_items c ON c.session_id = s.id
         GROUP BY s.id
         ORDER BY s.created_at DESC"
    )?;
    let sessions = stmt.query_map([], |row| {
        Ok(Session {
            id: row.get(0)?,
            name: row.get(1)?,
            description: row.get(2)?,
            created_at: row.get(3)?,
            color: row.get(4)?,
            icon: row.get(5)?,
            item_count: row.get(6)?,
        })
    })?.collect::<Result<Vec<_>>>()?;
    Ok(sessions)
}

pub fn create_session(name: &str, description: Option<&str>, color: Option<&str>) -> Result<Session> {
    let conn = DB.lock().unwrap();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO sessions (name, description, created_at, color) VALUES (?1, ?2, ?3, ?4)",
        params![name, description, now, color],
    )?;
    let id = conn.last_insert_rowid();
    Ok(Session {
        id,
        name: name.to_string(),
        description: description.map(|s| s.to_string()),
        created_at: now,
        item_count: 0,
        color: color.map(|s| s.to_string()),
        icon: None,
    })
}

pub fn delete_session(id: i64) -> Result<()> {
    let conn = DB.lock().unwrap();
    conn.execute("DELETE FROM sessions WHERE id=?1", params![id])?;
    Ok(())
}

pub fn add_item_to_session(item_id: i64, session_id: i64) -> Result<()> {
    let conn = DB.lock().unwrap();
    conn.execute(
        "UPDATE clipboard_items SET session_id=?1 WHERE id=?2",
        params![session_id, item_id],
    )?;
    Ok(())
}

pub fn get_settings() -> Result<AppSettings> {
    let conn = DB.lock().unwrap();
    let mut stmt = conn.prepare("SELECT key, value FROM settings")?;
    let pairs: Vec<(String, String)> = stmt
        .query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?
        .collect::<Result<Vec<_>>>()?;

    let mut settings = AppSettings::default();
    for (key, value) in pairs {
        match key.as_str() {
            "max_history" => settings.max_history = value.parse().unwrap_or(500),
            "global_shortcut" => settings.global_shortcut = value,
            "launch_at_startup" => settings.launch_at_startup = value == "true",
            "show_in_tray" => settings.show_in_tray = value == "true",
            "auto_format_code" => settings.auto_format_code = value == "true",
            "clean_urls" => settings.clean_urls = value == "true",
            "normalize_whitespace" => settings.normalize_whitespace = value == "true",
            "pro_license" => settings.pro_license = if value.is_empty() { None } else { Some(value) },
            "sync_enabled" => settings.sync_enabled = value == "true",
            _ => {}
        }
    }
    Ok(settings)
}

pub fn update_settings(settings: &AppSettings) -> Result<()> {
    let conn = DB.lock().unwrap();
    let pairs = vec![
        ("max_history", settings.max_history.to_string()),
        ("global_shortcut", settings.global_shortcut.clone()),
        ("launch_at_startup", settings.launch_at_startup.to_string()),
        ("show_in_tray", settings.show_in_tray.to_string()),
        ("auto_format_code", settings.auto_format_code.to_string()),
        ("clean_urls", settings.clean_urls.to_string()),
        ("normalize_whitespace", settings.normalize_whitespace.to_string()),
        ("pro_license", settings.pro_license.as_deref().unwrap_or("").to_string()),
        ("sync_enabled", settings.sync_enabled.to_string()),
    ];
    for (key, value) in pairs {
        conn.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
            params![key, value],
        )?;
    }
    Ok(())
}
