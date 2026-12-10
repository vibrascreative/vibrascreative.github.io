# VIBRAS Creative · site institucional

Site estático (HTML, CSS e JavaScript puros, sem bibliotecas), em português e inglês.

## Pastas

| Pasta | O que é |
|---|---|
| `site/` | **O site pronto para publicar.** Só esta pasta vai para a hospedagem. |
| `src/` | Fonte: modelo da página, textos por idioma e o gerador. |
| `fonte/marca/` | Arquivos originais da marca enviados pelo cliente (não publicar). |
| `brief.json` | Briefing aprovado. |

## Editar textos ou configuração

1. Textos: `src/locales/pt.json` e `src/locales/en.json`.
2. Instagram, e-mail do formulário e domínio: `src/site.json`.
3. Gere de novo: `python src/build.py` (atualiza `site/index.html`, `site/en/index.html`, `site/config.js`, e sitemap/robots quando houver domínio).

Não edite `site/index.html` à mão: ele é gerado e será sobrescrito.

## Novo idioma

Copie `src/locales/en.json` para `src/locales/es.json`, traduza, acrescente o idioma em `src/site.json → idiomas` e rode o build. O seletor, o hreflang e o sitemap se atualizam sozinhos.

## Ver localmente

```
cd site
python -m http.server 4173
```
Abra http://localhost:4173 (português) e http://localhost:4173/en/ (inglês).

## Pendências antes de publicar

- [ ] `instagram` em `src/site.json` (link do perfil profissional).
- [ ] `contato.email` em `src/site.json`. No primeiro envio, o FormSubmit manda um e-mail de ativação para esse endereço: clique em **Activate** uma vez.
- [ ] `base_url` em `src/site.json` (domínio final). Ativa canonical, hreflang, sitemap e og:image absolutos.
- [ ] Rodar `python src/build.py` depois de preencher.

## Peças técnicas

- **Abertura**: desenhada ao vivo em `<canvas>` (app.js, bloco 2). Sem vídeo, sem frames: ~0 KB de mídia.
- **Projetos conceituais**: mini-sites em HTML/CSS (estilo.css, bloco 9), marcas fictícias e identificadas como tal.
- **Movimento reduzido**: quem ativa essa preferência no sistema vê tudo estático e legível.
- **Credenciais**: nenhuma chave secreta no site. A chave do OpenRouter fica só no ambiente local e não foi usada neste projeto.
