"use strict";

const firebaseConfig = {
  apiKey: "AIzaSyBYHO7TIMw0FAI89-C5akFRm1nU35JgDUQ",
  authDomain: "kaspuktes.firebaseapp.com",
  databaseURL: "https://kaspuktes-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "kaspuktes",
  storageBucket: "kaspuktes.firebasestorage.app",
  messagingSenderId: "96196081624",
  appId: "1:96196081624:web:a6585741de701d0f7da4ad"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();

const fdb = firebase.database();

const ROLE_MAP = {
  "6L5UHLxxn2VnnUur3DDtthoePkN2": "ketua",
  bpZpoX6BJ1OQ7LUW01E5x2zgNL02: "sekretaris",
  RTmaqSfX2we4kq6xOog1qIZusO52: "bendahara",
  Nml7CdkAjwSxs3RV170ink1gJvc2: "superadmin",
  "V5x2rmsuPGczLTOn43xLGTD0Gyf2": "sekretaris2",
  "XeHEBfNiOWcJFRGK71YpDjkI3Hh1": "sekretaris3",
  "NhQpannuQ7RNuMdoBc6gMCUr5i23": "sekretaris4"
};

const NO_FINANCE_ROLES = [ "sekretaris2", "sekretaris3", "sekretaris4" ];

const MONTHS_ID = [ "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember" ];

const DEFAULT_ROLE_NAMES = {
  ketua: "Ajat Sudrajat, S.H.",
  sekretaris: "Suhardi",
  bendahara: "Munawarudin",
  superadmin: "Riski Hariyanto",
  sekretaris2: "Sekretaris 2",
  sekretaris3: "Sekretaris 3",
  sekretaris4: "Sekretaris 4"
};

let ROLE_NAMES = Object.assign({}, DEFAULT_ROLE_NAMES);

const ROLE_LABELS = {
  ketua: "Ketua",
  sekretaris: "Sekretaris",
  bendahara: "Bendahara",
  superadmin: "Super Admin",
  sekretaris2: "Sekretaris 2",
  sekretaris3: "Sekretaris 3",
  sekretaris4: "Sekretaris 4"
};

function isFullAdmin() {
  return currentRole === "ketua" || currentRole === "superadmin";
}

function isFinanceRestricted() {
  return NO_FINANCE_ROLES.indexOf(currentRole) !== -1;
}

function isSecretaryRole() {
  return currentRole === "sekretaris" || isFinanceRestricted();
}

function canEditRecord(record) {
  return isFullAdmin() || isSecretaryRole() || !!(record && record.createdByUid === currentUid);
}

function canCreateLetter() {
  return currentRole === "sekretaris" || isFinanceRestricted() || isFullAdmin();
}

function sanitizeFilename(str) {
  return String(str || "")
    .replace(/\//g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function logActivity(module, action, description) {
  if (!currentUid) return;
  fdb.ref("activityLog").push({
    module: module,
    action: action,
    description: description,
    byUid: currentUid,
    byName: ROLE_NAMES[currentRole],
    byRole: currentRole,
    at: firebase.database.ServerValue.TIMESTAMP
  }).catch(() => {});
}

function getMonthKey(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

function monthLabel(key) {
  const [y, m] = key.split("-");
  return MONTHS_ID[parseInt(m, 10) - 1] + " " + y;
}

function todayISO() {
  const d = new Date;
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function formatRupiah(n) {
  n = Math.round(n || 0);
  return "Rp" + n.toLocaleString("id-ID");
}

function formatDateShort(iso) {
  const d = new Date(iso + "T00:00:00");
  const days = [ "Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab" ];
  return days[d.getDay()] + ", " + d.getDate() + " " + MONTHS_ID[d.getMonth()].slice(0, 3);
}

let db = {};

let letters = {};

let notulen = {};

let activityLog = {};

let lettersListenerRef = null;

let notulenListenerRef = null;

let activityLogListenerRef = null;

let roleNamesListenerRef = null;

let currentMonth = getMonthKey(new Date);

let currentUid = null;

let currentRole = null;