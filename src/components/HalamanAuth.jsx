import { useState } from "react";
import { loginUser, registerUser } from "../api/authApi";

function HalamanAuth({ onLoginBerhasil, pesanAwal }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState(
    pesanAwal ? { jenis: "error", teks: pesanAwal } : null
  );

  function gantiMode(modeBaru) {
    setMode(modeBaru);
    setPesan(null);
    setPassword("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setPesan(null);
    setLoading(true);

    try {
      if (mode === "register") {
        await registerUser({
          nama: nama.trim(),
          email: email.trim(),
          password,
        });
        setMode("login");
        setPassword("");
        setPesan({
          jenis: "sukses",
          teks: "Registrasi berhasil. Silakan login dengan akun Anda.",
        });
      } else {
        const hasil = await loginUser({
          email: email.trim(),
          password,
        });
        onLoginBerhasil(hasil);
      }
    } catch (err) {
      setPesan({ jenis: "error", teks: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>BrewIT</h1>
        <p className="kosong">Manajemen bahan & menu kedai kopi</p>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "tab tab-aktif" : "tab"}
            onClick={() => gantiMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "tab tab-aktif" : "tab"}
            onClick={() => gantiMode("register")}
          >
            Register
          </button>
        </div>

        <form className="form-restock auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <label htmlFor="auth-nama">Nama</label>
              <input
                id="auth-nama"
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama lengkap"
                required
                minLength={2}
              />
            </>
          )}

          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@contoh.com"
            required
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            required
            minLength={6}
          />

          <button type="submit" disabled={loading}>
            {loading
              ? "Memproses..."
              : mode === "login"
                ? "Masuk"
                : "Daftar"}
          </button>

          {pesan && (
            <p className={pesan.jenis === "sukses" ? "pesan-sukses" : "pesan-error"}>
              {pesan.teks}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default HalamanAuth;
