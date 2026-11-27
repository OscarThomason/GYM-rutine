// Servicio de Autenticación y Gestión de Sesiones para GYM-RUTINE
const AUTH_KEYS = {
  CURRENT_USER: 'gym_rutine_current_user',
  USERS_LIST: 'gym_rutine_users_list'
};

export class AuthService {
  constructor() {
    this.initDefaultUsers();
  }

  initDefaultUsers() {
    const raw = localStorage.getItem(AUTH_KEYS.USERS_LIST);
    if (!raw) {
      const defaultUsers = [
        {
          id: 'usr_demo',
          username: 'demo',
          name: 'Atleta Principal',
          email: 'atleta@gymrutine.com',
          password: 'demo'
        }
      ];
      localStorage.setItem(AUTH_KEYS.USERS_LIST, JSON.stringify(defaultUsers));
    }
  }

  getUsers() {
    try {
      const raw = localStorage.getItem(AUTH_KEYS.USERS_LIST);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  getCurrentUser() {
    try {
      const raw = localStorage.getItem(AUTH_KEYS.CURRENT_USER);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  isAuthenticated() {
    return this.getCurrentUser() !== null;
  }

  login(username, password) {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!cleanUser || !cleanPass) {
      return { success: false, error: 'Por favor completa todos los campos.' };
    }

    const users = this.getUsers();
    const found = users.find(u => 
      (u.username.toLowerCase() === cleanUser || u.email.toLowerCase() === cleanUser) && 
      u.password === cleanPass
    );

    if (found) {
      const sessionUser = {
        id: found.id,
        username: found.username,
        name: found.name || found.username,
        email: found.email
      };
      localStorage.setItem(AUTH_KEYS.CURRENT_USER, JSON.stringify(sessionUser));
      return { success: true, user: sessionUser };
    }

    return { success: false, error: 'Usuario o contraseña incorrectos.' };
  }

  register(username, password, email = '') {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanUser || !cleanPass) {
      return { success: false, error: 'El usuario y la contraseña son obligatorios.' };
    }

    if (cleanUser.length < 3) {
      return { success: false, error: 'El nombre de usuario debe tener al menos 3 caracteres.' };
    }

    const users = this.getUsers();
    if (users.some(u => u.username.toLowerCase() === cleanUser)) {
      return { success: false, error: 'Este nombre de usuario ya está registrado.' };
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      username: cleanUser,
      name: cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1),
      email: cleanEmail || `${cleanUser}@gymrutine.com`,
      password: cleanPass
    };

    users.push(newUser);
    localStorage.setItem(AUTH_KEYS.USERS_LIST, JSON.stringify(users));

    // Iniciar sesión automáticamente con la nueva cuenta
    const sessionUser = {
      id: newUser.id,
      username: newUser.username,
      name: newUser.name,
      email: newUser.email
    };
    localStorage.setItem(AUTH_KEYS.CURRENT_USER, JSON.stringify(sessionUser));

    return { success: true, user: sessionUser };
  }

  resetPassword(usernameOrEmail) {
    const clean = (usernameOrEmail || '').trim().toLowerCase();
    if (!clean) {
      return { success: false, error: 'Ingresa tu usuario o correo electrónico.' };
    }
    const users = this.getUsers();
    const exists = users.some(u => u.username.toLowerCase() === clean || u.email.toLowerCase() === clean);
    if (!exists) {
      return { success: false, error: 'No se encontró ninguna cuenta asociada a este dato.' };
    }
    return { 
      success: true, 
      message: 'Se ha enviado un enlace de restablecimiento a tu dirección registrada.' 
    };
  }

  logout() {
    localStorage.removeItem(AUTH_KEYS.CURRENT_USER);
  }
}

export const authService = new AuthService();
