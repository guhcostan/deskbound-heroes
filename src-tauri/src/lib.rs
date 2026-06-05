#[cfg(desktop)]
fn anchor_companion_bottom(window: &tauri::WebviewWindow) {
    use tauri::PhysicalPosition;

    let margin = 14_i32;
    let Ok(size) = window.outer_size() else {
        return;
    };
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let work = monitor.work_area();
    let available_width = work.size.width as i32 - size.width as i32;
    let available_height = work.size.height as i32 - size.height as i32;
    let x = work.position.x + available_width.max(0) / 2;
    let y = work.position.y + (available_height - margin).max(0);

    let _ = window.set_position(PhysicalPosition::new(x, y));
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            #[cfg(desktop)]
            {
                use tauri::{Manager, PhysicalSize};

                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.set_size(PhysicalSize::new(720, 180));
                    anchor_companion_bottom(&window);
                }
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("failed to run Deskbound Heroes");
}
