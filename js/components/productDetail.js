// js/components/productDetail.js

import { addToCart } from "../services/cartService.js";
import { renderCart } from "./cartDOM.js";

/**
 * Inicializa el escucha de eventos para el boton "Ver Detalles" en todo el catalogo.
 */
export function initProductDetail() {
  const productGrid = document.getElementById("product-grid");
  const closeDetailBtn = document.getElementById("close-detail");

  if (!productGrid || !closeDetailBtn) return;

  productGrid.addEventListener("click", (e) => {
    const detailsBtn = e.target.closest(".btn-details");
    if (!detailsBtn || detailsBtn.disabled) return;

    const productId = detailsBtn.getAttribute("data-id");
    const card = detailsBtn.closest(".product-card");
    if (!card) return;

    const priceElement = card.querySelector("[class^='price-']");
    const rawPrice = priceElement ? priceElement.innerText.replace(/[^0-9]/g, "") : "0";

    const productData = {
      id: productId,
      name: card.querySelector(".product-title")?.innerText || "Perfume",
      brand: card.querySelector(".product-brand")?.innerText || "D or D Essence",
      image_url: card.querySelector(".product-image-container img")?.src || "",
      price: Number(rawPrice) || 0,
      size: "100 ml",
      description: "Una fragancia iconica y sofisticada, seleccionada minuciosamente para resaltar tu presencia y dejar una estela inolvidable.",
      stock: 10
    };

    openDetailModal(productData);
  });

  closeDetailBtn.addEventListener("click", closeDetailModal);
}

function openDetailModal(product) {
  const detailModal = document.getElementById("product-detail-modal");
  const modalBody = document.getElementById("product-detail-body");
  const overlay = document.getElementById("sidebar-overlay");

  if (!detailModal || !modalBody || !overlay) return;

  modalBody.innerHTML = `
    <div style="display: flex; gap: 20px; flex-wrap: wrap; align-items: center; padding-top: 10px;">
      <div style="flex: 1; min-width: 200px; text-align: center; background-color: #fdfdfd; padding: 15px; border-radius: 6px;">
        <img src="${product.image_url}" alt="${product.name}" style="max-width: 100%; max-height: 240px; object-fit: contain;">
      </div>
      
      <div style="flex: 1.2; min-width: 240px; display: flex; flex-direction: column; gap: 12px;">
        <div>
          <span style="font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: var(--color-text-muted); font-weight: bold;">${product.brand}</span>
          <h4 style="margin: 2px 0 6px 0; font-size: 22px; font-family: serif; color: var(--color-text-dark);">${product.name}</h4>
          <span style="display: inline-block; background-color: #f2f2f2; font-size: 11px; padding: 3px 8px; border-radius: 3px; font-weight: bold; color: var(--color-text-dark);">${product.size}</span>
        </div>
        
        <p style="font-size: 13.5px; line-height: 1.5; color: var(--color-text-muted); margin: 0;">
          ${product.description}
        </p>
        
        <div style="font-size: 20px; font-weight: bold; color: var(--color-text-dark); margin-top: 5px;">
          RD$ ${product.price.toLocaleString()}
        </div>
        
        <button id="btn-add-from-detail" class="btn-auth-submit" style="margin-top: 5px;">
          Añadir a la Bolsa
        </button>
      </div>
    </div>
  `;

  document.getElementById("btn-add-from-detail").addEventListener("click", () => {
    const success = addToCart(product, 1);

    if (success) {
      renderCart();
      closeDetailModal();
      document.getElementById("cart-sidebar")?.classList.add("open");
      overlay.classList.add("open");
    }
  });

  detailModal.classList.add("open");
  overlay.classList.add("open");
}

function closeDetailModal() {
  const detailModal = document.getElementById("product-detail-modal");
  const overlay = document.getElementById("sidebar-overlay");
  const cartSidebar = document.getElementById("cart-sidebar");
  const authModal = document.getElementById("auth-modal");

  if (!detailModal || !overlay) return;

  detailModal.classList.remove("open");

  if (!cartSidebar?.classList.contains("open") && !authModal?.classList.contains("open")) {
    overlay.classList.remove("open");
  }
}
