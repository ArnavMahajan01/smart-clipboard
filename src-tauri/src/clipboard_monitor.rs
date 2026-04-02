use arboard::Clipboard;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use crate::content_detection::{detect_type, detect_language, format_json, clean_url, extract_domain, generate_preview, normalize_whitespace, ContentType};
use crate::db;

pub struct ClipboardMonitor {
    last_content: Arc<Mutex<String>>,
}

impl ClipboardMonitor {
    pub fn new() -> Self {
        ClipboardMonitor {
            last_content: Arc::new(Mutex::new(String::new())),
        }
    }

    pub fn start(&self, app_handle: AppHandle) {
        let last_content = Arc::clone(&self.last_content);

        std::thread::spawn(move || {
            let mut clipboard = match Clipboard::new() {
                Ok(c) => c,
                Err(e) => {
                    log::error!("Failed to create clipboard: {}", e);
                    return;
                }
            };

            loop {
                std::thread::sleep(Duration::from_millis(500));

                let text = match clipboard.get_text() {
                    Ok(t) => t,
                    Err(_) => continue,
                };

                if text.trim().is_empty() {
                    continue;
                }

                let changed = {
                    let mut last = last_content.lock().unwrap();
                    if text != *last {
                        *last = text.clone();
                        true
                    } else {
                        false
                    }
                };

                if !changed {
                    continue;
                }

                // Check if already exists
                match db::find_item_by_content(&text) {
                    Ok(Some(id)) => {
                        if let Err(e) = db::increment_use_count(id) {
                            log::error!("Failed to update use count: {}", e);
                        }
                        continue;
                    }
                    Err(e) => {
                        log::error!("DB lookup error: {}", e);
                        continue;
                    }
                    Ok(None) => {}
                }

                let settings = db::get_settings().unwrap_or_default();
                let content_type = detect_type(&text);
                let content_type_str = content_type.as_str();

                let (processed_content, formatted_content, domain) = match &content_type {
                    ContentType::Url => {
                        let cleaned = if settings.clean_urls {
                            clean_url(&text)
                        } else {
                            text.clone()
                        };
                        let dom = extract_domain(&text);
                        (cleaned, None, dom)
                    }
                    ContentType::Json => {
                        let formatted = if settings.auto_format_code {
                            Some(format_json(&text))
                        } else {
                            None
                        };
                        let display = formatted.as_deref().unwrap_or(&text).to_string();
                        (display, formatted, None)
                    }
                    ContentType::Code => {
                        let content = if settings.normalize_whitespace {
                            normalize_whitespace(&text)
                        } else {
                            text.clone()
                        };
                        (content, None, None)
                    }
                    _ => {
                        let content = if settings.normalize_whitespace {
                            normalize_whitespace(&text)
                        } else {
                            text.clone()
                        };
                        (content, None, None)
                    }
                };

                let language = if content_type == ContentType::Code || content_type == ContentType::Json {
                    detect_language(&text)
                } else {
                    None
                };

                let preview = generate_preview(&processed_content, &content_type);

                match db::insert_clipboard_item(
                    &text,
                    &processed_content,
                    content_type_str,
                    language.as_deref(),
                    formatted_content.as_deref(),
                    domain.as_deref(),
                    Some(&preview),
                ) {
                    Ok(item) => {
                        if let Err(e) = app_handle.emit("clipboard-changed", &item) {
                            log::error!("Failed to emit clipboard-changed: {}", e);
                        }
                    }
                    Err(e) => {
                        log::error!("Failed to insert clipboard item: {}", e);
                    }
                }
            }
        });
    }
}
