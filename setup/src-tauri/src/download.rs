use futures_util::StreamExt;
use reqwest::redirect::Policy;
use sha2::{Digest, Sha256};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::Instant;
use tauri::Emitter;
use tokio::fs::File;
use tokio::io::AsyncWriteExt;

pub const MAX_INSTALLER_BYTES: u64 = 512 * 1024 * 1024;

pub struct DownloadedFile {
    pub path: PathBuf,
    pub size: u64,
    pub sha256: String,
}

pub fn content_type_is_allowed(value: Option<&str>, allowed: &[&str]) -> bool {
    value.and_then(|header| header.split(';').next())
        .map(|mime| !mime.trim().is_empty() && allowed.iter().any(|item| item.eq_ignore_ascii_case(mime.trim())))
        .unwrap_or(false)
}

pub fn http_client() -> Result<reqwest::Client, reqwest::Error> {
    reqwest::Client::builder()
        .user_agent("Nyxa-Setup/1.1.0")
        .redirect(Policy::custom(|attempt| {
            if attempt.previous().len() < 5
                && attempt.previous().iter().all(|url| url.scheme() == "https")
                && attempt.url().scheme() == "https"
            {
                attempt.follow()
            } else {
                attempt.stop()
            }
        }))
        .build()
}

pub async fn download_to_temp(
    app: &tauri::AppHandle,
    url: &str,
    file_name: &str,
    allowed_content_types: &[&str],
) -> Result<DownloadedFile, String> {
    let url = crate::release::validate_https(url).map_err(|error| error.to_string())?;
    let response = http_client().map_err(|error| error.to_string())?.get(url).send().await
        .map_err(|error| error.to_string())?.error_for_status().map_err(|error| error.to_string())?;
    let content_type = response.headers().get(reqwest::header::CONTENT_TYPE).and_then(|value| value.to_str().ok());
    if !content_type_is_allowed(content_type, allowed_content_types) {
        return Err("The server returned an unexpected file type. Download was rejected.".to_string());
    }
    let total = response.content_length().unwrap_or(0);
    if total > MAX_INSTALLER_BYTES {
        return Err("The download exceeded the 512 MB safety limit.".to_string());
    }
    let directory = std::env::temp_dir().join("NyxaSetup");
    tokio::fs::create_dir_all(&directory).await.map_err(|error| error.to_string())?;
    let destination = directory.join(file_name);
    let mut file = File::create(&destination).await.map_err(|error| error.to_string())?;
    let mut stream = response.bytes_stream();
    let mut downloaded = 0_u64;
    let mut hasher = Sha256::new();
    let mut last_emit = Instant::now();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|error| error.to_string())?;
        downloaded += chunk.len() as u64;
        if downloaded > MAX_INSTALLER_BYTES {
            let _ = tokio::fs::remove_file(&destination).await;
            return Err("The download exceeded the 512 MB safety limit.".to_string());
        }
        file.write_all(&chunk).await.map_err(|error| error.to_string())?;
        hasher.update(&chunk);
        if last_emit.elapsed().as_millis() >= 100 || downloaded == total {
            let _ = app.emit("download-progress", serde_json::json!({"downloaded": downloaded, "total": total}));
            last_emit = Instant::now();
        }
    }
    file.flush().await.map_err(|error| error.to_string())?;
    if total > 0 && downloaded != total {
        let _ = tokio::fs::remove_file(&destination).await;
        return Err("The download ended before it was complete.".to_string());
    }
    Ok(DownloadedFile { path: destination, size: downloaded, sha256: format!("{:x}", hasher.finalize()) })
}

pub fn hash_file_sync(path: &Path) -> Result<String, String> {
    let mut file = std::fs::File::open(path).map_err(|error| error.to_string())?;
    let mut buffer = [0_u8; 64 * 1024];
    let mut hasher = Sha256::new();
    loop {
        let count = file.read(&mut buffer).map_err(|error| error.to_string())?;
        if count == 0 { break; }
        hasher.update(&buffer[..count]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

#[cfg(test)]
mod tests {
    use super::content_type_is_allowed;

    #[test]
    fn accepts_expected_executable_and_text_types() {
        assert!(content_type_is_allowed(Some("application/octet-stream"), &["application/octet-stream", "text/plain"]));
        assert!(content_type_is_allowed(Some("text/plain; charset=utf-8"), &["application/octet-stream", "text/plain"]));
        assert!(content_type_is_allowed(Some("application/x-msdownload"), &["application/octet-stream", "application/x-msdownload"]));
    }

    #[test]
    fn rejects_missing_and_unexpected_content_types() {
        assert!(!content_type_is_allowed(None, &["application/octet-stream"]));
        assert!(!content_type_is_allowed(Some("text/html"), &["application/octet-stream"]));
    }
}
