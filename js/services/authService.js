// js/services/authService.js

// Importamos la conexión unificada de Supabase que configuramos en la Fase 3
import { supabase } from "../config/supabase.js";

/**
 * 1. REGISTRO DE NUEVOS CLIENTES
 * Registra al usuario en el sistema de autenticación y le crea su perfil en la tabla pública.
 */
export async function registerUser(email, password, fullName, phone) {
  try {
    // Registramos la cuenta en el sistema de Auth de Supabase
    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
    });

    if (error) throw error;

    // Si el usuario se creó correctamente, insertamos sus datos adicionales en la tabla 'profiles'
    if (data.user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .insert([
          {
            id: data.user.id, // Vinculamos usando el mismo ID único de autenticación
            name: fullName,
            email: email,
            phone: phone,
            role: "client"    // Rol por defecto para todos los que se registran desde la web
          }
        ]);

      if (profileError) throw profileError;
    }

    return { success: true, user: data.user };
  } catch (error) {
    console.error("❌ Error en el proceso de registro:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 2. INICIO DE SESIÓN (LOGIN)
 * Autentica al usuario con su correo y contraseña tradicionales.
 */
export async function loginUser(email, password) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) throw error;

    // Buscamos los datos completos de su perfil (como el teléfono o rol) para guardarlos en memoria
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (profileError) throw profileError;

    return { success: true, user: data.user, profile: profile };
  } catch (error) {
    console.error("❌ Error en el proceso de inicio de sesión:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 3. CERRAR SESIÓN (LOGOUT)
 * Limpia los tokens de seguridad del navegador y desconecta al usuario.
 */
export async function logoutUser() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error("❌ Error al cerrar sesión:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * 4. OBTENER SESIÓN ACTUAL ACTIVADA
 * Comprueba de forma silenciosa si hay un usuario logueado al refrescar la página.
 */
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Si hay usuario, traemos su perfil extendido
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return { user, profile };
}