# Crée le fichier .env à partir de .env.example avec des secrets aléatoires (Windows PowerShell).
# N'écrase jamais un .env existant.
$ErrorActionPreference = 'Stop'
$racine = Split-Path -Parent $PSScriptRoot
$cible = Join-Path $racine '.env'
if (Test-Path $cible) {
    Write-Host '.env existe deja : rien n''a ete modifie.'
    exit 0
}

function New-Secret([int]$longueur) {
    $alphabet = [char[]]'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    $octets = New-Object byte[] $longueur
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($octets)
    -join ($octets | ForEach-Object { $alphabet[$_ % $alphabet.Length] })
}

$lignes = [System.IO.File]::ReadAllLines((Join-Path $racine '.env.example'), [System.Text.Encoding]::UTF8)
$contenu = $lignes | ForEach-Object {
    switch -Regex ($_) {
        '^MYSQL_ROOT_PASSWORD=' { "MYSQL_ROOT_PASSWORD=$(New-Secret 32)"; break }
        '^MYSQL_PASSWORD='      { "MYSQL_PASSWORD=$(New-Secret 32)"; break }
        '^REDIS_PASSWORD='      { "REDIS_PASSWORD=$(New-Secret 32)"; break }
        '^JWT_SECRET='          { "JWT_SECRET=$(New-Secret 64)"; break }
        default                 { $_ }
    }
}
# UTF-8 sans BOM, fins de ligne LF (lu par Docker Compose).
[System.IO.File]::WriteAllText($cible, (($contenu -join "`n") + "`n"), (New-Object System.Text.UTF8Encoding $false))
Write-Host '.env cree avec des secrets aleatoires.'
Write-Host 'Renseignez ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD pour creer le premier super administrateur.'
