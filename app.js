/* ═══════════════════════════════════════════════════════════════════════
   VIBRAS Creative · app.js
   Sem bibliotecas. Cada bloco é independente e se desliga sozinho quando
   o elemento não existe, quando o usuário pede movimento reduzido ou
   quando a peça sai da tela (economiza bateria no celular).

   1 Ambiente · 2 Abertura em canvas · 3 Topo e menu · 4 Revelar e parallax
   4b–4d Estúdio e Serviços · 5 Projetos (galeria + visor em tela cheia)
   6 Experiência digital · 7 Processo · 7b Pontos fortes (acordeão)
   8 Idiomas · 9 Instagram · 10 Formulário
   ═══════════════════════════════════════════════════════════════════════ */
(() => {
  "use strict";

  /* ── 1. Ambiente ─────────────────────────────────────────────────────── */
  const S = window.SITE || {};
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  let reduzir = mqReduzir.matches;
  const toque = matchMedia("(pointer: coarse)").matches;
  const CHAMPANHE = [233, 212, 190];
  const rgba = (a) => `rgba(${CHAMPANHE[0]},${CHAMPANHE[1]},${CHAMPANHE[2]},${a})`;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const suave = (t) => t * t * (3 - 2 * t);                       // smoothstep
  const faixa = (p, de, ate) => clamp((p - de) / (ate - de));     // 0→1 dentro da faixa
  const dprMax = () => Math.min(window.devicePixelRatio || 1, toque ? 1.75 : 2);

  // Gerador pseudoaleatório com semente: a composição é sempre a mesma
  const semente = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  // Liga/desliga um laço de animação conforme visibilidade do elemento e da aba
  function laco(el, quadro) {
    let visivel = false, rodando = false;
    const passo = (t) => { if (!visivel || document.hidden) { rodando = false; return; } quadro(t); requestAnimationFrame(passo); };
    const iniciar = () => { if (!rodando && visivel && !document.hidden) { rodando = true; requestAnimationFrame(passo); } };
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; iniciar(); }, { rootMargin: "100px" }).observe(el);
    document.addEventListener("visibilitychange", iniciar);
    return { iniciar };
  }

  /* ── 2. Abertura: "a linha que vira forma" ───────────────────────────────
     p 0.00–0.30  fios de luz traçam a curva do V; o símbolo surge no foco
     p 0.30–0.62  a câmera atravessa o V; os fios se desdobram numa grade
     p 0.64–1.00  a grade se apaga e uma página se desenha sobre ela        */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas) {
    const ctx = canvas.getContext("2d");
    const momentos = [...cine.querySelectorAll(".momento")];
    const simbolo = new Image();
    simbolo.src = (document.querySelector(".marca-v") || {}).src || "";
    simbolo.onload = () => desenhar(atual);

    let W = 0, H = 0, dpr = 1, retrato = false;
    let fios = [], poeira = [], pagina = null;
    let alvo = 0, atual = 0, inicio = 0;
    const mouse = { x: 0, y: 0, ax: 0, ay: 0 };
    const M = 72; // pontos por fio

    function preparar() {
      dpr = dprMax();
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      retrato = H > W * 1.05;
      const pequeno = W < 760;

      // Página final (onde a grade se assenta)
      const pw = retrato ? W * 0.84 : Math.min(W * 0.7, 1120);
      const ph = retrato ? Math.min(H * 0.44, pw * 1.25) : Math.min(H * 0.48, pw * 0.56);
      const cx = retrato ? W / 2 : W * 0.56;
      const cy = retrato ? H * 0.36 : H * 0.375;
      pagina = { x: cx - pw / 2, y: cy - ph / 2, w: pw, h: ph, cx, cy };

      // Fios: metade vira coluna, metade vira linha da grade
      const cols = pequeno ? 6 : 12;
      const nV = cols + 1, nH = pequeno ? 9 : 15;
      const N = nV + nH;
      const ordem = [...Array(N).keys()].sort((a, b) => ((a * 7919) % N) - ((b * 7919) % N)); // embaralha estável
      const fx = retrato ? 0.5 : 0.6, fy = retrato ? 0.36 : 0.44;
      fios = ordem.map((k, i) => {
        const o = i / (N - 1) - 0.5;               // posição dentro do feixe
        const curva = [], grade = [];
        // Curva do V (bezier cúbica em coordenadas normalizadas → tela)
        const P = retrato
          ? [[-0.1, 0.62 + o * 0.22], [0.36, 0.72 + o * 0.06], [0.58, 0.12 + o * 0.12], [1.12, 0.06 + o * 0.24]]
          : [[-0.06, 0.8 + o * 0.2], [fx - 0.2, 0.9 + o * 0.05], [fx - 0.04, 0.2 + o * 0.12], [1.06, 0.1 + o * 0.24]];
        for (let j = 0; j < M; j++) {
          const t = j / (M - 1), u = 1 - t;
          const bx = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
          const by = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
          curva.push([bx * W, by * H]);
          if (k < nV) { // coluna
            const x = pagina.x + (pagina.w * k) / cols;
            grade.push([x, lerp(pagina.y - H * 0.08, pagina.y + pagina.h + H * 0.08, t)]);
          } else {      // linha
            const y = pagina.y + (pagina.h * (k - nV)) / (nH - 1);
            grade.push([lerp(pagina.x - W * 0.06, pagina.x + pagina.w + W * 0.06, t), y]);
          }
        }
        const brilho = Math.exp(-(o * o) / 0.012);
        return { curva, grade, o, brilho, atraso: Math.abs(o) * 0.08, prof: 0.5 + Math.abs(o) };
      });

      // Poeira de luz em 3 camadas de profundidade
      const rnd = semente(7);
      const qtd = pequeno ? 38 : 90;
      poeira = Array.from({ length: qtd }, () => ({ x: rnd(), y: rnd(), z: 0.25 + rnd() * 0.75, r: 0.4 + rnd() * 1.3, f: rnd() * 6.28 }));
      desenhar(atual);
    }

    // Traça só a fração [0, frac] de uma polilinha
    function polilinha(pts, frac) {
      const fim = frac * (pts.length - 1);
      const n = Math.floor(fim);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let j = 1; j <= n; j++) ctx.lineTo(pts[j][0], pts[j][1]);
      if (n < pts.length - 1) {
        const r = fim - n, a = pts[n], b = pts[n + 1];
        ctx.lineTo(lerp(a[0], b[0], r), lerp(a[1], b[1], r));
        return [lerp(a[0], b[0], r), lerp(a[1], b[1], r)];
      }
      return pts[pts.length - 1];
    }

    // Retângulo arredondado desenhado progressivamente (linha que vira forma)
    function caixa(x, y, w, h, r, frac, alfa, largura = 1) {
      if (frac <= 0) return;
      const per = 2 * (w + h);
      ctx.save();
      ctx.setLineDash([per * frac, per]);
      ctx.strokeStyle = rgba(alfa); ctx.lineWidth = largura;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
      ctx.restore();
    }
    function barra(x, y, w, h, frac, alfa) {
      if (frac <= 0) return;
      ctx.fillStyle = rgba(alfa);
      ctx.beginPath(); ctx.roundRect(x, y, w * suave(frac), h, h / 2); ctx.fill();
    }

    function desenhar(p, t = 0) {
      if (!W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // abertura automática: nos primeiros segundos o fio se traça sozinho até ~45%
      const intro = reduzir ? 1 : suave(clamp((t - inicio) / 2600));
      const A = Math.max(suave(faixa(p, 0.0, 0.26)), intro * 0.5 * (1 - faixa(p, 0.3, 0.4)));   // traçado da curva
      const B = suave(faixa(p, 0.3, 0.62));   // curva → grade
      const C = suave(faixa(p, 0.64, 0.95));  // grade → página
      const mx = mouse.ax, my = mouse.ay;

      // câmera: leve aproximação + resposta ao mouse
      const zoom = 1 + 0.05 * p;
      ctx.translate(W / 2 + mx * 10, H / 2 + my * 8);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);

      // poeira (profundidade): sobe com a rolagem, deriva com o tempo
      ctx.globalCompositeOperation = "lighter";
      for (const d of poeira) {
        const x = ((d.x + Math.sin(t * 0.00012 + d.f) * 0.01 + mx * 0.012 * d.z) % 1 + 1) % 1;
        const y = ((d.y - p * 0.5 * d.z + Math.cos(t * 0.0001 + d.f) * 0.008 + my * 0.01 * d.z) % 1 + 1) % 1;
        const cint = 0.5 + 0.5 * Math.sin(t * 0.0015 + d.f * 3);
        ctx.fillStyle = rgba((0.08 + 0.32 * d.z) * (0.6 + 0.4 * cint) * (1 - C * 0.5));
        ctx.beginPath(); ctx.arc(x * W, y * H, d.r * d.z * 1.4, 0, 6.283); ctx.fill();
      }

      // símbolo V: surge no foco e é atravessado pela câmera
      if (simbolo.complete && simbolo.naturalWidth) {
        const surgir = Math.max(suave(faixa(p, 0.05, 0.24)), intro * 0.55);
        const atravessar = faixa(p, 0.26, 0.5);
        const alfa = surgir * (1 - suave(atravessar));
        if (alfa > 0.005) {
          const base = Math.min(W, H) * (retrato ? 0.42 : 0.36);
          const esc = (0.92 + 0.08 * surgir) * (1 + atravessar * atravessar * 5);
          const w = base * esc, h = w * (simbolo.naturalHeight / simbolo.naturalWidth);
          const cx = retrato ? W * 0.5 : W * 0.6, cy = retrato ? H * 0.3 : H * 0.44;
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = alfa * 0.92;
          ctx.drawImage(simbolo, cx - w / 2 + mx * 6, cy - h / 2 + my * 6, w, h);
          ctx.globalAlpha = 1;
        }
      }

      // fios
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      const tmp = new Array(M);
      for (const f of fios) {
        const rev = suave(clamp((A * 1.15 - f.atraso) / (1 - f.atraso * 0.5)));
        if (rev <= 0) continue;
        const Bf = suave(clamp(faixa(p, 0.3, 0.62) * 1.5 - f.atraso * 4));
        const ondula = (1 - Bf) * 4;
        for (let j = 0; j < M; j++) {
          const c = f.curva[j], g = f.grade[j];
          const w = Math.sin(j * 0.18 + t * 0.0009 + f.o * 9) * ondula;
          tmp[j] = [lerp(c[0], g[0], Bf) + mx * 6 * f.prof, lerp(c[1], g[1], Bf) + w + my * 5 * f.prof];
        }
        const alfaCurva = 0.1 + 0.62 * f.brilho;
        const alfa = lerp(alfaCurva, 0.2, B) * lerp(1, 0.32, C);
        // halo largo e fraco + traço fino: brilho sem custo de shadowBlur
        if (f.brilho > 0.5 && C < 1) {
          ctx.strokeStyle = rgba(alfa * 0.22 * (1 - C)); ctx.lineWidth = 7;
          polilinha(tmp, rev); ctx.stroke();
        }
        ctx.strokeStyle = rgba(alfa); ctx.lineWidth = lerp(f.brilho > 0.5 ? 1.5 : 0.8, 0.7, B);
        const cabeca = polilinha(tmp, rev); ctx.stroke();
        if (rev < 0.999 && f.brilho > 0.3) { // ponta luminosa enquanto o fio é traçado
          const g = ctx.createRadialGradient(cabeca[0], cabeca[1], 0, cabeca[0], cabeca[1], 18);
          g.addColorStop(0, rgba(0.85 * f.brilho)); g.addColorStop(1, rgba(0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cabeca[0], cabeca[1], 18, 0, 6.283); ctx.fill();
        }
      }

      // página: a forma que nasce da linha
      if (C > 0) {
        ctx.globalCompositeOperation = "source-over";
        const { x, y, w, h } = pagina;
        const e = (de, ate) => suave(faixa(C, de, ate));
        const u = w / 12;                    // unidade de coluna
        const vert = retrato;
        caixa(x, y, w, h, 10, e(0, 0.45), 0.55, 1.2);
        // navegação
        barra(x + u * 0.6, y + h * 0.07, u * 1.4, Math.max(3, h * 0.012), e(0.2, 0.45), 0.75);
        for (let k = 0; k < 3; k++) barra(x + w - u * (0.6 + 1.3 * (k + 1)), y + h * 0.07, u * 0.9, Math.max(2, h * 0.008), e(0.25 + k * 0.05, 0.5 + k * 0.05), 0.35);
        if (!vert) {
          // título (2 linhas) + texto + botão à esquerda; imagem à direita
          barra(x + u * 0.6, y + h * 0.3, u * 5.2, h * 0.075, e(0.3, 0.62), 0.9);
          barra(x + u * 0.6, y + h * 0.42, u * 3.8, h * 0.075, e(0.36, 0.68), 0.9);
          for (let k = 0; k < 3; k++) barra(x + u * 0.6, y + h * (0.58 + k * 0.05), u * (4.6 - k * 0.9), Math.max(2, h * 0.012), e(0.45 + k * 0.04, 0.75 + k * 0.04), 0.35);
          caixa(x + u * 0.6, y + h * 0.78, u * 1.9, h * 0.08, h * 0.04, e(0.55, 0.85), 0.8, 1.2);
          caixa(x + u * 6.6, y + h * 0.2, u * 4.8, h * 0.68, 6, e(0.3, 0.7), 0.4);
          curvaV(x + u * 6.6, y + h * 0.2, u * 4.8, h * 0.68, e(0.5, 1));
        } else {
          caixa(x + u * 0.8, y + h * 0.15, w - u * 1.6, h * 0.4, 6, e(0.3, 0.7), 0.4);
          curvaV(x + u * 0.8, y + h * 0.15, w - u * 1.6, h * 0.4, e(0.5, 1));
          barra(x + u * 0.8, y + h * 0.62, u * 9, h * 0.05, e(0.4, 0.7), 0.9);
          barra(x + u * 0.8, y + h * 0.7, u * 6.5, h * 0.05, e(0.45, 0.75), 0.9);
          for (let k = 0; k < 2; k++) barra(x + u * 0.8, y + h * (0.8 + k * 0.04), u * (8 - k * 2), Math.max(2, h * 0.01), e(0.5 + k * 0.05, 0.8), 0.35);
          caixa(x + u * 0.8, y + h * 0.89, u * 3.4, h * 0.06, h * 0.03, e(0.6, 0.9), 0.8, 1.2);
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
    }

    // A curva do V reaparece dentro da "imagem" da página: o fio virou conteúdo
    function curvaV(x, y, w, h, frac) {
      if (frac <= 0) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) {
        const o = (i - 3) / 3;
        const pts = [];
        for (let j = 0; j < 40; j++) {
          const t = j / 39, u = 1 - t;
          const px = u * u * u * -0.05 + 3 * u * u * t * 0.4 + 3 * u * t * t * 0.55 + t * t * t * 1.05;
          const py = u * u * u * (0.85 + o * 0.08) + 3 * u * u * t * 0.95 + 3 * u * t * t * (0.15 + o * 0.06) + t * t * t * (0.1 + o * 0.1);
          pts.push([x + px * w, y + py * h]);
        }
        ctx.strokeStyle = rgba(i === 3 ? 0.85 : 0.22); ctx.lineWidth = i === 3 ? 1.4 : 0.8;
        polilinha(pts, frac); ctx.stroke();
      }
      ctx.restore();
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return clamp(-r.top / (curso || 1));
    };
    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };

    if (!toque) addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
    new ResizeObserver(preparar).observe(canvas);

    if (reduzir) {
      // Quadro estático com o V e os fios já traçados; só o primeiro texto aparece
      atual = 0.27; atualizarMomentos(0);
    } else {
      laco(cine, (t) => {
        if (!inicio) inicio = t;
        alvo = progresso();
        atual += (alvo - atual) * 0.12;          // inércia de câmera: sensação de filme
        if (Math.abs(alvo - atual) < 0.0004) atual = alvo;
        mouse.ax += (mouse.x - mouse.ax) * 0.05; mouse.ay += (mouse.y - mouse.ay) * 0.05;
        desenhar(atual, t);
        atualizarMomentos(atual);
      });
    }
  }

  /* ── 3. Topo, menu do celular e seção ativa ──────────────────────────── */
  const topo = document.querySelector(".topo");
  const menu = document.getElementById("menu");
  const botaoMenu = document.querySelector(".menu-botao");
  addEventListener("scroll", () => topo && topo.classList.toggle("rolou", scrollY > 40), { passive: true });

  if (menu && botaoMenu) {
    const rotulo = botaoMenu.querySelector(".sr");
    const alternar = (abrir) => {
      botaoMenu.setAttribute("aria-expanded", String(abrir));
      menu.classList.toggle("aberto", abrir);
      document.body.classList.toggle("menu-aberto", abrir);
      rotulo.textContent = abrir ? botaoMenu.dataset.fechar : botaoMenu.dataset.abrir;
      if (abrir) menu.querySelector("a").focus(); else botaoMenu.focus({ preventScroll: true });
    };
    botaoMenu.addEventListener("click", () => alternar(botaoMenu.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => { if (e.target.closest("a") && menu.classList.contains("aberto")) alternar(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("aberto")) alternar(false); });
  }

  if (menu) {
    const links = new Map([...menu.querySelectorAll('a[href^="#"]')].map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const a = links.get(e.target.id);
      if (a && e.isIntersecting) { links.forEach((l) => l.removeAttribute("aria-current")); a.setAttribute("aria-current", "true"); }
    }), { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((_, id) => { const s = document.getElementById(id); s && io.observe(s); });
  }

  /* ── 4. Revelar ao rolar + parallax das artes ────────────────────────── */
  const revelar = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); revelar.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll(".revelar, .arte--svg").forEach((el) => revelar.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  const artes = [...document.querySelectorAll(".arte")];
  if (artes.length && !reduzir) {
    let pedido = false;
    const mover = () => {
      pedido = false;
      const amp = innerWidth < 900 ? 24 : 60;
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -amp).toFixed(1)}px, 0)`;
      }
    };
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(mover); } }, { passive: true });
    mover();
  }

  /* ── 4b. Estúdio: o feixe de fios se curva e se abre com a rolagem ──── */
  const estudio = document.getElementById("estudio");
  const fiosEst = estudio ? [...estudio.querySelectorAll(".arte--viva .fio")] : [];
  if (fiosEst.length && !reduzir) {
    const n = fiosEst.length;
    let pedido = false;
    const curvar = () => {
      pedido = false;
      const r = estudio.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const s = clamp((innerHeight - r.top) / (innerHeight + r.height)); // 0 entrando → 1 saindo
      const dobra = s - 0.5, abre = 0.55 + 0.9 * s;
      // mesma curva de src/build.py → svg_estudio, agora com dobra e abertura variáveis
      fiosEst.forEach((f, i) => {
        const t = i / (n - 1), tc = t - 0.5;
        f.setAttribute("d",
          `M${(40 + t * 30).toFixed(1)} ${(710 + tc * 140 * abre).toFixed(1)} ` +
          `C${(330 - t * 40 + dobra * 90).toFixed(1)} ${(705 - tc * 30 * abre + dobra * 70).toFixed(1)} ` +
          `${(445 + tc * 30 - dobra * 90).toFixed(1)} ${(225 + tc * 110 * abre - dobra * 110).toFixed(1)} ` +
          `800 ${(205 + tc * 190 * abre).toFixed(1)}`);
      });
    };
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(curvar); } }, { passive: true });
    curvar();
  }

  /* ── 4c. Estúdio: "Pensado para…" gira pelos nichos atendidos ─────────── */
  const giro = document.querySelector(".nichos-giro");
  if (giro) {
    const spans = (giro.dataset.itens || "").split("|").filter(Boolean).map((txt) => {
      const el = document.createElement("span"); el.textContent = txt; return el;
    });
    giro.replaceChildren(...spans);
    if (spans.length) spans[0].classList.add("ativo");
    if (!reduzir && spans.length > 1) {
      let k = 0, timer = 0;
      const passo = () => {
        const sai = spans[k];
        sai.classList.replace("ativo", "saiu");
        setTimeout(() => sai.classList.remove("saiu"), 950); // volta para baixo, invisível
        k = (k + 1) % spans.length;
        spans[k].classList.add("ativo");
      };
      // só gira enquanto está na tela
      new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = setInterval(passo, 2600); }).observe(giro);
    }
  }

  /* ── 4d. Serviços: o cartão no centro da tela acende e traça seu desenho ─ */
  const servicosEls = [...document.querySelectorAll(".servico")];
  if (servicosEls.length && !reduzir) {
    const foco = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("foco", e.isIntersecting)),
      { rootMargin: "-38% 0px -38% 0px" });
    servicosEls.forEach((el) => foco.observe(el));
  }

  /* ── 5. Projetos: galeria horizontal ─────────────────────────────────────
     Desktop (≥1024px, com movimento): a seção prende e a rolagem vertical
     anda o trilho. Tablet/celular ou movimento reduzido: carrossel nativo. */
  const projetos = document.querySelector(".projetos");
  if (projetos) {
    const trilho = projetos.querySelector(".trilho");
    const barraP = projetos.querySelector(".projetos-progresso");
    const telas = [...projetos.querySelectorAll(".tela")];
    const mqFixo = matchMedia("(min-width: 1024px)");
    let fixo = false, distancia = 0, pedido = false;

    // Inclinação 3D conforme a posição + o mini-site mais central "toca" (rola por dentro)
    const inclinar = () => {
      let central = null, menor = Infinity;
      for (const t of telas) {
        const r = t.getBoundingClientRect();
        const d = r.left + r.width / 2 - innerWidth / 2;
        t.style.setProperty("--ry", `${(clamp(d / innerWidth, -1, 1) * -14).toFixed(2)}deg`);
        if (r.bottom > 0 && r.top < innerHeight && Math.abs(d) < menor) { menor = Math.abs(d); central = t; }
      }
      for (const t of telas) t.classList.toggle("tocando", t === central && menor < innerWidth * 0.3);
    };
    const medir = () => {
      fixo = mqFixo.matches && !reduzir;
      projetos.classList.toggle("fixo", fixo);
      trilho.style.transform = "";
      if (fixo) {
        distancia = Math.max(0, trilho.scrollWidth - innerWidth);
        projetos.style.setProperty("--altura-fixo", `${innerHeight + distancia * 1.1}px`);
      } else projetos.style.removeProperty("--altura-fixo");
      atualizar();
    };
    const atualizar = () => {
      pedido = false;
      let p;
      if (fixo) {
        const r = projetos.getBoundingClientRect();
        p = clamp(-r.top / ((projetos.offsetHeight - innerHeight) || 1));
        trilho.style.transform = `translate3d(${(-p * distancia).toFixed(1)}px,0,0)`;
      } else {
        p = trilho.scrollLeft / ((trilho.scrollWidth - trilho.clientWidth) || 1);
      }
      barraP.style.setProperty("--p", p.toFixed(4));
      if (!reduzir) inclinar();
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } };
    addEventListener("scroll", pedir, { passive: true });
    trilho.addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", medir);
    mqFixo.addEventListener("change", medir);
    // Teclado: no modo fixo as setas rolam a página (o trilho acompanha)
    trilho.addEventListener("keydown", (e) => {
      if (!fixo || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      e.preventDefault();
      scrollBy({ top: (e.key === "ArrowRight" ? 1 : -1) * (distancia / telas.length) * 1.1, behavior: reduzir ? "auto" : "smooth" });
    });
    document.fonts && document.fonts.ready.then(medir);
    medir();

    // Visor: "Ver projeto" (ou clique na tela) abre o mini-site em tela cheia para rolar à vontade
    const visor = document.querySelector(".visor");
    if (visor && typeof visor.showModal === "function") {
      const palco = visor.querySelector(".visor-palco");
      const titulo = visor.querySelector("#visor-titulo");
      const abrir = (art) => {
        const copia = art.querySelector(".tela").cloneNode(true);
        copia.classList.remove("tocando");
        copia.removeAttribute("aria-hidden");
        copia.style.removeProperty("--ry");
        copia.querySelectorAll("img").forEach((im) => { im.loading = "eager"; }); // fotos já carregam ao abrir
        const corpo = copia.querySelector(".tela-corpo");
        corpo.tabIndex = 0;                          // rolável pelo teclado também
        palco.replaceChildren(copia);
        titulo.textContent = art.querySelector("h3").textContent;
        document.body.classList.add("visor-aberto");
        visor.showModal();
        corpo.scrollTop = 0;
        animarMiniSite(corpo);
      };

      // Rolagem própria do mini-site: progresso, entrada dos elementos e variáveis da animação do nicho
      const barraVisor = visor.querySelector(".visor-progresso span");
      let observador = null, aoRolar = null, corpoAtual = null;
      const REVELAVEIS = ".mk-tela:not(:first-child) > *, .mk-cards > *, .mk-galeria > *, .mk-lista > li, " +
                         ".mk-colecao > *, .mk-passos > li, .mk-amostras > *, .mk-horas > *";
      const animarMiniSite = (corpo) => {
        const paginas = [...corpo.querySelectorAll(".mk-tela")];
        let pedido = false;
        const medirRolagem = () => {
          pedido = false;
          const h = corpo.clientHeight, max = corpo.scrollHeight - h;
          barraVisor.style.transform = `scaleX(${max > 0 ? (corpo.scrollTop / max).toFixed(4) : 0})`;
          for (const pg of paginas) {
            const topo = pg.offsetTop - corpo.scrollTop;       // posição da tela dentro do mini-site
            pg.style.setProperty("--lp", clamp((h - topo) / pg.offsetHeight).toFixed(3));
            pg.style.setProperty("--sai", clamp(-topo / pg.offsetHeight).toFixed(3));
          }
        };
        aoRolar = () => { if (!pedido) { pedido = true; requestAnimationFrame(medirRolagem); } };
        corpoAtual = corpo;
        corpo.addEventListener("scroll", aoRolar, { passive: true });
        medirRolagem();
        if (reduzir) return;                                  // sem movimento: tudo já visível
        observador = new IntersectionObserver((es) => es.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("visto"); observador.unobserve(e.target); }
        }), { root: corpo, threshold: 0.15 });
        const vistos = new Set();
        corpo.querySelectorAll(REVELAVEIS).forEach((el) => {
          if (vistos.has(el) || el.querySelector(".mk-r")) return;
          vistos.add(el);
          el.classList.add("mk-r");
          el.style.setProperty("--k", [...el.parentElement.children].indexOf(el)); // entrada em sequência
          observador.observe(el);
        });
      };
      projetos.querySelectorAll(".projeto").forEach((art) => {
        art.querySelector(".tela").addEventListener("click", () => abrir(art));
      });
      visor.querySelector(".visor-fechar").addEventListener("click", () => visor.close());
      visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); }); // clique fora fecha
      visor.addEventListener("close", () => {
        document.body.classList.remove("visor-aberto");
        if (observador) observador.disconnect();
        if (corpoAtual && aoRolar) corpoAtual.removeEventListener("scroll", aoRolar);
        barraVisor.style.transform = "scaleX(0)";
        palco.replaceChildren();
      });
    }
  }

  /* ── 6. Experiência digital: fios em camadas que reagem ao toque ─────── */
  const peca = document.querySelector(".peca");
  const pcanvas = peca && peca.querySelector(".peca-canvas");
  const pausa = document.querySelector(".exp-pausa");
  if (peca && pcanvas) {
    const ctx = pcanvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, linhas = [];
    let pausado = reduzir, tempo = 0, ultimo = 0, ativoEm = -1e9;
    const ponto = { x: 0.62, y: 0.45, ax: 0.62, ay: 0.45, forca: 0, alvoForca: 0 };

    const preparar = () => {
      dpr = dprMax();
      W = pcanvas.clientWidth; H = pcanvas.clientHeight;
      pcanvas.width = Math.round(W * dpr); pcanvas.height = Math.round(H * dpr);
      const n = W < 560 ? 20 : 30;
      linhas = Array.from({ length: n }, (_, i) => ({
        y: 0.1 + (0.8 * i) / (n - 1),
        z: [0.35, 0.65, 1][i % 3],          // 3 camadas de profundidade
        fase: i * 0.7,
      })).sort((a, b) => a.z - b.z);       // fundo primeiro
      desenhar();
    };

    const desenhar = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      const K = W < 560 ? 60 : 90;
      const px = ponto.ax * W, py = ponto.ay * H, sig = Math.min(W, H) * 0.22;
      for (const L of linhas) {
        const desloc = (ponto.ax - 0.5) * 26 * L.z;     // parallax por camada
        ctx.beginPath();
        for (let j = 0; j <= K; j++) {
          const x = (j / K) * W;
          let y = L.y * H + Math.sin(j * 0.09 + tempo * 0.0006 * (0.6 + L.z) + L.fase) * 10 * L.z
                          + Math.sin(j * 0.031 - tempo * 0.0003 + L.fase * 0.5) * 16 * L.z;
          const dx = x - px, dy = y - py;
          const inf = Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig)) * ponto.forca;
          y += (dy / Math.sqrt(dy * dy + 400)) * inf * 46 * L.z; // lente suave: os fios se abrem ao redor do cursor
          j ? ctx.lineTo(x + desloc, y) : ctx.moveTo(x + desloc, y);
        }
        ctx.strokeStyle = rgba(0.1 + 0.5 * L.z * L.z);
        ctx.lineWidth = 0.6 + 0.7 * L.z;
        ctx.stroke();
      }
      // ponto de luz no foco
      const g = ctx.createRadialGradient(px, py, 0, px, py, sig * 0.9);
      g.addColorStop(0, rgba(0.16 * ponto.forca + 0.03)); g.addColorStop(1, rgba(0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    };

    const mover = (e) => {
      const r = pcanvas.getBoundingClientRect();
      ponto.x = clamp((e.clientX - r.left) / r.width); ponto.y = clamp((e.clientY - r.top) / r.height);
      ponto.alvoForca = 1; ativoEm = performance.now(); peca.classList.add("tocou");
      if (pausado) { ponto.ax = ponto.x; ponto.ay = ponto.y; ponto.forca = 1; desenhar(); }
    };
    peca.addEventListener("pointermove", mover, { passive: true });
    peca.addEventListener("pointerdown", mover, { passive: true });
    peca.addEventListener("pointerleave", () => (ponto.alvoForca = 0));

    const ctrl = laco(peca, (t) => {
      if (pausado) return;
      const dt = Math.min(48, t - (ultimo || t)); ultimo = t; tempo += dt;
      // sem interação, o foco passeia sozinho para a peça se apresentar
      if (t - ativoEm > 2500) {
        ponto.x = 0.5 + Math.sin(tempo * 0.00031) * 0.32; ponto.y = 0.5 + Math.sin(tempo * 0.00047) * 0.25; ponto.alvoForca = 0.75;
      }
      ponto.ax += (ponto.x - ponto.ax) * 0.08; ponto.ay += (ponto.y - ponto.ay) * 0.08;
      ponto.forca += (ponto.alvoForca - ponto.forca) * 0.06;
      desenhar();
    });
    new ResizeObserver(preparar).observe(pcanvas);

    if (pausa) {
      const marcar = () => {
        pausa.setAttribute("aria-pressed", String(pausado));
        pausa.textContent = pausado ? pausa.dataset.retomar : pausa.dataset.pausar;
      };
      pausa.addEventListener("click", () => { pausado = !pausado; ultimo = 0; marcar(); if (!pausado) ctrl.iniciar(); });
      marcar();
    }
  }

  /* ── 7. Processo: linha de progresso e etapa ativa ───────────────────── */
  const passos = document.querySelector(".passos");
  if (passos && !reduzir) {
    const itens = [...passos.children];
    let pedido = false;
    const atualizar = () => {
      pedido = false;
      const linha = innerHeight * 0.62;
      const r = passos.getBoundingClientRect();
      passos.style.setProperty("--prog", clamp((linha - r.top) / r.height).toFixed(3));
      for (const li of itens) li.classList.toggle("ativo", li.getBoundingClientRect().top < linha);
    };
    addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } }, { passive: true });
    atualizar();
  }

  /* ── 7b. Pontos fortes: acordeão, um aberto por vez ─────────────────── */
  const difs = [...document.querySelectorAll(".dif")];
  difs.forEach((li) => {
    const botao = li.querySelector(".dif-botao");
    botao.addEventListener("click", () => {
      const abrir = !li.classList.contains("aberto");
      difs.forEach((o) => { o.classList.remove("aberto"); o.querySelector(".dif-botao").setAttribute("aria-expanded", "false"); });
      if (abrir) { li.classList.add("aberto"); botao.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ── 8. Idiomas: troca e continua exatamente na parte que está na tela ───
     No clique, mede a seção visível e quanto dela já foi rolado; a página do
     outro idioma abre nessa seção (#id) e ajusta a posição fina ao carregar. */
  const secoes = [...document.querySelectorAll("main > section[id]")];
  const LINHA = 0.35; // referência: 35% da altura da tela
  const posicaoAtual = () => {
    const y = innerHeight * LINHA;
    let atual = null;
    for (const sec of secoes) if (sec.getBoundingClientRect().top <= y) atual = sec;
    if (!atual) return null;
    const r = atual.getBoundingClientRect();
    return { id: atual.id, frac: clamp((y - r.top) / (r.height || 1)) };
  };
  document.querySelectorAll("[data-idioma]").forEach((a) => a.addEventListener("click", () => {
    try { localStorage.setItem("vibra-idioma", a.getAttribute("hreflang")); } catch (_) { /* modo privado */ }
    const base = a.href.split("#")[0];
    const pos = posicaoAtual();
    if (!pos || (pos.id === "inicio" && scrollY < 20)) { a.href = base; return; } // no topo: abre no topo
    try { sessionStorage.setItem("vibra-posicao", JSON.stringify(pos)); } catch (_) { /* sem storage: só a seção */ }
    a.href = `${base}#${pos.id}`;
  }));
  const restaurar = () => {
    let pos = null;
    try { pos = JSON.parse(sessionStorage.getItem("vibra-posicao") || "null"); sessionStorage.removeItem("vibra-posicao"); } catch (_) { return; }
    if (!pos || location.hash.slice(1) !== pos.id) return;
    const sec = document.getElementById(pos.id);
    if (!sec) return;
    const r = sec.getBoundingClientRect();
    scrollTo({ top: Math.max(0, scrollY + r.top + pos.frac * r.height - innerHeight * LINHA), behavior: "instant" });
  };
  const carregou = new Promise((ok) => (document.readyState === "complete" ? ok() : addEventListener("load", ok, { once: true })));
  Promise.all([carregou, document.fonts ? document.fonts.ready : null]).then(() => requestAnimationFrame(restaurar));

  /* ── 9. Instagram: enquanto o link não for configurado, nada quebra ──── */
  document.querySelectorAll("[data-instagram]").forEach((a) => {
    if (S.instagram) { a.href = S.instagram; return; }
    a.addEventListener("click", (e) => { e.preventDefault(); console.info("[VIBRAS] Link do Instagram pendente em src/site.json"); });
  });

  /* ── 9b. WhatsApp flutuante: aparece depois da abertura, some no Contato ── */
  const zap = document.querySelector(".whats-flutuante");
  const abertura = document.getElementById("inicio");
  const contatoSec = document.getElementById("contato");
  if (zap && !zap.hidden && abertura) {
    let noContato = false;
    const atualizarZap = () => {
      const passou = abertura.getBoundingClientRect().bottom < innerHeight * 0.6;
      zap.classList.toggle("visivel", passou && !noContato);
    };
    if (contatoSec) new IntersectionObserver(([e]) => { noContato = e.isIntersecting; atualizarZap(); }, { threshold: 0.2 }).observe(contatoSec);
    addEventListener("scroll", atualizarZap, { passive: true });
    atualizarZap();
  }

  /* ── 10. Formulário curto → e-mail (FormSubmit ou Web3Forms) ─────────── */
  const form = document.querySelector(".form");
  if (form) {
    const status = form.querySelector(".form-status");
    const botao = form.querySelector("button[type=submit]");
    const T = form.dataset;
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };
    const contato = S.contato || {};

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (form.elements._honey.value) return; // robô
      let valido = true;
      form.querySelectorAll("[required]").forEach((c) => {
        const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim()) : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        c.setAttribute("aria-invalid", String(!ok));
        if (!ok) valido = false;
      });
      if (!valido) { form.querySelector('[aria-invalid="true"]').focus(); return avisar(T.validar, "falha"); }
      if (!contato.email && !contato.web3formsChave) return avisar(T.config, "falha");

      const dados = Object.fromEntries(new FormData(form));
      delete dados._honey;
      dados.idioma = document.documentElement.lang;
      let url, corpo;
      if (contato.web3formsChave) {
        url = "https://api.web3forms.com/submit";
        corpo = { access_key: contato.web3formsChave, subject: T.assunto, from_name: S.nome, ...dados };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(contato.email)}`;
        corpo = { _subject: T.assunto, _template: "table", _captcha: "false", ...dados };
      }

      botao.disabled = true;
      avisar(T.enviando);
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(corpo),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        form.reset();
        avisar(T.ok, "ok");
      } catch (e) {
        console.warn("[VIBRAS] Falha no envio do formulário:", e);
        avisar(T.falha, "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }

  mqReduzir.addEventListener("change", () => location.reload());
})();
