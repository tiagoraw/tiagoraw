const raiz = document.documentElement;
const guarda = {
  ler() { try { return localStorage.getItem('aviso-fechado'); } catch { return null; } },
  gravar(v) { try { localStorage.setItem('aviso-fechado', v); } catch {} }
};

const aviso = document.querySelector('.aviso');
if (aviso) {
  const texto = aviso.querySelector('a').textContent;
  if (guarda.ler() === texto) raiz.classList.add('sem-aviso');
  aviso.querySelector('button').addEventListener('click', () => { raiz.classList.add('sem-aviso'); guarda.gravar(texto); });
}

const abre = document.querySelector('.abre-menu');
if (abre) {
  const menu = aberto => { document.body.classList.toggle('menu-aberto', aberto); abre.setAttribute('aria-expanded', aberto); };
  abre.addEventListener('click', () => menu(abre.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) { menu(false); abre.focus(); } });
  matchMedia('(min-width: 1024px)').addEventListener('change', () => menu(false));
}

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
raiz.classList.add('com-js');

// A sala: o fundo da página assume a cor da foto que está no meio da tela.
const luzes = [...document.querySelectorAll('.ar i')];
const pintar = lista => {
  const [base, ...cores] = lista.split(' ');
  document.body.style.setProperty('--sala', base);
  luzes.forEach((l, i) => l.style.setProperty('--luz', cores[i % 4 % cores.length]));
};
let naFrente = null;
const olho = new IntersectionObserver(vistos => vistos.forEach(v => {
  if (v.isIntersecting) { naFrente = v.target; pintar(naFrente.dataset.sala); }
}), { rootMargin: '-50% 0px -50% 0px' });
if (document.body.classList.contains('escuro')) document.querySelectorAll('[data-sala]').forEach(x => olho.observe(x));
const mudarCor = (lugar, cor) => { lugar.dataset.sala = cor; if (naFrente === lugar) pintar(cor); };

// Na loja, o produto em que a pessoa está tinge o ambiente.
document.querySelectorAll('[data-tom]').forEach(x => ['pointerenter', 'focusin'].forEach(e => x.addEventListener(e, () => pintar(x.dataset.tom))));

// O fundo responde: a luz segue o mouse ou o dedo com atraso, e as manchas se deslocam em profundidades diferentes.
{
  const vidros = new Set(), alvo = { x: innerWidth * 0.7, y: innerHeight * 0.3 }, luz = { ...alvo };
  const vistos = new IntersectionObserver(l => l.forEach(v => v.isIntersecting ? vidros.add(v.target) : vidros.delete(v.target)));
  document.querySelectorAll('.vidro').forEach(v => vistos.observe(v));
  const acima = document.querySelector('.ar')?.offsetTop || 0;
  const fundura = [0.1, -0.14, 0.2, -0.08];
  let andando = false;
  const passo = () => {
    luz.x += (alvo.x - luz.x) * 0.07; luz.y += (alvo.y - luz.y) * 0.07;
    const dx = luz.x - innerWidth / 2, dy = luz.y - innerHeight / 2, giro = Math.sin(scrollY / 900) * innerHeight * 0.22;
    luzes.forEach((l, i) => { l.style.translate = i === 4 ? `${luz.x}px ${luz.y - acima}px` : `${dx * fundura[i]}px ${dy * fundura[i] + (i % 2 ? giro : -giro)}px`; });
    andando = Math.hypot(alvo.x - luz.x, alvo.y - luz.y) > 0.5;
    if (andando) requestAnimationFrame(passo);
  };
  const acordar = () => { if (!andando) { andando = true; requestAnimationFrame(passo); } };
  const seguir = e => {
    const p = e.touches ? e.touches[0] : e;
    if (!calmo) { alvo.x = p.clientX; alvo.y = p.clientY; acordar(); }
    const medidas = [...vidros].map(v => [v, v.getBoundingClientRect()]);
    medidas.forEach(([v, r]) => { v.style.setProperty('--mx', `${p.clientX - r.left}px`); v.style.setProperty('--my', `${p.clientY - r.top}px`); });
  };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') seguir(e); }, { passive: true });
  addEventListener('touchstart', seguir, { passive: true });
  addEventListener('touchmove', seguir, { passive: true });
  if (!calmo) addEventListener('scroll', acordar, { passive: true });
  passo();
}

