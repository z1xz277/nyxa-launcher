mod commands;
mod download;
mod release;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(commands::VerifiedInstaller::default())
        .invoke_handler(tauri::generate_handler![
            commands::fetch_release,
            commands::download_installer,
            commands::verify_installer,
            commands::launch_installer,
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Nyxa Setup");
}
