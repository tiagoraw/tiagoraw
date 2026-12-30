// COMPORTAMENTO DO SITE: tudo o que se mexe ou responde ao mouse, ao dedo e ao teclado.
// Ordem: 1. menu  2. cor do fundo  3. luz que segue a pessoa  4. menu que se esconde  5. baixar fotos aos poucos
//        6. abertura da Home  7. vídeos  8. carrossel do P`E  9. foto em tela cheia  10. pedido de quadros
//        11. folhear o e-book  12. clique em comprar.
// As páginas funcionam sem este arquivo: ele só acrescenta movimento e conforto. O visual fica em site.css.
const raiz = document.documentElement;
// Escolhe o texto pela língua da página: em('português', 'inglês').
const em = (pt, en) => raiz.lang === 'en' ? en : pt;

// ========== 1. MENU ==========
// Em telas menores, o botão abre e fecha o menu. A tecla Esc também fecha.
const abre = document.querySelector('.abre-menu');
if (abre) {
  const menu = aberto => { document.body.classList.toggle('menu-aberto', aberto); abre.setAttribute('aria-expanded', aberto); };
  abre.addEventListener('click', () => menu(abre.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) { menu(false); abre.focus(); } });
  // Se a janela crescer até o tamanho de computador, o menu aberto se fecha.
  matchMedia('(min-width: 1024px)').addEventListener('change', () => menu(false));
}

// Verdadeiro quando a pessoa pediu "reduzir movimento" no aparelho: nada se mexe sozinho.
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
raiz.classList.add('com-js'); // avisa o CSS que o JavaScript está funcionando

// ========== 2. COR DO FUNDO ==========
// O fundo da página assume a cor da foto que está no meio da tela.
const luzes = [...document.querySelectorAll('.ar i')];
// Recebe as cores "base mancha mancha..." (feitas em scripts/fotos.mjs) e pinta o fundo.
const pintar = lista => {
  const [base, ...cores] = lista.split(' ');
  document.body.style.setProperty('--sala', base);
  document.body.style.setProperty('--tom', cores[0]);
  luzes.forEach((l, i) => l.style.setProperty('--luz', cores[i % 4 % cores.length]));
};
// Quando uma seção cruza o meio da tela, o fundo recebe as cores dela (data-sala).
let naFrente = null;
const olho = new IntersectionObserver(vistos => vistos.forEach(v => {
  if (v.isIntersecting) { naFrente = v.target; pintar(naFrente.dataset.sala); }
}), { rootMargin: '-50% 0px -50% 0px' });
if (document.body.classList.contains('escuro')) document.querySelectorAll('[data-sala]').forEach(x => olho.observe(x));
// Troca as cores de uma seção; se ela estiver na frente, o fundo muda na hora.
const mudarCor = (lugar, cor) => { lugar.dataset.sala = cor; if (naFrente === lugar) pintar(cor); };

// Na loja, o produto em que a pessoa está tinge o ambiente.
document.querySelectorAll('[data-tom]').forEach(x => ['pointerenter', 'focusin'].forEach(e => x.addEventListener(e, () => pintar(x.dataset.tom))));

