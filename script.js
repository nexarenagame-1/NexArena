/* =========================================
   NAVEGACIÓN ENTRE PANTALLAS
   Este bloque cambia la vista sin recargar
   la página. Es como una SPA sencilla.
========================================= */

// Seleccionamos todos los botones del menú
const menuItems = document.querySelectorAll(".menu-item");

// Seleccionamos todas las vistas
const views = document.querySelectorAll(".view");

// Seleccionamos el título superior
const pageTitle = document.getElementById("pageTitle");

// Relación entre id de vista y título mostrado
const titles = {
  dashboard: "Dashboard",
  torneos: "Torneos",
  matchmaking: "Matchmaking",
  comunidad: "Comunidad",
  perfil: "Mi Perfil",
  configuracion: "Configuración"
};

// Agregamos evento click a cada botón del menú
menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    const targetView = item.dataset.view;

    // Si un botón no tiene data-view, se ignora
    if (!targetView) return;

    // Quitamos la clase active a todos los botones
    menuItems.forEach((btn) => btn.classList.remove("active"));

    // Activamos el botón actual
    item.classList.add("active");

    // Ocultamos todas las vistas
    views.forEach((view) => view.classList.remove("active"));

    // Mostramos la vista seleccionada
    const currentView = document.getElementById(targetView);
    if (currentView) {
      currentView.classList.add("active");
    }

    // Actualizamos el título arriba
    pageTitle.textContent = titles[targetView] || "NexArena";
  });
});

/* =========================================
   TAGS ACTIVOS
   Permite que solo un botón de un grupo
   quede activo visualmente.
========================================= */

// Función reutilizable para grupos de botones
function activateSingleTag(containerSelector, buttonSelector = ".tag") {
  const containers = document.querySelectorAll(containerSelector);

  containers.forEach((container) => {
    const buttons = container.querySelectorAll(buttonSelector);

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        buttons.forEach((btn) => btn.classList.remove("active"));
        button.classList.add("active");
      });
    });
  });
}

// Aplicamos la función a varios grupos
activateSingleTag("#gameFilters");
activateSingleTag(".level-group");
activateSingleTag("#modalGames");

/* =========================================
   MODAL CREAR TORNEO
========================================= */

const modalOverlay = document.getElementById("modalOverlay");
const openCreateModal = document.getElementById("openCreateModal");
const closeModal = document.getElementById("closeModal");
const createTournamentForm = document.getElementById("createTournamentForm");

// Abrir modal
openCreateModal.addEventListener("click", () => {
  modalOverlay.classList.add("show");
});

// Cerrar modal con botón
closeModal.addEventListener("click", () => {
  modalOverlay.classList.remove("show");
});

// Cerrar modal si el usuario hace click en el fondo
modalOverlay.addEventListener("click", (event) => {
  if (event.target === modalOverlay) {
    modalOverlay.classList.remove("show");
  }
});

// Cerrar modal con tecla Escape
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    modalOverlay.classList.remove("show");
  }
});

/* =========================================
   ENVÍO DEL FORMULARIO
   Aquí simulamos que el torneo se crea.
========================================= */

createTournamentForm.addEventListener("submit", (event) => {
  event.preventDefault();

  // Tomamos valores del formulario
  const tournamentName = document.getElementById("tournamentName").value.trim();
  const participants = document.getElementById("participants").value;
  const prize = document.getElementById("prize").value;
  const format = document.getElementById("format").value;
  const level = document.getElementById("level").value;
  const startDate = document.getElementById("startDate").value;

  // Obtenemos el juego seleccionado
  const activeGame = document.querySelector("#modalGames .tag.active");
  const game = activeGame ? activeGame.textContent.trim() : "No definido";

  // Validación básica
  if (!tournamentName || !startDate) {
    alert("Por favor completa el nombre del torneo y la fecha de inicio.");
    return;
  }

  // Mensaje simple de confirmación
  alert(
    `Torneo creado correctamente\n\n` +
    `Nombre: ${tournamentName}\n` +
    `Juego: ${game}\n` +
    `Formato: ${format}\n` +
    `Nivel: ${level}\n` +
    `Participantes: ${participants}\n` +
    `Premio: $${prize}\n` +
    `Fecha: ${startDate}`
  );

  // Cerramos modal
  modalOverlay.classList.remove("show");

  // Reiniciamos formulario
  createTournamentForm.reset();

  // Dejamos la primera opción activa por defecto
  const modalGameButtons = document.querySelectorAll("#modalGames .tag");
  modalGameButtons.forEach((btn) => btn.classList.remove("active"));
  if (modalGameButtons[0]) {
    modalGameButtons[0].classList.add("active");
  }
});

/* =========================================
   BOTONES "UNIRSE" Y "RETAR"
   Solo para mostrar interacción básica.
========================================= */

// Botones unirse
document.querySelectorAll(".community-card .outline-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".community-card");
    const title = card.querySelector("h3").textContent;
    alert(`Te has unido a la comunidad: ${title}`);
  });
});

// Botones retar
document.querySelectorAll(".players-list .outline-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const row = button.closest(".player-row");
    const playerName = row.querySelector("h4").textContent;
    alert(`Has retado a ${playerName}`);
  });
});