// 👑 GLOBAL VARIABLE BIAR COOKIE BISA DIPAKAI RAME-RAME
var COOKIE_SAKTI = "";
var HEADERS_TOPENG = {};

// 📊 FORWARDER LOADING BAR KE LIBRARY IREAP_SESSION_HUB
function cetakProgress(step, totalStep, statusPesan) {
  Ireap_Session_Hub.cetakProgress(step, totalStep, statusPesan);
}

// 🔐 ADAPTER LOGIN TUNGGAL VIA LIBRARY IREAP_SESSION_HUB (SSOT)
function loginCentratireap() {
  var sesi = Ireap_Session_Hub.ambilSesiValid();
  COOKIE_SAKTI = sesi.cookie;
  Object.assign(HEADERS_TOPENG, sesi.headers);
}
