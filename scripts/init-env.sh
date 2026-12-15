#!/usr/bin/env sh
# Crée le fichier .env à partir de .env.example avec des secrets aléatoires. N'écrase jamais un .env existant.
set -eu
racine="$(cd "$(dirname "$0")/.." && pwd)"
cible="$racine/.env"
if [ -f "$cible" ]; then
  echo ".env existe déjà : rien n'a été modifié."
  exit 0
fi
secret() { LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c "$1"; }
sed \
  -e "s/^MYSQL_ROOT_PASSWORD=.*/MYSQL_ROOT_PASSWORD=$(secret 32)/" \
  -e "s/^MYSQL_PASSWORD=.*/MYSQL_PASSWORD=$(secret 32)/" \
  -e "s/^REDIS_PASSWORD=.*/REDIS_PASSWORD=$(secret 32)/" \
  -e "s/^JWT_SECRET=.*/JWT_SECRET=$(secret 64)/" \
  "$racine/.env.example" > "$cible"
echo ".env créé avec des secrets aléatoires."
echo "Renseignez ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD pour créer le premier super administrateur."
