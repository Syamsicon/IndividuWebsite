import { useState, useEffect } from "react";
import Header from "./components/Header";
import HalamanAuth from "./components/HalamanAuth";
import DaftarBahan from "./components/DaftarBahan";
import FormRestock from "./components/FormRestock";
import FormTambahBahan from "./components/FormTambahBahan";
import SaranRestockAI from "./components/SaranRestockAI";
import RiwayatRestock from "./components/RiwayatRestock";
import DaftarMenu from "./components/DaftarMenu";
import InspirasiMenu from "./components/InspirasiMenu";
import menuData from "./data/menuData";
import { ambilSesi, hapusSesi, simpanSesi } from "./api/authApi";
import {
  ambilSemuaBahan,
  aturPenangan401,
  tambahBahan,
  ubahBahan,
  hapusBahan,
} from "./api/bahanApi";
import "./App.css";

function App() {
  const [sesi, setSesi] = useState(() => ambilSesi());
  const [pesanAuth, setPesanAuth] = useState("");
  const [daftarBahan, setDaftarBahan] = useState([]);
  const [statusBahan, setStatusBahan] = useState("loading"); // loading | success | error
  const [pesanError, setPesanError] = useState("");
  const [percobaan, setPercobaan] = useState(0);
  const [riwayatRestock, setRiwayatRestock] = useState([]);
  const [tabAktif, setTabAktif] = useState("bahan");

  useEffect(() => {
    aturPenangan401(() => {
      setSesi(null);
      setDaftarBahan([]);
      setPesanAuth("Sesi login tidak valid atau telah berakhir. Silakan login kembali.");
    });
    return () => aturPenangan401(null);
  }, []);

  // Ambil data bahan dari backend NestJS setelah user login
  useEffect(() => {
    if (!sesi?.accessToken) return;

    let dibatalkan = false;
    ambilSemuaBahan()
      .then((data) => {
        if (dibatalkan) return;
        setDaftarBahan(data);
        setStatusBahan("success");
      })
      .catch((err) => {
        if (dibatalkan || err.status === 401) return;
        setPesanError(err.message);
        setStatusBahan("error");
      });
    return () => {
      dibatalkan = true;
    };
  }, [sesi?.accessToken, percobaan]);

  function handleLoginBerhasil(data) {
    simpanSesi(data);
    setPesanAuth("");
    setStatusBahan("loading");
    setTabAktif("bahan");
    setSesi(data);
  }

  function handleLogout() {
    hapusSesi();
    setSesi(null);
    setDaftarBahan([]);
    setRiwayatRestock([]);
    setPesanAuth("");
  }

  function cobaLagi() {
    setStatusBahan("loading");
    setPercobaan(percobaan + 1);
  }

  // UPDATE: restock = PATCH stok bahan di backend
  async function handleRestock(bahanId, qty) {
    const bahan = daftarBahan.find((b) => b.id === bahanId);
    if (!bahan) return;

    try {
      const diperbarui = await ubahBahan(bahan.apiId, {
        stok: bahan.stok + qty,
        tanggalRestock: new Date().toISOString(),
      });
      setDaftarBahan((lama) => lama.map((b) => (b.id === bahanId ? diperbarui : b)));
      setRiwayatRestock((lama) => [
        {
          id: Date.now(),
          namaBahan: bahan.nama,
          qty,
          satuan: bahan.satuan,
          waktu: new Date().toLocaleString("id-ID"),
        },
        ...lama,
      ]);
    } catch (err) {
      if (err.status === 401) return;
      alert("Gagal restock: " + err.message);
    }
  }

  // UPDATE batch dari draf Saran Restock AI (memakai PATCH /bahan/:id yang sudah ada)
  async function handleKonfirmasiSaranAI(daftarItem) {
    let berhasil = 0;

    for (const item of daftarItem) {
      const bahan = daftarBahan.find((b) => b.id === item.bahanId);
      if (!bahan || item.jumlahKemasan <= 0) continue;

      const qty = item.jumlahKemasan * bahan.isiKemasan;
      const diperbarui = await ubahBahan(bahan.apiId, {
        stok: bahan.stok + qty,
        tanggalRestock: new Date().toISOString(),
      });

      setDaftarBahan((lama) =>
        lama.map((b) => (b.id === bahan.id ? diperbarui : b))
      );
      setRiwayatRestock((lama) => [
        {
          id: Date.now() + berhasil,
          namaBahan: bahan.nama,
          qty,
          satuan: bahan.satuan,
          waktu: new Date().toLocaleString("id-ID"),
        },
        ...lama,
      ]);
      berhasil++;
    }

    return berhasil;
  }

  // CREATE: error dilempar balik supaya form bisa menampilkan pesannya
  async function handleTambahBahan(payload) {
    const baru = await tambahBahan(payload);
    setDaftarBahan((lama) => [...lama, baru]);
  }

  // DELETE
  async function handleHapusBahan(bahan) {
    if (!window.confirm(`Hapus bahan "${bahan.nama}"?`)) return;
    try {
      await hapusBahan(bahan.apiId);
      setDaftarBahan((lama) => lama.filter((b) => b.id !== bahan.id));
    } catch (err) {
      if (err.status === 401) return;
      alert("Gagal menghapus: " + err.message);
    }
  }

  if (!sesi) {
    return (
      <HalamanAuth
        key={pesanAuth}
        onLoginBerhasil={handleLoginBerhasil}
        pesanAwal={pesanAuth}
      />
    );
  }

  const butuhBahan = tabAktif !== "inspirasi";

  return (
    <div className="app">
      <Header
        tabAktif={tabAktif}
        onGantiTab={setTabAktif}
        user={sesi.user}
        onLogout={handleLogout}
      />

      <main className="main">
        {butuhBahan && statusBahan === "loading" && (
          <p className="status-api">Memuat data bahan dari server...</p>
        )}

        {butuhBahan && statusBahan === "error" && (
          <div className="status-api status-error">
            <p>Gagal memuat data: {pesanError}</p>
            <button onClick={cobaLagi}>Coba Lagi</button>
          </div>
        )}

        {butuhBahan && statusBahan === "success" && (
          <>
            {tabAktif === "bahan" && (
              <section>
                <h2>Daftar Bahan</h2>
                <DaftarBahan daftarBahan={daftarBahan} onHapus={handleHapusBahan} />
              </section>
            )}

            {tabAktif === "menu" && (
              <section>
                <h2>Daftar Menu</h2>
                <DaftarMenu menuData={menuData} daftarBahan={daftarBahan} />
              </section>
            )}

            {tabAktif === "restock" && (
              <section>
                <h2>Kelola Stok</h2>
                <SaranRestockAI
                  daftarBahan={daftarBahan}
                  menuData={menuData}
                  onKonfirmasiDraf={handleKonfirmasiSaranAI}
                />
                <div className="restock-forms">
                  <FormRestock
                    key={daftarBahan.length}
                    daftarBahan={daftarBahan}
                    onRestock={handleRestock}
                  />
                  <FormTambahBahan onTambah={handleTambahBahan} />
                </div>
                <RiwayatRestock riwayat={riwayatRestock} />
              </section>
            )}
          </>
        )}

        {tabAktif === "inspirasi" && (
          <section>
            <h2>Inspirasi Menu Kopi</h2>
            <p className="kosong">Referensi resep kopi dari API publik untuk ide menu baru.</p>
            <InspirasiMenu />
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
