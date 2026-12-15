#!/usr/bin/env bash
# Gera site-portfolio/: cópia do site SEM WhatsApp, Instagram e formulário (para Upwork e plataformas)
# e publica em https://vibras-portfolio.vercel.app/ (projeto Vercel separado do site oficial).
# Uso (Git Bash, na pasta do projeto):  bash portfolio.sh        (gera e publica)
#                                       bash portfolio.sh local  (só gera, sem publicar)
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p site-portfolio
find site-portfolio -mindepth 1 -maxdepth 1 ! -name .vercel -exec rm -rf {} +
cp -r site/. site-portfolio/
printf '.env*\n.vercel\n.gitignore\n' > site-portfolio/.vercelignore
VIBRA_SAIDA=site-portfolio VIBRA_PORTFOLIO=1 python src/build.py
rm -f site-portfolio/.env*
if [ "${1:-}" != "local" ]; then
  (cd site-portfolio && vercel deploy --prod --yes --scope vibras-creative >/dev/null) \
    && echo "Publicado: https://vibras-portfolio.vercel.app/"
fi
