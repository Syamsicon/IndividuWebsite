import { useState } from "react";
import { mintaSaranRestock } from "../api/bahanApi";
import { formatRupiah, hitungSaranRestock } from "../utils/kalkulasi";

const MAX_CATATAN = 500;

function SaranRestockAI({ daftarBahan, menuData, onKonfirmasiDraf }) {
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [draf, setDraf] = useState([]);
  const [pesan, setPesan] = useState(null); // { jenis: "sukses" | "error" | "info", teks }

  async function handleMintaSaran(e) {
    e.preventDefault();
    const teks = catatan.trim();
    if (teks.length < 3) {
      setPesan({ jenis: "error", teks: "Masukkan catatan minimal 3 karakter." });
      return;
    }

    setLoading(true);
    setPesan(null);
    try {
      const hasilAi = await mintaSaranRestock(teks);
      const saran = hitungSaranRestock(hasilAi, menuData, daftarBahan);
      setDraf(saran);
      if (saran.length === 0) {
        setPesan({
          jenis: "info",
          teks: "Tidak ada bahan yang perlu direstock dari catatan tersebut (stok masih mencukupi atau menu/bahan tidak dikenali).",
        });
      }
    } catch (err) {
      if (err.status === 401) return;
      setDraf([]);
      setPesan({ jenis: "error", teks: err.message });
    } finally {
      setLoading(false);
    }
  }

  function handleUbahKemasan(bahanId, nilaiBaru) {
    const angka = nilaiBaru === "" ? 0 : Math.max(0, Math.floor(Number(nilaiBaru) || 0));
    setDraf((lama) =>
      lama.map((item) =>
        item.bahanId === bahanId ? { ...item, jumlahKemasan: angka } : item
      )
    );
  }

  function handleBatalDraf() {
    setDraf([]);
    setPesan(null);
  }

  async function handleKonfirmasi() {
    const itemAktif = draf.filter((item) => item.jumlahKemasan > 0);
    if (itemAktif.length === 0) {
      setPesan({
        jenis: "error",
        teks: "Pilih minimal 1 bahan dengan jumlah kemasan lebih dari 0.",
      });
      return;
    }

    setMenyimpan(true);
    setPesan(null);
    try {
      const jumlahTersimpan = await onKonfirmasiDraf(itemAktif);
      setDraf([]);
      setCatatan("");
      setPesan({
        jenis: "sukses",
        teks: `Restock berhasil diterapkan untuk ${jumlahTersimpan} bahan.`,
      });
    } catch (err) {
      if (err.status === 401) return;
      setPesan({ jenis: "error", teks: "Gagal menyimpan restock: " + err.message });
    } finally {
      setMenyimpan(false);
    }
  }

  const totalEstimasiBiaya = draf.reduce(
    (sum, item) => sum + item.jumlahKemasan * item.hargaKemasan,
    0
  );
  const jumlahItemAktif = draf.filter((item) => item.jumlahKemasan > 0).length;

  return (
    <div className="ai-restock">
      <form className="form-restock ai-form" onSubmit={handleMintaSaran}>
        <h3>Saran Restock AI</h3>
        <label htmlFor="catatan-ai">
          Ceritakan menu yang sedang ramai atau bahan yang sering habis
        </label>
        <textarea
          id="catatan-ai"
          className="ai-textarea"
          rows={3}
          maxLength={MAX_CATATAN}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder='contoh: "butterscotch latte lagi rame, americano juga, susu sering abis"'
          disabled={loading || menyimpan}
        />
        <div className="ai-form-footer">
          <span className="ai-counter">
            {catatan.length}/{MAX_CATATAN} karakter
          </span>
          <button
            type="submit"
            disabled={loading || menyimpan || catatan.trim().length < 3}
          >
            {loading ? "Menganalisis..." : "Minta Saran AI"}
          </button>
        </div>

        {pesan && (
          <p
            className={
              pesan.jenis === "sukses"
                ? "pesan-sukses"
                : pesan.jenis === "error"
                  ? "pesan-error"
                  : "kosong ai-info"
            }
          >
            {pesan.teks}
          </p>
        )}
      </form>

      {draf.length > 0 && (
        <div className="ai-draf">
          <div className="ai-draf-head">
            <h4>Draf Saran Restock (Belum Tersimpan)</h4>
            <p className="kosong">
              Periksa dan ubah jumlah kemasan bila perlu. Stok baru berubah setelah Anda klik Konfirmasi.
            </p>
          </div>

          <div className="ai-draf-list">
            {draf.map((item) => {
              const tambahanStok = item.jumlahKemasan * item.isiKemasan;
              const estimasiBiaya = item.jumlahKemasan * item.hargaKemasan;
              return (
                <div key={item.bahanId} className="ai-draf-item">
                  <div className="ai-draf-main">
                    <strong>{item.nama}</strong>
                    <p className="ai-draf-meta">
                      Stok saat ini: {item.stokSaatIni.toLocaleString("id-ID")} {item.satuan} · Isi kemasan: {item.isiKemasan} {item.satuan}
                    </p>
                    <p className="ai-draf-alasan">Alasan: {item.alasan}</p>
                  </div>

                  <div className="ai-draf-controls">
                    <label htmlFor={`kemasan-${item.bahanId}`}>Kemasan</label>
                    <input
                      id={`kemasan-${item.bahanId}`}
                      type="number"
                      min="0"
                      step="1"
                      value={item.jumlahKemasan}
                      onChange={(e) =>
                        handleUbahKemasan(item.bahanId, e.target.value)
                      }
                      disabled={menyimpan}
                    />
                    <span className="ai-draf-tambahan">
                      +{tambahanStok.toLocaleString("id-ID")} {item.satuan}
                    </span>
                    <span className="ai-draf-biaya">
                      {formatRupiah(estimasiBiaya)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="ai-draf-footer">
            <p className="ai-total">
              Total estimasi biaya ({jumlahItemAktif} bahan):{" "}
              <strong>{formatRupiah(totalEstimasiBiaya)}</strong>
            </p>
            <div className="ai-draf-actions">
              <button
                type="button"
                className="btn-batal"
                onClick={handleBatalDraf}
                disabled={menyimpan}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-konfirmasi"
                onClick={handleKonfirmasi}
                disabled={menyimpan || jumlahItemAktif === 0}
              >
                {menyimpan ? "Menyimpan..." : "Konfirmasi Restock"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SaranRestockAI;
