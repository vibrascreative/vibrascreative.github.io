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
import os
from urllib.parse import quote
import math
import re
import sys
from html import escape
from pathlib import Path

SRC = Path(__file__).resolve().parent
# VIBRA_SAIDA: pasta de saída (padrão site/). VIBRA_PORTFOLIO=1: versão para Upwork e
# plataformas, sem WhatsApp, Instagram nem formulário, e fora do Google (noindex).
SITE = Path(os.environ["VIBRA_SAIDA"]).resolve() if os.environ.get("VIBRA_SAIDA") else SRC.parent / "site"
PORTFOLIO = os.environ.get("VIBRA_PORTFOLIO") == "1"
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
# ── Mini-sites dos projetos conceituais ─────────────────────────────────
# Moldura em src/projetos/_base.html, conteúdo em src/projetos/<slug>.html,
# textos PT/EN em src/projetos/<slug>.json. Saída: site/projetos/<slug>/ e site/en/projetos/<slug>/.
PROJETOS = ["maison-calma", "traco-arquitetura", "navalha-co", "atelier-nogal"]
COMUM = {
    "pt": dict(t_voltar="Voltar ao portfólio da VIBRAS Creative", t_selo="Projeto conceitual", t_ficticia="Marca fictícia",
               t_pular="Pular para o conteúdo", t_menu="Menu", t_idioma="Idioma",
               t_rodape="Projeto conceitual criado pela VIBRAS Creative. Marca, textos e valores são fictícios.",
               t_criado="Conheça a VIBRAS Creative", t_demo_envio="Demonstração: nada é enviado.",
               t_sem_js="Ative o JavaScript para testar esta demonstração."),
    "en": dict(t_voltar="Back to the VIBRAS Creative portfolio", t_selo="Concept project", t_ficticia="Fictional brand",
               t_pular="Skip to content", t_menu="Menu", t_idioma="Language",
               t_rodape="Concept project created by VIBRAS Creative. Brand, copy and prices are fictional.",
               t_criado="Meet VIBRAS Creative", t_demo_envio="Demo: nothing is sent.",
               t_sem_js="Turn on JavaScript to try this demo."),
}
MOVEIS = {
    "cadeira": '<ellipse class="movel-sombra" cx="100" cy="182" rx="60" ry="7"/>'
               '<path class="movel-escuro" d="M64 112 58 178h7l7-60zM136 112l6 66h-7l-7-60z"/>'
               '<path class="movel-escuro" d="M66 52h7v62h-7zM127 52h7v62h-7z"/>'
               '<path class="movel" d="M56 40Q100 20 144 40l-4 18Q100 42 60 58z"/>'
               '<path class="movel" d="M48 108Q100 98 152 108l-4 15Q100 115 52 123z"/>'
               '<path class="movel" d="M58 120 51 178h8l8-56zM142 120l7 58h-8l-8-56z"/>',
    "mesa": '<ellipse class="movel-sombra" cx="100" cy="182" rx="82" ry="7"/>'
            '<path class="movel-escuro" d="M48 104h8l-2 74h-5zM144 104h8l-1 74h-5z"/>'
            '<rect class="movel" x="14" y="86" width="172" height="20" rx="5"/>'
            '<path class="movel" d="M30 104h11l-4 74h-6zM159 104h11l1 74h-6z"/>',
    "aparador": '<ellipse class="movel-sombra" cx="100" cy="182" rx="76" ry="7"/>'
                '<rect class="movel" x="26" y="74" width="148" height="80" rx="5"/>'
                '<rect class="movel-escuro" x="32" y="80" width="66" height="68" rx="3"/>'
                '<rect class="movel-escuro" x="102" y="80" width="66" height="68" rx="3"/>'
                '<rect class="movel" x="88" y="104" width="4" height="20" rx="2"/><rect class="movel" x="108" y="104" width="4" height="20" rx="2"/>'
                '<path class="movel" d="M36 154h8l-3 24h-4zM156 154h8l-1 24h-4z"/>',
    "banqueta": '<ellipse class="movel-sombra" cx="100" cy="182" rx="44" ry="6"/>'
                '<path class="movel-escuro" d="M96 86h8l1 92h-10z"/>'
                '<path class="movel" d="M70 86h9L66 178h-8zM121 86h9l12 92h-8z"/>'
                '<rect class="movel-escuro" x="74" y="132" width="52" height="5" rx="2"/>'
                '<ellipse class="movel" cx="100" cy="84" rx="44" ry="11"/>'
                '<ellipse class="movel-escuro" cx="100" cy="80" rx="40" ry="7" opacity=".35"/>',
    "estante": '<ellipse class="movel-sombra" cx="100" cy="184" rx="58" ry="6"/>'
               '<rect class="movel" x="46" y="14" width="8" height="168" rx="2"/><rect class="movel" x="146" y="14" width="8" height="168" rx="2"/>'
               '<rect class="movel" x="46" y="30" width="108" height="7" rx="2"/><rect class="movel" x="46" y="74" width="108" height="7" rx="2"/>'
               '<rect class="movel" x="46" y="124" width="108" height="7" rx="2"/><rect class="movel" x="46" y="170" width="108" height="7" rx="2"/>'
               '<rect class="movel-escuro" x="62" y="46" width="8" height="28" rx="1"/><rect class="movel-escuro" x="72" y="50" width="7" height="24" rx="1"/>'
               '<circle class="movel-escuro" cx="128" cy="112" r="11"/><rect class="movel-escuro" x="110" y="146" width="26" height="24" rx="2"/>',
    "centro": '<ellipse class="movel-sombra" cx="100" cy="176" rx="84" ry="8"/>'
              '<path class="movel-escuro" d="M60 128h8l-3 44h-5zM132 128h8l-1 44h-5z"/>'
              '<path class="movel" d="M22 118Q30 98 100 100T182 116q0 14-82 16T22 118z"/>'
              '<path class="movel-escuro" d="M22 118q8 12 78 12t82-14v6q-4 12-82 14T22 124z"/>',
}


