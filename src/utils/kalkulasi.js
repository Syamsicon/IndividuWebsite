// Harga per satuan 1 bahan (harga kemasan / isi kemasan)
export function hargaSatuan(bahan) {
  if (!bahan.isiKemasan) return 0;
  return bahan.hargaKemasan / bahan.isiKemasan;
}

// Cari semua menu yang memakai bahan tertentu, hitung pemakaian per cup,
// lalu kembalikan estimasi sisa cup (stok bahan / pemakaian per cup) yang paling kecil beserta nama menu yang jadi bottleneck-nya.
export function estimasiSisaCup(bahan, menuData) {
  let hasil = null;

  menuData.forEach((menu) => {
    const dipakai = menu.bahan.filter((b) => b.bahanId === bahan.id);
    if (dipakai.length === 0) return;

    const totalPerBatch = dipakai.reduce((sum, b) => sum + b.qty, 0);
    const perCup = totalPerBatch / menu.yield;
    if (perCup <= 0) return;

    const sisaCup = Math.floor(bahan.stok / perCup);
    if (hasil === null || sisaCup < hasil.sisaCup) {
      hasil = { sisaCup, menuNama: menu.nama };
    }
  });

  return hasil; // null kalau bahan ini belum dipakai menu manapun
}

// Total cost bahan untuk satu menu (per cup/porsi)
export function costPerCup(menu, daftarBahan) {
  const totalBatch = menu.bahan.reduce((sum, item) => {
    const bahan = daftarBahan.find((b) => b.id === item.bahanId);
    if (!bahan) return sum;
    return sum + item.qty * hargaSatuan(bahan);
  }, 0);
  return totalBatch / menu.yield;
}

export function formatRupiah(angka) {
  return "Rp " + Math.round(angka).toLocaleString("id-ID");
}

const BAHAN_DIKECUALIKAN_RESTOCK = new Set(["air", "es-batu"]);

// Fungsi murni: menghitung draf saran restock dari hasil ekstraksi JSON AI + resep menuData + stok saat ini.
export function hitungSaranRestock(hasilAi, menuData, daftarBahan) {
  if (!hasilAi || typeof hasilAi !== "object") return [];

  const menuInput = Array.isArray(hasilAi.menu) ? hasilAi.menu : [];
  const seringHabisSet = new Set(
    Array.isArray(hasilAi.bahanSeringHabis)
      ? hasilAi.bahanSeringHabis
          .filter((kode) => typeof kode === "string")
          .map((kode) => kode.trim().toLowerCase())
          .filter((kode) => kode && !BAHAN_DIKECUALIKAN_RESTOCK.has(kode))
      : []
  );

  const kebutuhanMap = new Map();
  const pemicuMenuMap = new Map();

  menuInput.forEach((item) => {
    if (!item || typeof item.id !== "string") return;
    const resep = menuData.find((m) => m.id === item.id);
    if (!resep || !resep.yield || resep.yield <= 0) return;

    const cup =
      Number.isInteger(item.jumlahCup) && item.jumlahCup > 0
        ? item.jumlahCup
        : item.tingkat === "rame"
          ? 30
          : 15;

    resep.bahan.forEach((entry) => {
      if (BAHAN_DIKECUALIKAN_RESTOCK.has(entry.bahanId)) return;
      const tambah = (cup * entry.qty) / resep.yield;
      kebutuhanMap.set(
        entry.bahanId,
        (kebutuhanMap.get(entry.bahanId) || 0) + tambah
      );

      if (!pemicuMenuMap.has(entry.bahanId)) {
        pemicuMenuMap.set(entry.bahanId, new Map());
      }
      pemicuMenuMap
        .get(entry.bahanId)
        .set(resep.id, `${resep.nama} (${cup} cup)`);
    });
  });

  const kandidatKode = new Set([...kebutuhanMap.keys(), ...seringHabisSet]);
  const hasil = [];

  kandidatKode.forEach((kode) => {
    if (BAHAN_DIKECUALIKAN_RESTOCK.has(kode)) return;
    const bahan = daftarBahan.find((b) => b.id === kode);
    if (!bahan || !bahan.isiKemasan || bahan.isiKemasan <= 0) return;

    const kebutuhan = kebutuhanMap.get(kode) || 0;
    const kekurangan = Math.max(0, kebutuhan - bahan.stok);
    let kemasan = Math.ceil(kekurangan / bahan.isiKemasan);
    const seringHabis = seringHabisSet.has(kode);

    if (seringHabis) {
      kemasan = Math.max(1, kemasan);
    }

    if (kemasan <= 0) return;

    const bagianAlasan = [];
    const pemicu = pemicuMenuMap.get(kode);
    if (pemicu && pemicu.size > 0) {
      const daftarNama = Array.from(pemicu.values()).join(", ");
      if (kekurangan > 0) {
        bagianAlasan.push(
          `Dipakai ${daftarNama}, kurang ${Math.ceil(kekurangan).toLocaleString("id-ID")} ${bahan.satuan}`
        );
      } else {
        bagianAlasan.push(`Dipakai ${daftarNama}`);
      }
    }
    if (seringHabis) {
      bagianAlasan.push("disebut sering habis");
    }

    hasil.push({
      bahanId: bahan.id,
      apiId: bahan.apiId,
      nama: bahan.nama,
      satuan: bahan.satuan,
      stokSaatIni: bahan.stok,
      isiKemasan: bahan.isiKemasan,
      hargaKemasan: bahan.hargaKemasan,
      jumlahKemasan: kemasan,
      alasan: bagianAlasan.join("; "),
    });
  });

  return hasil;
}
