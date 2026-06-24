let currentService = "";
let map, markerJemput, markerTujuan;

// KOORDINAT PUSAT ALUN-ALUN PRACIMANTORO
const pusatPraci = [-8.0205, 110.7825]; 

// =======================================================
// 🌍 DATABASE KOORDINAT KELURAHAN RESMI PRACIMANTORO
// =======================================================
const databasePraci = [
    { name: "Kelurahan Pracimantoro", lat: -8.055617, lng: 110.80845 },
    { name: "Kelurahan Gedong", lat: -8.064033, lng: 110.786267 },
    { name: "Desa Joho", lat: -8.108517, lng: 110.800700 },
    { name: "Desa Glinggang", lat: -8.026967, lng: 110.779317 },
    { name: "Desa Banaran", lat: -8.041467, lng: 110.855783 },
    { name: "Desa Petirsari", lat: -8.124383, lng: 110.823933 },
    { name: "Desa Sedayu", lat: -8.0444, lng: 110.814517 },
    { name: "Desa Suci", lat: -8.084867, lng: 110.8519 },
    { name: "Desa Sambiroto", lat: -8.0739, lng: 110.830933 },
    { name: "Desa Jimbar", lat: -8.060733, lng: 110.8455 },
    { name: "Desa Trukan", lat: -8.030567, lng: 110.8424 },
    { name: "Desa Tubokarto", lat: -8.02525, lng: 110.823 },
    { name: "Desa Watangrejo", lat: -8.10235, lng: 110.825033 },
    { name: "Desa Gambirmanis", lat: -8.1116, lng: 110.846683 },
    { name: "Desa Lebak", lat: -8.03885, lng: 110.798833 },
    { name: "Desa Sumberagung", lat: -8.136483, lng: 110.801067 },
    { name: "Desa Wonodadi", lat: -8.020733, lng: 110.795183 }
];

// FUNGSI KETIKA PENGGUNA MEMILIH KELURAHAN DI DROPDOWN BAWAH
function pilihKelurahanOtomatis() {
    const pilihanKelurahan = document.getElementById('locationToDesc').value;
    if (!pilihanKelurahan) return;

    const dataKetemu = databasePraci.find(item => item.name === pilihanKelurahan);
    
    if (dataKetemu && map && markerTujuan) {
        const posisiBaru = [dataKetemu.lat, dataKetemu.lng];
        markerTujuan.setLatLng(posisiBaru); 
        map.setView(posisiBaru, 14);       
        calculateLiveFare();             
    }
}

// REVERSE GEOCODING KETIKA PIN DI PETA DIGESER MANUAL
function dapatkanNamaKelurahanTerdekat(lat, lng) {
    let lokasiTerdekat = null;
    let jarakTerpendek = 0.05; 

    databasePraci.forEach(lokasi => {
        const jarak = Math.sqrt(Math.pow(lokasi.lat - lat, 2) + Math.pow(lokasi.lng - lng, 2));
        if (jarak < jarakTerpendek) {
            jarakTerpendek = jarak;
            lokasiTerdekat = lokasi.name;
        }
    });

    return lokasiTerdekat || "";
}

// =======================================================
// 🛵 SISTEM PEMBAGIAN ADIL DENGAN NOMOR WA PUSAT
// =======================================================
const KELOMPOK_WA_1 = {
    nomorPusat: "6281215129201", 
    drivers: ["Driver Anto", "Driver Budi", "Driver Catur", "Driver Doni"] 
};

const KELOMPOK_WA_2 = { nomorPusat: "", drivers: [] };

