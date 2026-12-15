// 1. Datos base y carga desde localStorage
const vocabularioInicial = [
  { tipo: "palabra", categoria: "Comida", en: "Apple", es: "Manzana", ejemplo: "I eat an apple every morning." },
  { tipo: "palabra", categoria: "Comida", en: "Water", es: "Agua", ejemplo: "Can I have a glass of water?" },
  { tipo: "palabra", categoria: "Comida", en: "Bread", es: "Pan", ejemplo: "Fresh bread smells great." },
  { tipo: "palabra", categoria: "Viajes", en: "Ticket", es: "Boleto / Pasaje", ejemplo: "I bought a train ticket." },
  { tipo: "palabra", categoria: "Viajes", en: "Airport", es: "Aeropuerto", ejemplo: "We arrive at the airport at six." },
  { tipo: "palabra", categoria: "Viajes", en: "Map", es: "Mapa", ejemplo: "Let's check the city map." },
  { tipo: "palabra", categoria: "Hogar", en: "House", es: "Casa", ejemplo: "My house is near the park." },
  { tipo: "palabra", categoria: "Hogar", en: "Key", es: "Llave", ejemplo: "Did you bring the house key?" },
  { tipo: "palabra", categoria: "Hogar", en: "Window", es: "Ventana", ejemplo: "Please open the window." },
  {
    tipo: "frase",
    categoria: "Viajes",
    en: "Where is the nearest train station?",
    es: "¿Dónde está la estación de tren más cercana?",
    fonetica: "/wɛər ɪz ðə ˈnɪərɪst treɪn ˈsteɪʃən/",
    uso: "Preguntar direcciones en viajes",
    ejemplo: "Excuse me, where is the nearest train station?"
  },
  {
    tipo: "frase",
    categoria: "Comida",
    en: "Could I see the menu, please?",
    es: "¿Podría ver el menú, por favor?",
    fonetica: "/kʊd aɪ siː ðə ˈmɛnjuː pliːz/",
    uso: "Pedir la carta en un restaurante",
    ejemplo: "Good evening! Could I see the menu, please?"
  },
  {
    tipo: "frase",
    categoria: "Viajes",
    en: "How much does a ticket cost?",
    es: "¿Cuánto cuesta un boleto?",
    fonetica: "/haʊ mʌtʃ dʌz ə ˈtɪkɪt kɒst/",
    uso: "Consultar precios en transporte",
    ejemplo: "How much does a ticket cost to downtown?"
  }
];

const categoriasIniciales = ["Comida", "Viajes", "Hogar"];

let vocabulario = JSON.parse(localStorage.getItem('engliapp_vocabulario')) || vocabularioInicial;
let categorias = JSON.parse(localStorage.getItem('engliapp_categorias')) || categoriasIniciales;

let categoriaActiva = "Todas";
let indiceActual = 0;
let puntos = parseInt(localStorage.getItem('engliapp_puntos')) || 0;
let timerAvanceFrase = null;

// Racha diaria en localStorage (se conserva al reiniciar puntos)
const CLAVE_RACHA = 'engliapp_racha';

function obtenerClaveDiaLocal(fecha = new Date()) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diferenciaDiasCalendario(claveA, claveB) {
  const [ya, ma, da] = claveA.split('-').map(Number);
  const [yb, mb, db] = claveB.split('-').map(Number);
  const utcA = Date.UTC(ya, ma - 1, da);
  const utcB = Date.UTC(yb, mb - 1, db);
  return Math.round((utcB - utcA) / 86400000);
}

function actualizarRachaDiaria() {
  const hoy = obtenerClaveDiaLocal();
  const guardada = JSON.parse(localStorage.getItem(CLAVE_RACHA) || 'null');

  let rachaActual = 1;
  if (guardada && guardada.ultimaFecha) {
    const diff = diferenciaDiasCalendario(guardada.ultimaFecha, hoy);
    if (diff === 0) {
      rachaActual = Math.max(1, parseInt(guardada.dias, 10) || 1);
    } else if (diff === 1) {
      rachaActual = (parseInt(guardada.dias, 10) || 1) + 1;
    } else {
      rachaActual = 1;
    }
  }

  localStorage.setItem(CLAVE_RACHA, JSON.stringify({
    dias: rachaActual,
    ultimaFecha: hoy
  }));

  return rachaActual;
}

