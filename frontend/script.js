/* =========================================
   UTILIDADES DE SESIÓN
========================================= */

function getCurrentUser() {
  const user = localStorage.getItem("nexarenaUser");
  return user ? JSON.parse(user) : null;
}

function setCurrentUser(userData) {
  localStorage.setItem("nexarenaUser", JSON.stringify(userData));
}

function logout() {
  localStorage.removeItem("nexarenaUser");
  localStorage.removeItem("nexarenaToken");
  location.reload();
}

function getCurrentUsername() {
  const currentUser = getCurrentUser();
  return currentUser ? currentUser.username : null;
}

/* =========================================
   NAVEGACIÓN ENTRE PANTALLAS
========================================= */

const menuItems = document.querySelectorAll(".menu-item");
const views = document.querySelectorAll(".view");
const pageTitle = document.getElementById("pageTitle");

const titles = {
  dashboard: "Dashboard",
  torneos: "Torneos",
  matchmaking: "Matchmaking",
  comunidad: "Comunidad",
  perfil: "Mi Perfil",
  configuracion: "Configuración"
};

menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    const targetView = item.dataset.view;
    if (!targetView) return;

    menuItems.forEach((btn) => btn.classList.remove("active"));
    item.classList.add("active");

    views.forEach((view) => view.classList.remove("active"));

    const currentView = document.getElementById(targetView);
    if (currentView) currentView.classList.add("active");

    if (pageTitle) {
      pageTitle.textContent = titles[targetView] || "NexArena";
    }
  });
});

/* =========================================
   TAGS ACTIVOS
========================================= */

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

if (openCreateModal && modalOverlay) {
  openCreateModal.addEventListener("click", () => {
    modalOverlay.classList.add("show");
  });
}

if (closeModal && modalOverlay) {
  closeModal.addEventListener("click", () => {
    modalOverlay.classList.remove("show");
  });
}

