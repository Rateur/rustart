//! The hidden games: their list and the hash of the password that shows them, in `hidden.json`.
//! A shield from eyes in the app, not a vault: the stores still show their games.

use std::{collections::BTreeSet, path::Path};

use argon2::{Argon2, PasswordHasher, PasswordVerifier};
use serde::{Deserialize, Serialize};

use crate::store;

#[derive(Serialize, Deserialize, Default)]
pub struct Hidden {
    pub games: BTreeSet<String>,
    /// Argon2 hash with its salt: the password itself is written nowhere.
    password: Option<String>,
}

impl Hidden {
    pub fn has_password(&self) -> bool {
        self.password.is_some()
    }

    /// Checks the password. The first one given becomes the password. Errors are codes the interface translates.
    pub fn check(&mut self, password: &str) -> Result<(), String> {
        match &self.password {
            Some(hash) => Argon2::default()
                .verify_password(password.as_bytes(), hash.as_str())
                .map_err(|_| "wrong-password".to_string()),
            None if password.is_empty() => Err("empty-password".into()),
            None => {
                self.password = Some(
                    Argon2::default()
                        .hash_password(password.as_bytes())
                        .map_err(|error| error.to_string())?
                        .to_string(),
                );
                Ok(())
            }
        }
    }
}

pub fn load(file: &Path) -> Hidden {
    store::load(file)
}

pub fn update<T>(
    file: &Path,
    change: impl FnOnce(&mut Hidden) -> Result<T, String>,
) -> Result<T, String> {
    store::update(file, change)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn keeps_only_a_hash_and_checks_it() {
        let file = std::env::temp_dir()
            .join("launcher-jeux")
            .join("hidden-test.json");
        let _ = fs::remove_file(&file);
        assert!(update(&file, |hidden| hidden.check("")).is_err());
        update(&file, |hidden| {
            hidden.games.insert("steam-1".into());
            hidden.check("essai-1234")
        })
        .unwrap();
        let written = fs::read_to_string(&file).unwrap();
        assert!(!written.contains("essai-1234") && written.contains("$argon2"));
        assert!(update(&file, |hidden| hidden.check("autre")).is_err());
        assert_eq!(
            update(&file, |hidden| hidden
                .check("essai-1234")
                .map(|_| hidden.games.clone()))
            .unwrap()
            .len(),
            1
        );
    }
}
