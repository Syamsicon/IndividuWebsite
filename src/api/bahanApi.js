const API_URL = import.meta.env?.VITE_API_URL ?? "http://localhost:3000";

function keFormatFE(b) {
  return { ...b, apiId: b.id, id: b.kode };
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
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