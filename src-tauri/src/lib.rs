mod db;
mod clipboard_monitor;
mod content_detection;
mod commands;

use tauri::{
    Manager,
    menu::{Menu, MenuItem},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    image::Image,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use commands::ClipboardState;
use std::sync::Mutex;

pub fn run() {
    env_logger::init();

    // Initialize the database eagerly
    let _ = &*db::DB;

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(window) = app.get_webview_window("main") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(),
        )
        .manage(ClipboardState(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            commands::get_clipboard_history,
            commands::add_clipboard_item,
            commands::delete_clipboard_item,
            commands::pin_clipboard_item,
            commands::copy_to_clipboard,
            commands::get_sessions,
            commands::create_session,
            commands::delete_session,
            commands::add_item_to_session,
            commands::get_settings,
            commands::update_settings,
            commands::validate_license,
        ])
        .setup(|app| {
            // Start clipboard monitor
            let monitor = clipboard_monitor::ClipboardMonitor::new();
            monitor.start(app.handle().clone());

            // Setup system tray
            setup_tray(app)?;

            // Register global shortcut from settings
            let settings = db::get_settings().unwrap_or_default();
            if let Err(e) = app.global_shortcut().register(settings.global_shortcut.as_str()) {
                log::warn!("Failed to register global shortcut '{}': {}", settings.global_shortcut, e);
                if let Err(e2) = app.global_shortcut().register("Alt+V") {
                    log::warn!("Failed to register fallback shortcut: {}", e2);
                }
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                window.hide().unwrap_or(());
                api.prevent_close();
            }
        })
        .run(tauri::generate_context!())
        .expect("Failed to run ClipMind");
}

fn setup_tray(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let show_item = MenuItem::with_id(app, "show", "Show ClipMind", true, None::<&str>)?;
    let separator = tauri::menu::PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&show_item, &separator, &quit_item])?;

    let icon = Image::from_bytes(include_bytes!("../icons/icon.png"))?;

    let _tray = TrayIconBuilder::new()
        .icon(icon)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .tooltip("ClipMind - Smart Clipboard Manager")
        .on_menu_event(|app, event| {
            match event.id.as_ref() {
                "show" => {
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                "quit" => {
                    app.exit(0);
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, .. } = event {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    if window.is_visible().unwrap_or(false) {
                        let _ = window.hide();
                    } else {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
            }
        })
        .build(app)?;

    Ok(())
}
