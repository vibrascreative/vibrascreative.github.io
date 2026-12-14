#!/usr/bin/env python3
"""
VIBRAS Creative · gerador do site estático multilíngue.

Uso (na pasta do projeto):  python src/build.py

Lê   src/site.json          configuração (domínio, Instagram, e-mail, idiomas)
     src/pagina.html        modelo único da página, com marcadores {{chave}}
     src/locales/<cod>.json textos de cada idioma
Gera site/index.html (pt), site/en/index.html (en), site/config.js
     e, se base_url estiver definida, site/sitemap.xml e site/robots.txt.

Para adicionar um idioma (ex.: espanhol):
  1. copie src/locales/en.json para src/locales/es.json e traduza os valores;
  2. acrescente em site.json → idiomas: {"codigo":"es","lang":"es","og_locale":"es_ES",
     "rotulo":"ES","nome":"Español","caminho":"es/"};
  3. rode o build. O seletor de idiomas, hreflang e sitemap se atualizam sozinhos.

Sem dependências além da biblioteca padrão do Python.
"""
import json
from urllib.parse import quote
import math
import re
import sys
from html import escape
from pathlib import Path

SRC = Path(__file__).resolve().parent
SITE = SRC.parent / "site"
CHAMPANHE = "#E9D4BE"


