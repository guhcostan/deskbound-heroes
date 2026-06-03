#[cfg(desktop)]
fn anchor_companion_bottom(window: &tauri::WebviewWindow) {
    use tauri::PhysicalPosition;

    let margin = 16_i32;
    let Ok(size) = window.outer_size() else {
        return;
    };
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let work = monitor.work_area();
    let x = work.position.x + work.size.width as i32 - size.width as i32 - margin;
    let y = work.position.y + work.size.height as i32 - size.height as i32 - margin;
    let _ = window.set_position(PhysicalPosition::new(x, y));
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            #[cfg(desktop)]
            {
                use tauri::menu::{Menu, MenuItem};
                use tauri::tray::TrayIconBuilder;
                use tauri::{Manager, PhysicalSize};

                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.set_size(PhysicalSize::new(720, 180));
                    let _ = window.set_always_on_top(true);
                    anchor_companion_bottom(&window);
                }

                let show = MenuItem::with_id(app, "show", "Show", true, None::<&str>)?;
                let hide = MenuItem::with_id(app, "hide", "Hide", true, None::<&str>)?;
                let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
                let menu = Menu::with_items(app, &[&show, &hide, &quit])?;

                let _tray = TrayIconBuilder::with_id("main-tray")
                    .icon(
                        app.default_window_icon()
                            .expect("bundle includes tray/window icon")
                            .clone(),
                    )
                    .menu(&menu)
                    .on_menu_event(|app, event| {
                        let Some(window) = app.get_webview_window("main") else {
                            return;
                        };
                        match event.id.as_ref() {
                            "show" => {
                                let _ = window.show();
                                let _ = window.unminimize();
                                let _ = window.set_focus();
                            }
                            "hide" => {
                                let _ = window.hide();
                            }
                            "quit" => {
                                app.exit(0);
                            }
                            _ => {}
                        }
                    })
                    .build(app)?;
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("failed to run Deskbound Heroes");
}
