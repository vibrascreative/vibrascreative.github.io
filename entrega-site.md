# Entrega · site VIBRAS Creative

- **Endereço público:** https://vibrascreative.github.io/ (inglês: https://vibrascreative.github.io/en/)
- **Demonstração na Vercel:** https://vibras-creative.vercel.app/ (projeto vibras-creative, time VIBRAS Creative; configuração em vercel.json, que serve a pasta site/)
- **Hospedagem:** GitHub Pages, gratuito. Publicado pela automação "Publicar no GitHub Pages" (GitHub Actions).
- **Repositório:** https://github.com/vibrascreative/vibrascreative.github.io (público)
  - ramo `main`: o site pronto, que é o que vai ao ar;
  - ramo `projeto`: o código de trabalho completo (src/, site/, fonte/, este arquivo).
- **Verificado em 10/12/2026:** páginas PT e EN, CSS, JS, fontes, imagens, sitemap e robots respondendo 200. Navegação testada no computador e no celular, sem erros no console.

## Como atualizar
1. Edite os textos em `src/locales/pt.json` e `en.json`, ou a configuração em `src/site.json`.
2. No Git Bash, dentro da pasta do projeto: `bash publicar.sh "o que mudou"`.
3. Em 1 a 3 minutos o site atualiza. Se não atualizar, recarregue com Ctrl+F5.

## Voltar a uma versão anterior
No GitHub, em Actions, abra uma publicação antiga que deu certo e use "Re-run jobs". Também dá para pedir ao Claude: "volte o site para a versão de <data>".

## Pendências (dependem da dona do site)
- **Instagram:** o link ainda não está no `src/site.json`, então o botão está desativado.
- **E-mail do formulário:** ainda não está no `src/site.json`, então o formulário não envia. Depois de preenchido, o FormSubmit manda um e-mail de ativação e é preciso clicar em "Activate" uma vez.
- **WhatsApp:** aguardando o chip novo.
- **Domínio próprio (opcional):** quando houver, configurar em Settings → Pages → Custom domain e ajustar `base_url`.
