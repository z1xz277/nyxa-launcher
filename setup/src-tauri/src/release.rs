use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use thiserror::Error;
use url::Url;

pub const REPO_OWNER: &str = "z1xz277";
pub const REPO_NAME: &str = "nyxa-launcher";
pub const INSTALLER_PREFIX: &str = "Nyxa-Setup-";
pub const INSTALLER_SUFFIX: &str = ".exe";
pub const CHECKSUMS_NAME: &str = "SHA256SUMS.txt";

#[derive(Debug, Clone, Deserialize)]
pub struct Release {
    pub assets: Vec<ReleaseAsset>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ReleaseAsset {
    pub name: String,
    pub browser_download_url: String,
}

#[derive(Debug, Error)]
pub enum ReleaseError {
    #[error("The latest release does not contain a Nyxa installer.")]
    InstallerNotFound,
    #[error("The release does not contain SHA256SUMS.txt.")]
    ChecksumsNotFound,
    #[error("The release URL must use HTTPS.")]
    InsecureUrl,
    #[error("The release URL is invalid.")]
    InvalidUrl,
    #[error("The installer checksum does not match.")]
    ChecksumMismatch,
}

pub fn select_installer_asset(release: &Release) -> Result<&ReleaseAsset, ReleaseError> {
    release.assets.iter().find(|asset| {
        asset.name.starts_with(INSTALLER_PREFIX)
            && asset.name.ends_with(INSTALLER_SUFFIX)
            && asset.name != "Nyxa-Online-Setup.exe"
    }).ok_or(ReleaseError::InstallerNotFound)
}

pub fn select_checksums_asset(release: &Release) -> Result<&ReleaseAsset, ReleaseError> {
    release.assets.iter().find(|asset| asset.name == CHECKSUMS_NAME)
        .ok_or(ReleaseError::ChecksumsNotFound)
}

pub fn parse_checksums(text: &str) -> HashMap<String, String> {
    text.lines().filter_map(|line| {
        let mut parts = line.split_whitespace();
        let hash = parts.next()?;
        let file = parts.next()?;
        if hash.len() == 64 && hash.chars().all(|character| character.is_ascii_hexdigit()) {
            Some((file.to_string(), hash.to_ascii_lowercase()))
        } else {
            None
        }
    }).collect()
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}

pub fn verify_checksum(bytes: &[u8], expected: &str) -> bool {
    sha256_hex(bytes).eq_ignore_ascii_case(expected.trim())
}

pub fn validate_https(value: &str) -> Result<Url, ReleaseError> {
    let url = Url::parse(value).map_err(|_| ReleaseError::InvalidUrl)?;
    if url.scheme() != "https" {
        return Err(ReleaseError::InsecureUrl);
    }
    Ok(url)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn release_with_assets(names: &[&str]) -> Release {
        Release {
            assets: names.iter().map(|name| ReleaseAsset {
                name: (*name).to_string(),
                browser_download_url: format!("https://github.com/{REPO_OWNER}/{REPO_NAME}/releases/download/v1.1.0/{name}"),
            }).collect(),
        }
    }

    #[test]
    fn selects_versioned_installer_and_ignores_online_setup() {
        let release = release_with_assets(&["Nyxa-Online-Setup.exe", CHECKSUMS_NAME, "Nyxa-Setup-1.1.0.exe"]);
        assert_eq!(select_installer_asset(&release).unwrap().name, "Nyxa-Setup-1.1.0.exe");
    }

    #[test]
    fn rejects_release_without_installer() {
        let release = release_with_assets(&["Nyxa-Online-Setup.exe", CHECKSUMS_NAME]);
        assert!(select_installer_asset(&release).is_err());
    }

    #[test]
    fn parses_checksum_lines() {
        let checksums = parse_checksums(&format!("{}  Nyxa-Setup-1.1.0.exe\n", "a".repeat(64)));
        assert_eq!(checksums.get("Nyxa-Setup-1.1.0.exe").unwrap(), &"a".repeat(64));
    }

    #[test]
    fn verifies_matching_and_rejects_mismatching_bytes() {
        let expected = sha256_hex(b"nyxa");
        assert!(verify_checksum(b"nyxa", &expected));
        assert!(!verify_checksum(b"nyxb", &expected));
    }

    #[test]
    fn rejects_non_https_urls() {
        assert!(validate_https("http://github.com/z1xz277/nyxa-launcher").is_err());
        assert!(validate_https("https://github.com/z1xz277/nyxa-launcher").is_ok());
    }
}