// O menu sai da frente quando a página desce e volta quando ela sobe.
const topo = document.querySelector('.topo'), abertura = document.querySelector('.abertura');
if (topo) {
  // O menu começa a acompanhar a rolagem só depois que o aviso passa.
  const medir = () => topo.style.setProperty('--inicio', `${topo.offsetTop}px`);
  new ResizeObserver(medir).observe(document.body); medir();
  let antes = scrollY;
  const rolar = () => {
    const y = scrollY;
    document.body.classList.toggle('rolou', y > 40);
    if (Math.abs(y - antes) > 6) { topo.classList.toggle('fora', y > antes && y > 160); antes = y; }
  };
  addEventListener('scroll', rolar, { passive: true }); rolar();
}

// Nas fileiras que andam para o lado, cada foto só é baixada quando está perto de aparecer (o CSS esconde as outras).
// "total" é quantas fotos existem sem as cópias: a cópia e a verdadeira aparecem juntas. "antes" adianta também as anteriores, para quem arrasta para trás.
function baixarPerto(fileira, itens, total, antes = 0) {
  const olho = new IntersectionObserver(l => l.forEach(v => {
    if (!v.isIntersecting) return;
    const n = itens.indexOf(v.target);
    itens.forEach((x, i) => { if ((((n - i) % total) + total) % total <= antes) x.querySelectorAll('img').forEach(f => f.classList.add('perto')); });
    olho.unobserve(v.target);
  }), { root: fileira, rootMargin: '0px 150%' });
  itens.forEach(x => olho.observe(x));
}

// Abertura da Home: as fotos correm sem parar, a pessoa pode arrastar, e o fundo acompanha a foto do meio.
// Com movimento reduzido no aparelho, vira uma fileira parada que rola com o dedo.
if (abertura && calmo) {
  const esteira = abertura.querySelector('.esteira'), blocos = [...esteira.firstElementChild.children];
  abertura.classList.add('calma'); baixarPerto(esteira, blocos, blocos.length);
}
if (abertura && !calmo) {
  const esteira = abertura.querySelector('.esteira'), fotos = esteira.firstElementChild, pausa = abertura.querySelector('.pausa');
  const cenas = [...fotos.children];
  cenas.forEach(c => { const copia = c.cloneNode(true); copia.setAttribute('aria-hidden', 'true'); copia.querySelectorAll('a').forEach(l => { l.tabIndex = -1; }); fotos.append(copia); });
  baixarPerto(esteira, [...fotos.children], cenas.length, 2);
  abertura.classList.add('anda');
  let x = 0, volta = 1, impulso = 0, antes = 0, corAntes = 0, parado = false, visivel = true, dedo = null, arrastou = 0;
  const medir = () => { volta = fotos.children[cenas.length].offsetLeft - cenas[0].offsetLeft; };
  new ResizeObserver(medir).observe(fotos); medir();
  const colorir = () => {
    const meio = innerWidth / 2;
    const c = [...fotos.children].find(f => { const r = f.getBoundingClientRect(); return r.left <= meio && r.right + 20 > meio; });
    if (c) mudarCor(abertura, c.dataset.luz);
  };
  const quadro = t => {
    const dt = Math.min(50, t - antes); antes = t;
    if (dedo === null) {
      if (!parado && !fotos.querySelector(':focus-visible')) x += dt * 0.042;
      x += impulso * dt; impulso *= 0.94 ** (dt / 16);
    }
    x = ((x % volta) + volta) % volta;
    fotos.style.transform = `translate3d(${-x}px,0,0)`;
    if (t - corAntes > 1500) { corAntes = t; colorir(); }
    if (visivel) requestAnimationFrame(quadro);
  };
  new IntersectionObserver(([v]) => { const era = visivel; visivel = v.isIntersecting; if (visivel && !era) requestAnimationFrame(t => { antes = t; quadro(t); }); }).observe(esteira);
  requestAnimationFrame(t => { antes = t; quadro(t); });
  esteira.addEventListener('pointerdown', e => { if (e.button) return; dedo = e.clientX; arrastou = 0; impulso = 0; });
  addEventListener('pointermove', e => {
    if (dedo === null) return;
    const d = dedo - e.clientX; dedo = e.clientX; x += d; arrastou += Math.abs(d); impulso = Math.max(-2, Math.min(2, d / 16));
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { dedo = null; }));
  esteira.addEventListener('click', e => { if (arrastou > 8) e.preventDefault(); });
  // Pelo teclado, a foto escolhida vem para a frente.
  fotos.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; esteira.scrollLeft = 0; impulso = 0; x += e.target.getBoundingClientRect().left - 24; });
  const mostrar = () => { pausa.setAttribute('aria-pressed', parado); pausa.setAttribute('aria-label', parado ? 'Retomar a passagem das fotos' : 'Pausar a passagem das fotos'); };
  pausa.hidden = false; mostrar();
  pausa.addEventListener('click', () => { parado = !parado; impulso = 0; mostrar(); });
}

