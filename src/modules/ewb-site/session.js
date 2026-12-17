// Sesión del portal EWB. El token JWT vive en localStorage; el perfil guardado es solo
// informativo (nombre/correo para el encabezado), nunca contraseñas ni datos de pago.
const TOKEN_KEY = 'ewb_portal_token';
const USER_KEY = 'ewb_portal_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setSession({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify({ name: user.name, email: user.email, company: user.company }));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem('ewb_registered_accounts'); // restos del portal anterior (contraseñas en claro)
}
