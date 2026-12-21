//! Les jeux masqués : leur liste et l'empreinte du mot de passe qui les montre, dans `hidden.json`.
//! Une protection contre les regards dans l'appli, pas un coffre : les launchers montrent toujours leurs jeux.

use std::{collections::BTreeSet, fs, path::Path, sync::Mutex};

use argon2::{Argon2, PasswordHasher, PasswordVerifier};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Default)]
pub struct Hidden {
    pub games: BTreeSet<String>,
    /// Empreinte Argon2 avec son sel : le mot de passe n'est écrit nulle part.
    password: Option<String>,
}

impl Hidden {
    pub fn has_password(&self) -> bool {
        self.password.is_some()
    }

    /// Vérifie le mot de passe. Le premier donné devient le mot de passe.
    pub fn check(&mut self, password: &str) -> Result<(), String> {
        match &self.password {
            Some(hash) => Argon2::default()
                .verify_password(password.as_bytes(), hash.as_str())
                .map_err(|_| "Mot de passe incorrect".to_string()),
            None if password.is_empty() => Err("Le mot de passe est vide".into()),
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
    fs::read(file)
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default()
}

/// Lit, change et réécrit le fichier d'un seul tenant : deux changements à la fois ne s'écrasent pas,
/// et une coupure pendant l'écriture laisse l'ancien fichier intact.
pub fn update<T>(
    file: &Path,
    change: impl FnOnce(&mut Hidden) -> Result<T, String>,
) -> Result<T, String> {
    static LOCK: Mutex<()> = Mutex::new(());
    let _guard = LOCK.lock().map_err(|error| error.to_string())?;
    let mut hidden = load(file);
    let out = change(&mut hidden)?;
    let part = file.with_extension("json.part");
    fs::create_dir_all(file.parent().ok_or("Dossier introuvable")?)
        .map_err(|error| error.to_string())?;
    fs::write(
        &part,
        serde_json::to_vec_pretty(&hidden).map_err(|error| error.to_string())?,
    )
    .map_err(|error| error.to_string())?;
    fs::rename(&part, file).map_err(|error| error.to_string())?;
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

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