// ========== 3. LUZ QUE SEGUE A PESSOA ==========
// A luz segue o mouse ou o dedo com um pequeno atraso, e as manchas se deslocam em profundidades diferentes.
{
  // vidros: os painéis visíveis. alvo: onde está o mouse. luz: onde a luz está agora, a caminho do alvo.
  const vidros = new Set(), alvo = { x: innerWidth * 0.7, y: innerHeight * 0.3 }, luz = { ...alvo };
  const vistos = new IntersectionObserver(l => l.forEach(v => v.isIntersecting ? vidros.add(v.target) : vidros.delete(v.target)));
  document.querySelectorAll('.vidro').forEach(v => vistos.observe(v));
  const acima = document.querySelector('.ar')?.offsetTop || 0;
  // Quanto cada mancha se desloca: número maior, mais movimento; negativo, para o lado contrário.
  const fundura = [0.1, -0.14, 0.2, -0.08];
  let andando = false;
  // Um passo da animação. 0.07 é a pressa da luz (de 0 a 1). Quando ela chega ao alvo, a animação para, para poupar bateria.
  const passo = () => {
    luz.x += (alvo.x - luz.x) * 0.07; luz.y += (alvo.y - luz.y) * 0.07;
    const dx = luz.x - innerWidth / 2, dy = luz.y - innerHeight / 2, giro = Math.sin(scrollY / 900) * innerHeight * 0.22;
    luzes.forEach((l, i) => { l.style.translate = i === 4 ? `${luz.x}px ${luz.y - acima}px` : `${dx * fundura[i]}px ${dy * fundura[i] + (i % 2 ? giro : -giro)}px`; });
    andando = Math.hypot(alvo.x - luz.x, alvo.y - luz.y) > 0.5;
    if (andando) requestAnimationFrame(passo);
  };
  const acordar = () => { if (!andando) { andando = true; requestAnimationFrame(passo); } };
  // Leva a luz até o mouse ou o dedo e acende a borda dos vidros por perto (--mx e --my, no CSS).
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

// ========== 4. MENU QUE SE ESCONDE ==========
// O menu sai da frente quando a página desce e volta quando ela sobe.
const topo = document.querySelector('.topo'), abertura = document.querySelector('.abertura');
if (topo) {
  let antes = scrollY;
  // rolou: liga o desfoque atrás do menu, depois de 40px. fora: esconde o menu, depois de 160px e só ao descer.
  const rolar = () => {
    const y = scrollY;
    document.body.classList.toggle('rolou', y > 40);
    if (Math.abs(y - antes) > 6) { topo.classList.toggle('fora', y > antes && y > 160); antes = y; }
  };
  addEventListener('scroll', rolar, { passive: true }); rolar();
}

// ========== 5. BAIXAR FOTOS AOS POUCOS ==========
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

// ========== 6. ABERTURA DA HOME ==========
// As fotos correm sem parar, a pessoa pode arrastar, e o fundo acompanha a foto do meio.
// Com movimento reduzido no aparelho, vira uma fileira parada que rola com o dedo.
if (abertura && calmo) {
  const esteira = abertura.querySelector('.esteira'), blocos = [...esteira.firstElementChild.children];
  abertura.classList.add('calma'); baixarPerto(esteira, blocos, blocos.length);
}
if (abertura && !calmo) {
  const esteira = abertura.querySelector('.esteira'), fotos = esteira.firstElementChild, pausa = abertura.querySelector('.pausa');
  const cenas = [...fotos.children];
  // Repete todos os blocos uma vez: quando a primeira volta acaba, a cópia já está no lugar e a passagem não tem emenda.
  cenas.forEach(c => { const copia = c.cloneNode(true); copia.setAttribute('aria-hidden', 'true'); copia.querySelectorAll('a').forEach(l => { l.tabIndex = -1; }); fotos.append(copia); });
  baixarPerto(esteira, [...fotos.children], cenas.length, 2);
  abertura.classList.add('anda');
  // x: quanto a fileira já andou. volta: tamanho de uma volta. impulso: embalo depois de arrastar. dedo: onde a pessoa segura.
  let x = 0, volta = 1, impulso = 0, antes = 0, corAntes = 0, parado = false, visivel = true, dedo = null, arrastou = 0;
  const medir = () => { volta = fotos.children[cenas.length].offsetLeft - cenas[0].offsetLeft; };
  new ResizeObserver(medir).observe(fotos); medir();
  // O fundo recebe as cores do bloco que está no meio da tela.
  const colorir = () => {
    const meio = innerWidth / 2;
    const c = [...fotos.children].find(f => { const r = f.getBoundingClientRect(); return r.left <= meio && r.right + 20 > meio; });
    if (c) mudarCor(abertura, c.dataset.luz);
  };
  // Um quadro da animação. 0.042 é a velocidade da passagem; 0.94, a duração do embalo; 1500, a troca de cor a cada 1,5 segundo.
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
  // Fora da tela, a animação para.
  new IntersectionObserver(([v]) => { const era = visivel; visivel = v.isIntersecting; if (visivel && !era) requestAnimationFrame(t => { antes = t; quadro(t); }); }).observe(esteira);
  requestAnimationFrame(t => { antes = t; quadro(t); });
  // Arrastar com o mouse ou o dedo.
  esteira.addEventListener('pointerdown', e => { if (e.button) return; dedo = e.clientX; arrastou = 0; impulso = 0; });
  addEventListener('pointermove', e => {
    if (dedo === null) return;
    const d = dedo - e.clientX; dedo = e.clientX; x += d; arrastou += Math.abs(d); impulso = Math.max(-2, Math.min(2, d / 16));
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { dedo = null; }));
  // Quem arrastou não queria clicar: o link não abre.
  esteira.addEventListener('click', e => { if (arrastou > 8) e.preventDefault(); });
  // Pelo teclado, a foto escolhida vem para a frente.
  fotos.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; esteira.scrollLeft = 0; impulso = 0; x += e.target.getBoundingClientRect().left - 24; });
  // Botão de pausar.
  const mostrar = () => { pausa.setAttribute('aria-pressed', parado); pausa.setAttribute('aria-label', parado ? em('Retomar a passagem das fotos', 'Resume the moving photos') : em('Pausar a passagem das fotos', 'Pause the moving photos')); };
  pausa.hidden = false; mostrar();
  pausa.addEventListener('click', () => { parado = !parado; impulso = 0; mostrar(); });
}

