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

    /// Checks the password; while there is none yet, the first one given becomes it. Errors are codes the interface
    /// translates.
    pub fn check(&mut self, password: &str) -> Result<(), String> {
        match &self.password {
            Some(hash) => Argon2::default()
                .verify_password(password.as_bytes(), hash.as_str())
                .map_err(|_| "wrong-password".to_string()),
            None => self.set_password(password),
        }
    }

    /// Replaces the password once the current one is given; while there is none yet, `current` is not asked for.
    pub fn change(&mut self, current: &str, next: &str) -> Result<(), String> {
        if self.has_password() {
            self.check(current)?;
        }
        self.set_password(next)
    }

    fn set_password(&mut self, password: &str) -> Result<(), String> {
        if password.is_empty() {
            return Err("empty-password".into());
        }
        let hash = Argon2::default()
            .hash_password(password.as_bytes())
            .map_err(|error| error.to_string())?;
        self.password = Some(hash.to_string());
        Ok(())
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
            .join("rustart")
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

    #[test]
    fn changes_the_password_only_with_the_current_one() {
        let mut hidden = Hidden::default();
        hidden.change("", "first").unwrap();
        assert_eq!(
            hidden.change("wrong", "second"),
            Err("wrong-password".into())
        );
        assert_eq!(hidden.change("first", ""), Err("empty-password".into()));
        hidden.change("first", "second").unwrap();
        assert!(hidden.check("first").is_err());
        assert!(hidden.check("second").is_ok());
    }
}