if (modalOverlay) {
  modalOverlay.addEventListener("click", (event) => {
    if (event.target === modalOverlay) {
      modalOverlay.classList.remove("show");
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modalOverlay) {
    modalOverlay.classList.remove("show");
  }
});

/* =========================================
   LOGIN / REGISTRO
========================================= */

async function registerUser(username, email, password) {
  try {
    const response = await fetch("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Error al registrar");
    localStorage.setItem("nexarenaUsers", JSON.stringify([...(JSON.parse(localStorage.getItem("nexarenaUsers") || "[]")), { username, email, password }]));
    alert("Usuario registrado correctamente");
    return data;
  } catch (error) {
    if (error.message.includes("fetch") || error.message.includes("ERR_CONNECTION_REFUSED") || error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
      const users = JSON.parse(localStorage.getItem("nexarenaUsers") || "[]");
      if (users.find(u => u.username === username)) {
        alert("El usuario ya existe");
        return null;
      }
      users.push({ username, email, password });
      localStorage.setItem("nexarenaUsers", JSON.stringify(users));
      alert("Usuario registrado correctamente (sin conexión)");
      return { username, email, password };
    }
    alert(error.message);
    return null;
  }
}

async function loginUser(username, password) {
  try {
    const response = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Error al iniciar sesión");
    setCurrentUser(data.usuario);
    localStorage.setItem("nexarenaToken", data.token);
    return data.usuario;
  } catch (error) {
    if (error.message.includes("fetch") || error.message.includes("ERR_CONNECTION_REFUSED") || error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
      const users = JSON.parse(localStorage.getItem("nexarenaUsers") || "[]");
      const user = users.find(u => u.username === username && u.password === password);
      if (!user) {
        alert("Usuario o contraseña incorrectos");
        return null;
      }
      const userData = { id: Date.now(), username: user.username, email: user.email, rango: "Oro II", mmr: 1842 };
      setCurrentUser(userData);
      localStorage.setItem("nexarenaToken", "local-token-" + Date.now());
      return userData;
    }
    alert(error.message);
    return null;
  }
}

function applyLoggedUserToUI() {
  const currentUser = getCurrentUser();
  const topAuth = document.querySelector(".top-auth");

  if (!currentUser) {
    if (topAuth) topAuth.classList.remove("hidden");
    return null;
  }

  if (topAuth) topAuth.classList.add("hidden");

  const sidebarUsername = document.getElementById("sidebarUsername");
  const sidebarUserRank = document.getElementById("sidebarUserRank");
  const sidebarAvatar = document.querySelector(".sidebar-user-avatar");

  if (sidebarUsername) {
    sidebarUsername.textContent = currentUser.username;
  }

  if (sidebarUserRank) {
    sidebarUserRank.textContent = `${currentUser.rango || "Oro II"} · ${currentUser.mmr || 1842} MMR`;
  }

  if (sidebarAvatar && currentUser.username) {
    sidebarAvatar.textContent = currentUser.username.slice(0, 2).toUpperCase();
  }

  return currentUser;
}
function initAuth() {
  const loginBtn = document.getElementById("loginBtn");
  const registerBtn = document.getElementById("registerBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  if (registerBtn) {
    registerBtn.addEventListener("click", async () => {
      const username = document.getElementById("registerUsername")?.value.trim();
      const email = document.getElementById("registerEmail")?.value.trim();
      const password = document.getElementById("registerPassword")?.value.trim();

      if (!username || !email || !password) {
        alert("Completa todos los campos");
        return;
      }

      await registerUser(username, email, password);
    });
  }

  if (loginBtn) {
    loginBtn.addEventListener("click", async () => {
      const username = document.getElementById("loginUsername")?.value.trim();
      const password = document.getElementById("loginPassword")?.value.trim();

      if (!username || !password) {
        alert("Ingresa usuario y contraseña");
        return;
      }

      const user = await loginUser(username, password);

      if (user) {
        location.reload();
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", logout);
  }
}

/* =========================================
   TORNEOS
========================================= */

async function crearTorneo(datosTorneo) {
  try {
    const response = await fetch("http://localhost:3000/api/torneos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(datosTorneo)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Error al crear torneo");
    }

    console.log("Torneo guardado:", data);
    alert("Torneo guardado correctamente");
    return data;
  } catch (error) {
    console.error("Error:", error);
    alert("No se pudo guardar el torneo");
    return null;
  }
}

async function cargarTorneos() {
  try {
    const response = await fetch("http://localhost:3000/api/torneos");
    const torneos = await response.json();
    console.log("Torneos cargados:", torneos);
    return torneos;
  } catch (error) {
    console.error("Error cargando torneos:", error);
    return [];
  }
}

if (createTournamentForm) {
  createTournamentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const currentUser = getCurrentUser();
    if (!currentUser) {
      alert("Debes iniciar sesión");
      return;
    }

    const tournamentName = document.getElementById("tournamentName")?.value.trim();
    const participants = document.getElementById("participants")?.value;
    const level = document.getElementById("level")?.value.toLowerCase();
    const startDate = document.getElementById("startDate")?.value;

    const activeGame = document.querySelector("#modalGames .tag.active");
    const game = activeGame ? activeGame.textContent.trim() : "No definido";

    if (!tournamentName || !startDate) {
      alert("Por favor completa el nombre del torneo y la fecha de inicio.");
      return;
    }

    let modalidad = "solo";
    if (Number(participants) === 2) modalidad = "duo";
    if (Number(participants) > 2) modalidad = "squad";

    const datosTorneo = {
      nombre_torneo: tournamentName,
      juego: game,
      modalidad,
      nivel: level,
      fecha_inicio: startDate,
      fecha_fin: startDate,
      estado: "abierto",
      id_admin: currentUser.id || null
    };

    const torneoCreado = await crearTorneo(datosTorneo);
    if (!torneoCreado) return;

    if (modalOverlay) modalOverlay.classList.remove("show");
    createTournamentForm.reset();

    const modalGameButtons = document.querySelectorAll("#modalGames .tag");
    modalGameButtons.forEach((btn) => btn.classList.remove("active"));
    if (modalGameButtons[0]) {
      modalGameButtons[0].classList.add("active");
    }
  });
}

/* =========================================
   COMUNIDADES
========================================= */

async function unirComunidad(nombreComunidad, usuario) {
  try {
    const response = await fetch("http://localhost:3000/api/comunidades/unirse", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ nombreComunidad, usuario })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Error al unirse");
    }

    alert(`Te has unido a la comunidad: ${nombreComunidad}`);
    return data.comunidad;
  } catch (error) {
    console.error("Error:", error);
    alert("No se pudo unir a la comunidad");
    return null;
  }
}

