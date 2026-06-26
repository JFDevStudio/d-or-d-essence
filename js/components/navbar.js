// js/components/navbar.js

import { loginUser, registerUser, logoutUser, getCurrentUser } from "../services/authService.js";
import { supabase } from "../config/supabase.js";

// Variables globales para controlar en qué pantalla está el usuario
let currentView = "login"; // Valores: "login" o "register"
let currentUserSession = null;

/**
 * Inicializa todos los eventos de la barra de navegación y el modal
 */
export function initNavbar() {
  const authBtn = document.getElementById("auth-btn");
  const authModal = document.getElementById("auth-modal");
  const closeAuthBtn = document.getElementById("close-auth");
  const overlay = document.getElementById("sidebar-overlay");

  // Abrir modal al hacer clic en el ícono de usuario
  authBtn.addEventListener("click", () => {
    if (currentUserSession) {
      // Si ya está logueado y presiona el botón, cerramos sesión de una vez
      executeLogout();
    } else {
      openAuthModal();
    }
  });

  // Cerrar modal al hacer clic en la 'X' o en el fondo oscuro
  closeAuthBtn.addEventListener("click", closeAuthModal);
  overlay.addEventListener("click", () => {
    closeAuthModal();
    // Aprovechamos el overlay por si el carrito también está abierto
    document.getElementById("cart-sidebar").classList.remove("open");
  });

  // Verificar si hay una sesión guardada en el navegador al cargar la página
  checkUserSession();
}

function openAuthModal() {
  const authModal = document.getElementById("auth-modal");
  const overlay = document.getElementById("sidebar-overlay");
  
  currentView = "login";
  renderAuthForm();
  
  authModal.classList.add("open");
  overlay.classList.add("open");
}

function closeAuthModal() {
  const authModal = document.getElementById("auth-modal");
  const overlay = document.getElementById("sidebar-overlay");
  
  authModal.classList.remove("open");
  overlay.classList.remove("open");
}

/**
 * Inyecta dinámicamente el HTML del formulario según la vista activa
 */
function renderAuthForm() {
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("auth-modal-body");
  const errorDiv = document.getElementById("auth-error");
  
  errorDiv.style.display = "none"; // Ocultamos errores anteriores

  if (currentView === "login") {
    modalTitle.innerText = "Iniciar Sesión";
    modalBody.innerHTML = `
      <form class="auth-form" id="login-form">
        <div class="form-group">
          <label>Correo Electrónico</label>
          <input type="email" id="auth-email" required placeholder="ejemplo@correo.com">
        </div>
        <div class="form-group">
          <label>Contraseña</label>
          <input type="password" id="auth-password" required placeholder="******">
        </div>
        <button type="submit" class="btn-auth-submit">Entrar</button>
        <p class="auth-switch-text">¿No tienes cuenta? <button type="button" id="switch-to-reg">Regístrate aquí</button></p>
      </form>
    `;
    
    // Evento para cambiar a la vista de registro
    document.getElementById("switch-to-reg").addEventListener("click", () => {
      currentView = "register";
      renderAuthForm();
    });

    // Evento de envío del formulario de Login
    document.getElementById("login-form").addEventListener("submit", handleLogin);

  } else {
    modalTitle.innerText = "Crear Cuenta";
    modalBody.innerHTML = `
      <form class="auth-form" id="register-form">
        <div class="form-group">
          <label>Nombre Completo</label>
          <input type="text" id="reg-name" required placeholder="Juan Pérez">
        </div>
        <div class="form-group">
          <label>Teléfono / WhatsApp</label>
          <input type="tel" id="reg-phone" required placeholder="809-555-5555">
        </div>
        <div class="form-group">
          <label>Correo Electrónico</label>
          <input type="email" id="reg-email" required placeholder="tu@correo.com">
        </div>
        <div class="form-group">
          <label>Contraseña (Mínimo 6 caracteres)</label>
          <input type="password" id="reg-password" required placeholder="******">
        </div>
        <button type="submit" class="btn-auth-submit">Registrarme</button>
        <p class="auth-switch-text">¿Ya tienes cuenta? <button type="button" id="switch-to-login">Inicia Sesión</button></p>
      </form>
    `;

    // Evento para cambiar a la vista de login
    document.getElementById("switch-to-login").addEventListener("click", () => {
      currentView = "login";
      renderAuthForm();
    });

    // Evento de envío del formulario de Registro
    document.getElementById("register-form").addEventListener("submit", handleRegister);
  }
}