function dapatkanOrderanAdil() {
    if (KELOMPOK_WA_2.drivers.length === 0) {
        let indeksD1 = parseInt(localStorage.getItem('indeksD1') || "0");
        if (indeksD1 >= KELOMPOK_WA_1.drivers.length) { indeksD1 = 0; }
        let targetNomor = KELOMPOK_WA_1.nomorPusat;
        let targetDriver = KELOMPOK_WA_1.drivers[indeksD1];
        indeksD1 = (indeksD1 + 1) % KELOMPOK_WA_1.drivers.length;
        localStorage.setItem('indeksD1', indeksD1);
        localStorage.setItem('grupTerakhir', 'grup1'); 
        return { nomorUrl: targetNomor, namaDriver: targetDriver };
    }

    let grupTerakhir = localStorage.getItem('grupTerakhir') || "grup2";
    let indeksD1 = parseInt(localStorage.getItem('indeksD1') || "0");
    let indeksD2 = parseInt(localStorage.getItem('indeksD2') || "0");
    let targetNomor = "", targetDriver = "";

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
// JS ANIMASI TEKS KETIK
// =======================================================
const kataKata = ["KangTulung ", "Solusi Kilat Praci! ", "Kami Siap Bantu! "];
let indeksKata = 0, indeksHuruf = 0, sedangMenghapus = false;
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

const BIAYA_APLIKASI_DASAR = 10000; 
const TARIF_PER_KM_OJEK = 3500;     
const JASA_BELI_FLAT = 5000;        

// ===========================================
// INISIALISASI PETA
// ===========================================
function initMap() {
    if (map) return; 

    const batasBaratSelatan = L.latLng(-8.1500, 110.6500);
    const batasTimurUtara = L.latLng(-7.9500, 110.9000);
    const pagarPraci = L.latLngBounds(batasBaratSelatan, batasTimurUtara);

    map = L.map('map', {
        maxBounds: pagarPraci,
        maxBoundsViscosity: 1.0, 
        minZoom: 12
    }).setView(pusatPraci, 14);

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

    markerJemput.on('dragend', function() { calculateLiveFare(); });
    
    markerTujuan.on('dragend', function() { 
        const pos = markerTujuan.getLatLng();
        const namaKelurahan = dapatkanNamaKelurahanTerdekat(pos.lat, pos.lng);
        if (namaKelurahan) {
            document.getElementById('locationToDesc').value = namaKelurahan;
        }
        calculateLiveFare(); 
    });
    
    map.on('click', function(e) {
        markerTujuan.setLatLng(e.latlng);
        const namaKelurahan = dapatkanNamaKelurahanTerdekat(e.latlng.lat, e.latlng.lng);
        if (namaKelurahan) {
            document.getElementById('locationToDesc').value = namaKelurahan;
        }
        calculateLiveFare();
    });
}

// ===========================================
// KONTROL MODAL FORMULIR (TAMPILAN DISESUAIKAN)
// ===========================================
function openOrderModal(serviceName) {
    currentService = serviceName;
    document.getElementById('modalTitle').innerText = `Form Pesanan: ${serviceName}`;
    
    const labelAlamatJemput = document.getElementById('labelAlamatJemput');
    const mapInstruction = document.querySelector('.map-instruction');
    const mapContainer = document.getElementById('map');
    const geoBtn = document.querySelector('.geo-btn');
    const containerDropdown = document.getElementById('containerDropdownKelurahan');
    const containerCatatan = document.getElementById('containerCatatanBelanja');

    if (serviceName.includes('Ojek')) {
        // Tampilan khusus Ojek
        if(labelAlamatJemput) labelAlamatJemput.innerText = "Alamat Jemput (Keterangan Tambahan)";
        if(mapInstruction) mapInstruction.style.display = "block";
        if(mapContainer) mapContainer.style.display = "block";
        if(geoBtn) geoBtn.style.display = "block";
        if(containerDropdown) containerDropdown.style.display = "block";
        if(containerCatatan) containerCatatan.style.display = "none"; 
        
        document.getElementById('locationToDesc').value = ""; 
    } else {
        // Tampilan khusus Tulung Tukokno
        if(labelAlamatJemput) labelAlamatJemput.innerText = "Warung Pembelian / Toko Tujuan";
        if(mapInstruction) mapInstruction.style.display = "none";
        if(mapContainer) mapContainer.style.display = "none";
        if(geoBtn) geoBtn.style.display = "none";
        if(containerDropdown) containerDropdown.style.display = "none"; 
        if(containerCatatan) containerCatatan.style.display = "block"; 
        
        document.getElementById('catatanBelanjaText').value = "";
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
                alert("Gagal membaca GPS. Pastikan izin lokasi aktif.");
            },
            opsiGps
        );
    }
}