// ========== 7. VÍDEOS ==========
// O player do YouTube só carrega quando a pessoa clica. O vídeo escolhido troca de lugar com o do palco.
const capas = new WeakMap(); // guarda a capa de cada vídeo, para voltar quando outro ocupa o palco
document.querySelectorAll('[data-youtube]').forEach(v => v.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // com Cmd, Ctrl ou Shift, abre em outra aba
  e.preventDefault();
  const filme = v.closest('.filme'), lista = filme.parentElement, palco = lista.firstElementChild;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.youtube}?autoplay=1&rel=0`;
  f.title = v.getAttribute('aria-label');
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  const caixa = document.createElement('div');
  caixa.className = 'video'; caixa.append(f);
  // Se já havia um vídeo tocando no palco, ele volta a ser capa.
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

// ========== 8. CARROSSEL DO P`E ==========
// O carrossel dá a volta: antes da primeira foto aparece a última, e depois da última, a primeira.
// As pontas são cópias; quando a rolagem para em uma delas, a fileira volta para a foto verdadeira sem ninguém notar.
document.querySelectorAll('.carrossel').forEach(c => {
  const t = c.querySelector('.trilho'), fotos = [...t.children], conta = c.querySelector('.passar b');
  const total = fotos.length, extra = Math.min(3, total), resto = n => ((n % total) + total) % total;
  // As cópias ficam fora do teclado e do leitor de tela, para a foto não contar duas vezes.
  const copiar = f => {
    const x = f.cloneNode(true), l = x.firstElementChild;
    x.setAttribute('aria-hidden', 'true'); l.tabIndex = -1; l.classList.replace('amplia', 'copia');
    return x;
  };
  t.prepend(...fotos.slice(-extra).map(copiar)); t.append(...fotos.slice(0, extra).map(copiar));
  const todas = [...t.children];
  // pos: posição na fileira, contando as cópias. atual: número da foto verdadeira.
  let pos = -1, atual = -1;
  const centro = f => f.offsetLeft - t.offsetLeft + f.offsetWidth / 2;
  // Descobre qual foto está no meio, acende ela e atualiza o contador.
  const marcar = () => {
    const meio = t.scrollLeft + t.clientWidth / 2;
    pos = todas.reduce((m, f, i) => Math.abs(centro(f) - meio) < Math.abs(centro(todas[m]) - meio) ? i : m, 0);
    const n = resto(pos - extra);
    if (n === atual) return;
    atual = n;
    todas.forEach((f, i) => f.classList.toggle('atual', resto(i - extra) === n));
    conta.textContent = n + 1;
  };
  // Se parou em uma cópia, pula para a foto verdadeira.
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
    // Navegadores sem o aviso "scrollend": considera que parou depois de 0,16 segundo.
    if (!('onscrollend' in window)) { clearTimeout(espera); espera = setTimeout(acertar, 160); }
  }, { passive: true });
  t.addEventListener('scrollend', acertar);
  addEventListener('resize', marcar);
  // Começa pela primeira foto.
  ir(extra, 'instant');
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

