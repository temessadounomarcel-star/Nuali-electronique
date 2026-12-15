-- Photo de profil des clients et du personnel (fichier dans le dossier d'upload « avatars »).
ALTER TABLE users ADD COLUMN avatar VARCHAR(255) NULL AFTER phone;
