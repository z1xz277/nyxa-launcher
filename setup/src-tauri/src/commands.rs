use crate::download::{download_to_temp, hash_file_sync};
use crate::release::{parse_checksums, select_checksums_asset, select_installer_asset, validate_https, Release, CHECKSUMS_NAME, REPO_NAME, REPO_OWNER};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{AppHandle, State};

#[derive(Default)]
pub struct VerifiedInstaller(pub Mutex<Option<(PathBuf, String)>>);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReleaseDto {
    pub version: String,
    pub installer_name: String,
    pub installer_url: String,
    pub checksums_url: String,
    pub release_page: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadResult {
    pub path: String,
    pub size: u64,
    pub checksum: String,
    pub verified: bool,
}

#[tauri::command]
pub async fn fetch_release() -> Result<ReleaseDto, String> {
    let endpoint = format!("https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}/releases/latest");
    let release: Release = crate::download::http_client().map_err(|error| error.to_string())?
        .get(validate_https(&endpoint).map_err(|error| error.to_string())?).send().await
        .map_err(|error| error.to_string())?.error_for_status().map_err(|error| error.to_string())?
        .json().await.map_err(|error| error.to_string())?;
    let installer = select_installer_asset(&release).map_err(|error| error.to_string())?;
    let checksums = select_checksums_asset(&release).map_err(|error| error.to_string())?;
    validate_https(&installer.browser_download_url).map_err(|error| error.to_string())?;
    validate_https(&checksums.browser_download_url).map_err(|error| error.to_string())?;
    let version = installer.name.strip_prefix("Nyxa-Setup-").and_then(|name| name.strip_suffix(".exe"))
        .unwrap_or("latest").to_string();
    Ok(ReleaseDto {
        version,
        installer_name: installer.name.clone(),
        installer_url: installer.browser_download_url.clone(),
        checksums_url: checksums.browser_download_url.clone(),
        release_page: format!("https://github.com/{REPO_OWNER}/{REPO_NAME}/releases/latest"),
    })
}

#[tauri::command]
pub async fn download_installer(
    app: AppHandle, verified: State<'_, VerifiedInstaller>, installer_url: String,
    checksums_url: String, installer_name: String,
) -> Result<DownloadResult, String> {
    if !installer_name.starts_with("Nyxa-Setup-") || !installer_name.ends_with(".exe")
        || Path::new(&installer_name).file_name().and_then(|name| name.to_str()) != Some(installer_name.as_str()) {
        return Err("Unexpected installer asset name.".to_string());
    }
    let checksums = download_to_temp(&app, &checksums_url, CHECKSUMS_NAME, &["text/plain", "application/octet-stream"]).await?;
    let checksums_text = tokio::fs::read_to_string(&checksums.path).await.map_err(|error| error.to_string())?;
    let expected = parse_checksums(&checksums_text).get(&installer_name)
        .ok_or_else(|| "SHA256SUMS.txt does not include the selected installer.".to_string())?.clone();
    let installer = download_to_temp(&app, &installer_url, &installer_name, &["application/octet-stream", "application/x-msdownload"]).await?;
    if !installer.sha256.eq_ignore_ascii_case(&expected) {
        let _ = tokio::fs::remove_file(&installer.path).await;
        return Err("The installer checksum did not match. Download was rejected.".to_string());
    }
    *verified.0.lock().map_err(|_| "Verification state is unavailable.")? = Some((installer.path.clone(), installer.sha256.clone()));
    Ok(DownloadResult { path: installer.path.to_string_lossy().to_string(), size: installer.size, checksum: installer.sha256, verified: true })
}

#[tauri::command]
pub fn verify_installer(path: String, expected: String, verified: State<'_, VerifiedInstaller>) -> Result<bool, String> {
    let guard = verified.0.lock().map_err(|_| "Verification state is unavailable.")?;
    let Some((verified_path, checksum)) = guard.as_ref() else { return Ok(false); };
    Ok(verified_path == Path::new(&path) && checksum == &expected && hash_file_sync(Path::new(&path))? == *checksum)
}

#[tauri::command]
pub async fn launch_installer(path: String, expected: String, verified: State<'_, VerifiedInstaller>) -> Result<i32, String> {
    let current = {
        let guard = verified.0.lock().map_err(|_| "Verification state is unavailable.")?;
        guard.clone()
    };
    if current.as_ref() != Some(&(PathBuf::from(&path), expected.clone()))
        || hash_file_sync(Path::new(&path))? != expected {
        return Err("Only the verified Nyxa installer can be launched.".to_string());
    }
    let status = tokio::process::Command::new(&path).arg("/S").status().await.map_err(|error| error.to_string())?;
    *verified.0.lock().map_err(|_| "Verification state is unavailable.")? = None;
    status.code().ok_or_else(|| "The installer ended without an exit code.".to_string())
}
