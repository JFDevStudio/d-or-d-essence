// js/components/productCard.js

import { addToCart } from "../services/cartService.js";
import { renderCart } from "./cartDOM.js";
import { getProducts } from "../services/productService.js";

/**
 * Renderiza la rejilla de productos en el HTML basandose en la categoria seleccionada.
 */
export async function renderCatalog(category = "all") {
  const gridContainer = document.getElementById("product-grid");
  
  if (!gridContainer) return;

  // 1. Estado de carga elegante
  gridContainer.innerHTML = `<div class="loading-placeholder">Buscando fragancias exclusivas...</div>`;

  // 2. Traemos los perfumes reales de Supabase
  const products = await getProducts(category);

  if (products.length === 0) {
    gridContainer.innerHTML = `<div class="loading-placeholder">No hay perfumes disponibles en esta categoria por el momento.</div>`;
    return;
  }

  // 3. Limpiamos el contenedor
  gridContainer.innerHTML = "";

  // 4. Recorremos cada perfume y construimos su tarjeta visual
  products.forEach((product) => {
    let finalPrice = product.price;
    if (product.is_offer && product.discount_percentage > 0) {
      finalPrice = product.price * (1 - product.discount_percentage / 100);
    }

    const isAgotado = product.stock <= 0;

    const card = document.createElement("div");
    card.className = "product-card";
    
    // Nota: anadimos un boton con el icono de carrito rapido al lado de "Ver Detalles".
    card.innerHTML = `
      ${product.is_offer ? `<span class="offer-badge">-${product.discount_percentage}% OFF</span>` : ""}
      
      <div class="product-image-container">
        <img src="${product.image_url || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=300'}" alt="${product.name}">
      </div>
      
      <span class="product-brand">${product.brand}</span>
      <h4 class="product-title">${product.name}</h4>
      
      <div class="product-price-box">
        ${product.is_offer 
          ? `<span class="price-offer">RD$ ${finalPrice.toLocaleString()}</span><span class="price-old">RD$ ${product.price.toLocaleString()}</span>`
          : `<span class="price-regular">RD$ ${product.price.toLocaleString()}</span>`
        }
      </div>
      
      <div class="product-actions">
        <button class="btn-details" ${isAgotado ? "disabled style='background-color:#bbb; cursor:not-allowed;'" : ""} data-id="${product.id}">
          ${isAgotado ? "Agotado" : "Ver Detalles"}
        </button>
        <button class="btn-add-fast action-btn-cart" ${isAgotado ? "disabled style='opacity:0.5; cursor:not-allowed;'" : ""} data-id="${product.id}" style="background: none; border: 1px solid #ddd; padding: 0 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: var(--transition-smooth);">
          <span class="material-icons-outlined" data-id="${product.id}">shopping_bag</span>
        </button>
      </div>
    `;

    // Evento click: anadir directo al carrito al pulsar el icono de la bolsa.
    const addFastBtn = card.querySelector(".btn-add-fast");
    if (addFastBtn && !isAgotado) {
      addFastBtn.addEventListener("click", () => {
        const success = addToCart(product, 1);
        
        if (success) {
          renderCart();
          
          document.getElementById("cart-sidebar").classList.add("open");
          document.getElementById("sidebar-overlay").classList.add("open");
        }
      });
    }

    gridContainer.appendChild(card);
  });
}

/**
 * Enciende los filtros de categorias ("Todos", "Para El", etc.) para que reaccionen al clic.
 */
export function initCatalogFilters() {
  const filterButtons = document.querySelectorAll(".filter-btn");

  filterButtons.forEach((button) => {
    button.addEventListener("click", (e) => {
      // Quitamos la clase activa del boton anterior y se la ponemos al presionado
      document.querySelector(".filter-btn.active").classList.remove("active");
      e.target.classList.add("active");

      // Leemos la categoria del boton y recargamos el catalogo con el filtro
      const selectedCategory = e.target.getAttribute("data-category");
      renderCatalog(selectedCategory);
    });
  });
}