let rachaDias = actualizarRachaDiaria();

function renderizarRacha() {
  const rachaHeader = document.getElementById('racha-header');
  if (rachaHeader) {
    rachaHeader.textContent = `🔥 ${rachaDias}d`;
  }
  const rachaProgreso = document.getElementById('racha-progreso');
  if (rachaProgreso) {
    rachaProgreso.textContent = `🔥 Racha actual: ${rachaDias} ${rachaDias === 1 ? 'día' : 'días'}`;
  }
}

function esElementoFrase(item) {
  if (!item) return false;
  if (item.tipo === 'frase' || item.type === 'phrase') return true;
  const palabras = (item.en || '').trim().split(/\s+/).length;
  return palabras > 3 || (item.en || '').length > 22;
}

function actualizarModoPantallaCompletaFrase(activo) {
  document.body.classList.toggle('modo-frase-pantalla-completa', Boolean(activo));
}

function guardarDatos() {
  localStorage.setItem('engliapp_vocabulario', JSON.stringify(vocabulario));
  localStorage.setItem('engliapp_categorias', JSON.stringify(categorias));
}

function obtenerVocabularioFiltrado() {
  if (categoriaActiva === "Frases") {
    return vocabulario.filter(item => esElementoFrase(item));
  }
  if (categoriaActiva === "Todas") {
    return vocabulario.filter(item => !esElementoFrase(item));
  }
  return vocabulario.filter(item => item.categoria === categoriaActiva && !esElementoFrase(item));
}

// 2. Renderizar categorías y gestión
const barraCategorias = document.getElementById('barra-categorias');
const selectCategoria = document.getElementById('select-categoria');
const filtroGestionCategoria = document.getElementById('filtro-gestion-categoria');
const listaPalabrasGestion = document.getElementById('lista-palabras-gestion') || document.getElementById('lista-palabras');
const listaCategoriasGestion = document.getElementById('lista-categorias-gestion') || document.getElementById('lista-categorias');

function sincronizarSelectsCategorias() {
  if (selectCategoria) {
    const seleccionPrevia = selectCategoria.value;
    selectCategoria.innerHTML = '';
    categorias.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      selectCategoria.appendChild(option);
    });
    if (categorias.includes(seleccionPrevia)) {
      selectCategoria.value = seleccionPrevia;
    }
  }

  if (filtroGestionCategoria) {
    const filtroPrevio = filtroGestionCategoria.value;
    filtroGestionCategoria.innerHTML = '<option value="Todas">Todas</option><option value="Frases">Frases</option>';
    categorias.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      filtroGestionCategoria.appendChild(option);
    });
    if (filtroPrevio === 'Todas' || filtroPrevio === 'Frases' || categorias.includes(filtroPrevio)) {
      filtroGestionCategoria.value = filtroPrevio;
    } else {
      filtroGestionCategoria.value = 'Todas';
    }
  }
}

function borrarPalabra(indiceReal) {
  if (indiceReal < 0 || indiceReal >= vocabulario.length) return;
  vocabulario.splice(indiceReal, 1);
  guardarDatos();
  indiceActual = 0;
  renderizarGestionPalabras();
  renderizarGestionCategorias();
  mostrarTarjeta();
}

function borrarCategoria(nombreCategoria) {
  categorias = categorias.filter(cat => cat !== nombreCategoria);
  vocabulario = vocabulario.filter(item => item.categoria !== nombreCategoria);

  if (categoriaActiva === nombreCategoria) {
    categoriaActiva = 'Todas';
  }
  indiceActual = 0;

  guardarDatos();
  renderizarCategorias();
  mostrarTarjeta();
}

