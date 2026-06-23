let currentService = "";
let map, markerJemput, markerTujuan;

// KOORDINAT PUSAT ALUN-ALUN PRACIMANTORO
const pusatPraci = [-8.0205, 110.7825]; 

// =======================================================
// 🛵 SISTEM PEMBAGIAN ADIL DENGAN NOMOR WA PUSAT
// =======================================================
// Kelompok 1 (Aktif - Silakan ganti nomor 628xxx dengan WA Bisnis Pusat Anda)
const KELOMPOK_WA_1 = {
    nomorPusat: "6281215129201", 
    drivers: ["Driver Anto", "Driver Budi", "Driver Catur", "Driver Doni"] 
};

// Kelompok 2 (Kosong / Dinonaktifkan sementara)
const KELOMPOK_WA_2 = {
    nomorPusat: "", 
    drivers: []     
};

function dapatkanOrderanAdil() {
    // Jika Kelompok 2 kosong, sistem hanya memutar driver di Kelompok 1 saja
    if (KELOMPOK_WA_2.drivers.length === 0) {
        let indeksD1 = parseInt(localStorage.getItem('indeksD1') || "0");
        
        if (indeksD1 >= KELOMPOK_WA_1.drivers.length) {
            indeksD1 = 0;
        }

        let targetNomor = KELOMPOK_WA_1.nomorPusat;
        let targetDriver = KELOMPOK_WA_1.drivers[indeksD1];

        // Geser ke driver berikutnya di kelompok 1
        indeksD1 = (indeksD1 + 1) % KELOMPOK_WA_1.drivers.length;
        localStorage.setItem('indeksD1', indeksD1);
        localStorage.setItem('grupTerakhir', 'grup1'); 

        return { nomorUrl: targetNomor, namaDriver: targetDriver };
    }

    // Logika Multi-Grup (Otomatis berjalan jika Kelompok 2 nanti diisi nomor & nama driver)
    let grupTerakhir = localStorage.getItem('grupTerakhir') || "grup2";
    let indeksD1 = parseInt(localStorage.getItem('indeksD1') || "0");
    let indeksD2 = parseInt(localStorage.getItem('indeksD2') || "0");
    
    let targetNomor = "";
    let targetDriver = "";

    if (grupTerakhir === "grup2") {
        targetNomor = KELOMPOK_WA_1.nomorPusat;
        targetDriver = KELOMPOK_WA_1.drivers[indeksD1];
        indeksD1 = (indeksD1 + 1) % KELOMPOK_WA_1.drivers.length;
        localStorage.setItem('grupTerakhir', 'grup1');
        localStorage.setItem('indeksD1', indeksD1);
    } else {
        targetNomor = KELOMPOK_WA_2.nomorPusat;
        targetDriver = KELOMPOK_WA_2.drivers[indeksD2];
        indeksD2 = (indeksD2 + 1) % KELOMPOK_WA_2.drivers.length;
        localStorage.setItem('grupTerakhir', 'grup2');
        localStorage.setItem('indeksD2', indeksD2);
    }

    return { nomorUrl: targetNomor, namaDriver: targetDriver };
}

// =======================================================
// JS ANIMASI TEKS KETIK MENARIK PADA HEADER BERANDA
// =======================================================
const kataKata = ["KangTulung ", "Solusi Kilat Praci! ", "Kami Siap Bantu! "];
let indeksKata = 0;
let indeksHuruf = 0;
let sedangMenghapus = false;
const elemenTeks = document.getElementById("typing-text");

function jalankanAnimasiTeks() {
    if (!elemenTeks) return;
    const kataSekarang = kataKata[indeksKata];
    
    if (sedangMenghapus) {
        elemenTeks.innerText = kataSekarang.substring(0, indeksHuruf - 1);
        indeksHuruf--;
    } else {
        elemenTeks.innerText = kataSekarang.substring(0, indeksHuruf + 1);
        indeksHuruf++;
    }

    let kecepatanKetik = sedangMenghapus ? 50 : 100;

    if (!sedangMenghapus && indeksHuruf === kataSekarang.length) {
        kecepatanKetik = 2000; 
        sedangMenghapus = true;
    } else if (sedangMenghapus && indeksHuruf === 0) {
        sedangMenghapus = false;
        indeksKata = (indeksKata + 1) % kataKata.length;
        kecepatanKetik = 500; 
    }

    setTimeout(jalankanAnimasiTeks, kecepatanKetik);
}
document.addEventListener("DOMContentLoaded", jalankanAnimasiTeks);

// ===========================================
// KONFIGURASI SKEMA TARIF KANGTULUNG
// ===========================================
const BIAYA_APLIKASI_DASAR = 10000; 
const TARIF_PER_KM_OJEK = 3500;     
const JASA_BELI_FLAT = 5000;        

function initMap() {
    if (map) return; 

    map = L.map('map').setView(pusatPraci, 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

    const greenIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });

    const redIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });

    markerJemput = L.marker([-8.0200, 110.7810], {icon: greenIcon, draggable: true}).addTo(map);
    markerTujuan = L.marker([-8.0215, 110.7840], {icon: redIcon, draggable: true}).addTo(map);

    markerJemput.on('dragend', calculateLiveFare);
    markerTujuan.on('dragend', calculateLiveFare);
    
    map.on('click', function(e) {
        markerTujuan.setLatLng(e.latlng);
        calculateLiveFare();
    });
}

