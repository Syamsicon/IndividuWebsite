const rawApiUrl = import.meta.env?.VITE_API_URL?.trim();

export function getApiUrl() {
  if (!rawApiUrl) {
    throw new Error(
      "Konfigurasi VITE_API_URL belum diatur. Pastikan environment variable VITE_API_URL sudah diisi."
    );
  }
  return rawApiUrl.replace(/\/+$/, "");
}

export const PESAN_ERROR_JARINGAN =
  "Server backend tidak dapat dihubungi. Periksa koneksi jaringan atau coba lagi beberapa saat lagi.";