// ===========================================
// SISTEM HITUNG TARIF LIVE (DIPERBARUI)
// ===========================================
function calculateLiveFare() {
    const fareBox = document.querySelector('.price-box p');
    if (!fareBox) return;

    if (currentService.includes('Ojek')) {
        const posA = markerJemput.getLatLng();
        const posB = markerTujuan.getLatLng();
        const distanceMeter = posA.distanceTo(posB);
        const realDistanceKm = (distanceMeter / 1000) * 1.25; 
        
        let ojekPrice = realDistanceKm * TARIF_PER_KM_OJEK;
        let totalCombined = Math.ceil((BIAYA_APLIKASI_DASAR + ojekPrice) / 500) * 500;
        
        // Ubah label khusus untuk Ojek (Tulung Terke)
        fareBox.innerHTML = `<span>Total Tarif:</span><span id="fareTotal">Rp ${totalCombined.toLocaleString('id-ID')}</span>`;
    } else {
        // Tampilan khusus untuk Beli Barang (Harga Barang + Ongkir Rp 15.000)
        fareBox.innerHTML = `<span>Total:</span><span id="fareTotal" style="text-align: right;">Harga Barang + Ongkir Rp 15.000</span>`;
    }
}

// =======================================================
// 📩 FUNGSI KIRIM KE WHATSAPP PUSAT
// =======================================================
function submitToWhatsApp() {
    const name = document.getElementById('userName').value.trim();
    const descFrom = document.getElementById('locationFromDesc').value.trim();
    const phone = document.getElementById('userPhone').value.trim();
    
    let tujuanInfo = "";
    let petaInfo = "";
    let labelHargaWhatsApp = "*TOTAL ONGKIR:*";

    if (currentService.includes('Ojek')) {
        const descTo = document.getElementById('locationToDesc').value;
        if (!name || !descFrom || !descTo || !phone) {
            alert("Mohon isi semua data formulir terlebih dahulu!");
            return;
        }
        tujuanInfo = `🏁 *Kelurahan Tujuan:* ${descTo}\n\n`;
        labelHargaWhatsApp = "*TOTAL TARIF:*";

        const posA = markerJemput.getLatLng();
        const posB = markerTujuan.getLatLng();
        const linkPetaJemput = `http://maps.google.com/?q=${posA.lat.toFixed(5)},${posA.lng.toFixed(5)}`;
        const linkPetaTujuan = `http://maps.google.com/?q=${posB.lat.toFixed(5)},${posB.lng.toFixed(5)}`;
        
        petaInfo = `🔗 Peta Jemput Aplikasi: ${linkPetaJemput}\n` +
                   `🔗 Peta Tujuan Kelurahan: ${linkPetaTujuan}\n\n` +
                   `*NB:* _(Detail rumah pasnya, silakan minta konsumen kirim ShareLoc WA)_ 😎\n\n`;
    } else {
        // Validasi khusus Tulung Tukokno
        const catatanBelanja = document.getElementById('catatanBelanjaText').value.trim();
        if (!name || !descFrom || !catatanBelanja || !phone) {
            alert("Mohon isi nama, warung pembelian, dan catatan belanja Anda!");
            return;
        }
        tujuanInfo = `📝 *Catatan Belanja:* \n${catatanBelanja}\n\n`;
    }

    const dataOrder = dapatkanOrderanAdil();
    const totalHargaStr = document.getElementById('fareTotal').innerText;

    const message = `*🟢 PESANAN BARU KANGTULUNG* 🤝\n` +
                    `-----------------------------------------\n` +
                    `• *Petugas Driver:* ${dataOrder.namaDriver}\n` +
                    `-----------------------------------------\n` +
                    `• *Layanan:* ${currentService}\n` +
                    `• *Nama Pemesan:* ${name}\n` +
                    `• *No WA:* ${phone}\n\n` +
                    `📍 *Alamat/Toko:* ${descFrom}\n` +
                    tujuanInfo +
                    petaInfo +
                    `💰 ${labelHargaWhatsApp} ${totalHargaStr}\n\n` +
                    `Mohon segera diproses ya Driver! Terima kasih.`;

    const whatsappUrl = `https://wa.me/${dataOrder.nomorUrl}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    closeOrderModal();
}
