"use strict";

let txListenerRef = null;

const USERNAME_MAP = {
  ketua: "ketua@gmail.com",
  sekretaris: "sekretaris@gmail.com",
  bendahara: "bendahara@gmail.com",
  superadmin: "superadmin@gmail.com",
  sekretaris2: "sekretaris2@gmail.com",
  sekretaris3: "sekretaris3@gmail.com",
  sekretaris4: "sekretaris4@gmail.com"
};

function applyRoleTabs() {
  const restricted = isFinanceRestricted();
  tabKeuangan.style.display = restricted ? "none" : "";
  if (restricted) {
    bottomBarKeuangan.style.display = "none";
    switchTab("surat");
  } else {
    switchTab("keuangan");
  }
}

function doLogin() {
  const rawInput = loginEmail.value.trim();
  const pass = loginPassword.value;
  if (!rawInput || !pass) {
    loginError.textContent = "Isi username dan kata sandi.";
    return;
  }
  const key = rawInput.toLowerCase().replace(/\s+/g, "");
  const email = rawInput.includes("@") ? rawInput : USERNAME_MAP[key] || key;
  loginBtn.disabled = true;
  loginError.textContent = "";
  auth.signInWithEmailAndPassword(email, pass).catch(err => {
    const code = err && err.code ? err.code : "";
    if (code === "auth/unauthorized-domain") {
      loginError.textContent = "Domain ini belum diizinkan di Firebase (cek Authentication → Settings → Authorized domains).";
    } else if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
      loginError.textContent = "Username atau kata sandi salah.";
    } else if (code === "auth/too-many-requests") {
      loginError.textContent = "Terlalu banyak percobaan, coba lagi beberapa menit lagi.";
    } else if (code === "auth/network-request-failed") {
      loginError.textContent = "Gagal terhubung ke server, cek koneksi internet.";
    } else {
      loginError.textContent = "Gagal masuk: " + (code || err && err.message || "kesalahan tidak diketahui");
    }
  }).finally(() => {
    loginBtn.disabled = false;
  });
}

loginBtn.addEventListener("click", doLogin);

loginPassword.addEventListener("keydown", e => {
  if (e.key === "Enter") doLogin();
});

logoutBtn.addEventListener("click", () => auth.signOut());