function openOrderModal(serviceName) {
    currentService = serviceName;
    document.getElementById('modalTitle').innerText = `Form Pesanan: ${serviceName}`;
    
    const targetLabel = document.getElementById('targetLabel');
    const mapInstruction = document.querySelector('.map-instruction');
    const mapContainer = document.getElementById('map');
    const geoBtn = document.querySelector('.geo-btn');

    if (serviceName.includes('Ojek')) {
        targetLabel.innerText = "Lokasi Tujuan Pengantaran (Nama Tempat/RT)";
        if(mapInstruction) mapInstruction.style.display = "block";
        if(mapContainer) mapContainer.style.display = "block";
        if(geoBtn) geoBtn.style.display = "block";
    } else {
        targetLabel.innerText = "Detail Barang Bawaan & Catatan Belanja";
        if(mapInstruction) mapInstruction.style.display = "none";
        if(mapContainer) mapContainer.style.display = "none";
        if(geoBtn) geoBtn.style.display = "none";
    }

    document.getElementById('orderModal').style.display = "flex";
    
    if (serviceName.includes('Ojek')) {
        setTimeout(() => {
            initMap();
            map.invalidateSize(); 
            calculateLiveFare();
        }, 300);
    } else {
        calculateLiveFare(); 
    }
}

function closeOrderModal() {
    document.getElementById('orderModal').style.display = "none";
}

function getCurrentLocation() {
    if (navigator.geolocation) {
        const opsiGps = { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 };
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const myLocation = [position.coords.latitude, position.coords.longitude];
                map.setView(myLocation, 16); 
                markerJemput.setLatLng(myLocation); 
                calculateLiveFare(); 
            }, 
            function(error) {
                if(error.code === 1) {
                    alert("Izin ditolak. Aktifkan izin lokasi melalui Pengaturan HP Anda.");
                } else {
                    alert("Gagal membaca GPS. Fitur ini mewajibkan protokol HTTPS / Domain Aman.");
                }
            },
            opsiGps
        );
    } else {
        alert("Browser Anda tidak mendukung deteksi lokasi langsung.");
    }
}

function calculateLiveFare() {
    let totalCombined = 0;

    if (currentService.includes('Ojek')) {
        const posA = markerJemput.getLatLng();
        const posB = markerTujuan.getLatLng();

        const distanceMeter = posA.distanceTo(posB);
        const realDistanceKm = (distanceMeter / 1000) * 1.25; 
        
        let ojekPrice = realDistanceKm * TARIF_PER_KM_OJEK;
        let kalkulasiKotor = BIAYA_APLIKASI_DASAR + ojekPrice;

        totalCombined = Math.ceil(kalkulasiKotor / 500) * 500;
    } else {
        totalCombined = BIAYA_APLIKASI_DASAR + JASA_BELI_FLAT;
    }

    document.getElementById('fareTotal').innerText = "Rp " + totalCombined.toLocaleString('id-ID');
}

// =======================================================
// 📩 FUNGSI SUBMIT UTAMA YANG SUDAH TERINTEGRASI SISTEM ADIL
// =======================================================
function submitToWhatsApp() {
    const name = document.getElementById('userName').value.trim();
    const descFrom = document.getElementById('locationFromDesc').value.trim();
    const descTo = document.getElementById('locationToDesc').value.trim();
    const phone = document.getElementById('userPhone').value.trim();

    if (!name || !descFrom || !descTo || !phone) {
        alert("Mohon isi semua data formulir terlebih dahulu!");
        return;
    }

    // Ambil data antrean nomor pusat dan petugas driver secara adil
    const dataOrder = dapatkanOrderanAdil();
    const totalHargaStr = document.getElementById('fareTotal').innerText;
    let petaInfo = "";

    if (currentService.includes('Ojek')) {
        const posA = markerJemput.getLatLng();
        const posB = markerTujuan.getLatLng();
        const linkPetaJemput = `https://www.google.com/maps/search/?api=1&query=${posA.lat.toFixed(5)},${posA.lng.toFixed(5)}`;
        const linkPetaTujuan = `https://www.google.com/maps/search/?api=1&query=${posB.lat.toFixed(5)},${posB.lng.toFixed(5)}`;
        
        petaInfo = `🔗 Peta Jemput: ${linkPetaJemput}\n` +
                   `🔗 Peta Tujuan: ${linkPetaTujuan}\n\n`;
    }

    const message = `*🟢 PESANAN BARU KANGTULUNG* 🤝\n` +
                    `-----------------------------------------\n` +
                    `• *Petugas Driver:* ${dataOrder.namaDriver}\n` +
                    `-----------------------------------------\n` +
                    `• *Layanan:* ${currentService}\n` +
                    `• *Nama Pemesan:* ${name}\n` +
                    `• *No WA:* ${phone}\n\n` +
                    `📍 *Keterangan Lokasi/Warung:* ${descFrom}\n` +
                    `🏁 *Keterangan Tujuan/Detail Barang:* ${descTo}\n\n` +
                    petaInfo +
                    `💰 *TOTAL ONGKIR:* ${totalHargaStr}\n\n` +
                    `Mohon segera diproses ya Driver! Terima kasih.`;

    // Mengirim langsung ke nomor pusat hasil pembagian adil
    const whatsappUrl = `https://wa.me/${dataOrder.nomorUrl}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    closeOrderModal();
}
