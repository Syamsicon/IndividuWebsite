import { getApiUrl, PESAN_ERROR_JARINGAN } from "./apiConfig";
import { ambilToken, hapusSesi } from "./authApi";

let penangan401 = null;

export function aturPenangan401(handler) {
  penangan401 = handler;
}

function keFormatFE(b) {
  return { ...b, apiId: b.id, id: b.kode };
}

async function request(path, options = {}) {
  const apiUrl = getApiUrl();
  const token = ambilToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(PESAN_ERROR_JARINGAN);
  }

  const data = await res.json().catch(() => null);

  if (res.status === 401) {
    hapusSesi();
    if (penangan401) {
      penangan401();
    }
    const err = new Error(
      data?.message || "Sesi login tidak valid atau telah berakhir."
    );
    err.status = 401;
    throw err;
  }

  if (!res.ok) {
    const pesan = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message;
    throw new Error(pesan || `Request gagal (status ${res.status})`);
  }
  return data;
}

export async function ambilSemuaBahan() {
  const data = await request("/bahan");
  return data.map(keFormatFE);
}

export async function tambahBahan(payload) {
  const data = await request("/bahan", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return keFormatFE(data);
}

export async function ubahBahan(apiId, payload) {
  const data = await request(`/bahan/${apiId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return keFormatFE(data);
}

export async function hapusBahan(apiId) {
  await request(`/bahan/${apiId}`, { method: "DELETE" });
}

export async function mintaSaranRestock(catatan) {
  return request("/ai/saran-restock", {
    method: "POST",
    body: JSON.stringify({ catatan }),
  });
}
