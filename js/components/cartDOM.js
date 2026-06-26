// js/components/cartDOM.js

import { createOrderInDB, sendOrderToWhatsApp } from "../services/orderService.js";
import { loadCart, getCartItems, updateQuantity, removeFromCart, getCartTotals, clearCart } from "../services/cartService.js";
import { supabase } from "../config/supabase.js";

// Variable temporal para recordar que producto queremos borrar mientras la tarjetita esta abierta
let productIdToDelete = null;

/**
 * Inicializa todos los eventos del carrito (abrir, cerrar y capturar clics globales)
 */
export function initCartDOM() {
  const cartBtn = document.getElementById("cart-btn");
  const closeCartBtn = document.getElementById("close-cart");
  const cartSidebar = document.getElementById("cart-sidebar");
  const overlay = document.getElementById("sidebar-overlay");

  // Eventos para abrir y cerrar el panel lateral
  cartBtn.addEventListener("click", () => {
    cartSidebar.classList.add("open");
    overlay.classList.add("open");
    renderCart();
  });

  closeCartBtn.addEventListener("click", () => {
    cartSidebar.classList.remove("open");
    overlay.classList.remove("open");
  });

  // Asignamos el escucha de clics directamente al contenedor del carrito
  const cartItemsContainer = document.getElementById("cart-items");
  cartItemsContainer.addEventListener("click", handleCartActions);

  // Configuracion de los botones de la nueva Tarjetita de Confirmacion Premium
  document.getElementById("confirm-btn-no").addEventListener("click", closeCustomConfirm);
  document.getElementById("confirm-btn-yes").addEventListener("click", executeConfirmDelete);

  // Cargar datos guardados inicialmente
  loadCart();
  updateCartBadge();

  // Detector para el boton Confirmar Pedido (blindado)
  const checkoutBtn = document.getElementById("checkout-btn");

  checkoutBtn.addEventListener("click", async () => {
    const items = getCartItems();
    if (items.length === 0) return;

    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      alert("Para procesar tu pedido premium, por favor inicia sesion o crea una cuenta primero.");
      document.getElementById("cart-sidebar").classList.remove("open");
      document.getElementById("sidebar-overlay").classList.remove("open");
      document.getElementById("auth-modal").classList.add("open");
      document.getElementById("sidebar-overlay").classList.add("open");
      return;
    }

    document.getElementById("cart-sidebar").classList.remove("open");
    const shippingModal = document.getElementById("shipping-modal");
    if (shippingModal) {
      shippingModal.classList.add("open");
      document.getElementById("sidebar-overlay").classList.add("open");
    }
  });

  document.getElementById("close-shipping").addEventListener("click", () => {
    document.getElementById("shipping-modal").classList.remove("open");
    document.getElementById("sidebar-overlay").classList.remove("open");
  });

  const shippingForm = document.getElementById("shipping-form");
  if (shippingForm) {
    shippingForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const btnSubmit = document.getElementById("btn-submit-shipping");
      const items = getCartItems();
      const direccionCompleta = document.getElementById("shipping-address-input").value;
      const notes = document.getElementById("shipping-notes").value;
      const shippingError = document.getElementById("shipping-error");

      if (items.length === 0) return;
      if (!direccionCompleta.trim()) {
        shippingError.innerText = "Escribe una direccion de entrega para continuar.";
        return;
      }

      btnSubmit.innerText = "Registrando Pedido...";
      btnSubmit.style.pointerEvents = "none";
      shippingError.innerText = "";

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        btnSubmit.innerText = "Enviar Pedido a WhatsApp";
        btnSubmit.style.pointerEvents = "auto";
        document.getElementById("shipping-modal").classList.remove("open");
        document.getElementById("auth-modal").classList.add("open");
        return;
      }

      const userId = session.user.id;
      
      const { data: profile } = await supabase
        .from("profiles")
        .select("name, phone")
        .eq("id", userId)
        .single();

      const clienteNombre = profile?.name || session.user.email.split("@")[0];
      const clienteTelefono = profile?.phone || "Sin Telefono";
      const { totalAmount } = getCartTotals();

      const dbResult = await createOrderInDB(userId, clienteNombre, clienteTelefono, direccionCompleta, notes, items, totalAmount);

      if (dbResult.success) {
        const whatsAppLink = sendOrderToWhatsApp(clienteNombre, clienteTelefono, direccionCompleta, notes, items, totalAmount);
        
        clearCart();
        renderCart();
        document.getElementById("shipping-modal").classList.remove("open");
        document.getElementById("sidebar-overlay").classList.remove("open");
        shippingForm.reset();

        btnSubmit.innerText = "Enviar Pedido a WhatsApp";
        btnSubmit.style.pointerEvents = "auto";

        window.open(whatsAppLink, "_blank");
      } else {
        shippingError.innerText = "Error al guardar el pedido. Intentalo de nuevo.";
        btnSubmit.innerText = "Enviar Pedido a WhatsApp";
        btnSubmit.style.pointerEvents = "auto";
      }
    });
  }
}