async function salirComunidad(nombreComunidad, usuario) {
  try {
    const response = await fetch("http://localhost:3000/api/comunidades/salir", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ nombreComunidad, usuario })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Error al salir");
    }

    alert(`Saliste de la comunidad: ${nombreComunidad}`);
    return data.comunidad;
  } catch (error) {
    console.error("Error:", error);
    alert("No se pudo salir de la comunidad");
    return null;
  }
}

async function cargarComunidades() {
  try {
    const response = await fetch("http://localhost:3000/api/comunidades");
    const comunidades = await response.json();
    console.log("Comunidades:", comunidades);
    return comunidades;
  } catch (error) {
    console.error("Error cargando comunidades:", error);
    return [];
  }
}

async function pintarEstadoComunidades(usuario) {
  const comunidades = await cargarComunidades();

  if (!Array.isArray(comunidades)) return;

  document.querySelectorAll(".community-card").forEach((card) => {
    const titleElement = card.querySelector("h3");
    const button = card.querySelector(".outline-btn");
    const membersText = card.querySelector(".community-meta span");

    if (!titleElement || !button) return;

    const nombreTarjeta = titleElement.textContent.trim();

    const comunidad = comunidades.find(
      (item) => item.nombre.trim() === nombreTarjeta
    );

    if (!comunidad) return;

    if (membersText && typeof comunidad.miembros === "number") {
      membersText.textContent = comunidad.miembros.toLocaleString();
    }

    if (
      Array.isArray(comunidad.usuarios_unidos) &&
      comunidad.usuarios_unidos.includes(usuario)
    ) {
      button.textContent = "Salir";
      button.dataset.unido = "true";
    } else {
      button.textContent = "Unirse";
      button.dataset.unido = "false";
    }

    button.disabled = false;
    button.style.opacity = "1";
    button.style.cursor = "pointer";
  });
}

document.querySelectorAll(".community-card .outline-btn").forEach((button) => {
  button.addEventListener("click", async () => {
    const username = getCurrentUsername();
    if (!username) {
      alert("Debes iniciar sesión");
      return;
    }

    const card = button.closest(".community-card");
    const title = card.querySelector("h3").textContent.trim();
    const membersText = card.querySelector(".community-meta span");

    if (button.dataset.unido === "true") {
      const comunidadActualizada = await salirComunidad(title, username);

      if (comunidadActualizada) {
        button.textContent = "Unirse";
        button.dataset.unido = "false";

        if (membersText && typeof comunidadActualizada.miembros === "number") {
          membersText.textContent = comunidadActualizada.miembros.toLocaleString();
        }
      }

      return;
    }

    const comunidadActualizada = await unirComunidad(title, username);

    if (comunidadActualizada) {
      button.textContent = "Salir";
      button.dataset.unido = "true";

      if (membersText && typeof comunidadActualizada.miembros === "number") {
        membersText.textContent = comunidadActualizada.miembros.toLocaleString();
      }
    }
  });
});

/* =========================================
   RETOS
========================================= */

async function crearReto(retador, retado, juego = "No definido") {
  try {
    const response = await fetch("http://localhost:3000/api/retos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ retador, retado, juego })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Error al crear reto");
    }

    alert(`Has retado a ${retado}`);
    return data.reto;
  } catch (error) {
    console.error("Error:", error);
    alert("No se pudo crear el reto");
    return null;
  }
}

async function cargarRetos() {
  try {
    const response = await fetch("http://localhost:3000/api/retos");
    const retos = await response.json();
    return retos;
  } catch (error) {
    console.error("Error cargando retos:", error);
    return [];
  }
}

