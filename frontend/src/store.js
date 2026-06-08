import { create } from 'zustand';
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api';

// Set initial theme immediately before React mounts to avoid flashes
const initialTheme = localStorage.getItem('theme') || 'dark';
if (initialTheme === 'light') {
  document.body.classList.add('light');
  document.body.classList.remove('dark');
} else {
  document.body.classList.remove('light');
  document.body.classList.add('dark');
}

const savedUser = JSON.parse(localStorage.getItem('user'));
let initialUser = null;
if (savedUser) {
  const emailDomain = savedUser.email?.toLowerCase();
  if (emailDomain?.endsWith('@igsglobal.com') || emailDomain?.endsWith('@igs-global.com') || emailDomain?.endsWith('@igs.global')) {
    initialUser = savedUser;
  } else {
    localStorage.removeItem('user');
  }
}

// Ensure only the admin user exists in localStorage with a strong password (one-time cleanup)
const initUsers = () => {
  const adminEmail = 'hr@igsglobal.com';
  const adminPassword = 'IGSAdmin@2026!';
  
  let users = JSON.parse(localStorage.getItem('skillmatrix_users')) || [];
  
  // One-time cleanup of all other registered accounts
  const hasCleaned = localStorage.getItem('skillmatrix_users_cleaned_v2');
  if (!hasCleaned) {
    users = users.filter(u => u.email.toLowerCase() === adminEmail);
    localStorage.setItem('skillmatrix_users_cleaned_v2', 'true');
  }
  
  // Ensure admin user exists and has the strong password
  const adminIndex = users.findIndex(u => u.email.toLowerCase() === adminEmail);
  if (adminIndex === -1) {
    users.push({ email: adminEmail, password: adminPassword, uid: 'USR_ADMIN_DEMO' });
  } else {
    users[adminIndex].password = adminPassword;
  }
  
  localStorage.setItem('skillmatrix_users', JSON.stringify(users));
  
  // If the currently logged-in user is not the admin or a valid remaining user, log them out
  if (initialUser) {
    const isUserValid = users.some(u => u.email.toLowerCase() === initialUser.email.toLowerCase());
    if (!isUserValid) {
      localStorage.removeItem('user');
      initialUser = null;
    }
  }
};
initUsers();

export const useStore = create((set, get) => ({
  employees: [],
  teams: [],
  projects: [],
  courses: [],
  analytics: null,
  loading: false,
  error: null,
  user: initialUser,
  theme: initialTheme,
  justLoggedIn: null,
  pendingRequests: [],

  clearLoginSuccess: () => set({ justLoggedIn: null }),

  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light');
      document.body.classList.remove('dark');
    } else {
      document.body.classList.remove('light');
      document.body.classList.add('dark');
    }
    set({ theme: nextTheme });
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, { email, password });
      const userPayload = res.data;
      localStorage.setItem('user', JSON.stringify(userPayload));
      set({ user: userPayload, loading: false, error: null, justLoggedIn: `Welcome back, ${userPayload.name}! Login successful.` });
      return true;
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      set({ error: errorMsg, loading: false });
      throw new Error(errorMsg);
    }
  },

  signup: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await axios.post(`${API_BASE}/auth/register`, { email, password });
      set({ loading: false, error: null });
      return res.data;
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      set({ error: errorMsg, loading: false });
      throw new Error(errorMsg);
    }
  },

  logout: async () => {
    localStorage.removeItem('user');
    set({ user: null, justLoggedIn: null, pendingRequests: [] });
  },

  checkRequestStatus: async (email) => {
    try {
      const res = await axios.get(`${API_BASE}/auth/status`, { params: { email } });
      return res.data;
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      throw new Error(errorMsg);
    }
  },

  fetchPendingRequests: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/auth/pending`);
      set({ pendingRequests: res.data, loading: false, error: null });
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      set({ error: errorMsg, loading: false });
    }
  },

  approveRequest: async (id) => {
    set({ loading: true });
    try {
      await axios.post(`${API_BASE}/auth/approve/${id}`);
      const pending = get().pendingRequests.filter(r => r._id !== id);
      set({ pendingRequests: pending, loading: false, error: null });
      return true;
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      set({ error: errorMsg, loading: false });
      throw new Error(errorMsg);
    }
  },

  rejectRequest: async (id) => {
    set({ loading: true });
    try {
      await axios.post(`${API_BASE}/auth/reject/${id}`);
      const pending = get().pendingRequests.filter(r => r._id !== id);
      set({ pendingRequests: pending, loading: false, error: null });
      return true;
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      set({ error: errorMsg, loading: false });
      throw new Error(errorMsg);
    }
  },
  
  fetchEmployees: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/employees`);
      set({ employees: res.data, loading: false, error: null });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchTeams: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/teams`);
      set({ teams: res.data, loading: false, error: null });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchAnalytics: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/analytics`);
      set({ analytics: res.data, loading: false, error: null });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchProjects: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/projects`);
      set({ projects: res.data, loading: false, error: null });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchCourses: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/courses`);
      set({ courses: res.data, loading: false, error: null });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchEmployees(),
      get().fetchTeams(),
      get().fetchProjects(),
      get().fetchCourses(),
      get().fetchAnalytics()
    ]);
  }
}));
