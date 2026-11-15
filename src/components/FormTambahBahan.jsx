import { useState } from "react";

const SATUAN = ["ml", "gr", "lembar", "bungkus", "shot", "slice"];

// "Sirup Vanilla" -> "sirup-vanilla"
function buatKode(nama) {
  return nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function FormTambahBahan({ onTambah }) {
  const [nama, setNama] = useState("");
  const [satuan, setSatuan] = useState("gr");
  const [stok, setStok] = useState("");
  const [hargaKemasan, setHargaKemasan] = useState("");
  const [isiKemasan, setIsiKemasan] = useState("");
  const [pesan, setPesan] = useState(null); // { jenis: "sukses" | "error", teks }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await onTambah({
        kode: buatKode(nama),
        nama: nama.trim(),
        satuan,
        stok: Number(stok),
        hargaKemasan: Number(hargaKemasan),
        isiKemasan: Number(isiKemasan),
      });
      setPesan({ jenis: "sukses", teks: `Bahan "${nama.trim()}" berhasil ditambahkan.` });
      setNama("");
      setStok("");
      setHargaKemasan("");
      setIsiKemasan("");
    } catch (err) {
      setPesan({ jenis: "error", teks: err.message });
    }
  }

  return (
    <form className="form-restock" onSubmit={handleSubmit}>
      <h3>Tambah Bahan Baru</h3>

      <label htmlFor="nama-bahan">Nama Bahan</label>
      <input
        id="nama-bahan"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        placeholder="contoh: Sirup Vanilla"
      />

      <label htmlFor="satuan-bahan">Satuan</label>
      <select id="satuan-bahan" value={satuan} onChange={(e) => setSatuan(e.target.value)}>
        {SATUAN.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <label htmlFor="stok-bahan">Stok Awal</label>
      <input id="stok-bahan" type="number" min="0" value={stok} onChange={(e) => setStok(e.target.value)} />

      <label htmlFor="harga-bahan">Harga per Kemasan (Rp)</label>
      <input id="harga-bahan" type="number" min="0" value={hargaKemasan} onChange={(e) => setHargaKemasan(e.target.value)} />

      <label htmlFor="isi-bahan">Isi per Kemasan</label>
      <input id="isi-bahan" type="number" min="0" value={isiKemasan} onChange={(e) => setIsiKemasan(e.target.value)} />

      <button type="submit">Tambah Bahan</button>

      {pesan && (
        <p className={pesan.jenis === "sukses" ? "pesan-sukses" : "pesan-error"}>
          {pesan.teks}
        </p>
      )}
    </form>
  );
}

export default FormTambahBahan;