// js/config/supabase.js

// Importamos el cliente oficial de Supabase utilizando la CDN de empaquetado seguro ESM
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// 🛠️ PASO MANUAL: Reemplaza estas cadenas de texto con tus credenciales reales de Supabase
// Las encuentras en tu panel de Supabase -> Project Settings (Engranaje) -> API
const supabaseUrl = "https://ltezmkamhpmhvbbveazp.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0ZXpta2FtaHBtaHZiYnZlYXpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0Mjk3MjcsImV4cCI6MjA5ODAwNTcyN30.mtCl7ZBzyJPQF3_XBfkh-tt1SA8pQ3MOeirfMFycIiw";

// Validamos preventivamente que no se hayan dejado los textos de ejemplo por error
if (supabaseUrl.includes("TU_PROYECTO_ID") || supabaseKey.includes("TU_ANON_PUBLIC")) {
  console.warn("⚠️ Alerta: Debes configurar tus credenciales reales de Supabase en 'js/config/supabase.js'.");
}

// Inicializamos el cliente unificado de Supabase
export const supabase = createClient(supabaseUrl, supabaseKey);

// Mensaje de confirmación en la consola del navegador
console.log("🚀 Ecosistema de Supabase inicializado correctamente y listo para producción.");