// O player do YouTube só carrega quando a pessoa clica. O vídeo escolhido troca de lugar com o do palco.
const capas = new WeakMap();
document.querySelectorAll('[data-youtube]').forEach(v => v.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const filme = v.closest('.filme'), lista = filme.parentElement, palco = lista.firstElementChild;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.youtube}?autoplay=1&rel=0`;
  f.title = v.getAttribute('aria-label');
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  const caixa = document.createElement('div');
  caixa.className = 'video'; caixa.append(f);
  const trocar = () => {
    if (filme !== palco) {
      if (capas.has(palco)) palco.querySelector('.video').replaceWith(capas.get(palco));
      const marca = document.createComment('');
      filme.replaceWith(marca); palco.replaceWith(filme); marca.replaceWith(palco);
    }
    mudarCor(lista.closest('[data-sala]'), v.dataset.cor);
  };
  const tocar = () => {
    capas.set(filme, v); v.replaceWith(caixa); f.focus({ preventScroll: true });
    if (filme.getBoundingClientRect().top < 0) filme.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'center' });
  };
  if (filme !== palco && document.startViewTransition && !calmo) document.startViewTransition(trocar).finished.then(tocar);
  else { trocar(); tocar(); }
}));

// Os carrosséis dão a volta: antes da primeira foto aparece a última, e depois da última, a primeira.
// As pontas são cópias; quando a rolagem para em uma delas, a fileira volta para a foto verdadeira sem ninguém notar.
document.querySelectorAll('.carrossel').forEach(c => {
  const t = c.querySelector('.trilho'), fotos = [...t.children], conta = c.querySelector('.passar b');
  const total = fotos.length, extra = Math.min(3, total), resto = n => ((n % total) + total) % total;
  const copiar = f => {
    const x = f.cloneNode(true), l = x.firstElementChild;
    x.setAttribute('aria-hidden', 'true'); l.tabIndex = -1; l.classList.replace('amplia', 'copia');
    return x;
  };
  t.prepend(...fotos.slice(-extra).map(copiar)); t.append(...fotos.slice(0, extra).map(copiar));
  const todas = [...t.children];
  let pos = -1, atual = -1;
  const centro = f => f.offsetLeft - t.offsetLeft + f.offsetWidth / 2;
  const marcar = () => {
    const meio = t.scrollLeft + t.clientWidth / 2;
    pos = todas.reduce((m, f, i) => Math.abs(centro(f) - meio) < Math.abs(centro(todas[m]) - meio) ? i : m, 0);
    const n = resto(pos - extra);
    if (n === atual) return;
    atual = n;
    todas.forEach((f, i) => f.classList.toggle('atual', resto(i - extra) === n));
    conta.textContent = n + 1;
    if (!document.body.classList.contains('p-pillarse')) mudarCor(c, fotos[n].firstElementChild.dataset.cor);
  };
  const acertar = () => {
    const certa = extra + resto(pos - extra);
    if (certa === pos) return;
    t.scrollTo({ left: t.scrollLeft + centro(todas[certa]) - centro(todas[pos]), behavior: 'instant' });
    pos = certa;
  };
  const ir = (n, behavior) => t.scrollTo({ left: centro(todas[n]) - t.clientWidth / 2, behavior });
  const andar = d => { acertar(); ir(pos + d); };
  let espera;
  t.addEventListener('scroll', () => {
    marcar();
    if (!('onscrollend' in window)) { clearTimeout(espera); espera = setTimeout(acertar, 160); }
  }, { passive: true });
  t.addEventListener('scrollend', acertar);
  addEventListener('resize', marcar);
  // Na Home começa pelo meio; no P`E, pela primeira foto.
  ir(extra + (document.body.classList.contains('p-index') ? total >> 1 : 0), 'instant');
  marcar();
  baixarPerto(t, todas, total);
  c.querySelector('.ant').addEventListener('click', () => andar(-1));
  c.querySelector('.prox').addEventListener('click', () => andar(1));
  t.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); andar(d); } });
  // Clicar em uma foto vizinha traz ela para o meio; clicar na do meio abre em tela cheia.
  t.addEventListener('click', e => {
    const n = todas.indexOf(e.target.closest('figure'));
    if (n < 0 || !e.detail || (n === pos && todas[n].firstElementChild.classList.contains('amplia'))) return;
    e.preventDefault(); e.stopPropagation(); ir(n);
  }, true);
  t.addEventListener('focusin', e => { const n = todas.indexOf(e.target.closest('figure')); if (n >= 0 && e.target.matches(':focus-visible')) ir(n); });
});