def ler_json(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


# ── Artes vetoriais das seções (geradas aqui, leves e nítidas em qualquer tela) ──
def _svg(view, corpo, extra=""):
    return (f'<svg viewBox="{view}" preserveAspectRatio="xMidYMid slice" {extra}'
            f' fill="none" stroke="{CHAMPANHE}" stroke-linecap="round">{corpo}</svg>')


def svg_estudio():
    """Feixe de fios na curva do V, à direita da seção Estúdio."""
    linhas = []
    n = 22
    for i in range(n):
        t = i / (n - 1)
        a = 0.08 + 0.5 * math.exp(-((t - 0.5) ** 2) / 0.03)  # centro do feixe mais aceso
        d = (f"M{40 + t * 30:.1f} {640 + t * 140:.1f} "
             f"C{330 - t * 40:.1f} {720 - t * 30:.1f} {430 + t * 30:.1f} {170 + t * 110:.1f} "
             f"{800:.1f} {110 + t * 190:.1f}")
        linhas.append(f'<path class="fio" pathLength="1" d="{d}" stroke-opacity="{a:.2f}" '
                      f'style="--i:{i}" stroke-width="{1.4 if abs(t - .5) < .03 else .8}"/>')
    return _svg("0 0 800 800", "".join(linhas))


def svg_servicos():
    """Grade editorial de 12 colunas e um arco amplo, bem apagados."""
    partes = []
    for c in range(13):
        x = 80 + c * (1440 / 12)
        partes.append(f'<line x1="{x:.0f}" y1="0" x2="{x:.0f}" y2="900" stroke-opacity=".07" stroke-width="1"/>')
    partes.append('<path class="fio" pathLength="1" d="M-40 860 A900 900 0 0 1 1640 300" '
                  'stroke-opacity=".35" stroke-width="1.2"/>')
    partes.append('<path class="fio" pathLength="1" style="--i:4" d="M-40 900 A980 980 0 0 1 1640 360" '
                  'stroke-opacity=".14" stroke-width="1"/>')
    return _svg("0 0 1600 900", "".join(partes))


def svg_processo():
    """Ondas concêntricas nascendo da borda esquerda."""
    partes = []
    for i in range(10):
        r = 110 + i * 72
        partes.append(f'<circle class="fio" pathLength="1" style="--i:{i}" cx="-20" cy="420" r="{r}" '
                      f'stroke-opacity="{0.42 - i * 0.035:.2f}" stroke-width="1"/>')
    return _svg("0 0 800 840", "".join(partes))


def svg_contato():
    """Fios horizontais ondulando suavemente atrás do formulário."""
    partes = []
    n = 16
    for i in range(n):
        y = 160 + i * 38
        amp = 70 * math.sin(math.pi * i / (n - 1))
        d = f"M-20 {y} C400 {y - amp:.1f} 1200 {y + amp:.1f} 1620 {y}"
        partes.append(f'<path class="fio" pathLength="1" style="--i:{i}" d="{d}" '
                      f'stroke-opacity="{0.08 + 0.22 * math.sin(math.pi * i / (n - 1)):.2f}" stroke-width="1"/>')
    return _svg("0 0 1600 900", "".join(partes))


# ── Página ───────────────────────────────────────────────────────────────────
def construir():
    cfg = ler_json(SRC / "site.json")
    modelo = (SRC / "pagina.html").read_text(encoding="utf-8")
    base = cfg.get("base_url", "").rstrip("/")
    idiomas = cfg["idiomas"]
    instagram = cfg.get("instagram", "").strip()
    whatsapp = re.sub(r"\D", "", cfg.get("whatsapp", ""))
    avisos = []
    if not instagram:
        avisos.append("Instagram vazio em src/site.json: botões do Instagram ficam ocultos.")
    if not whatsapp:
        avisos.append("WhatsApp vazio em src/site.json: botões do WhatsApp ficam ocultos.")
    if not cfg.get("contato", {}).get("email"):
        avisos.append("E-mail do formulário vazio em src/site.json: o formulário fica oculto (contato pelo WhatsApp).")
    if not base:
        avisos.append("base_url vazia: canonical, hreflang, sitemap e og:image absolutos não foram gerados.")

    artes = dict(svg_estudio=svg_estudio(), svg_servicos=svg_servicos(),
                 svg_processo=svg_processo(), svg_contato=svg_contato())

    for idi in idiomas:
        loc = ler_json(SRC / "locales" / f"{idi['codigo']}.json")
        raiz = "../" * idi["caminho"].count("/")

        # seletor de idiomas: link para a mesma página em cada idioma
        seletor = []
        for outro in idiomas:
            href = (raiz + outro["caminho"]) or "./"
            atual = ' aria-current="true"' if outro is idi else ""
            seletor.append(f'<a href="{href}" hreflang="{outro["lang"]}" lang="{outro["lang"]}" '
                           f'title="{outro["nome"]}" data-idioma{atual}>{outro["rotulo"]}</a>')

        # SEO: canonical + hreflang (precisam de URL absoluta)
        if base:
            links = [f'<link rel="canonical" href="{base}/{idi["caminho"]}">']
            links += [f'<link rel="alternate" hreflang="{o["lang"]}" href="{base}/{o["caminho"]}">' for o in idiomas]
            links.append(f'<link rel="alternate" hreflang="x-default" href="{base}/{idiomas[0]["caminho"]}">')
            seo_links = "\n  ".join(links)
            og_imagem = f"{base}/assets/marca/og.jpg"
        else:
            seo_links = "<!-- canonical e hreflang: defina base_url em src/site.json e rode o build -->"
            og_imagem = f"{raiz}assets/marca/og.jpg"

        jsonld = {
            "@context": "https://schema.org",
            "@type": "ProfessionalService",
            "name": cfg["nome"],
            "slogan": "Where vision meets design.",
            "description": loc["seo_descricao"],
            "inLanguage": idi["lang"],
            "knowsLanguage": [o["lang"] for o in idiomas],
            "areaServed": "Worldwide",
        }
        if base:
            jsonld["url"] = f"{base}/{idi['caminho']}"
            jsonld["logo"] = f"{base}/assets/marca/icone-512.png"
            jsonld["image"] = og_imagem
        if instagram:
            jsonld["sameAs"] = [instagram]
        if whatsapp:
            jsonld["telephone"] = "+" + whatsapp

        valores = dict(loc)
        valores.update(artes)
        valores["mk_dias"] = "".join('<i class="on"></i>' if k == 17 else "<i></i>" for k in range(28))
        valores.update(
            codigo=idi["codigo"], lang=idi["lang"], og_locale=idi["og_locale"], raiz=raiz,
            seletor_idiomas="".join(seletor), seo_links=seo_links, og_imagem=og_imagem,
            jsonld=json.dumps(jsonld, ensure_ascii=False).replace("</", "<\\/"),
            instagram_url=escape(instagram, quote=True) if instagram else "#instagram-pendente",
            # WhatsApp: a mensagem inicial sai no idioma desta página
            whatsapp_url=(f"https://wa.me/{whatsapp}?text={quote(loc['whatsapp_msg'])}" if whatsapp else "#"),
            whatsapp_oculto="" if whatsapp else " hidden",
            # Instagram e formulário só aparecem quando configurados (nada de botão que não funciona)
            instagram_oculto="" if instagram else " hidden",
            form_oculto="" if (cfg.get("contato", {}).get("email") or cfg.get("contato", {}).get("web3formsChave")) else " hidden",
            whatsapp_exibir=(f"+{whatsapp[:2]} {whatsapp[2:4]} {whatsapp[4:-4]}-{whatsapp[-4:]}" if whatsapp else ""),
            # endereços de cada idioma, relativos a esta página (detecção automática de idioma)
            url_pt=(raiz + idiomas[0]["caminho"]) or "./",
            url_en=raiz + next(o["caminho"] for o in idiomas if o["codigo"] == "en"),
        )

        faltando = set()

        def trocar(m):
            k = m.group(1)
            if k not in valores:
                faltando.add(k)
                return m.group(0)
            return str(valores[k])

        html = re.sub(r"\{\{(\w+)\}\}", trocar, modelo)
        if faltando:
            sys.exit(f"ERRO [{idi['codigo']}]: chaves sem texto no locale: {', '.join(sorted(faltando))}")

        destino = SITE / idi["caminho"] / "index.html"
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(html, encoding="utf-8")
        print(f"OK  {destino.relative_to(SITE.parent)}")

    # config.js: só dados públicos (nenhuma credencial secreta entra aqui)
    contato = cfg.get("contato", {})
    config = {
        "nome": cfg["nome"],
        "instagram": instagram,
        "contato": {"email": contato.get("email", ""), "web3formsChave": contato.get("web3formsChave", "")},
    }
    (SITE / "config.js").write_text(
        "/* Gerado por src/build.py a partir de src/site.json. Não edite aqui. */\n"
        f"window.SITE = {json.dumps(config, ensure_ascii=False, indent=2)};\n", encoding="utf-8")
    print("OK  site/config.js")

    if base:
        urls = "".join(
            f"  <url><loc>{base}/{i['caminho']}</loc>"
            + "".join(f'<xhtml:link rel="alternate" hreflang="{o["lang"]}" href="{base}/{o["caminho"]}"/>' for o in idiomas)
            + "</url>\n" for i in idiomas)
        (SITE / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            f"{urls}</urlset>\n", encoding="utf-8")
        (SITE / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}/sitemap.xml\n", encoding="utf-8")
        print("OK  site/sitemap.xml, site/robots.txt")
    else:
        (SITE / "robots.txt").write_text("User-agent: *\nAllow: /\n", encoding="utf-8")

    for a in avisos:
        print(f"PENDENTE: {a}")


if __name__ == "__main__":
    construir()