async function actualizarEstadoReto(idReto, estado) {
  try {
    const response = await fetch(`http://localhost:3000/api/retos/${idReto}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ estado })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Error al actualizar reto");
    }

    return data.reto;
  } catch (error) {
    console.error("Error:", error);
    alert("No se pudo actualizar el reto");
    return null;
  }
}

async function pintarEstadoRetos(retador) {
  const retos = await cargarRetos();
  if (!Array.isArray(retos)) return;

  document.querySelectorAll(".players-list .player-row").forEach((row) => {
    const nameElement = row.querySelector("h4");
    const button = row.querySelector(".outline-btn");

    if (!nameElement || !button) return;
    if (button.classList.contains("accept-btn") || button.classList.contains("reject-btn")) return;

    const nombreJugador = nameElement.textContent.trim();

    const yaRetado = retos.some(
      (reto) => reto.retador === retador && reto.retado === nombreJugador
    );

    if (yaRetado) {
      button.textContent = "Retado";
      button.disabled = true;
      button.style.opacity = "0.7";
      button.style.cursor = "not-allowed";
      button.dataset.retado = "true";
    } else {
      button.textContent = "Retar";
      button.disabled = false;
      button.style.opacity = "1";
      button.style.cursor = "pointer";
      button.dataset.retado = "false";
    }
  });
}

document.querySelectorAll(".players-list .outline-btn").forEach((button) => {
  button.addEventListener("click", async () => {
    if (button.classList.contains("accept-btn") || button.classList.contains("reject-btn")) {
      return;
    }

    const username = getCurrentUsername();
    if (!username) {
      alert("Debes iniciar sesión");
      return;
    }

    if (button.dataset.retado === "true") {
      return;
    }

    const row = button.closest(".player-row");
    const playerName = row.querySelector("h4").textContent.trim();
    const juegoTexto = row.querySelector("p")
      ? row.querySelector("p").textContent.trim()
      : "No definido";

    const retoGuardado = await crearReto(username, playerName, juegoTexto);

    if (retoGuardado) {
      button.textContent = "Retado";
      button.disabled = true;
      button.style.opacity = "0.7";
      button.style.cursor = "not-allowed";
      button.dataset.retado = "true";

      await renderHistorialRetosPerfil(username);
      await renderRetos(username, username);
    }
  });
});

async function renderRetos(retador, usuarioActual) {
  const retos = await cargarRetos();

  const sentContainer = document.getElementById("sentChallengesList");
  const receivedContainer = document.getElementById("receivedChallengesList");

  if (!sentContainer || !receivedContainer) return;

  const enviados = retos.filter((reto) => reto.retador === retador);
  const recibidos = retos.filter(
    (reto) => reto.retado === usuarioActual && reto.estado === "pendiente"
  );

  if (enviados.length === 0) {
    sentContainer.innerHTML = `<p style="opacity: 0.8;">No has enviado retos.</p>`;
  } else {
    sentContainer.innerHTML = enviados
      .map((reto) => `
        <div class="player-row">
          <div>
            <h4>${reto.retado}</h4>
            <p>${reto.juego} · Estado: ${reto.estado}</p>
          </div>
          <div>
            <button class="outline-btn" disabled style="opacity:0.7; cursor:not-allowed;">
              ${reto.estado === "pendiente" ? "Pendiente" : reto.estado}
            </button>
          </div>
        </div>
      `)
      .join("");
  }

  if (recibidos.length === 0) {
    receivedContainer.innerHTML = `<p style="opacity: 0.8;">No has recibido retos.</p>`;
  } else {
    receivedContainer.innerHTML = recibidos
      .map((reto) => `
        <div class="player-row" data-id="${reto._id}">
          <div>
            <h4>${reto.retador}</h4>
            <p>${reto.juego}</p>
          </div>
          <div style="display:flex; gap:10px;">
            <button class="outline-btn accept-btn">Aceptar</button>
            <button class="outline-btn reject-btn">Rechazar</button>
          </div>
        </div>
      `)
      .join("");

    receivedContainer.querySelectorAll(".accept-btn").forEach((button) => {
      button.addEventListener("click", async () => {
        const row = button.closest(".player-row");
        const idReto = row.dataset.id;

        const retoActualizado = await actualizarEstadoReto(idReto, "aceptado");

        if (retoActualizado) {
          alert("Reto aceptado");
          await renderRetos(retador, usuarioActual);
          await renderHistorialRetosPerfil(usuarioActual);
        }
      });
    });

    receivedContainer.querySelectorAll(".reject-btn").forEach((button) => {
      button.addEventListener("click", async () => {
        const row = button.closest(".player-row");
        const idReto = row.dataset.id;

        const retoActualizado = await actualizarEstadoReto(idReto, "rechazado");

        if (retoActualizado) {
          alert("Reto rechazado");
          await renderRetos(retador, usuarioActual);
          await renderHistorialRetosPerfil(usuarioActual);
        }
      });
    });
  }
}

async function renderHistorialRetosPerfil(usuarioActual) {
  const retos = await cargarRetos();
  const container = document.getElementById("profileChallengesHistory");

  if (!container) return;

  const historial = retos.filter(
    (reto) =>
      reto.retador === usuarioActual ||
      reto.retado === usuarioActual
  );

  if (historial.length === 0) {
    container.innerHTML = `<p style="opacity: 0.8;">No hay retos registrados.</p>`;
    return;
  }

  container.innerHTML = historial
    .map((reto) => {
      const esEnviado = reto.retador === usuarioActual;

      return `
        <div class="player-row">
          <div>
            <h4>${esEnviado ? "Vs. " + reto.retado : "De " + reto.retador}</h4>
            <p>
              ${reto.juego} ·
              ${esEnviado ? "Enviado" : "Recibido"} ·
              Estado: ${reto.estado}
            </p>
          </div>
          <div>
            <button class="outline-btn" disabled style="opacity:0.7; cursor:not-allowed;">
              ${reto.estado}
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

/* =========================================
   INICIO DE APP
========================================= */

(async () => {
  initAuth();

  const currentUser = applyLoggedUserToUI();
  if (!currentUser) return;

  await pintarEstadoComunidades(currentUser.username);
  await pintarEstadoRetos(currentUser.username);
  await renderRetos(currentUser.username, currentUser.username);
  await renderHistorialRetosPerfil(currentUser.username);
})();
/* =========================================
   AUTH MODAL — TABS + SWITCH
========================================= */

const authModal = document.getElementById('authModal');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const sidebar = document.querySelector('.sidebar');

function showAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  document.querySelector(`.auth-tab[data-tab="${tab}"]`)?.classList.add('active');
  document.getElementById(`auth${tab.charAt(0).toUpperCase() + tab.slice(1)}`)?.classList.add('active');
}

document.getElementById('openLogin')?.addEventListener('click', () => {
  authModal.classList.add('active');
  showAuthTab('login');
});

document.getElementById('openRegister')?.addEventListener('click', () => {
  authModal.classList.add('active');
  showAuthTab('register');
});

document.getElementById('closeAuthModal')?.addEventListener('click', () => {
  authModal.classList.remove('active');
});

authModal?.addEventListener('click', (e) => {
  if (e.target === authModal) authModal.classList.remove('active');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && authModal) {
    authModal.classList.remove('active');
  }
});

document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => showAuthTab(tab.dataset.tab));
});

document.getElementById('switchToRegister')?.addEventListener('click', (e) => {
  e.preventDefault();
  showAuthTab('register');
});

document.getElementById('switchToLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  showAuthTab('login');
});

/* =========================================
   SIDEBAR HAMBURGUESA
========================================= */

document.getElementById('menuToggle')?.addEventListener('click', () => {
  sidebar?.classList.toggle('open');
  sidebarBackdrop?.classList.toggle('show');
});

sidebarBackdrop?.addEventListener('click', () => {
  sidebar?.classList.remove('open');
  sidebarBackdrop?.classList.remove('show');
});

/* Cerrar sidebar al navegar */
menuItems.forEach((item) => {
  item.addEventListener('click', () => {
    sidebar?.classList.remove('open');
    sidebarBackdrop?.classList.remove('show');
  });
});