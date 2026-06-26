// js/services/cartService.js

// Arreglo global en memoria para los productos del carrito
let cart = [];

function sameProductId(a, b) {
  return String(a) === String(b);
}

/**
 * 1. CARGAR EL CARRITO DESDE LA MEMORIA DEL NAVEGADOR
 */
export function loadCart() {
  const savedCart = localStorage.getItem("essence_cart");
  if (savedCart) {
    try {
      cart = JSON.parse(savedCart);
    } catch (e) {
      console.error("❌ Error al leer el almacenamiento del carrito:", e);
      cart = [];
    }
  } else {
    cart = [];
  }
  return cart;
}

/**
 * 2. OBTENER LOS ELEMENTOS ACTUALES DEL CARRITO
 */
export function getCartItems() {
  return cart;
}

/**
 * 3. AÑADIR UN PRODUCTO O SUBIR SU CANTIDAD
 */
export function addToCart(product, quantity = 1) {
  loadCart(); // Nos aseguramos de tener la lista actualizada

  // Calculamos el precio real si tiene descuento activo
  let finalPrice = product.price;
  if (product.is_offer && product.discount_percentage > 0) {
    finalPrice = product.price * (1 - product.discount_percentage / 100);
  }

  // Buscamos si el perfume ya estaba en la bolsa
  const existingItem = cart.find((item) => sameProductId(item.id, product.id));

  if (existingItem) {
    // Validamos que no supere el stock real disponible en Supabase
    if (existingItem.quantity + quantity <= product.stock) {
      existingItem.quantity += quantity;
    } else {
      alert(`Lo sentimos, solo quedan ${product.stock} unidades disponibles de este perfume.`);
      return false;
    }
  } else {
    // Si es nuevo, lo empujamos al arreglo con cantidad inicial
    cart.push({
      id: product.id,
      name: product.name,
      brand: product.brand,
      price: finalPrice,
      image_url: product.image_url,
      stock: product.stock,
      quantity: quantity
    });
  }

  saveCartToStorage();
  return true;
}

/**
 * 4. ACTUALIZAR LA CANTIDAD DESDE LOS BOTONES DEL SIDEBAR (+ / -)
 */
export function updateQuantity(productId, newQuantity) {
  if (newQuantity <= 0) {
    removeFromCart(productId);
    return;
  }

  const item = cart.find((item) => sameProductId(item.id, productId));
  if (item) {
    if (newQuantity <= item.stock) {
      item.quantity = newQuantity;
    } else {
      alert(`Límite alcanzado. Solo hay ${item.stock} unidades en inventario.`);
    }
  }
  saveCartToStorage();
}

/**
 * 5. ELIMINAR UN PERFUME COMPLETAMENTE DE LA BOLSA
 */
export function removeFromCart(productId) {
  cart = cart.filter((item) => !sameProductId(item.id, productId));
  saveCartToStorage();
}

/**
 * 6. CALCULAR EL TOTAL DE LA COMPRA Y CONTAR PRODUCTOS
 */
export function getCartTotals() {
  let totalAmount = 0;
  let totalProducts = 0;

  cart.forEach((item) => {
    totalAmount += item.price * item.quantity;
    totalProducts += item.quantity;
  });

  return { totalAmount, totalProducts };
}

/**
 * 7. VACIAR TODO EL CARRITO (AL COMPLETAR UN PEDIDO)
 */
export function clearCart() {
  cart = [];
  localStorage.removeItem("essence_cart");
}

// Guarda los cambios en el almacenamiento local de forma interna
function saveCartToStorage() {
  localStorage.setItem("essence_cart", JSON.stringify(cart));
}
