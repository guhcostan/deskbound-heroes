#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            #[cfg(desktop)]
            {
                use tauri::{Manager, PhysicalPosition, PhysicalSize};

                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.set_size(PhysicalSize::new(720, 180));
                    if let Ok(Some(monitor)) = window.current_monitor() {
                        let monitor_size = monitor.size();
                        let x = monitor_size.width.saturating_sub(760) as i32;
                        let y = monitor_size.height.saturating_sub(260) as i32;
                        let _ = window.set_position(PhysicalPosition::new(x, y));
                    }
                }
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("failed to run Deskbound Heroes");
}
