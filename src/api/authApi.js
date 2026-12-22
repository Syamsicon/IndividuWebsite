const API_URL = import.meta.env?.VITE_API_URL ?? "http://localhost:3000";

const TOKEN_KEY = "brewit_token";
const USER_KEY = "brewit_user";

export function simpanSesi({ accessToken, user }) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function ambilToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function ambilSesi() {
  const accessToken = localStorage.getItem(TOKEN_KEY);
  if (!accessToken) return null;

  try {
    const rawUser = localStorage.getItem(USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { accessToken, user };
  } catch {
    hapusSesi();
    return null;
  }
}

export function hapusSesi() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function requestAuth(path, payload) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Backend tidak bisa dihubungi. Pastikan server NestJS sudah berjalan di port 3000."
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const pesan = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message;
    throw new Error(pesan || `Request gagal (status ${res.status})`);
  }
  return data;
}

export async function registerUser({ nama, email, password }) {
  return requestAuth("/auth/register", { nama, email, password });
}

export async function loginUser({ email, password }) {
  return requestAuth("/auth/login", { email, password });
}
