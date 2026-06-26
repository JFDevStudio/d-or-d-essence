// js/services/productService.js

import { supabase } from "../config/supabase.js";

/**
 * Trae la lista completa de perfumes desde Supabase
 * Permite filtrar opcionalmente por categoría ('hombre', 'mujer', 'unisex')
 */
export async function getProducts(categoryFilter = "all") {
  try {
    let query = supabase.from("products").select("*");

    // Si el usuario seleccionó una categoría específica, aplicamos el filtro en la base de datos
    if (categoryFilter !== "all") {
      query = query.eq("category", categoryFilter);
    }

    // Ordenamos los productos para que los más nuevos salgan primero
    const { data, error } = await query.order("id", { ascending: false });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("❌ Error al cargar los perfumes desde Supabase:", error.message);
    return [];
  }
}