/**
 * Redibuja por completo la lista de productos dentro del menu lateral del carrito
 */
export function renderCart() {
  const cartItemsContainer = document.getElementById("cart-items");
  const totalAmountSpan = document.getElementById("cart-total-amount");
  const checkoutBtn = document.getElementById("checkout-btn");
  
  const items = getCartItems();
  const { totalAmount } = getCartTotals();

  updateCartBadge();

  if (items.length === 0) {
    cartItemsContainer.innerHTML = `
      <div style="text-align: center; padding: 40px 0; color: var(--color-text-muted);">
        <span class="material-icons-outlined" style="font-size: 48px; margin-bottom: 10px;">shopping_bag</span>
        <p style="font-size: 14px; margin: 0;">Tu bolsa de compras está vacía.</p>
      </div>
    `;
    totalAmountSpan.innerText = "RD$ 0";
    checkoutBtn.classList.add("disabled");
    return;
  }

  // Generamos el HTML usando el nuevo selector estilizado
  cartItemsContainer.innerHTML = items.map(item => `
    <div class="cart-item">
      <img src="${item.image_url || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=100'}" alt="${item.name}" style="width: 65px; height: 65px; object-fit: contain;">
      
      <div style="flex: 1;">
        <h5 style="font-size: 14px; margin: 0; color: var(--color-text-dark); font-weight: bold; line-height: 1.2;">${item.name}</h5>
        <p style="font-size: 11px; color: var(--color-text-muted); margin: 2px 0 6px 0;">${item.brand}</p>
        <span style="font-size: 13px; font-weight: bold; color: var(--color-text-dark);">RD$ ${item.price.toLocaleString()}</span>
      </div>

      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
        <div class="premium-qty-selector">
          <button class="premium-qty-btn btn-qty-minus" data-id="${item.id}">-</button>
          <span class="premium-qty-value">${item.quantity}</span>
          <button class="premium-qty-btn btn-qty-plus" data-id="${item.id}">+</button>
        </div>
        <button class="btn-premium-remove" data-id="${item.id}">
          <span class="material-icons-outlined" style="font-size: 14px;" data-id="${item.id}">delete</span> Quitar
        </button>
      </div>
    </div>
  `).join("");

  totalAmountSpan.innerText = `RD$ ${totalAmount.toLocaleString()}`;
  checkoutBtn.classList.remove("disabled");
}

function updateCartBadge() {
  const cartCountBadge = document.getElementById("cart-count");
  if (cartCountBadge) {
    const { totalProducts } = getCartTotals();
    cartCountBadge.innerText = totalProducts;
  }
}

/**
 * Atrapa los clics evaluando las clases CSS de los botones
 */
function handleCartActions(e) {
  // Buscamos el elemento que tenga el atributo data-id, ya sea el boton o el icono interno
  const targetElement = e.target.closest("[data-id]");
  if (!targetElement) return;

  const productId = targetElement.getAttribute("data-id");
  const items = getCartItems();
  const currentItem = items.find(item => String(item.id) === String(productId));

  if (!currentItem) return;

  // Accion: Aumentar cantidad
  if (e.target.classList.contains("btn-qty-plus")) {
    updateQuantity(productId, currentItem.quantity + 1);
    renderCart();
  } 
  // Accion: Reducir cantidad
  else if (e.target.classList.contains("btn-qty-minus")) {
    updateQuantity(productId, currentItem.quantity - 1);
    renderCart();
  } 
  // Accion: Quitar producto (dispara la nueva tarjetita)
  else if (e.target.classList.contains("btn-premium-remove") || e.target.closest(".btn-premium-remove")) {
    openCustomConfirm(productId, currentItem.name);
  }
}

/**
 * Abre la tarjetita de confirmacion estilizada
 */
function openCustomConfirm(productId, productName) {
  productIdToDelete = productId;
  document.getElementById("confirm-box-text").innerHTML = `¿Seguro que deseas quitar <strong>${productName}</strong> de tu bolsa?`;
  document.getElementById("custom-confirm-box").classList.add("open");
}

function closeCustomConfirm() {
  productIdToDelete = null;
  document.getElementById("custom-confirm-box").classList.remove("open");
}

/**
 * Ejecuta la eliminacion real cuando el usuario pulsa "Quitar" en la tarjetita
 */
function executeConfirmDelete() {
  if (productIdToDelete) {
    removeFromCart(productIdToDelete);
    renderCart();
    closeCustomConfirm();
  }
}