// Foto em tela cheia, com setas, teclado e dedo.
const grupos = '.parede, .trilho, .galeria';
if (document.querySelector('.amplia') && window.HTMLDialogElement) {
  const seta = d => `<svg viewBox="0 0 24 12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  const sala = document.createElement('dialog');
  sala.className = 'sala'; sala.tabIndex = -1; sala.setAttribute('aria-label', 'Foto em tela cheia');
  sala.innerHTML = `<div class="tela"></div><div class="barra"><button type="button" class="ant" aria-label="Foto anterior">${seta('M7 1 2 6l5 5M2 6h21')}</button><p aria-live="polite"></p><button type="button" class="prox" aria-label="Próxima foto">${seta('m17 1 5 5-5 5M22 6H1')}</button><button type="button" class="fechar">Fechar</button></div>`;
  document.body.append(sala);
  const tela = sala.querySelector('.tela'), conta = sala.querySelector('p');
  let fotos = [], n = 0;
  const copia = a => { const i = a.querySelector('img').cloneNode(); i.className = ''; i.loading = 'eager'; i.sizes = `min(100vw, ${Math.round(94 * i.getAttribute('width') / i.getAttribute('height'))}vh)`; return i; };
  const mostrar = k => {
    n = (k + fotos.length) % fotos.length;
    const nova = copia(fotos[n]), velhas = [...tela.children];
    tela.append(nova);
    // A foto anterior só sai depois que a nova carrega, para nunca piscar no vazio.
    const limpar = () => velhas.forEach(x => x.remove());
    nova.decode().then(limpar, limpar);
    sala.style.setProperty('--cor', fotos[n].dataset.cor.split(' ')[0]);
    conta.textContent = `${n + 1} / ${fotos.length}`;
    for (const d of [1, -1]) copia(fotos[(n + d + fotos.length) % fotos.length]);
  };
  document.querySelectorAll('.amplia').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    fotos = [...a.closest(grupos).querySelectorAll('.amplia')];
    tela.replaceChildren();
    sala.querySelectorAll('.ant, .prox').forEach(b => { b.hidden = fotos.length < 2; });
    sala.showModal(); sala.focus(); raiz.style.overflow = 'hidden';
    mostrar(fotos.indexOf(a));
  }));
  sala.querySelector('.ant').addEventListener('click', () => mostrar(n - 1));
  sala.querySelector('.prox').addEventListener('click', () => mostrar(n + 1));
  sala.querySelector('.fechar').addEventListener('click', () => sala.close());
  sala.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && fotos.length > 1) mostrar(n + d); });
  sala.addEventListener('close', () => { raiz.style.overflow = ''; fotos[n]?.focus({ preventScroll: true }); fotos[n]?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  let x0 = null;
  tela.addEventListener('pointerdown', e => { x0 = e.isPrimary ? e.clientX : null; });
  tela.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40 && fotos.length > 1) mostrar(n + (d < 0 ? 1 : -1));
    else if (Math.abs(d) < 6 && e.pointerType === 'mouse') sala.close();
  });
}

// Quadros: o preço acompanha o tamanho e o papel escolhidos.
document.querySelectorAll('.compra').forEach(f => {
  const preco = f.parentElement.querySelector('.preco'), inicial = preco.innerHTML;
  const qtd = f.querySelector('input[type=number]');
  const escolhas = () => [...f.querySelectorAll('select')].map(s => s.selectedOptions[0]);
  const total = () => escolhas().reduce((t, o) => t + Number(o.dataset.preco), 0) * (Number(qtd.value) || 1);
  const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const mostrar = () => { if (escolhas().every(o => o.value)) preco.textContent = reais(total()); else preco.innerHTML = inicial; };
  f.addEventListener('input', mostrar); mostrar();
  f.addEventListener('submit', e => {
    e.preventDefault();
    const [t, p] = escolhas().map(o => o.value);
    const texto = `Olá! Quero o quadro ${f.dataset.nome}.\nTamanho: ${t}\nPapel: ${p}\nQuantidade: ${qtd.value}\nTotal: ${reais(total())}`;
    location.href = `${f.action}?text=${encodeURIComponent(texto)}`;
  });
});