auth.onAuthStateChanged(user => {
  if (user) {
    currentUid = user.uid;
    currentRole = ROLE_MAP[user.uid] || null;
    if (!currentRole) {
      loginError.textContent = "Akun ini belum terdaftar sebagai pengurus aplikasi.";
      auth.signOut();
      return;
    }
    fdb.ref("users/" + user.uid).set({
      role: currentRole,
      nama: ROLE_NAMES[currentRole]
    });
    userAvatar.textContent = ROLE_NAMES[currentRole].charAt(0).toUpperCase();
    userName.textContent = ROLE_NAMES[currentRole];
    userRole.textContent = ROLE_LABELS[currentRole];
    const notNotulisEl = document.getElementById("notNotulis");
    if (notNotulisEl && !notNotulisEl.value) notNotulisEl.value = ROLE_NAMES[currentRole];
    tabPengaturan.style.display = isFullAdmin() ? "block" : "none";
    activityLogCard.style.display = isFullAdmin() ? "block" : "none";
    loginScreen.style.display = "none";
    appRoot.style.display = "block";
    loginEmail.value = "";
    loginPassword.value = "";
    applyRoleTabs();
    if (txListenerRef) {
      txListenerRef.off();
      txListenerRef = null;
    }
    if (!isFinanceRestricted()) {
      txListenerRef = fdb.ref("transactions");
      txListenerRef.on("value", snapshot => {
        db = snapshot.val() || {};
        renderAll();
      });
    } else {
      db = {};
    }
    suratFormCard.style.display = canCreateLetter() ? "block" : "none";
    suratSubmitBtn.textContent = isFullAdmin() ? "Simpan Surat" : "Kirim untuk ACC Ketua";
    if (lettersListenerRef) lettersListenerRef.off();
    lettersListenerRef = fdb.ref("letters");
    lettersListenerRef.on("value", snapshot => {
      letters = snapshot.val() || {};
      renderSurat();
    });
    if (notulenListenerRef) {
      notulenListenerRef.off();
      notulenListenerRef = null;
    }
    notulenListenerRef = fdb.ref("notulen");
    notulenListenerRef.on("value", snapshot => {
      notulen = snapshot.val() || {};
      renderNotulen();
    });
    if (activityLogListenerRef) activityLogListenerRef.off();
    if (isFullAdmin()) {
      activityLogListenerRef = fdb.ref("activityLog").orderByChild("at").limitToLast(300);
      activityLogListenerRef.on("value", snapshot => {
        activityLog = snapshot.val() || {};
        renderActivityLog();
      });
    } else {
      activityLogListenerRef = null;
      activityLog = {};
    }
    if (roleNamesListenerRef) roleNamesListenerRef.off();
    roleNamesListenerRef = fdb.ref("settings/roleNames");
    roleNamesListenerRef.on("value", snapshot => {
      const custom = snapshot.val() || {};
      ROLE_NAMES = {
        ketua: custom.ketua || DEFAULT_ROLE_NAMES.ketua,
        sekretaris: custom.sekretaris || DEFAULT_ROLE_NAMES.sekretaris,
        bendahara: custom.bendahara || DEFAULT_ROLE_NAMES.bendahara,
        superadmin: custom.superadmin || DEFAULT_ROLE_NAMES.superadmin,
        sekretaris2: custom.sekretaris2 || DEFAULT_ROLE_NAMES.sekretaris2,
        sekretaris3: custom.sekretaris3 || DEFAULT_ROLE_NAMES.sekretaris3,
        sekretaris4: custom.sekretaris4 || DEFAULT_ROLE_NAMES.sekretaris4
      };
      userAvatar.textContent = ROLE_NAMES[currentRole].charAt(0).toUpperCase();
      userName.textContent = ROLE_NAMES[currentRole];
      settingKetuaInput.value = ROLE_NAMES.ketua;
      settingSekretarisInput.value = ROLE_NAMES.sekretaris;
      settingBendaharaInput.value = ROLE_NAMES.bendahara;
    });
  } else {
    currentUid = null;
    currentRole = null;
    if (txListenerRef) {
      txListenerRef.off();
      txListenerRef = null;
    }
    if (lettersListenerRef) {
      lettersListenerRef.off();
      lettersListenerRef = null;
    }
    if (notulenListenerRef) {
      notulenListenerRef.off();
      notulenListenerRef = null;
    }
    if (activityLogListenerRef) {
      activityLogListenerRef.off();
      activityLogListenerRef = null;
    }
    if (roleNamesListenerRef) {
      roleNamesListenerRef.off();
      roleNamesListenerRef = null;
    }
    db = {};
    letters = {};
    notulen = {};
    activityLog = {};
    ROLE_NAMES = Object.assign({}, DEFAULT_ROLE_NAMES);
    tabKeuangan.style.display = "";
    loginScreen.style.display = "flex";
    appRoot.style.display = "none";
  }
});

saveSettingsBtn.addEventListener("click", () => {
  if (!isFullAdmin()) {
    showToast("Hanya Ketua/Super Admin yang bisa mengubah nama pengurus");
    return;
  }
  const nextKetua = settingKetuaInput.value.trim();
  const nextSekretaris = settingSekretarisInput.value.trim();
  const nextBendahara = settingBendaharaInput.value.trim();
  if (!nextKetua || !nextSekretaris || !nextBendahara) {
    showToast("Semua nama pengurus wajib diisi");
    return;
  }
  saveSettingsBtn.disabled = true;
  const before = Object.assign({}, ROLE_NAMES);
  fdb.ref("settings/roleNames").set({
    ketua: nextKetua,
    sekretaris: nextSekretaris,
    bendahara: nextBendahara
  }).then(() => {
    const changes = [];
    if (before.ketua !== nextKetua) changes.push(`Ketua "${before.ketua}" \u2192 "${nextKetua}"`);
    if (before.sekretaris !== nextSekretaris) changes.push(`Sekretaris "${before.sekretaris}" \u2192 "${nextSekretaris}"`);
    if (before.bendahara !== nextBendahara) changes.push(`Bendahara "${before.bendahara}" \u2192 "${nextBendahara}"`);
    logActivity("pengaturan", "edit", changes.length ? "Ubah nama pengurus: " + changes.join(", ") : "Simpan nama pengurus (tidak ada perubahan)");
    showToast("Nama pengurus tersimpan");
  }).catch(() => showToast("Gagal menyimpan, cek koneksi/izin akun")).finally(() => {
    saveSettingsBtn.disabled = false;
  });
});

let toastTimer;

function showToast(msg) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}