def preco(v, moeda):
    if moeda == "BRL":
        return "R$ " + f"{v:,.0f}".replace(",", ".")
    return "$" + f"{v:,.0f}"


def construir_projetos(cfg, idiomas):
    pasta = SRC / "projetos"
    base_html = (pasta / "_base.html").read_text(encoding="utf-8")
    for slug in PROJETOS:
        dados = ler_json(pasta / f"{slug}.json")
        conteudo = (pasta / f"{slug}.html").read_text(encoding="utf-8")
        blocos = {}
        for nome in ("ACOES", "FINAL"):
            m = re.search(rf"<!--{nome}-->(.*?)<!--/{nome}-->", conteudo, re.S)
            blocos[nome] = m.group(1).strip() if m else ""
            if m:
                conteudo = conteudo.replace(m.group(0), "")
        for idi in idiomas:
            cod = idi["codigo"]
            loc = dados[cod]
            prefixo = idi["caminho"]                     # "" ou "en/"
            raiz = "../" * (prefixo.count("/") + 2)      # volta de projetos/<slug>/ até a raiz do site
            v = dict(COMUM[cod])
            v.update({k: val for k, val in loc.items() if isinstance(val, str)})
            v.update(slug=slug, marca=dados["marca"], cor_tema=dados["cor_tema"], lang=idi["lang"], codigo=cod, raiz=raiz,
                     url_pt=f"{raiz}projetos/{slug}/", url_en=f"{raiz}en/projetos/{slug}/",
                     atual_pt=' aria-current="true"' if cod == "pt" else "", atual_en=' aria-current="true"' if cod == "en" else "",
                     voltar_url=f"{raiz}{prefixo}#projetos",
                     nav_links="".join(f'<a href="{h}">{escape(r)}</a>' for h, r in loc["nav"]))
            if "loja" in dados:
                L = dados["loja"]
                moeda = loc["moeda"]
                chave = "brl" if moeda == "BRL" else "usd"
                prods = []
                for p in L["produtos"]:
                    nome, tipo, desc, medidas = loc["produtos"][p["id"]]
                    prods.append(dict(id=p["id"], cat=p["cat"], nome=nome, tipo=tipo, desc=desc, medidas=medidas, preco=p[chave]))
                v["produtos_html"] = "".join(
                    f'<button type="button" class="produto" data-produto="{p["id"]}" data-cat="{p["cat"]}" aria-haspopup="dialog">'
                    f'<span class="produto-fig"><svg viewBox="0 0 200 200" aria-hidden="true">{MOVEIS[p["id"]]}</svg></span>'
                    f'<span class="produto-info"><span class="produto-nome">{escape(p["nome"])}</span>'
                    f'<span class="produto-preco">{preco(p["preco"], moeda)}</span></span>'
                    f'<span class="produto-tipo">{escape(p["tipo"])}</span></button>' for p in prods)
                v["amostras_html"] = "".join(
                    f'<div class="amostra"><i style="background:{m["cor"]}"></i><span>{escape(loc["madeiras"][m["id"]])}</span></div>'
                    for m in L["madeiras"])
                v["arte_cadeira"] = MOVEIS["cadeira"]
                loja = dict(moeda=moeda, acabamentos=loc["acabamentos"],
                            madeiras=[dict(id=m["id"], cor=m["cor"], nome=loc["madeiras"][m["id"]]) for m in L["madeiras"]],
                            produtos=[{k: p[k] for k in ("id", "nome", "tipo", "desc", "medidas", "preco")} for p in prods],
                            artes=MOVEIS, textos=dict(abrirCarrinho=loc["abrir_carrinho"], menos=loc["menos"], mais=loc["mais"], remover=loc["remover"]))
                v["dados_loja"] = json.dumps(loja, ensure_ascii=False).replace("</", "<\\/")
            faltando = set()

            def trocar(m):
                k = m.group(1)
                if k not in v:
                    faltando.add(k)
                    return m.group(0)
                return str(v[k])
            corpo = re.sub(r"\{\{(\w+)\}\}", trocar, conteudo)
            html = base_html.replace("{{conteudo}}", corpo.rstrip()).replace("{{acoes_topo}}", blocos["ACOES"]).replace("{{extra_final}}", blocos["FINAL"])
            html = re.sub(r"\{\{(\w+)\}\}", trocar, html)
            if faltando:
                sys.exit(f"ERRO [{slug}/{cod}]: chaves sem texto: {', '.join(sorted(faltando))}")
            destino = SITE / prefixo / "projetos" / slug / "index.html"
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_text(html, encoding="utf-8")
            print(f"OK  {destino}")


def construir():
    cfg = ler_json(SRC / "site.json")
    if PORTFOLIO:
        cfg.update(instagram="", whatsapp="", contato={})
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
        if PORTFOLIO:
            loc["contato_texto"] = loc["portfolio_contato_texto"]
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

        if PORTFOLIO:
            html = html.replace("<head>", '<head>\n  <meta name="robots" content="noindex, follow">', 1)
        destino = SITE / idi["caminho"] / "index.html"
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(html, encoding="utf-8")
        print(f"OK  {destino}")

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
    construir_projetos(cfg, idiomas)

    if PORTFOLIO:
        (SITE / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
        (SITE / "sitemap.xml").unlink(missing_ok=True)
        avisos = ["Versão portfólio: sem WhatsApp, Instagram e formulário (noindex)."]
    elif base:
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