function renderizarGestionPalabras() {
  if (!listaPalabrasGestion) return;
  listaPalabrasGestion.innerHTML = '';

  const filtro = filtroGestionCategoria ? filtroGestionCategoria.value : 'Todas';
  const entradas = vocabulario
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (filtro === 'Todas') return true;
      if (filtro === 'Frases') return esElementoFrase(item);
      return item.categoria === filtro;
    });

  if (entradas.length === 0) {
    listaPalabrasGestion.innerHTML = '<p class="lista-vacia">No hay tarjetas en esta selección.</p>';
    return;
  }

  entradas.forEach(({ item, index }) => {
    const fila = document.createElement('div');
    fila.className = 'item-gestion';

    const etiquetaTipo = esElementoFrase(item) ? 'Frase' : 'Palabra';
    const info = document.createElement('div');
    info.className = 'item-gestion-info';
    info.innerHTML = `
      <strong>${item.en}</strong>
      <span>${item.es} · <small>${etiquetaTipo} · ${item.categoria}</small></span>
    `;

    const btnBorrar = document.createElement('button');
    btnBorrar.type = 'button';
    btnBorrar.className = 'btn-borrar-mini';
    btnBorrar.textContent = 'Borrar';
    btnBorrar.addEventListener('click', () => borrarPalabra(index));

    fila.appendChild(info);
    fila.appendChild(btnBorrar);
    listaPalabrasGestion.appendChild(fila);
  });
}

function renderizarGestionCategorias() {
  if (!listaCategoriasGestion) return;
  listaCategoriasGestion.innerHTML = '';

  if (categorias.length === 0) {
    listaCategoriasGestion.innerHTML = '<p class="lista-vacia">No hay categorías creadas.</p>';
    return;
  }

  categorias.forEach(cat => {
    const cantidadPalabras = vocabulario.filter(item => item.categoria === cat).length;

    const fila = document.createElement('div');
    fila.className = 'item-gestion';

    const info = document.createElement('div');
    info.className = 'item-gestion-info';
    info.innerHTML = `
      <strong>${cat}</strong>
      <span>${cantidadPalabras} ${cantidadPalabras === 1 ? 'tarjeta' : 'tarjetas'}</span>
    `;

    const btnBorrar = document.createElement('button');
    btnBorrar.type = 'button';
    btnBorrar.className = 'btn-borrar-mini';
    btnBorrar.textContent = 'Borrar';
    btnBorrar.addEventListener('click', () => borrarCategoria(cat));

    fila.appendChild(info);
    fila.appendChild(btnBorrar);
    listaCategoriasGestion.appendChild(fila);
  });
}

function renderizarCategorias() {
  if (!barraCategorias) return;
  barraCategorias.innerHTML = '';

  const btnTodas = document.createElement('button');
  btnTodas.type = 'button';
  btnTodas.className = `categoria-btn ${categoriaActiva === "Todas" ? "activa" : ""}`;
  btnTodas.dataset.categoria = "Todas";
  btnTodas.textContent = "Todas";
  barraCategorias.appendChild(btnTodas);

  categorias.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `categoria-btn ${categoriaActiva === cat ? "activa" : ""}`;
    btn.dataset.categoria = cat;
    btn.textContent = cat;
    barraCategorias.appendChild(btn);
  });

  const btnFrases = document.createElement('button');
  btnFrases.type = 'button';
  btnFrases.className = `categoria-btn ${categoriaActiva === "Frases" ? "activa" : ""}`;
  btnFrases.dataset.categoria = "Frases";
  btnFrases.textContent = "💬 Frases";
  barraCategorias.appendChild(btnFrases);

  document.querySelectorAll('.categoria-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      clearTimeout(timerAvanceFrase);
      categoriaActiva = btn.dataset.categoria;
      indiceActual = 0;
      renderizarCategorias();
      mostrarTarjeta();
    });
  });

  sincronizarSelectsCategorias();
  renderizarGestionPalabras();
  renderizarGestionCategorias();
}
// 3. Navegación entre pantallas
const botonesNav = document.querySelectorAll('.nav-item');
const vistas = document.querySelectorAll('.vista');
const tituloPantalla = document.getElementById('titulo-pantalla');

botonesNav.forEach(boton => {
  boton.addEventListener('click', () => {
    clearTimeout(timerAvanceFrase);
    botonesNav.forEach(b => b.classList.remove('active'));
    boton.classList.add('active');

    const vistaId = boton.getAttribute('data-vista');
    if (vistaId !== 'vista-aprender') {
      actualizarModoPantallaCompletaFrase(false);
    }

    vistas.forEach(v => v.classList.remove('activa'));
    const vistaDestino = document.getElementById(vistaId);
    if (vistaDestino) vistaDestino.classList.add('activa');

    if (tituloPantalla && boton.getAttribute('data-titulo')) {
      tituloPantalla.textContent = boton.getAttribute('data-titulo');
    }

    if (vistaId === 'vista-aprender') {
      renderizarCategorias();
      mostrarTarjeta();
    }
    if (vistaId === 'vista-quiz') generarQuiz();
    if (vistaId === 'vista-crear') renderizarCategorias();
    if (vistaId === 'vista-progreso') actualizarPantallaProgreso();
  });
});

