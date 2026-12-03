var API = "/MoneyMateSplit/index.php?a=";
var TODAY = new Date();
var $ = function (s) { return document.querySelector(s); };

var CAT = {
  out: {
    "Makan / minum": "☕",
    "Transportasi": "🚗",
    "Kost-an / belanja": "🛒",
    "Pendidikan": "🎓",
    "Lainnya": "🪙"
  },
  in: {
    "Beasiswa": "⬆️",
    "Uang Bulanan": "🎓",
    "Lainnya": "🪙"
  }
};

var COL = ["#f97316", "#2563eb", "#16a34a", "#9ca3af", "#a855f7"];

function api(a, b) {
  return fetch(API + a, {
    method: b ? "POST" : "GET",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: b ? JSON.stringify(b) : undefined
  }).then(function (r) {
    return r.text().then(function (txt) {
      var d = null;
      try {
        d = txt ? JSON.parse(txt) : {};
      } catch (e) {
        throw { error: "Respon server bukan JSON (HTTP " + r.status + "): " + txt.slice(0, 120) };
      }
      if (!r.ok) {
        throw { error: (d && d.error) || ("Permintaan gagal (HTTP " + r.status + ").") };
      }
      return d;
    });
  }, function () {
    throw { error: "Server tidak terjangkau. Pastikan Apache dan MySQL di XAMPP menyala." };
  });
}

function rp(n) {
  return "Rp. " + Math.round(Number(n) || 0).toLocaleString("id-ID");
}

function dt(s) {
  return new Date(String(s || "").slice(0, 10) + "T12:00:00");
}

function days(s) {
  return Math.floor((TODAY - dt(s)) / 864e5);
}

function fmtD(s) {
  var d = dt(s);
  if (isNaN(d.getTime())) return String(s || "");
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function toast(m) {
  var host = $("#app") || document.body;
  var t = document.createElement("div");
  t.className = "toast";
  t.textContent = m;
  host.appendChild(t);
  setTimeout(function () {
    if (t.parentNode) t.remove();
  }, 2200);
}