/**
 * Gestores de eventos asíncronos para el envío de datos
 */
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById("auth-email").value;
  const password = document.getElementById("auth-password").value;
  
  const result = await loginUser(email, password);
  if (result.success) {
    currentUserSession = result.user;
    const profile = await getUserProfileRole(result.user.id);
    updateNavbarUI(profile || result.profile);
    closeAuthModal();
  } else {
    showAuthError("Correo o contraseña incorrectos.");
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById("reg-name").value;
  const phone = document.getElementById("reg-phone").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;

  if (password.length < 6) {
    showAuthError("La contraseña debe tener al menos 6 caracteres.");
    return;
  }

  const result = await registerUser(email, password, name, phone);
  
  if (result.success) {
    // 1. Cambiamos el título del modal para avisar el éxito
    const modalTitle = document.getElementById("modal-title");
    modalTitle.innerText = "¡Cuenta Creada! 🎉";

    // 2. Inyectamos una interfaz limpia con el mensaje de éxito y el botón dinámico
    const modalBody = document.getElementById("auth-modal-body");
    modalBody.innerHTML = `
      <div style="text-align: center; padding: 20px 0;">
        <span class="material-icons-outlined" style="font-size: 48px; color: var(--color-gold); margin-bottom: 15px;">check_circle</span>
        <p style="font-size: 15px; margin-bottom: 20px; color: var(--color-text-dark);">
          Tu cuenta ha sido registrada con éxito en <strong>D or D Essence</strong>.
        </p>
        <button type="button" id="btn-go-login" class="btn-auth-submit">Ir a Iniciar Sesión</button>
      </div>
    `;

    // 3. Programamos el botón para que salte al Login cargando los datos automáticamente
    document.getElementById("btn-go-login").addEventListener("click", () => {
      currentView = "login"; // Cambiamos la vista interna a Login
      renderAuthForm();      // Pintamos el formulario de Login tradicional
      
      // 🚀 ¡Aquí está la magia! Rellenamos los inputs de inmediato con los datos guardados
      document.getElementById("auth-email").value = email;
      document.getElementById("auth-password").value = password;
    });

  } else {
    showAuthError(result.error || "Error al registrar la cuenta.");
  }
}

async function executeLogout() {
  if (confirm("¿Deseas cerrar tu sesión actual?")) {
    const result = await logoutUser();
    if (result.success) {
      currentUserSession = null;
      location.reload(); // Recargamos para limpiar el estado de la app de forma segura
    }
  }
}

async function checkUserSession() {
  const session = await getCurrentUser();
  if (session) {
    currentUserSession = session.user;
    const profile = await getUserProfileRole(session.user.id);
    updateNavbarUI(profile || session.profile);
  }
}

function updateNavbarUI(profile) {
  const authBtn = document.getElementById("auth-btn");
  const ordersLink = document.getElementById("nav-orders-link");
  const menuLinksContainer = document.getElementById("nav-menu");
  
  if (profile) {
    // Cambiamos el ícono por la palabra "Salir" o un ícono de logout para indicar que puede cerrar sesión
    authBtn.innerHTML = `<span class="material-icons-outlined" title="Cerrar Sesión">logout</span>`;
    
    // Si el usuario está logueado, mostramos el link de sus pedidos
    ordersLink.style.display = "block";
    
    const currentAdminLink = document.getElementById("nav-admin-link");
    if (currentAdminLink) currentAdminLink.remove();

    if (profile.role === "admin" && menuLinksContainer) {
      menuLinksContainer.insertAdjacentHTML("beforeend", `
        <a href="admin.html" class="nav-admin-link" id="nav-admin-link" style="
          display: flex;
          align-items: center;
          gap: 5px;
          color: #b392ac;
          font-weight: bold;
          text-decoration: none;
          border: 1px solid #b392ac;
          padding: 5px 12px;
          border-radius: 20px;
          font-size: 13px;
          transition: all 0.3s;
        ">
          <span class="material-icons-outlined" style="font-size: 16px;">king_bed</span> Admin 👑
        </a>
      `);
    }
  }
}

async function getUserProfileRole(userId) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (error) {
    console.error("Error consultando el rol del usuario:", error.message);
    return null;
  }

  return profile;
}

function showAuthError(message) {
  const errorDiv = document.getElementById("auth-error");
  errorDiv.innerText = message;
  errorDiv.style.display = "block";
}
