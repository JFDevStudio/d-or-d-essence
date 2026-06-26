// js/components/adminDashboard.js
import { supabase } from "../config/supabase.js";

document.addEventListener("DOMContentLoaded", async () => {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    window.location.href = "index.html";
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", session.user.id)
    .single();

  if (error || !profile || profile.role !== "admin") {
    alert("❌ Acceso denegado. Este panel está reservado para los administradores de D or D Essence.");
    window.location.href = "index.html";
    return;
  }

  initAdminTabs();
  loadDashboardData();
  setupProductForm();
});

// 🔄 1. Control de Pestañas Interactivas
function initAdminTabs() {
  const menuItems = document.querySelectorAll('.menu-item');
  const sections = document.querySelectorAll('.admin-section');

  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      menuItems.forEach(i => i.classList.remove('active'));
      sections.forEach(s => s.classList.remove('active'));
      
      item.classList.add('active');
      document.getElementById(item.dataset.target).classList.add('active');
    });
  });

  document.getElementById('btn-back-store').addEventListener('click', () => {
    window.location.href = 'index.html';
  });
}

// 🌐 2. Cargar Datos desde Supabase
async function loadDashboardData() {
  try {
    // Jalamos órdenes y productos en paralelo
    const [ordersRes, productsRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*")
    ]);

    if (ordersRes.error) throw ordersRes.error;
    if (productsRes.error) throw productsRes.error;

    const orders = ordersRes.data;
    const products = productsRes.data;

    // Calcular Métricas
    const totalSales = orders
      .filter(o => o.status === 'completed')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    // Renderizar Métricas en Pantalla
    document.getElementById("metric-sales").innerText = `$${totalSales.toLocaleString('es-DO')}`;
    document.getElementById("metric-orders").innerText = orders.length;
    document.getElementById("metric-products").innerText = products.length;

    // Renderizar Tablas
    renderOrdersTable(orders);
    renderProductsTable(products);

  } catch (error) {
    console.error("❌ Error cargando el dashboard:", error.message);
  }
}

// 📦 3. Pintar Tabla de Pedidos
function renderOrdersTable(orders) {
  const tbody = document.getElementById("table-orders-body");
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color:#666;">No hay pedidos registrados aún.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(order => {
    const statusClass = order.status === 'completed' ? 'status-completed' : 'status-pending';
    const statusText = order.status === 'completed' ? 'Completado' : 'Pendiente';
    
    return `
      <tr>
        <td><strong>${order.customer_name || 'Cliente Premium'}</strong></td>
        <td>${order.phone || 'Sin número'}</td>
        <td>${order.shipping_address || 'Recogida en tienda'}</td>
        <td>$${Number(order.total_amount).toLocaleString('es-DO')}</td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>
          ${order.status !== 'completed' ? 
            `<button class="btn-status" data-id="${order.id}">✔ Completar</button>` : 
            `<span style="color: #444; font-size: 12px;">Sin acciones</span>`
          }
        </td>
      </tr>
    `;
  }).join('');

  // Agregar eventos a los botones de completar
  tbody.querySelectorAll(".btn-status").forEach(btn => {
    btn.addEventListener("click", async (e) => {
      const orderId = e.target.dataset.id;
      e.target.innerText = "Procesando...";
      
      // Actualizamos estado en Supabase
      const { error } = await supabase.from("orders").update({ status: "completed" }).eq("id", orderId);
      if (!error) {
        loadDashboardData(); // Recargamos la info limpia
      }
    });
  });
}

// 🧴 4. Pintar Tabla de Inventario
function renderProductsTable(products) {
  const tbody = document.getElementById("table-products-body");
  if (!tbody) return;

  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color:#666;">No hay productos en la base de datos.</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td>
        <img src="${p.image_url || 'https://placehold.co/80x80?text=Perfume'}" alt="${p.name}" style="width: 48px; height: 48px; object-fit: contain; border-radius: 6px; background: #0d0d0d;">
      </td>
      <td><strong>${p.name}</strong></td>
      <td>$${Number(p.price).toLocaleString('es-DO')}</td>
      <td>
        <span style="color: ${p.stock <= 3 ? '#f5b041' : '#2ecc71'}; font-weight: bold;">
          ${p.stock} uds
        </span>
      </td>
      <td><span style="color: #444; font-size: 12px;">Sin acciones</span></td>
    </tr>
  `).join('');
}

function setupProductForm() {
  const btnAdd = document.getElementById("btn-add-product");
  const modal = document.getElementById("modal-product");
  const overlay = document.getElementById("modal-overlay");
  const btnClose = document.getElementById("btn-close-prod-modal");
  const form = document.getElementById("form-add-product");

  if (!btnAdd || !modal || !overlay || !btnClose || !form) return;

  btnAdd.addEventListener("click", () => {
    modal.style.display = "block";
    overlay.style.display = "block";
  });

  const closeModal = () => {
    modal.style.display = "none";
    overlay.style.display = "none";
    form.reset();
  };

  btnClose.addEventListener("click", closeModal);
  overlay.addEventListener("click", closeModal);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("prod-name").value.trim();
    const price = parseFloat(document.getElementById("prod-price").value);
    const stock = parseInt(document.getElementById("prod-stock").value, 10);
    const image_url = document.getElementById("prod-image").value.trim() || "https://placehold.co/300x300?text=Perfume";

    try {
      const { error } = await supabase
        .from("products")
        .insert([{ name, price, stock, image_url }]);

      if (error) throw error;

      alert("¡Fragancia agregada con éxito al catálogo de D or D Essence! 🧴✨");
      closeModal();
      loadDashboardData();
    } catch (error) {
      alert("❌ Error al subir el producto: " + error.message);
    }
  });
}
