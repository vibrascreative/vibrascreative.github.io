# Auditoria · site VIBRAS Creative · 14/12/2026

Ambiente: build local (http://localhost:4173), testado em Chrome headless (CDP) nas larguras 1440×900, 820×1180, 390×844 (toque) e 320×640. Publicação em seguida no GitHub Pages.

## Bloqueadores
Nenhum bloqueador encontrado depois das correções.

## Achados e correções
| # | Achado | Status | Prioridade | Correção |
|---|---|---|---|---|
| 1 | O botão "Falar pelo Instagram" (contato e rodapé) não levava a lugar nenhum, porque o link ainda não foi informado | Confirmado, corrigido | Alta | Os botões ficam ocultos enquanto `instagram` estiver vazio em src/site.json |
| 2 | O formulário só avisava, depois de preenchido, que não estava configurado, e mandava o visitante para o Instagram | Confirmado, corrigido | Alta | O formulário fica oculto enquanto não houver e-mail; a mensagem de reserva agora indica o WhatsApp |
| 3 | O verificador da skill aponta "WhatsApp vazio" no config.js e "sem frames de vídeo" | Falso positivo | — | O WhatsApp está no HTML (wa.me/557388018407). A abertura é desenhada em canvas, sem vídeo em frames |

## Cobertura (o que foi testado e passou)
- **Funcionamento:**
  - rolagem completa sem erros de console;
  - sem estouro horizontal nas 4 larguras;
  - nenhuma imagem quebrada;
  - 3 fontes carregadas.
- **Contato:** 3 links do WhatsApp (contato, rodapé, botão flutuante) com a mensagem no idioma da página. O botão flutuante aparece depois da abertura e some na seção de contato.
- **Idiomas:**
  - a troca PT ↔ EN mantém a seção atual;
  - navegador em inglês abre a versão EN automaticamente;
  - a escolha manual fica salva;
  - robôs de busca não são redirecionados.
- **Teclado:**
  - o Tab mostra o contorno de foco ("Pular para o conteúdo" vem primeiro);
  - Enter abre o projeto em tela cheia, com o foco no botão fechar;
  - Esc e fechar funcionam;
  - Enter abre o acordeão, com aria-expanded atualizado.
- **Acessibilidade estrutural:**
  - 1 h1 por página, sem pulos de nível;
  - nenhum id duplicado;
  - todos os aria-controls, labelledby e for apontam para elementos que existem;
  - botões e links têm nome;
  - todas as imagens têm alt.
- **Movimento reduzido:** sem erros; conteúdo visível sem animação.
- **SEO:**
  - title e description nas duas línguas (151 e 157 caracteres);
  - canonical e hreflang (pt-BR, en, x-default);
  - sitemap.xml e robots.txt liberando a indexação, sem noindex;
  - dados estruturados ProfessionalService com o telefone.
- **Peso:** 0,4 MB no total (HTML, CSS, JS, fontes e imagens).

## Não testado / limitações
- **WhatsApp no aparelho real:** a dona precisa confirmar que o link abre a conversa com o número certo. Alguns números brasileiros exigem o 9 adicional.
- **Métricas de desempenho de usuários reais (Core Web Vitals):** não medidas.
- **Leitor de tela real (NVDA/VoiceOver):** não testado.
- **Envio do formulário:** depende do e-mail, ainda pendente.
