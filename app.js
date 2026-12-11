// 1. Datos base y carga desde localStorage
const vocabularioInicial = [
  { categoria: "Comida", en: "Apple", es: "Manzana", ejemplo: "I eat an apple every morning." },
  { categoria: "Comida", en: "Water", es: "Agua", ejemplo: "Can I have a glass of water?" },
  { categoria: "Comida", en: "Bread", es: "Pan", ejemplo: "Fresh bread smells great." },
  { categoria: "Viajes", en: "Ticket", es: "Boleto / Pasaje", ejemplo: "I bought a train ticket." },
  { categoria: "Viajes", en: "Airport", es: "Aeropuerto", ejemplo: "We arrive at the airport at six." },
  { categoria: "Viajes", en: "Map", es: "Mapa", ejemplo: "Let's check the city map." },
  { categoria: "Hogar", en: "House", es: "Casa", ejemplo: "My house is near the park." },
  { categoria: "Hogar", en: "Key", es: "Llave", ejemplo: "Did you bring the house key?" },
  { categoria: "Hogar", en: "Window", es: "Ventana", ejemplo: "Please open the window." }
];

const categoriasIniciales = ["Comida", "Viajes", "Hogar"];

let vocabulario = JSON.parse(localStorage.getItem('engliapp_vocabulario')) || vocabularioInicial;
let categorias = JSON.parse(localStorage.getItem('engliapp_categorias')) || categoriasIniciales;

let categoriaActiva = "Todas";
let indiceActual = 0;
let puntos = parseInt(localStorage.getItem('engliapp_puntos')) || 0;

function guardarDatos() {
  localStorage.setItem('engliapp_vocabulario', JSON.stringify(vocabulario));
  localStorage.setItem('engliapp_categorias', JSON.stringify(categorias));
}

function obtenerVocabularioFiltrado() {
  if (categoriaActiva === "Todas") return vocabulario;
  return vocabulario.filter(item => item.categoria === categoriaActiva);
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
    filtroGestionCategoria.innerHTML = '<option value="Todas">Todas</option>';
    categorias.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      filtroGestionCategoria.appendChild(option);
    });
    if (filtroPrevio === 'Todas' || categorias.includes(filtroPrevio)) {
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
    .filter(({ item }) => filtro === 'Todas' || item.categoria === filtro);

  if (entradas.length === 0) {
    listaPalabrasGestion.innerHTML = '<p class="lista-vacia">No hay palabras en esta selección.</p>';
    return;
  }

  entradas.forEach(({ item, index }) => {
    const fila = document.createElement('div');
    fila.className = 'item-gestion';

    const info = document.createElement('div');
    info.className = 'item-gestion-info';
    info.innerHTML = `
      <strong>${item.en}</strong>
      <span>${item.es} · <small>${item.categoria}</small></span>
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
      <span>${cantidadPalabras} ${cantidadPalabras === 1 ? 'palabra' : 'palabras'}</span>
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

  document.querySelectorAll('.categoria-btn').forEach(btn => {
    btn.addEventListener('click', () => {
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
const tituloPantalla = document.getElementById('titulo-pantalla') || document.querySelector('.app-header h1');

const titulosPorVista = {
  'vista-aprender': 'Vocabulario',
  'vista-quiz': 'Quiz',
  'vista-crear': 'Crear',
  'vista-progreso': 'Progreso'
};

botonesNav.forEach(boton => {
  boton.addEventListener('click', () => {
    botonesNav.forEach(b => b.classList.remove('active'));
    boton.classList.add('active');

    const vistaId = boton.getAttribute('data-vista');
    vistas.forEach(v => v.classList.remove('activa'));
    const vistaDestino = document.getElementById(vistaId);
    if (vistaDestino) vistaDestino.classList.add('activa');

    if (tituloPantalla) {
      tituloPantalla.textContent = boton.getAttribute('data-titulo') || titulosPorVista[vistaId] || 'Vocabulario';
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

// 4. Lógica de las Flashcards
const flashcard = document.getElementById('flashcard');
const palabraEn = document.getElementById('palabra-en') || document.getElementById('palabra-ingles');
const palabraEs = document.getElementById('palabra-es') || document.getElementById('palabra-espanol');
const ejemploEn = document.getElementById('ejemplo-en') || document.getElementById('ejemplo-texto');

function mostrarTarjeta() {
  const lista = obtenerVocabularioFiltrado();
  if (flashcard) flashcard.classList.remove('volteada');

  if (lista.length === 0) {
    if (palabraEn) palabraEn.textContent = "Sin palabras";
    if (palabraEs) palabraEs.textContent = "Agrega una en 'Crear'";
    if (ejemploEn) ejemploEn.textContent = `"No hay tarjetas en ${categoriaActiva} todavía."`;
    return;
  }

  if (indiceActual >= lista.length) indiceActual = 0;
  const item = lista[indiceActual];
  if (palabraEn) palabraEn.textContent = item.en;
  if (palabraEs) palabraEs.textContent = item.es;
  if (ejemploEn) ejemploEn.textContent = `"${item.ejemplo}"`;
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
  const texto = lista[indiceActual].en;
  const mensaje = new SpeechSynthesisUtterance(texto);
  mensaje.lang = 'en-US';
  speechSynthesis.speak(mensaje);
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

// 5. Crear nuevas categorías y palabras
const formCategoria = document.getElementById('form-categoria');
const inputCategoria = document.getElementById('input-categoria');
const feedbackCategoria = document.getElementById('feedback-categoria');

const formPalabra = document.getElementById('form-palabra');
const inputEn = document.getElementById('input-en') || document.getElementById('input-ingles');
const inputEs = document.getElementById('input-es') || document.getElementById('input-espanol');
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
  const cat = selectCategoria ? selectCategoria.value : '';
  const en = inputEn ? inputEn.value.trim() : '';
  const es = inputEs ? inputEs.value.trim() : '';
  const ejemplo = inputEjemplo ? (inputEjemplo.value.trim() || `This is a ${en.toLowerCase()}.`) : `This is a ${en.toLowerCase()}.`;

  if (!cat || !en || !es) return;

  vocabulario.push({ categoria: cat, en, es, ejemplo });
  guardarDatos();

  formPalabra.reset();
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
    quizPregunta.textContent = 'Sin palabras';
    if (quizFeedback) quizFeedback.textContent = 'Agrega palabras en "Crear" para jugar.';
    return;
  }

  const bancoPrincipal = obtenerVocabularioFiltrado();
  const fuentePregunta = bancoPrincipal.length > 0 ? bancoPrincipal : vocabulario;
  const correcta = fuentePregunta[Math.floor(Math.random() * fuentePregunta.length)];
  quizPregunta.textContent = `¿Cómo se dice en inglés "${correcta.es}"?`;

  let opciones = [correcta];
  while (opciones.length < 3 && opciones.length < vocabulario.length) {
    const aleatoria = vocabulario[Math.floor(Math.random() * vocabulario.length)];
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
        if (quizFeedback) {
          quizFeedback.textContent = '¡Correcto! +10 puntos 🎉';
          quizFeedback.style.color = '#16a34a';
        }
        sumarPuntos(10);
      } else {
        btn.classList.add('incorrecta');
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

// 7. Sistema de Puntos y Progreso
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
