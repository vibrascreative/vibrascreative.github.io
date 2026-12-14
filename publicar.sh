#!/usr/bin/env bash
# Publica a pasta site/ no GitHub Pages (https://vibrascreative.github.io/).
# Uso (Git Bash, na pasta do projeto):  bash publicar.sh "descrição da mudança"
# 1) salva o código no ramo "projeto"; 2) copia site/ para o ramo publicado "main"; 3) atualiza a Vercel.
set -euo pipefail
cd "$(dirname "$0")"
MSG="${1:-Atualiza o site}"
python src/build.py
git add -A
git diff --cached --quiet || git commit -q -m "$MSG" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q origin projeto
TMP="$(mktemp -d)"
git worktree add -q "$TMP" gh-pages
find "$TMP" -mindepth 1 -maxdepth 1 ! -name .git ! -name .github -exec rm -rf {} +
cp -r site/. "$TMP"/
git -C "$TMP" add -A
git -C "$TMP" diff --cached --quiet || git -C "$TMP" commit -q -m "$MSG"
git -C "$TMP" push -q origin gh-pages:main gh-pages:gh-pages
git worktree remove --force "$TMP"
# Vercel (link de demonstração): publica a mesma pasta site/ (configuração em vercel.json)
if command -v vercel >/dev/null 2>&1; then
  vercel deploy --prod --yes --scope vibras-creative >/dev/null && echo "Vercel atualizada: https://vibras-creative.vercel.app/"
fi
echo "Enviado. Em 1 a 3 minutos o site atualiza em https://vibrascreative.github.io/"
