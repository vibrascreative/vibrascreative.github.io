/* ═════════════════════════════════════════════════════════════════════════
   VIBRAS Creative · mini.js — comportamento dos mini-sites conceituais
   1 menu · 2 entrada ao rolar · 3 planta que se desenha (Traço)
   4 filtros (galeria e coleção) · 5 agendamento (Calma) · 6 reserva (Navalha)
   7 formulário de contato de demonstração · 8 loja com carrinho (Nogal)
   Tudo é demonstração: nada é enviado nem cobrado.
   ═════════════════════════════════════════════════════════════════════════ */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lang = document.documentElement.lang || "pt-BR";
  const PT = lang.startsWith("pt");

  /* ── 1. Menu no celular ─────────────────────────────────────────────── */
  const menu = $(".mh-menu"), nav = $(".mh-nav");
  if (menu && nav) {
    const alternar = (abrir) => { menu.setAttribute("aria-expanded", String(abrir)); nav.classList.toggle("aberto", abrir); };
    menu.addEventListener("click", () => alternar(menu.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) alternar(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") alternar(false); });
  }

  /* ── 2. Elementos entram ao rolar ───────────────────────────────────── */
  const revs = $$("[data-rev] > *");
  revs.forEach((el, i) => { el.classList.add("rev"); el.style.setProperty("--k", [...el.parentElement.children].indexOf(el) % 6); });
  if (!reduzir && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revs.forEach((el) => io.observe(el));
  } else revs.forEach((el) => el.classList.add("visto"));

  /* ── 3. Planta que se desenha conforme a rolagem (Traço) ────────────── */
  const planta = $(".planta");
  if (planta && !reduzir) {
    let pedido = false;
    const medir = () => {
      pedido = false;
      const r = planta.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.9 + r.height * 0.4)));
      planta.style.setProperty("--p", p.toFixed(3));
    };
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(medir); } }, { passive: true });
    medir();
  }

  /* ── 4. Filtros (galeria da arquitetura e coleção da loja) ──────────── */
  $$("[data-filtros]").forEach((grupo) => {
    const alvo = $(grupo.dataset.filtros);
    grupo.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-filtro]");
      if (!chip) return;
      $$("[data-filtro]", grupo).forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      const f = chip.dataset.filtro;
      $$("[data-cat]", alvo).forEach((item) => { item.hidden = f !== "todos" && item.dataset.cat !== f; });
    });
  });

  /* Próximos dias úteis, com nome do dia no idioma da página */
  const proximosDias = (qtd, pularDomingo = true) => {
    const fmtDia = new Intl.DateTimeFormat(lang, { weekday: "short" });
    const fmtLongo = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" });
    const dias = [];
    const d = new Date(); d.setHours(12, 0, 0, 0);
    while (dias.length < qtd) {
      d.setDate(d.getDate() + 1);
      if (pularDomingo && d.getDay() === 0) continue;
      dias.push({ n: d.getDate(), curto: fmtDia.format(d).replace(".", ""), longo: fmtLongo.format(d), sabado: d.getDay() === 6 });
    }
    return dias;
  };
  /* Monta um grupo de escolha única com botões (role=radio) */
  const escolhaUnica = (caixa, itens, aoEscolher) => {
    caixa.replaceChildren(...itens.map((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = it.classe || "chip"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
      if (it.html) b.innerHTML = it.html; else b.textContent = it.rotulo;
      if (it.desativado) b.disabled = true;
      b.addEventListener("click", () => {
        $$("[role=radio]", caixa).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        aoEscolher(it);
      });
      return b;
    }));
  };
  const horarios = (inicio, fim, passo, ocupados = []) => {
    const lista = [];
    for (let m = inicio * 60; m <= fim * 60; m += passo) {
      const h = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      lista.push({ rotulo: PT ? h : formatarHoraEN(m), valor: h, desativado: ocupados.includes(h) });
    }
    return lista;
  };
  const formatarHoraEN = (m) => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0"); return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "AM" : "PM"}`; };
  const preencher = (modelo, dados) => modelo.replace(/\{(\w+)\}/g, (_, k) => dados[k] ?? "");

  /* ── 5. Agendamento (Maison Calma) e 6. Reserva (Navalha) ───────────── */
  $$("[data-agenda]").forEach((ag) => {
    const T = ag.dataset;
    const estado = { servico: null, dia: null, hora: null };
    const caixaDias = $("[data-dias]", ag), caixaHoras = $("[data-horas]", ag), caixaServ = $("[data-servicos]", ag);
    const botao = $("[data-confirmar]", ag), saida = $("[data-saida]", ag);
    const atualizar = () => { botao.disabled = !(estado.dia && estado.hora && (estado.servico || !caixaServ)); };
    const selServ = $("select", ag);
    if (selServ) { estado.servico = selServ.value; selServ.addEventListener("change", () => { estado.servico = selServ.value; }); }
    if (caixaServ) {
      escolhaUnica(caixaServ, $$("template[data-servico]", ag).map((t) => ({ rotulo: t.dataset.servico, html: t.innerHTML, classe: "chip" })),
        (it) => { estado.servico = it.rotulo; atualizar(); });
    }
    const dias = proximosDias(Number(T.qtdDias || 10));
    escolhaUnica(caixaDias, dias.map((d) => ({ ...d, classe: "chip dia", html: `<span>${d.curto}</span><b>${d.n}</b>` })), (d) => {
      estado.dia = d; estado.hora = null;
      // horários "ocupados" variam por dia, para a demonstração parecer real
      const ocupados = [["10:00", "14:30"], ["09:00", "11:00", "16:00"], ["13:00"], ["10:30", "15:00"]][d.n % 4];
      const fim = d.sabado ? 13 : Number(T.fim || 18);
      escolhaUnica(caixaHoras, horarios(Number(T.inicio || 9), fim, Number(T.passo || 60), ocupados), (h) => { estado.hora = h; atualizar(); });
      caixaHoras.closest("fieldset").hidden = false;
      atualizar();
    });
    ag.addEventListener("submit", (e) => {
      e.preventDefault();
      if (botao.disabled) return;
      saida.hidden = false;
      saida.innerHTML = `${preencher(T.ok, { servico: estado.servico || "", dia: estado.dia.longo, hora: estado.hora.rotulo })}<small>${T.demo}</small>`;
      saida.focus();
    });
  });

  /* ── 7. Formulário de contato de demonstração ───────────────────────── */
  $$("[data-form-demo]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    const saida = $("[data-saida]", f);
    if (!f.checkValidity()) { f.reportValidity(); return; }
    saida.hidden = false; saida.innerHTML = `${f.dataset.ok}<small>${f.dataset.demo}</small>`; saida.focus(); f.reset();
  }));

  /* ── 8. Loja com carrinho (Atelier Nogal) ───────────────────────────── */
  const dadosLoja = $("#dados-loja");
  if (dadosLoja) {
    const L = JSON.parse(dadosLoja.textContent);
    const moeda = new Intl.NumberFormat(lang, { style: "currency", currency: L.moeda, maximumFractionDigits: 0 });
    const CHAVE = "nogal-carrinho-" + L.moeda;
    let carrinho = [];
    try { carrinho = JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch (_) { carrinho = []; }
    const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(carrinho)); } catch (_) { /* modo privado */ } };
    const produto = (id) => L.produtos.find((p) => p.id === id);
    const madeira = (id) => L.madeiras.find((m) => m.id === id);
    const arte = (id, cor) => `<svg viewBox="0 0 200 200" style="--madeira:${cor}" aria-hidden="true">${L.artes[id]}</svg>`;

    // Janela do produto
    const janela = $("#janela-produto");
    const botaoCarrinho = $(".carrinho-botao");
    let atual = null;
    const abrirProduto = (id) => {
      const p = produto(id);
      atual = { id, madeira: L.madeiras[0].id, acabamento: L.acabamentos[0], qtd: 1 };
      $("[data-j-nome]", janela).textContent = p.nome;
      $("[data-j-tipo]", janela).textContent = p.tipo;
      $("[data-j-desc]", janela).textContent = p.desc;
      $("[data-j-medidas]", janela).textContent = p.medidas;
      $("[data-j-preco]", janela).textContent = moeda.format(p.preco);
      $("[data-j-arte]", janela).innerHTML = arte(id, L.madeiras[0].cor);
      escolhaUnica($("[data-j-madeiras]", janela), L.madeiras.map((m) => ({ ...m, classe: "madeira", rotulo: "" })), (m) => {
        atual.madeira = m.id;
        $("[data-j-arte] svg", janela).style.setProperty("--madeira", m.cor);
        $("[data-j-madeira-nome]", janela).textContent = m.nome;
      });
      $$("[data-j-madeiras] .madeira", janela).forEach((b, i) => { b.style.background = L.madeiras[i].cor; b.setAttribute("aria-label", L.madeiras[i].nome); });
      $("[data-j-madeiras] .madeira", janela).setAttribute("aria-checked", "true");
      $("[data-j-madeira-nome]", janela).textContent = L.madeiras[0].nome;
      escolhaUnica($("[data-j-acabamentos]", janela), L.acabamentos.map((a) => ({ rotulo: a })), (a) => { atual.acabamento = a.rotulo; });
      $("[data-j-acabamentos] .chip", janela).setAttribute("aria-checked", "true");
      $("[data-j-qtd]", janela).value = "1";
      janela.showModal();
    };
    $$("[data-produto]").forEach((b) => b.addEventListener("click", () => abrirProduto(b.dataset.produto)));
    $$("[data-qtd]", janela).forEach((b) => b.addEventListener("click", () => {
      atual.qtd = Math.min(9, Math.max(1, atual.qtd + Number(b.dataset.qtd)));
      $("[data-j-qtd]", janela).value = String(atual.qtd);
    }));
    $("[data-adicionar]", janela).addEventListener("click", () => {
      const igual = carrinho.find((i) => i.id === atual.id && i.madeira === atual.madeira && i.acabamento === atual.acabamento);
      if (igual) igual.qtd = Math.min(9, igual.qtd + atual.qtd); else carrinho.push({ ...atual });
      salvar(); desenhar(); janela.close();
      botaoCarrinho.classList.remove("pulou"); void botaoCarrinho.offsetWidth; botaoCarrinho.classList.add("pulou");
      abrirGaveta();
    });

    // Gaveta do carrinho
    const gaveta = $("#gaveta-carrinho");
    const lista = $(".gaveta-itens", gaveta), vazia = $(".gaveta-vazia", gaveta), total = $("[data-total]", gaveta);
    const finalizar = $("[data-finalizar]", gaveta), aviso = $("[data-aviso-final]", gaveta);
    const desenhar = () => {
      const qtd = carrinho.reduce((s, i) => s + i.qtd, 0);
      $("b", botaoCarrinho).textContent = String(qtd);
      botaoCarrinho.setAttribute("aria-label", preencher(L.textos.abrirCarrinho, { n: qtd }));
      vazia.hidden = carrinho.length > 0; finalizar.disabled = carrinho.length === 0;
      lista.replaceChildren(...carrinho.map((i, idx) => {
        const p = produto(i.id), m = madeira(i.madeira);
        const li = document.createElement("li");
        li.innerHTML = `<div class="mini-arte">${arte(i.id, m.cor)}</div>
          <div><b>${p.nome}</b><small>${m.nome} · ${i.acabamento}</small>
            <div class="qtd" style="margin-top:8px"><button type="button" data-m="-1" aria-label="${L.textos.menos}">−</button><output>${i.qtd}</output><button type="button" data-m="1" aria-label="${L.textos.mais}">+</button></div></div>
          <div style="text-align:right"><div>${moeda.format(p.preco * i.qtd)}</div><button type="button" class="remover">${L.textos.remover}</button></div>`;
        $$("[data-m]", li).forEach((b) => b.addEventListener("click", () => { i.qtd = Math.min(9, Math.max(1, i.qtd + Number(b.dataset.m))); salvar(); desenhar(); }));
        $(".remover", li).addEventListener("click", () => { carrinho.splice(idx, 1); salvar(); desenhar(); });
        return li;
      }));
      total.textContent = moeda.format(carrinho.reduce((s, i) => s + produto(i.id).preco * i.qtd, 0));
      aviso.hidden = true;
    };
    const abrirGaveta = () => { if (!gaveta.open) gaveta.showModal(); };
    botaoCarrinho.addEventListener("click", abrirGaveta);
    finalizar.addEventListener("click", () => { aviso.hidden = false; aviso.focus(); });
    $$(".janela").forEach((d) => {
      $(".fechar", d).addEventListener("click", () => d.close());
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    });
    desenhar();
  }
})();
