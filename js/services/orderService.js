// js/services/orderService.js

import { supabase } from "../config/supabase.js";

function generateOrderNumber() {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const random = Math.floor(100000 + Math.random() * 900000);

  return `DOD-${yyyy}${mm}${dd}-${random}`;
}

/**
 * Registra un nuevo pedido en Supabase con estado 'pending'
 */
export async function createOrderInDB(userId, clientName, phone, address, notes, cartItems, totalAmount) {
  try {
    const orderNumber = generateOrderNumber();

    // 1. Insertamos el pedido maestro en la tabla 'orders'
    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .insert([
        {
          order_number: orderNumber,
          user_id: userId,
          customer_name: clientName,
          client_name: clientName,
          phone: phone,
          shipping_address: address,
          notes: notes,
          total: totalAmount,
          status: "pending" // Estado por defecto hasta que tú lo entregues
        }
      ])
      .select();

    if (orderError) throw orderError;
    
    const newOrder = orderData[0];

    // 2. Preparamos los ítems detallados para la tabla 'order_items'
    const orderItemsToInsert = cartItems.map(item => ({
      order_id: newOrder.id,
      product_id: item.id,
      quantity: item.quantity,
      price_paid: item.price,
      price_at_purchase: item.price
    }));

    // 3. Insertamos todos los productos vinculados a este pedido de un solo golpe
    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItemsToInsert);

    if (itemsError) throw itemsError;

    return { success: true, orderId: newOrder.id, orderNumber };
  } catch (error) {
    console.error("❌ Error al registrar el pedido en la base de datos:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Función compañera para construir el enlace premium y saltar a WhatsApp
 */
export function sendOrderToWhatsApp(clientName, phone, address, notes, cartItems, totalAmount) {
  const myWhatsAppNumber = "18098857179"; // Tu numero de pruebas con el '1' delante
  
  // Construimos el mensaje usando bloques limpios, negritas (*) y emojis
  let message = `🛍️ *¡NUEVO PEDIDO DESDE LA WEB!*\n\n`;
  message += `👤 *Cliente:* ${clientName}\n`;
  message += `📞 *Teléfono:* ${phone}\n`;
  message += `📍 *Dirección de Envío:* ${address}\n`;
  if (notes) message += `📝 *Nota:* ${notes}\n`;
  
  message += `\n----------------------------------\n`;
  message += `🛒 *DETALLE DEL PEDIDO:*\n`;
  
  cartItems.forEach(item => {
    message += `• ${item.quantity}x ${item.name} (${item.brand}) - RD$ ${item.price.toLocaleString()}\n`;
  });
  
  message += `----------------------------------\n`;
  message += `💰 *TOTAL A PAGAR:* *RD$ ${totalAmount.toLocaleString()}*\n\n`;
  message += `Muchas gracias por elegir *D or D Essence*. Quedo a la espera de su confirmación para coordinar el envío. ✨`;

  // Encodificamos el texto para que sea compatible con una URL segura
  const encodedMessage = encodeURIComponent(message);
  
  // Retornamos el enlace universal de WhatsApp
  return `https://wa.me/${myWhatsAppNumber}?text=${encodedMessage}`;
}
