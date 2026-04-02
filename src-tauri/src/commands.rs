use tauri::State;
use crate::db::{self, ClipboardItem, Session, AppSettings};
use arboard::Clipboard;
use std::sync::Mutex;

pub struct ClipboardState(pub Mutex<Option<Clipboard>>);

#[tauri::command]
pub async fn get_clipboard_history(
    limit: i64,
    offset: i64,
    search: Option<String>,
) -> Result<Vec<ClipboardItem>, String> {
    db::get_clipboard_history(limit, offset, search.as_deref())
        .map_err(|e| format!("Database error: {}", e))
}

#[tauri::command]
pub async fn add_clipboard_item(content: String) -> Result<ClipboardItem, String> {
    use crate::content_detection::{detect_type, detect_language, format_json, clean_url, extract_domain, generate_preview, normalize_whitespace, ContentType};

    let content_type = detect_type(&content);
    let settings = db::get_settings().unwrap_or_default();

    let (processed, formatted, domain) = match &content_type {
        ContentType::Url => {
            let cleaned = if settings.clean_urls { clean_url(&content) } else { content.clone() };
            let dom = extract_domain(&content);
            (cleaned, None, dom)
        }
        ContentType::Json => {
            let fmt = if settings.auto_format_code { Some(format_json(&content)) } else { None };
            let display = fmt.as_deref().unwrap_or(&content).to_string();
            (display, fmt, None)
        }
        _ => {
            let c = if settings.normalize_whitespace { normalize_whitespace(&content) } else { content.clone() };
            (c, None, None)
        }
    };

    let language = if content_type == ContentType::Code || content_type == ContentType::Json {
        detect_language(&content)
    } else {
        None
    };

    let preview = generate_preview(&processed, &content_type);

    db::insert_clipboard_item(
        &content,
        &processed,
        content_type.as_str(),
        language.as_deref(),
        formatted.as_deref(),
        domain.as_deref(),
        Some(&preview),
    )
    .map_err(|e| format!("Failed to add item: {}", e))
}

#[tauri::command]
pub async fn delete_clipboard_item(id: i64) -> Result<(), String> {
    db::delete_clipboard_item(id).map_err(|e| format!("Failed to delete item: {}", e))
}

#[tauri::command]
pub async fn pin_clipboard_item(id: i64, pinned: bool) -> Result<(), String> {
    db::pin_clipboard_item(id, pinned).map_err(|e| format!("Failed to pin item: {}", e))
}

#[tauri::command]
pub async fn copy_to_clipboard(
    id: i64,
    clipboard_state: State<'_, ClipboardState>,
) -> Result<(), String> {
    let raw_content = db::get_item_raw_content(id)
        .map_err(|e| format!("Failed to get item: {}", e))?;

    db::increment_use_count(id)
        .map_err(|e| format!("Failed to update use count: {}", e))?;

    let mut state = clipboard_state.0.lock().unwrap();
    if state.is_none() {
        *state = Some(Clipboard::new().map_err(|e| format!("Clipboard error: {}", e))?);
    }

    if let Some(clipboard) = state.as_mut() {
        clipboard
            .set_text(&raw_content)
            .map_err(|e| format!("Failed to set clipboard: {}", e))?;
    }

    Ok(())
}

#[tauri::command]
pub async fn get_sessions() -> Result<Vec<Session>, String> {
    db::get_sessions().map_err(|e| format!("Failed to get sessions: {}", e))
}

#[tauri::command]
pub async fn create_session(
    name: String,
    description: Option<String>,
    color: Option<String>,
) -> Result<Session, String> {
    db::create_session(&name, description.as_deref(), color.as_deref())
        .map_err(|e| format!("Failed to create session: {}", e))
}

#[tauri::command]
pub async fn delete_session(id: i64) -> Result<(), String> {
    db::delete_session(id).map_err(|e| format!("Failed to delete session: {}", e))
}

#[tauri::command]
pub async fn add_item_to_session(item_id: i64, session_id: i64) -> Result<(), String> {
    db::add_item_to_session(item_id, session_id)
        .map_err(|e| format!("Failed to add item to session: {}", e))
}

#[tauri::command]
pub async fn get_settings() -> Result<AppSettings, String> {
    db::get_settings().map_err(|e| format!("Failed to get settings: {}", e))
}

#[tauri::command]
pub async fn update_settings(settings: AppSettings) -> Result<(), String> {
    db::update_settings(&settings).map_err(|e| format!("Failed to update settings: {}", e))
}

#[tauri::command]
pub async fn validate_license(key: String) -> Result<bool, String> {
    // Basic license validation: check format XXXX-XXXX-XXXX-XXXX
    // In production, this would call a license server
    let parts: Vec<&str> = key.split('-').collect();
    if parts.len() != 4 {
        return Ok(false);
    }
    let valid = parts.iter().all(|p| p.len() == 4 && p.chars().all(|c| c.is_alphanumeric()));

    if valid {
        // Store the license
        if let Ok(mut settings) = db::get_settings() {
            settings.pro_license = Some(key);
            let _ = db::update_settings(&settings);
        }
    }

    Ok(valid)
}
