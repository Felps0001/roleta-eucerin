(() => {
  /* ---- Estado ---- */
  let itens = [
    { nome: 'Hidratante Corporal',  cor: '#C10016' },
    { nome: 'Creme Antissinais',    cor: '#2B3545' },
    { nome: 'Loção Pós-Banho',      cor: '#8B0012' },
    { nome: 'Creme Regenerador',    cor: '#1C3050' },
    { nome: 'Sérum Corporal',       cor: '#C10016' },
    { nome: 'Esfoliante Corporal',  cor: '#2B3545' },
    { nome: 'Óleo Corporal',        cor: '#1C3050' },
  ];

  let anguloAtual  = 0;
  let girando      = false;
  let omega        = 0;       // velocidade angular (rad/frame)
  const FRICTION   = 0.972;  // atrito por frame
  const MIN_VEL    = 0.0003; // limiar para parar
  let rafId        = null;

  /* ---- Elementos ---- */
  const canvas = document.getElementById('roleta');
  const ctx = canvas.getContext('2d');
  const btnGirar = document.getElementById('btn-girar');
  const resultado = document.getElementById('resultado');

  const TAMANHO = canvas.width;
  const CENTRO = TAMANHO / 2;
  const RAIO = CENTRO - 10;
  const wheelWrapper = document.querySelector('.wheel-wrapper');
  const resultadoNome = document.querySelector('.resultado-nome');
  const popupOverlay  = document.getElementById('popup-overlay');
  const popupNome     = document.getElementById('popup-titulo');
  const popupFechar   = document.getElementById('popup-fechar');
  const popupGirarNovo = document.getElementById('popup-girar-novo');

  /* ---- Desenhar Roleta ---- */
  function desenhar() {
    ctx.clearRect(0, 0, TAMANHO, TAMANHO);

    if (itens.length === 0) {
      ctx.fillStyle = '#0C1A28';
      ctx.beginPath();
      ctx.arc(CENTRO, CENTRO, RAIO, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(201, 169, 110, 0.4)';
      ctx.font = '300 20px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Adicione produtos', CENTRO, CENTRO);
      return;
    }

    const fatia = (Math.PI * 2) / itens.length;

    itens.forEach((item, i) => {
      const inicio = anguloAtual + fatia * i;
      const fim = inicio + fatia;

      // Fatia
      ctx.beginPath();
      ctx.moveTo(CENTRO, CENTRO);
      ctx.arc(CENTRO, CENTRO, RAIO, inicio, fim);
      ctx.closePath();
      ctx.fillStyle = item.cor;
      ctx.fill();
      ctx.strokeStyle = 'rgba(12, 26, 40, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Texto
      ctx.save();
      ctx.translate(CENTRO, CENTRO);
      ctx.rotate(inicio + fatia / 2);
      ctx.fillStyle = textColor(item.cor);
      ctx.font = '500 18px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.nome, RAIO - 20, 0);
      ctx.restore();
    });

    // Anel decorativo externo
    ctx.beginPath();
    ctx.arc(CENTRO, CENTRO, RAIO, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201, 169, 110, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Círculo central — elegante
    ctx.beginPath();
    ctx.arc(CENTRO, CENTRO, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#0C1A28';
    ctx.fill();
    // Anel dourado externo
    ctx.strokeStyle = 'rgba(201, 169, 110, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Anel dourado interno
    ctx.beginPath();
    ctx.arc(CENTRO, CENTRO, 26, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201, 169, 110, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /* ---- Cor do texto (contraste) ---- */
  function textColor(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const luminancia = (r * 299 + g * 587 + b * 114) / 1000;
    return luminancia > 150 ? '#1a1a2e' : '#ffffff';
  }

  /* ---- Loop de física ---- */
  function iniciarFisica() {
    if (rafId) cancelAnimationFrame(rafId);
    girando = true;
    btnGirar.disabled = true;
    resultadoNome.textContent = '';
    resultado.classList.remove('visible');
    wheelWrapper.classList.add('spinning');

    function tick() {
      omega       *= FRICTION;
      anguloAtual += omega;
      desenhar();

      if (Math.abs(omega) > MIN_VEL) {
        rafId = requestAnimationFrame(tick);
      } else {
        omega   = 0;
        girando = false;
        rafId   = null;
        btnGirar.disabled = false;
        wheelWrapper.classList.remove('spinning');
        mostrarResultado();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* ---- Girar (botão) — lançamento aleatório ---- */
  function girar() {
    if (girando) return;
    omega = 0.28 + Math.random() * 0.22; // 0.28–0.50 rad/frame
    iniciarFisica();
  }

  /* ---- Drag interativo ---- */
  let dragging     = false;
  let lastAngle    = 0;
  let dragVelocity = 0;

  function clientAngle(e) {
    const rect  = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    const x = (touch.clientX - rect.left) * (TAMANHO / rect.width)  - CENTRO;
    const y = (touch.clientY - rect.top)  * (TAMANHO / rect.height) - CENTRO;
    return Math.atan2(y, x);
  }

  function onDragStart(e) {
    if (girando) return;
    e.preventDefault();
    // Cancela qualquer giro residual para permitir novo arrasto
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; omega = 0; girando = false; }
    dragging     = true;
    lastAngle    = clientAngle(e);
    dragVelocity = 0;
    canvas.style.cursor = 'grabbing';
  }

  function onDragMove(e) {
    if (!dragging) return;
    e.preventDefault();
    const angle = clientAngle(e);
    let   delta = angle - lastAngle;

    // Corrige wrap-around −π / +π
    if (delta >  Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;

    anguloAtual  += delta;
    // Suavização exponencial da velocidade
    dragVelocity  = delta * 0.5 + dragVelocity * 0.5;
    lastAngle     = angle;
    desenhar();
  }

  function onDragEnd() {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = 'grab';

    // Só lança se teve velocidade suficiente
    if (Math.abs(dragVelocity) < 0.003) return;
    omega = dragVelocity;
    iniciarFisica();
  }

  /* ---- Resultado ---- */
  function mostrarResultado() {
    // O ponteiro está no topo (270° = -π/2)
    const fatia = (Math.PI * 2) / itens.length;
    // Normalizar ângulo
    let angNorm = anguloAtual % (Math.PI * 2);
    if (angNorm < 0) angNorm += Math.PI * 2;

    // O ponteiro aponta para cima (-90°). A fatia sob o ponteiro:
    const ponteiro = (2 * Math.PI - angNorm + Math.PI * 1.5) % (Math.PI * 2);
    const indice = Math.floor(ponteiro / fatia) % itens.length;

    resultadoNome.textContent = itens[indice].nome;
    resultado.classList.remove('visible');
    void resultado.offsetWidth;
    resultado.classList.add('visible');
    dispararFaisca();

    // Popup
    popupNome.textContent = itens[indice].nome;
    setTimeout(() => popupOverlay.classList.add('active'), 400);
  }

  /* ---- Faísca ao revelar resultado ---- */
  function dispararFaisca() {
    const rect = resultadoNome.getBoundingClientRect();
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    const simbolos = ['✦', '✧', '◆', '◇', '·', '•'];
    const cores    = ['#C9A96E', '#E8D5AD', '#ffffff', '#C10016'];

    for (let i = 0; i < 36; i++) {
      const el = document.createElement('span');
      el.className = 'sparkle';
      const angle = Math.random() * Math.PI * 2;
      const dist  = 60 + Math.random() * 160;
      el.style.left  = cx + 'px';
      el.style.top   = cy + 'px';
      el.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      el.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
      el.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      el.style.setProperty('--dur', (0.8 + Math.random() * 0.6).toFixed(2) + 's');
      el.style.color    = cores[Math.floor(Math.random() * cores.length)];
      el.style.fontSize = (0.5 + Math.random() * 1).toFixed(2) + 'rem';
      el.style.animationDelay = (Math.random() * 0.15).toFixed(2) + 's';
      el.textContent = simbolos[Math.floor(Math.random() * simbolos.length)];
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1600);
    }
  }

  /* ---- Eventos ---- */
  btnGirar.addEventListener('click', girar);

  // Drag mouse
  canvas.addEventListener('mousedown',  onDragStart, { passive: false });
  window.addEventListener('mousemove',  onDragMove,  { passive: false });
  window.addEventListener('mouseup',    onDragEnd);

  // Drag touch
  canvas.addEventListener('touchstart', onDragStart, { passive: false });
  window.addEventListener('touchmove',  onDragMove,  { passive: false });
  window.addEventListener('touchend',   onDragEnd);

  canvas.style.cursor = 'grab';

  /* ---- Canvas de partículas de fundo ---- */
  function initBgCanvas() {
    const c   = document.getElementById('bg-canvas');
    const ctx = c.getContext('2d');
    let W, H;
    const CORES = ['rgba(201,169,110,', 'rgba(193,0,22,', 'rgba(255,255,255,'];

    function resize() {
      W = c.width  = window.innerWidth;
      H = c.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    // Gerar partículas
    const N = 55;
    const pts = Array.from({ length: N }, () => ({
      x:  Math.random() * window.innerWidth,
      y:  Math.random() * window.innerHeight,
      r:  0.6 + Math.random() * 1.6,
      vx: (Math.random() - .5) * 0.22,
      vy: -(0.18 + Math.random() * 0.32),
      a:  Math.random(),
      da: 0.003 + Math.random() * 0.004,
      cor: CORES[Math.floor(Math.random() * CORES.length)],
    }));

    function tick() {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        p.x  += p.vx;
        p.y  += p.vy;
        p.a  += p.da;
        if (p.a > 1)  { p.da *= -1; }
        if (p.a < 0)  { p.da *= -1; }
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.cor + p.a.toFixed(2) + ')';
        ctx.fill();
      });
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ---- Popup ---- */
  function fecharPopup() {
    popupOverlay.classList.remove('active');
  }
  popupFechar.addEventListener('click', fecharPopup);
  popupGirarNovo.addEventListener('click', () => { fecharPopup(); girar(); });
  popupOverlay.addEventListener('click', (e) => { if (e.target === popupOverlay) fecharPopup(); });

  /* ---- Inicializar ---- */
  initBgCanvas();
  desenhar();
})();