// ========== 9. FOTO EM TELA CHEIA ==========
// Com setas, teclado e dedo. As setas passam pelas fotos do mesmo grupo.
const grupos = '.parede, .trilho, .galeria, .miolo';
if (document.querySelector('.amplia') && window.HTMLDialogElement) {
  const seta = d => `<svg viewBox="0 0 24 12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  const sala = document.createElement('dialog');
  sala.className = 'sala'; sala.tabIndex = -1; sala.setAttribute('aria-label', em('Foto em tela cheia', 'Full-screen photo'));
  sala.innerHTML = `<div class="tela"></div><div class="barra"><button type="button" class="ant" aria-label="${em('Foto anterior', 'Previous photo')}">${seta('M7 1 2 6l5 5M2 6h21')}</button><p aria-live="polite"></p><button type="button" class="prox" aria-label="${em('Próxima foto', 'Next photo')}">${seta('m17 1 5 5-5 5M22 6H1')}</button><button type="button" class="fechar">${em('Fechar', 'Close')}</button></div>`;
  document.body.append(sala);
  const tela = sala.querySelector('.tela'), conta = sala.querySelector('p');
  let fotos = [], n = 0; // as fotos do grupo e o número da que está aberta
  // Uma cópia da foto da página, avisando ao navegador que agora ela ocupa a tela (ele escolhe a versão maior).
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
    // Já baixa a próxima e a anterior.
    for (const d of [1, -1]) copia(fotos[(n + d + fotos.length) % fotos.length]);
  };
  // Abrir.
  document.querySelectorAll('.amplia').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // com Cmd, Ctrl ou Shift, abre em outra aba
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
  // Ao fechar, a página volta para a última foto vista.
  sala.addEventListener('close', () => { raiz.style.overflow = ''; fotos[n]?.focus({ preventScroll: true }); fotos[n]?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  // Dedo: arrastar mais de 40px passa a foto. Mouse: um clique fecha.
  let x0 = null;
  tela.addEventListener('pointerdown', e => { x0 = e.isPrimary ? e.clientX : null; });
  tela.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40 && fotos.length > 1) mostrar(n + (d < 0 ? 1 : -1));
    else if (Math.abs(d) < 6 && e.pointerType === 'mouse') sala.close();
  });
}

// ========== 10. PEDIDO DE QUADROS ==========
// O preço acompanha o tamanho e o papel escolhidos.
document.querySelectorAll('.compra').forEach(f => {
  const preco = f.parentElement.querySelector('.preco'), inicial = preco.innerHTML;
  const qtd = f.querySelector('input[type=number]');
  // Soma tamanho e papel (data-preco, vindo de conteudo/loja.json) e multiplica pela quantidade.
  const escolhas = () => [...f.querySelectorAll('select')].map(s => s.selectedOptions[0]);
  const total = () => escolhas().reduce((t, o) => t + Number(o.dataset.preco), 0) * (Number(qtd.value) || 1);
  const reais = v => 'R$\u00a0' + v.toLocaleString(em('pt-BR', 'en-US'), { minimumFractionDigits: 2 });
  // Enquanto falta escolher algo, fica o "a partir de".
  const mostrar = () => { if (escolhas().every(o => o.value)) preco.textContent = reais(total()); else preco.innerHTML = inicial; };
  f.addEventListener('input', mostrar); mostrar();
  // Monta a mensagem e abre o WhatsApp. Para mudar o texto do pedido, mude "texto".
  f.addEventListener('submit', e => {
    e.preventDefault();
    const [t, p] = escolhas().map(o => o.value);
    const texto = em(
      `Olá! Quero o quadro ${f.dataset.nome}.\nTamanho: ${t}\nPapel: ${p}\nQuantidade: ${qtd.value}\nTotal: ${reais(total())}`,
      `Hello! I would like the print ${f.dataset.nome}.\nSize: ${t}\nPaper: ${p}\nQuantity: ${qtd.value}\nTotal: ${reais(total())}`);
    location.href = `${f.action}?text=${encodeURIComponent(texto)}`;
  });
});

// ========== 11. FOLHEAR O E-BOOK ==========
// Transforma a fileira de páginas em um livro. No computador, duas páginas lado a lado; no celular (ou em livro deitado), uma por vez.
// Vira com um toque na página, arrastando, pelas setas da tela ou do teclado.
document.querySelectorAll('.livreto').forEach(l => {
  const caixa = l.querySelector('.miolo'), folhas = [...caixa.children], barra = l.querySelector('.passar'), conta = barra.querySelector('p');
  const [ant, prox, ampliar] = barra.querySelectorAll('button'), largo = matchMedia('(min-width: 768px)');
  const deitado = parseFloat(l.style.getPropertyValue('--r')) > 1;
  // n: quantas vezes o livro já foi virado. dupla: se mostra duas páginas.
  let n = 0, dupla = false;
  const ultima = () => dupla ? Math.floor(folhas.length / 2) : folhas.length - 1;
  // Páginas à vista. Com o livro aberto, a virada 1 mostra as páginas 1 e 2; a virada 2, as páginas 3 e 4.
  const aVista = i => dupla ? i === 2 * n - 1 || i === 2 * n : i === n;
  const mostrar = () => {
    folhas.forEach((f, i) => {
      const folha = dupla ? Math.ceil(i / 2) : i;      // em qual virada a página aparece
      const verso = dupla && i % 2 === 1;              // página da esquerda
      const virada = verso ? folha <= n : folha < n;
      f.classList.toggle('verso', verso);
      f.style.transform = `rotateY(${verso ? (virada ? 0 : 180) : (virada ? -180 : 0)}deg)`;
      // As já viradas ficam empilhadas na ordem; as que faltam, na ordem contrária.
      f.style.zIndex = virada ? i : folhas.length * 2 - i;
      f.inert = !aVista(i);
    });
    l.classList.toggle('aberto', n > 0);
    ant.disabled = n === 0; prox.disabled = n === ultima();
    ampliar.disabled = !folhas.some((f, i) => aVista(i) && f.querySelector('.amplia'));
    conta.textContent = `${n + 1} / ${ultima() + 1}`;
  };
  const virar = d => { const novo = Math.max(0, Math.min(ultima(), n + d)); if (novo !== n) { n = novo; mostrar(); } };
  // Ao mudar o tamanho da tela, continua na mesma página.
  const medir = () => {
    const antes = dupla, pag = dupla ? Math.max(0, 2 * n - 1) : n;
    dupla = largo.matches && !deitado;
    if (dupla !== antes) n = dupla ? Math.ceil(pag / 2) : pag;
    l.classList.toggle('dupla', dupla); mostrar();
  };
  largo.addEventListener('change', medir);
  l.classList.add('vivo'); barra.hidden = false; medir();

  ant.addEventListener('click', () => virar(-1));
  prox.addEventListener('click', () => virar(1));
  // Ampliar abre em tela cheia a página que está à vista (parte 9).
  ampliar.addEventListener('click', () => folhas.filter((f, i) => aVista(i) && f.querySelector('.amplia')).pop()?.querySelector('.amplia').click());
  l.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); virar(d); } });
  // Dedo ou mouse: arrastar mais de 40px vira; um toque vira para o lado tocado.
  let x0 = null, arrastou = false;
  caixa.addEventListener('dragstart', e => e.preventDefault());
  caixa.addEventListener('pointerdown', e => { x0 = e.isPrimary ? e.clientX : null; arrastou = false; });
  addEventListener('pointerup', e => {
    if (x0 === null) return;
    const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40) { arrastou = true; virar(d < 0 ? 1 : -1); }
  });
  addEventListener('pointercancel', () => { x0 = null; });
  caixa.addEventListener('click', e => {
    if (!e.detail || e.metaKey || e.ctrlKey || e.shiftKey) return; // teclado ou botão de ampliar: abre em tela cheia
    if (e.target.closest('.botao') && !arrastou) return;
    e.preventDefault(); e.stopPropagation();
    if (arrastou) { arrastou = false; return; }
    const r = caixa.getBoundingClientRect(), lado = (e.clientX - r.left) / r.width;
    virar(n > 0 && lado < (dupla ? .5 : .25) ? -1 : 1);
  }, true);
});
// No pacote: os botões escolhem qual e-book está aberto.
document.querySelectorAll('.estante').forEach(a => {
  const botoes = [...a.children], livros = [...a.parentElement.querySelectorAll('.livreto')];
  const abrir = k => botoes.forEach((b, i) => { b.setAttribute('aria-pressed', i === k); livros[i].hidden = i !== k; });
  botoes.forEach((b, i) => b.addEventListener('click', () => abrir(i)));
  a.hidden = false; abrir(0);
});

// ========== 12. CLIQUE EM COMPRAR ==========
// Avisa o Google Analytics e o Pixel da Meta quando alguém vai para o pagamento, para os anúncios procurarem quem compra.
// Só funciona em tiagoraw.com: nos testes do computador, a medição está desligada.
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[data-produto]');
  if (!a) return;
  const nome = a.dataset.produto, value = Number(a.dataset.valor), currency = 'BRL';
  window.gtag?.('event', 'begin_checkout', { currency, value, items: [{ item_id: nome, item_name: nome, price: value, quantity: 1 }] });
  window.fbq?.('track', 'InitiateCheckout', { content_ids: [nome], content_name: nome, content_type: 'product', value, currency });
});