// 4. Lógica de las Flashcards, progreso en lista actual y modo Frases
const flashcard = document.getElementById('flashcard');
const controlesTarjeta = document.getElementById('controles-tarjeta') || document.querySelector('.controles-tarjeta');
const etiquetaFrente = document.getElementById('etiqueta-frente');
const palabraEn = document.getElementById('palabra-en') || document.getElementById('palabra-ingles');
const palabraEs = document.getElementById('palabra-es') || document.getElementById('palabra-espanol');
const foneticaTexto = document.getElementById('fonetica-texto');
const usoFrente = document.getElementById('uso-frente');
const usoTexto = document.getElementById('uso-texto');
const ejemploEn = document.getElementById('ejemplo-en') || document.getElementById('ejemplo-texto');

const textoProgresoCategoria = document.getElementById('texto-progreso-categoria');
const contadorProgresoVocabulario = document.getElementById('contador-progreso-vocabulario');
const rellenoProgresoVocabulario = document.getElementById('relleno-progreso-vocabulario');

const instruccionAprender = document.getElementById('instruccion-aprender');
const zonaFraseInteractiva = document.getElementById('zona-frase-interactiva');
const bandejaFrase = document.getElementById('bandeja-frase');
const bancoPalabrasFrase = document.getElementById('banco-palabras-frase');
const feedbackFrase = document.getElementById('feedback-frase');
const btnAudioFraseNormal = document.getElementById('btn-audio-frase-normal');
const btnAudioFraseLento = document.getElementById('btn-audio-frase-lento');
const btnComprobarFrase = document.getElementById('btn-comprobar-frase');

function actualizarBarraProgresoVocabulario(lista) {
  if (!textoProgresoCategoria || !contadorProgresoVocabulario || !rellenoProgresoVocabulario) return;

  const nombreLista = categoriaActiva === 'Frases' ? 'Frases' : categoriaActiva;
  textoProgresoCategoria.textContent = `Lista · ${nombreLista}`;

  if (!lista || lista.length === 0) {
    contadorProgresoVocabulario.textContent = '0 / 0 · 0%';
    rellenoProgresoVocabulario.style.width = '0%';
    return;
  }

  const posicionActual = Math.min(indiceActual + 1, lista.length);
  const porcentajeLista = Math.round((posicionActual / lista.length) * 100);
  contadorProgresoVocabulario.textContent = `${posicionActual} / ${lista.length} · ${porcentajeLista}%`;
  rellenoProgresoVocabulario.style.width = `${porcentajeLista}%`;
}

let estadoFrase = {
  fichas: [],
  seleccionadas: []
};

