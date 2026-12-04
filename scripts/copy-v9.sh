#!/usr/bin/env bash
# Copia o motor do FlipOS v9 (artefato antigo) para vendor/v9, usado só pelo teste de ouro.
set -euo pipefail
SRC="${1:-/mnt/project-files/flipos/app/src}"
cp "$SRC"/1-core.js "$SRC"/2-engine.js "$SRC"/7-calc.js vendor/v9/
echo "v9 copiado de $SRC"