function normalizarTextoFrase(texto) {
  return (texto || '')
    .toLowerCase()
    .replace(/[.,!?¿¡;:"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizarFrase(frase) {
  return (frase || '').trim().split(/\s+/).filter(Boolean);
}

function reproducirFrase(texto, lento = false) {
  if (!texto || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(texto);
  utterance.lang = 'en-US';
  utterance.rate = lento ? 0.65 : 1;
  speechSynthesis.speak(utterance);
}

function prepararEjercicioFrase(item) {
  clearTimeout(timerAvanceFrase);
  if (!zonaFraseInteractiva || !bandejaFrase || !bancoPalabrasFrase) return;

  if (btnComprobarFrase) btnComprobarFrase.disabled = false;

  const tokens = tokenizarFrase(item.en);
  const fichas = tokens.map((texto, idx) => ({
    id: `ficha-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    texto,
    usada: false
  }));

  const mezcladas = [...fichas];
  if (mezcladas.length > 1) {
    let intentos = 0;
    do {
      mezcladas.sort(() => Math.random() - 0.5);
      intentos++;
    } while (
      intentos < 6 &&
      mezcladas.map(f => f.texto).join(' ') === tokens.join(' ')
    );
  }

  estadoFrase = {
    fichas: mezcladas,
    seleccionadas: []
  };

  if (feedbackFrase) {
    feedbackFrase.textContent = '';
    feedbackFrase.style.color = '';
  }

  renderizarEjercicioFrase();
}

function renderizarEjercicioFrase() {
  if (!bandejaFrase || !bancoPalabrasFrase) return;

  bandejaFrase.innerHTML = '';
  bancoPalabrasFrase.innerHTML = '';

  estadoFrase.seleccionadas.forEach(idFicha => {
    const ficha = estadoFrase.fichas.find(f => f.id === idFicha);
    if (!ficha) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ficha-palabra';
    btn.textContent = ficha.texto;
    btn.addEventListener('click', () => {
      ficha.usada = false;
      estadoFrase.seleccionadas = estadoFrase.seleccionadas.filter(id => id !== ficha.id);
      if (feedbackFrase) feedbackFrase.textContent = '';
      renderizarEjercicioFrase();
    });
    bandejaFrase.appendChild(btn);
  });

  estadoFrase.fichas.forEach(ficha => {
    if (ficha.usada) {
      const hueco = document.createElement('span');
      hueco.className = 'ficha-hueco';
      hueco.setAttribute('aria-hidden', 'true');
      hueco.textContent = ficha.texto;
      bancoPalabrasFrase.appendChild(hueco);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ficha-palabra';
      btn.textContent = ficha.texto;
      btn.addEventListener('click', () => {
        ficha.usada = true;
        estadoFrase.seleccionadas.push(ficha.id);
        if (feedbackFrase) feedbackFrase.textContent = '';
        renderizarEjercicioFrase();
      });
      bancoPalabrasFrase.appendChild(btn);
    }
  });
}

btnAudioFraseNormal?.addEventListener('click', () => {
  const lista = obtenerVocabularioFiltrado();
  if (lista.length === 0) return;
  reproducirFrase(lista[indiceActual].en, false);
});

btnAudioFraseLento?.addEventListener('click', () => {
  const lista = obtenerVocabularioFiltrado();
  if (lista.length === 0) return;
  reproducirFrase(lista[indiceActual].en, true);
});

// Efectos de sonido con Web Audio API (sin archivos externos)
let audioCtx = null;

function obtenerAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function reproducirTono(frecuencia, inicioSeg, duracionSeg, tipo = 'sine', volumen = 0.14) {
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  const ahora = ctx.currentTime + inicioSeg;
  const osc = ctx.createOscillator();
  const ganancia = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, ahora);

  ganancia.gain.setValueAtTime(0.0001, ahora);
  ganancia.gain.exponentialRampToValueAtTime(volumen, ahora + 0.02);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + duracionSeg);

  osc.connect(ganancia);
  ganancia.connect(ctx.destination);

  osc.start(ahora);
  osc.stop(ahora + duracionSeg + 0.02);
}

function sonarCorrecto() {
  reproducirTono(523.25, 0, 0.11, 'triangle', 0.16);
  reproducirTono(659.25, 0.09, 0.11, 'triangle', 0.16);
  reproducirTono(783.99, 0.18, 0.13, 'triangle', 0.16);
  reproducirTono(1046.5, 0.29, 0.28, 'triangle', 0.18);
}

function sonarIncorrecto() {
  reproducirTono(220.0, 0, 0.16, 'sawtooth', 0.09);
  reproducirTono(174.61, 0.14, 0.24, 'sawtooth', 0.09);
}
function mostrarTarjeta() {
  clearTimeout(timerAvanceFrase);
  const lista = obtenerVocabularioFiltrado();
  if (flashcard) flashcard.classList.remove('volteada');

  if (lista.length === 0) {
    actualizarModoPantallaCompletaFrase(false);
    actualizarBarraProgresoVocabulario([]);
    if (etiquetaFrente) etiquetaFrente.textContent = 'INGLÉS';
    if (palabraEn) {
      palabraEn.classList.remove('es-frase');
      palabraEn.textContent = "Sin tarjetas";
    }
    if (palabraEs) {
      palabraEs.classList.remove('es-frase');
      palabraEs.textContent = "Agrega una en 'Crear'";
    }
    if (foneticaTexto) foneticaTexto.style.display = 'none';
    if (usoFrente) usoFrente.style.display = 'none';
    if (usoTexto) usoTexto.style.display = 'none';
    if (ejemploEn) ejemploEn.textContent = `"No hay tarjetas en ${categoriaActiva} todavía."`;
    if (zonaFraseInteractiva) zonaFraseInteractiva.style.display = 'none';
    if (flashcard) flashcard.style.display = '';
    if (instruccionAprender) instruccionAprender.style.display = '';
    if (controlesTarjeta) controlesTarjeta.style.display = 'flex';
    return;
  }

  if (indiceActual >= lista.length) indiceActual = 0;
  actualizarBarraProgresoVocabulario(lista);

  const item = lista[indiceActual];
  const esFrase = esElementoFrase(item);

  if (etiquetaFrente) {
    etiquetaFrente.textContent = esFrase ? 'INGLÉS • FRASE' : 'INGLÉS';
  }

  if (palabraEn) {
    palabraEn.classList.toggle('es-frase', esFrase);
    palabraEn.textContent = item.en;
  }

  if (palabraEs) {
    palabraEs.classList.toggle('es-frase', esFrase);
    palabraEs.textContent = item.es;
  }

  if (foneticaTexto) {
    if (item.fonetica) {
      foneticaTexto.textContent = item.fonetica;
      foneticaTexto.style.display = 'block';
    } else {
      foneticaTexto.style.display = 'none';
    }
  }

  if (usoFrente) {
    if (item.uso) {
      usoFrente.textContent = `💡 Uso: ${item.uso}`;
      usoFrente.style.display = 'inline-block';
    } else {
      usoFrente.style.display = 'none';
    }
  }

  if (usoTexto) {
    if (item.uso) {
      usoTexto.textContent = `💡 Uso: ${item.uso}`;
      usoTexto.style.display = 'inline-block';
    } else {
      usoTexto.style.display = 'none';
    }
  }

  if (ejemploEn) ejemploEn.textContent = `"${item.ejemplo}"`;

  const usarModoFrase = esFrase && categoriaActiva === 'Frases';
  actualizarModoPantallaCompletaFrase(usarModoFrase);

  if (zonaFraseInteractiva && flashcard) {
    if (usarModoFrase) {
      zonaFraseInteractiva.style.display = 'flex';
      flashcard.style.display = 'none';
      if (instruccionAprender) instruccionAprender.style.display = 'none';
      if (controlesTarjeta) controlesTarjeta.style.display = 'none';
      prepararEjercicioFrase(item);
    } else {
      zonaFraseInteractiva.style.display = 'none';
      flashcard.style.display = '';
      if (instruccionAprender) instruccionAprender.style.display = '';
      if (controlesTarjeta) controlesTarjeta.style.display = 'flex';
    }
  }
}

if (flashcard) {
  flashcard.addEventListener('click', (e) => {
    if (!e.target.closest('#btn-audio')) {
      flashcard.classList.toggle('volteada');
    }
  });
}

document.getElementById('btn-audio')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const lista = obtenerVocabularioFiltrado();
  if (lista.length === 0) return;
  const item = lista[indiceActual];
  reproducirFrase(item.en, esElementoFrase(item));
});

document.getElementById('btn-siguiente')?.addEventListener('click', () => {
  const lista = obtenerVocabularioFiltrado();
  if (lista.length === 0) return;
  indiceActual = (indiceActual + 1) % lista.length;
  mostrarTarjeta();
});

document.getElementById('btn-anterior')?.addEventListener('click', () => {
  const lista = obtenerVocabularioFiltrado();
  if (lista.length === 0) return;
  indiceActual = (indiceActual - 1 + lista.length) % lista.length;
  mostrarTarjeta();
});

btnComprobarFrase?.addEventListener('click', () => {
  const lista = obtenerVocabularioFiltrado();
  if (lista.length === 0 || !feedbackFrase) return;

  const item = lista[indiceActual];
  const armada = estadoFrase.seleccionadas
    .map(id => estadoFrase.fichas.find(f => f.id === id)?.texto || '')
    .join(' ');

  if (!armada.trim()) {
    feedbackFrase.textContent = 'Selecciona las palabras para formar la frase.';
    feedbackFrase.style.color = 'var(--text-muted)';
    return;
  }

  if (btnComprobarFrase) btnComprobarFrase.disabled = true;

  if (normalizarTextoFrase(armada) === normalizarTextoFrase(item.en)) {
    sonarCorrecto();
    feedbackFrase.textContent = `¡Muy bien! "${item.es}" (+15 pts) 🎉`;
    feedbackFrase.style.color = '#16a34a';
    sumarPuntos(15);
  } else {
    sonarIncorrecto();
    feedbackFrase.textContent = `Casi: "${item.en}" (${item.es})`;
    feedbackFrase.style.color = '#dc2626';
  }

  clearTimeout(timerAvanceFrase);
  timerAvanceFrase = setTimeout(() => {
    const listaActualizada = obtenerVocabularioFiltrado();
    if (listaActualizada.length === 0) return;
    indiceActual = (indiceActual + 1) % listaActualizada.length;
    mostrarTarjeta();
  }, 1500);
});

// 5. Crear nuevas categorías, palabras y frases
const formCategoria = document.getElementById('form-categoria');
const inputCategoria = document.getElementById('input-categoria');
const feedbackCategoria = document.getElementById('feedback-categoria');

const formPalabra = document.getElementById('form-palabra');
const selectTipo = document.getElementById('select-tipo');
const inputEn = document.getElementById('input-en') || document.getElementById('input-ingles');
const inputEs = document.getElementById('input-es') || document.getElementById('input-espanol');
const inputUso = document.getElementById('input-uso');
const inputFonetica = document.getElementById('input-fonetica');
const inputEjemplo = document.getElementById('input-ejemplo');
const feedbackPalabra = document.getElementById('feedback-palabra');

filtroGestionCategoria?.addEventListener('change', renderizarGestionPalabras);

formCategoria?.addEventListener('submit', (e) => {
  e.preventDefault();
  const nombre = inputCategoria.value.trim();
  if (!nombre) return;

  const yaExiste = categorias.some(c => c.toLowerCase() === nombre.toLowerCase());
  if (yaExiste) {
    if (feedbackCategoria) {
      feedbackCategoria.textContent = "Esa categoría ya existe.";
      feedbackCategoria.style.color = "#dc2626";
    }
    return;
  }

  categorias.push(nombre);
  guardarDatos();
  renderizarCategorias();
  if (selectCategoria) selectCategoria.value = nombre;
  inputCategoria.value = '';
  if (feedbackCategoria) {
    feedbackCategoria.textContent = `Categoría "${nombre}" guardada ✅`;
    feedbackCategoria.style.color = "#16a34a";
  }
});

formPalabra?.addEventListener('submit', (e) => {
  e.preventDefault();
  const tipo = selectTipo ? selectTipo.value : 'palabra';
  const cat = selectCategoria ? selectCategoria.value : '';
  const en = inputEn ? inputEn.value.trim() : '';
  const es = inputEs ? inputEs.value.trim() : '';
  const uso = inputUso ? inputUso.value.trim() : '';
  const fonetica = inputFonetica ? inputFonetica.value.trim() : '';
  const ejemploPorDefecto = tipo === 'frase' ? en : `This is a ${en.toLowerCase()}.`;
  const ejemplo = inputEjemplo ? (inputEjemplo.value.trim() || ejemploPorDefecto) : ejemploPorDefecto;

  if (!cat || !en || !es) return;

  const nuevaTarjeta = { tipo, categoria: cat, en, es, ejemplo };
  if (uso) nuevaTarjeta.uso = uso;
  if (fonetica) nuevaTarjeta.fonetica = fonetica;

  vocabulario.push(nuevaTarjeta);
  guardarDatos();

  formPalabra.reset();
  if (selectTipo) selectTipo.value = tipo;
  if (selectCategoria) selectCategoria.value = cat;
  renderizarGestionPalabras();
  renderizarGestionCategorias();
  if (feedbackPalabra) {
    feedbackPalabra.textContent = `"${en}" agregada a ${cat} 🎉`;
    feedbackPalabra.style.color = "#16a34a";
  }
});

// 6. Lógica del Quiz
const quizPregunta = document.getElementById('quiz-pregunta') || document.getElementById('pregunta-quiz');
const quizOpciones = document.getElementById('quiz-opciones') || document.getElementById('opciones-quiz');
const quizFeedback = document.getElementById('quiz-feedback') || document.getElementById('feedback-quiz');

function generarQuiz() {
  if (!quizPregunta || !quizOpciones) return;
  if (quizFeedback) quizFeedback.textContent = '';
  quizOpciones.innerHTML = '';

  if (vocabulario.length === 0) {
    quizPregunta.textContent = 'Sin tarjetas';
    if (quizFeedback) quizFeedback.textContent = 'Agrega palabras o frases en "Crear" para jugar.';
    return;
  }

  const bancoPrincipal = obtenerVocabularioFiltrado();
  const fuentePregunta = bancoPrincipal.length > 0 ? bancoPrincipal : vocabulario;
  const correcta = fuentePregunta[Math.floor(Math.random() * fuentePregunta.length)];
  const correctaEsFrase = esElementoFrase(correcta);
  quizPregunta.textContent = `¿Cómo se dice en inglés "${correcta.es}"?`;

  const mismoTipo = vocabulario.filter(item => esElementoFrase(item) === correctaEsFrase);
  const poolDistractores = mismoTipo.length >= 3 ? mismoTipo : vocabulario;

  let opciones = [correcta];
  while (opciones.length < 3 && opciones.length < poolDistractores.length) {
    const aleatoria = poolDistractores[Math.floor(Math.random() * poolDistractores.length)];
    if (!opciones.some(op => op.en === aleatoria.en)) {
      opciones.push(aleatoria);
    }
  }
  opciones.sort(() => Math.random() - 0.5);

  opciones.forEach(opcion => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opcion-btn';
    btn.textContent = opcion.en;

    btn.addEventListener('click', () => {
      document.querySelectorAll('.opcion-btn').forEach(b => b.disabled = true);

      if (opcion.en === correcta.en) {
        btn.classList.add('correcta');
        sonarCorrecto();
        if (quizFeedback) {
          quizFeedback.textContent = '¡Correcto! +10 puntos 🎉';
          quizFeedback.style.color = '#16a34a';
        }
        sumarPuntos(10);
      } else {
        btn.classList.add('incorrecta');
        sonarIncorrecto();
        if (quizFeedback) {
          quizFeedback.textContent = `Incorrecto. Era "${correcta.en}"`;
          quizFeedback.style.color = '#dc2626';
        }
      }

      setTimeout(generarQuiz, 1500);
    });

    quizOpciones.appendChild(btn);
  });
}

// 7. Sistema de Puntos, Racha y Progreso
function formatearPuntos(valor) {
  return `★ ${valor}`;
}

function sumarPuntos(cantidad) {
  puntos += cantidad;
  localStorage.setItem('engliapp_puntos', puntos);
  const puntosHeader = document.getElementById('puntos-header');
  if (puntosHeader) puntosHeader.textContent = formatearPuntos(puntos);
}

function actualizarPantallaProgreso() {
  const puntosTotal = document.getElementById('puntos-total');
  const nivelTexto = document.getElementById('nivel-usuario');
  renderizarRacha();
  if (puntosTotal) puntosTotal.textContent = puntos;
  if (!nivelTexto) return;

  if (puntos < 50) nivelTexto.textContent = 'Nivel: Principiante 🌱';
  else if (puntos < 150) nivelTexto.textContent = 'Nivel: Intermedio 🚀';
  else nivelTexto.textContent = 'Nivel: Avanzado 👑';
}

const btnReiniciar = document.getElementById('btn-reiniciar') || document.getElementById('btn-reiniciar-progreso');
btnReiniciar?.addEventListener('click', () => {
  puntos = 0;
  localStorage.setItem('engliapp_puntos', 0);
  const puntosHeader = document.getElementById('puntos-header');
  if (puntosHeader) puntosHeader.textContent = formatearPuntos(0);
  actualizarPantallaProgreso();
});

// Inicializar app
const puntosHeader = document.getElementById('puntos-header');
if (puntosHeader) puntosHeader.textContent = formatearPuntos(puntos);
renderizarRacha();
renderizarCategorias();
mostrarTarjeta();

const CLAVE_TEMA = 'engliapp_modo_oscuro';
const btnTema = document.getElementById('btn-tema');

function aplicarTema(oscuro) {
  document.body.classList.toggle('modo-oscuro', oscuro);
  if (btnTema) {
    btnTema.textContent = oscuro ? '☀️' : '🌙';
  }
}

const temaGuardado = localStorage.getItem(CLAVE_TEMA) === 'true';
aplicarTema(temaGuardado);

if (btnTema) {
  btnTema.addEventListener('click', () => {
    const activarOscuro = !document.body.classList.contains('modo-oscuro');
    localStorage.setItem(CLAVE_TEMA, String(activarOscuro));
    aplicarTema(activarOscuro);
  });
}
