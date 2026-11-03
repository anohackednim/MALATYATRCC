import React, { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();
export const useApp = () => useContext(AppContext);

export const ROLES = {
  Başkan: { label: 'Başkan', color: '#efbc4b', level: 10 },
  Koç: { label: 'Koç', color: '#efbc4b', level: 9 },
  'Yol Kaptanı': { label: 'Yol Kaptanı', color: '#efbc4b', level: 8 },
  Koordinatör: { label: 'Koordinatör', color: '#efbc4b', level: 8 },
  Sayman: { label: 'Sayman', color: '#efbc4b', level: 7 },
  Disiplin: { label: 'Disiplin', color: '#e40615', level: 6 },
  'Onursal Üye': { label: 'Onursal Üye', color: '#707070', level: 5 },
  'Genç Riders': { label: 'Genç Riders', color: '#707070', level: 4 },
  Hangaround: { label: 'Hangaround', color: '#707070', level: 3 },
  Prospect: { label: 'Prospect', color: '#707070', level: 2 },
  YTR: { label: 'YTR', color: '#707070', level: 1 },
};

// ── Kullanıcılar ─────────────────────────────────────────────────────────────
const INITIAL_USERS = [
  { id: 1,  name: 'Fırat BULUT',          nick: 'REVOLVER',    role: 'Başkan',       status: 'Aktif', password: 'REVOLVER', phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2020-01-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 8100, rideHistory: [
    { id: 1, route: 'İskenderun', distance: 1500, date: '2026-05-01' },
    { id: 2, route: 'Adana', distance: 1000, date: '2026-05-15' },
    { id: 3, route: 'Doğanşehir', distance: 150, date: '2026-06-01' },
    { id: 4, route: 'Darende', distance: 250, date: '2026-06-10' },
    { id: 5, route: 'Genel Kurul', distance: 2000, date: '2026-07-01' },
    { id: 6, route: 'Kale Sürüşü', distance: 100, date: '2026-07-05' },
    { id: 7, route: 'Toplantı', distance: 1000, date: '2026-07-10' },
    { id: 8, route: 'Tunceli', distance: 300, date: '2026-07-12' },
    { id: 9, route: 'Sivas', distance: 700, date: '2026-07-15' },
    { id: 10, route: 'Maraş', distance: 400, date: '2026-07-18' },
    { id: 11, route: 'Şehir İçi Etkinlik', distance: 500, date: '2026-07-20' },
    { id: 12, route: 'Şehir İçi Etkinlik', distance: 200, date: '2026-07-22' }
  ] },
  { id: 2,  name: 'Yahya Veysel AYDOĞAN', nick: 'ALTAY',       role: 'Koç',          status: 'Aktif', password: 'ALTAY',    phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2020-02-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 4700, rideHistory: [
    { id: 1, route: 'İskenderun', distance: 1500, date: '2026-05-01' },
    { id: 2, route: 'Genel Kurul', distance: 2000, date: '2026-07-01' },
    { id: 3, route: 'Toplantı', distance: 1000, date: '2026-07-10' },
    { id: 4, route: 'Şehir İçi Etkinlik', distance: 200, date: '2026-07-22' }
  ] },
  { id: 3,  name: 'Mirsad KOÇ',           nick: 'KAPGAN',      role: 'Yol Kaptanı',  status: 'Aktif', password: 'KAPGAN',   phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2020-03-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 7250, rideHistory: [
    { id: 1, route: 'Genel Kurul', distance: 2000, date: '2026-07-01' },
    { id: 2, route: 'İskenderun', distance: 1500, date: '2026-05-01' },
    { id: 3, route: 'Portakal Çiçeği', distance: 1000, date: '2026-04-15' },
    { id: 4, route: 'Darende', distance: 250, date: '2026-06-10' },
    { id: 5, route: 'Kale Sürüşü', distance: 100, date: '2026-07-05' },
    { id: 6, route: 'Toplantı', distance: 1000, date: '2026-07-10' },
    { id: 7, route: 'Sivas', distance: 700, date: '2026-07-15' },
    { id: 8, route: 'Şehir İçi Etkinlik', distance: 500, date: '2026-07-20' },
    { id: 9, route: 'Şehir İçi Etkinlik', distance: 200, date: '2026-07-22' }
  ] },
  { id: 4,  name: 'Selim COŞKUN',         nick: 'ENGINEER',    role: 'Sayman',       status: 'Aktif', password: 'ENGINEER', phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2020-04-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 5950, rideHistory: [
    { id: 1, route: 'Genel Kurul', distance: 2000, date: '2026-07-01' },
    { id: 2, route: 'İskenderun', distance: 1500, date: '2026-05-01' },
    { id: 3, route: 'Portakal Çiçeği', distance: 1000, date: '2026-04-15' },
    { id: 4, route: 'Darende', distance: 250, date: '2026-06-10' },
    { id: 5, route: 'Toplantı', distance: 1200, date: '2026-07-10' }
  ] },
  { id: 5,  name: 'Murat UĞURALP',        nick: 'DR. JIVAGO',  role: 'Disiplin',     status: 'Aktif', password: 'DR. JIVAGO', phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2020-05-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 500,  rideHistory: [
    { id: 1, route: 'Genel Sürüş', distance: 500, date: '2026-06-01' }
  ] },
  { id: 6,  name: 'Caner TEMEL',          nick: 'SEA WOLF',    role: 'Hangaround',   status: 'Aktif', password: 'SEA WOLF', phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2023-01-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 1000, rideHistory: [
    { id: 1, route: 'Festival', distance: 1000, date: '2026-06-20' }
  ] },
  { id: 7,  name: 'Can DERME',            nick: 'GAMBLER',     role: 'Prospect',     status: 'Aktif', password: 'GAMBLER',  phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2023-02-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 1000, rideHistory: [
    { id: 1, route: 'Şehir İçi Etkinlik', distance: 500, date: '2026-07-20' },
    { id: 2, route: 'Şehir İçi Etkinlik', distance: 500, date: '2026-07-22' }
  ] },
  { id: 8,  name: 'Mert Arda KOÇ',       nick: 'KADRAJ',      role: 'Genç Riders',  status: 'Aktif', password: 'KADRAJ',   phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2022-06-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 5500, rideHistory: [
    { id: 1, route: 'Festival', distance: 1000, date: '2026-06-20' },
    { id: 2, route: 'İskenderun', distance: 1500, date: '2026-05-01' },
    { id: 3, route: 'Genel Kurul', distance: 2000, date: '2026-07-01' },
    { id: 4, route: 'Toplantı', distance: 1000, date: '2026-07-10' }
  ] },
  { id: 9,  name: 'Yusuf KANMAZ',         nick: 'KANMAZ',      role: 'Prospect',     status: 'Aktif', password: 'KANMAZ',   phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2023-03-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 1350, rideHistory: [
    { id: 1, route: 'Genel Sürüş', distance: 350, date: '2026-06-01' },
    { id: 2, route: 'Festival', distance: 1000, date: '2026-06-20' }
  ] },
  { id: 10, name: 'Ali Haktan GÖĞEBAKAN', nick: 'ENGRAVER',    role: 'Prospect',     status: 'Aktif', password: 'ENGRAVER', phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2022-09-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 4200, rideHistory: [
    { id: 1, route: 'İskenderun', distance: 1500, date: '2026-05-01' },
    { id: 2, route: 'Darende', distance: 500, date: '2026-06-10' },
    { id: 3, route: 'Doğanşehir', distance: 500, date: '2026-06-01' },
    { id: 4, route: 'Toplantı', distance: 500, date: '2026-07-10' },
    { id: 5, route: 'Festival', distance: 1000, date: '2026-06-20' },
    { id: 6, route: 'Şehir İçi Etkinlik', distance: 200, date: '2026-07-22' }
  ] },
  { id: 11, name: 'Cem ÖZTÜRK',           nick: 'PILOT',       role: 'Prospect',     status: 'Aktif', password: 'PILOT',    phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2022-11-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 2200, rideHistory: [
    { id: 1, route: 'Genel Sürüş', distance: 200, date: '2026-05-15' },
    { id: 2, route: 'Genel Sürüş', distance: 300, date: '2026-06-01' },
    { id: 3, route: 'Festival', distance: 1000, date: '2026-06-20' },
    { id: 4, route: 'Şehir İçi Etkinlik', distance: 500, date: '2026-07-20' },
    { id: 5, route: 'Şehir İçi Etkinlik', distance: 200, date: '2026-07-22' }
  ] },
  { id: 12, name: 'Alper GÜRSOY',         nick: 'GÜRSOY',      role: 'Onursal Üye',  status: 'Aktif', password: 'GÜRSOY',   phone: '', bloodGroup: '', emergencyContact: '', joinDate: '2019-01-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 0,    rideHistory: [] },
  { id: 13, name: 'Furkan YILDIRIM',      nick: 'ROTAR',       role: 'YTR',          status: 'Askıda', suspensionStartDate: '2026-05-01', password: 'ROTAR', phone: '', joinDate: '2024-01-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 0, rideHistory: [] },
  { id: 14, name: 'İslam KARADAL',        nick: 'INDIA KILO',  role: 'YTR',          status: 'Aktif', password: 'INDIA KILO', phone: '', joinDate: '2024-02-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 3700, rideHistory: [
    { id: 1, route: 'Genel Kurul', distance: 2000, date: '2026-07-01' },
    { id: 2, route: 'Portakal Çiçeği', distance: 1000, date: '2026-04-15' },
    { id: 3, route: 'Sivas', distance: 700, date: '2026-07-15' }
  ] },
  { id: 15, name: 'Muhammed Habil OYANIK',nick: 'AKINCIAZAB',  role: 'YTR',          status: 'Aktif', password: 'AKINCIAZAB', phone: '', joinDate: '2024-03-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 0,    rideHistory: [] },
  { id: 16, name: 'Mürsel KURT',          nick: 'BÜRKÜT',      role: 'YTR',          status: 'Aktif', password: 'BÜRKÜT',   phone: '', joinDate: '2024-04-01', debt: 0, bike: { brand: '', model: '', plate: '' }, totalKm: 500,  rideHistory: [
    { id: 1, route: 'Genel Sürüş', distance: 500, date: '2026-06-01' }
  ] },
];

// ── Geçmiş Sürüş Kayıtları (Tüm veriler girilmiş halde) ─────────────────────
// Katılımcılar: 1=REVOLVER, 2=ALTAY(Veysel), 3=KAPGAN, 4=ENGINEER, 5=DR.JIVAGO
//               6=SEA WOLF, 7=GAMBLER, 8=KADRAJ(Arda), 9=KANMAZ, 10=ENGRAVER(Ali)
//               11=PILOT(Cem), 14=INDIA KILO(İslam), 16=BÜRKÜT(Mürsel)
const INITIAL_RIDES = [
  { id: 1001, title: 'İskenderun Sürüşü', route: 'Malatya → İskenderun', km: 1500, participants: [1,2,3,4,8,10], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-05-01', createdAt: '2026-05-01T08:00:00Z' },
  { id: 1002, title: 'Adana Sürüşü', route: 'Malatya → Adana', km: 1000, participants: [1], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-05-10', createdAt: '2026-05-10T08:00:00Z' },
  { id: 1003, title: 'Doğanşehir Sürüşü', route: 'Malatya → Doğanşehir', km: 150, participants: [1], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-01', createdAt: '2026-06-01T08:00:00Z' },
  { id: 1004, title: 'Doğanşehir Sürüşü (Ali)', route: 'Malatya → Doğanşehir', km: 500, participants: [10], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-02', createdAt: '2026-06-02T08:00:00Z' },
  { id: 1005, title: 'Darende Sürüşü', route: 'Malatya → Darende', km: 250, participants: [1,3,4], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-10', createdAt: '2026-06-10T08:00:00Z' },
  { id: 1006, title: 'Darende Sürüşü (Ali)', route: 'Malatya → Darende', km: 500, participants: [10], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-11', createdAt: '2026-06-11T08:00:00Z' },
  { id: 1007, title: 'Genel Kurul', route: 'Malatya → Merkez', km: 2000, participants: [1,2,3,4,8,14], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-01', createdAt: '2026-07-01T08:00:00Z' },
  { id: 1008, title: 'Kale Sürüşü', route: 'Malatya → Kale', km: 100, participants: [1,3], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-05', createdAt: '2026-07-05T08:00:00Z' },
  { id: 1009, title: 'Toplantı', route: 'Rutin Toplantı Katılım', km: 1000, participants: [1,2,3,8], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-10', createdAt: '2026-07-10T08:00:00Z' },
  { id: 1010, title: 'Toplantı (Selim)', route: 'Rutin Toplantı Katılım', km: 1200, participants: [4], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-10', createdAt: '2026-07-10T08:00:00Z' },
  { id: 1011, title: 'Toplantı (Ali)', route: 'Rutin Toplantı Katılım', km: 500, participants: [10], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-10', createdAt: '2026-07-10T08:00:00Z' },
  { id: 1012, title: 'Tunceli Sürüşü', route: 'Malatya → Tunceli', km: 300, participants: [1], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-12', createdAt: '2026-07-12T08:00:00Z' },
  { id: 1013, title: 'Sivas Sürüşü', route: 'Malatya → Sivas', km: 700, participants: [1,3,14], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-15', createdAt: '2026-07-15T08:00:00Z' },
  { id: 1014, title: 'Maraş Sürüşü', route: 'Malatya → Maraş', km: 400, participants: [1], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-18', createdAt: '2026-07-18T08:00:00Z' },
  { id: 1015, title: 'Şehir İçi Etkinlik I', route: 'Malatya Merkez Turu', km: 500, participants: [1,3,7,11], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-20', createdAt: '2026-07-20T08:00:00Z' },
  { id: 1016, title: 'Şehir İçi Etkinlik II (Can)', route: 'Malatya Merkez Turu', km: 500, participants: [7], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-21', createdAt: '2026-07-21T08:00:00Z' },
  { id: 1017, title: 'Şehir İçi Etkinlik III', route: 'Malatya Merkez Turu', km: 200, participants: [1,2,3,10,11], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-07-22', createdAt: '2026-07-22T08:00:00Z' },
  { id: 1018, title: 'Portakal Çiçeği Festivali', route: 'Malatya → Adana', km: 1000, participants: [3,4,14], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-04-15', createdAt: '2026-04-15T08:00:00Z' },
  { id: 1019, title: 'Festival', route: 'Malatya → Festival Alanı', km: 1000, participants: [6,8,9,10,11], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-20', createdAt: '2026-06-20T08:00:00Z' },
  { id: 1020, title: 'Bireysel Kısa Sürüş (Cem)', route: 'Bireysel Sürüş', km: 200, participants: [11], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-05-15', createdAt: '2026-05-15T08:00:00Z' },
  { id: 1021, title: 'Bireysel Orta Sürüş (Cem)', route: 'Bireysel Sürüş', km: 300, participants: [11], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-01', createdAt: '2026-06-01T08:00:00Z' },
  { id: 1022, title: 'Bireysel Sürüş (Yusuf)', route: 'Bireysel Sürüş', km: 350, participants: [9], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-05', createdAt: '2026-06-05T08:00:00Z' },
  { id: 1023, title: 'Bireysel Sürüş (Murat)', route: 'Bireysel Sürüş', km: 500, participants: [5], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-06', createdAt: '2026-06-06T08:00:00Z' },
  { id: 1024, title: 'Bireysel Sürüş (Mürsel)', route: 'Bireysel Sürüş', km: 500, participants: [16], status: 'Onaylandı', author: 'YÖNETİM', date: '2026-06-07', createdAt: '2026-06-07T08:00:00Z' },
];

// Sürüşlerden kullanıcılara rideHistory otomatik oluştur
const buildUsersWithHistory = () => {
  const usersMap = {};
  INITIAL_USERS.forEach(u => { usersMap[u.id] = { ...u, rideHistory: [] }; });
  INITIAL_RIDES.forEach(ride => {
    ride.participants.forEach(uid => {
      if (usersMap[uid]) {
        usersMap[uid].rideHistory.push({ id: `h_${ride.id}`, title: ride.title, km: ride.km, date: ride.date });
      }
    });
  });
  return Object.values(usersMap);
};

const STORAGE_KEY = 'trcc_v8';

const loadState = () => {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; }
  catch { return null; }
};

// ── Provider ─────────────────────────────────────────────────────────────────
export const AppProvider = ({ children }) => {
  const saved = loadState();

  const [users, setUsers] = useState(saved?.users || buildUsersWithHistory());
  const [currentUser, setCurrentUser] = useState(saved?.currentUser || null);
  const [meetings, setMeetings] = useState(saved?.meetings || []);
  const [treasury, setTreasury] = useState(saved?.treasury || { balance: 0, transactions: [] });
  const [rides, setRides] = useState(saved?.rides || INITIAL_RIDES);
  const [announcements, setAnnouncements] = useState(saved?.announcements || []);
  const [kmRequests, setKmRequests] = useState(saved?.kmRequests || []);

  // Persist
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ users, currentUser, meetings, treasury, rides, announcements, kmRequests }));
  }, [users, currentUser, meetings, treasury, rides, announcements, kmRequests]);

  // currentUser'ı users değişince güncelle
  useEffect(() => {
    if (currentUser) {
      const fresh = users.find(u => u.id === currentUser.id);
      if (fresh && JSON.stringify(fresh) !== JSON.stringify(currentUser)) setCurrentUser(fresh);
    }
  }, [users]);

  // ── Auth ──
  const login = (nick, password) => {
    const norm = (s) => (s || '').replace(/[\s.]+/g, '').replace(/İ/g, 'I').replace(/i/g, 'I').replace(/ı/g, 'I').toUpperCase();
    const user = users.find(u => norm(u.nick) === norm(nick) && norm(u.password) === norm(password));
    if (!user) return { success: false, message: 'Hatalı Nick veya Şifre.' };
    if (user.status === 'Askıda') return { success: false, message: 'Hesabınız askıya alınmıştır.' };
    setCurrentUser(user);
    return { success: true };
  };
  const logout = () => setCurrentUser(null);
  const changePassword = (userId, newPassword) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, password: newPassword } : u));
  };

  // ── Rol ──
  const hasRole = (allowedRoles) => {
    if (!currentUser) return false;
    const userRoles = (currentUser.role || '').split(',').map(r => r.trim());
    return allowedRoles.some(r => userRoles.includes(r));
  };

  // ── Üye ──
  const addUser = (userData) => {
    const newUser = { ...userData, id: Date.now(), password: userData.nick, totalKm: 0, rideHistory: [], debt: 0 };
    setUsers(prev => [...prev, newUser]);
    return newUser;
  };
  const updateUser = (userId, data) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...data } : u));
  };
  const deleteUser = (userId) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
  };
  const suspendUser = (userId) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'Askıda', suspensionStartDate: new Date().toISOString().split('T')[0] } : u));
  };
  const unsuspendUser = (userId) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'Aktif', suspensionStartDate: null } : u));
  };

  // ── Toplantı ──
  const saveMeetingAttendance = (date, attendanceMap) => {
    const updatedUsers = users.map(user => {
      if (user.status !== 'Aktif') return user;
      const status = attendanceMap[user.id] || 'Yok';
      let km = status === 'Geldi' ? 50 : status === 'Yok' ? -100 : 0;
      if (km === 0) return { ...user };
      const label = status === 'Geldi'
        ? `Toplantı Katılımı (${date})`
        : `Toplantı Devamsızlığı (${date})`;
      return {
        ...user,
        totalKm: user.totalKm + km,
        rideHistory: [...(user.rideHistory || []), { id: `m_${Date.now()}_${user.id}`, title: label, km, date }],
      };
    });
    const records = users
      .filter(u => u.status === 'Aktif')
      .map(u => ({ userId: u.id, nick: u.nick, status: attendanceMap[u.id] || 'Yok' }));
    setUsers(updatedUsers);
    setMeetings(prev => [{ id: Date.now(), date, records }, ...prev]);
  };
  const deleteMeeting = (meetingId) => {
    const meeting = meetings.find(m => m.id === meetingId);
    if (!meeting) return;
    
    // Üyelerin KM'lerini geri al
    setUsers(prev => prev.map(user => {
      const record = meeting.records?.find(r => r.userId === user.id);
      if (!record || record.status === 'Mazeretli') return user; // Mazeretli KM almaz
      
      let kmToRevert = record.status === 'Geldi' ? -50 : 100; // Geldi geri al: -50, Yok geri al: +100
      
      const updatedHistory = (user.rideHistory || []).filter(h => !h.id.toString().startsWith(`m_`) || !h.title.includes(meeting.date));
      
      return {
        ...user,
        totalKm: user.totalKm + kmToRevert,
        rideHistory: updatedHistory,
      };
    }));
    
    setMeetings(prev => prev.filter(m => m.id !== meetingId));
  };

  // ── Sürüş ──
  const addRide = (rideData) => {
    const newRide = { ...rideData, id: Date.now(), status: 'Bekliyor', createdAt: new Date().toISOString() };
    setRides(prev => [newRide, ...prev]);
    return newRide;
  };
  const approveRide = (rideId) => {
    const ride = rides.find(r => r.id === rideId);
    if (!ride || ride.status === 'Onaylandı') return;
    setUsers(prev => prev.map(u => {
      if (!ride.participants.includes(u.id)) return u;
      return {
        ...u,
        totalKm: u.totalKm + ride.km,
        rideHistory: [...(u.rideHistory || []), { id: `r_${rideId}`, title: ride.title, km: ride.km, date: ride.date || new Date().toISOString().split('T')[0] }],
      };
    }));
    setRides(prev => prev.map(r => r.id === rideId ? { ...r, status: 'Onaylandı' } : r));
  };
  const deleteRide = (rideId) => {
    setRides(prev => prev.filter(r => r.id !== rideId));
  };

  // ── Manuel KM Talepleri ──
  const addKmRequest = (userId, km, description, author) => {
    const req = { id: Date.now(), userId, km: Number(km), description, author, status: 'Bekliyor', date: new Date().toISOString() };
    setKmRequests(prev => [req, ...prev]);
  };
  const approveKmRequest = (reqId) => {
    const req = kmRequests.find(r => r.id === reqId);
    if (!req || req.status !== 'Bekliyor') return;
    setUsers(prev => prev.map(u => {
      if (u.id !== req.userId) return u;
      return {
        ...u,
        totalKm: u.totalKm + req.km,
        rideHistory: [...(u.rideHistory || []), { id: `kmreq_${reqId}`, title: req.description, km: req.km, date: new Date().toISOString().split('T')[0] }],
      };
    }));
    setKmRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'Onaylandı' } : r));
  };
  const rejectKmRequest = (reqId) => {
    setKmRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'Reddedildi' } : r));
  };
  const deleteKmRequest = (reqId) => {
    setKmRequests(prev => prev.filter(r => r.id !== reqId));
  };
  const applyKmToUsers = (userIds, km, title, route, author) => {
    const timeNow = Date.now();
    userIds.forEach((uid, index) => {
      const reqId = timeNow + index;
      const desc = route ? `${title} (${route})` : title;
      const req = { id: reqId, userId: uid, km: Number(km), description: desc, author, status: 'Onaylandı', date: new Date().toISOString() };
      setKmRequests(prev => [req, ...prev]);
    });
    setUsers(prev => prev.map(u => {
      if (!userIds.includes(u.id)) return u;
      return {
        ...u,
        totalKm: u.totalKm + Number(km),
        rideHistory: [...(u.rideHistory || []), { id: `kmreq_${timeNow}_${u.id}`, title: title, km: Number(km), date: new Date().toISOString().split('T')[0] }],
      };
    }));
  };
  const deleteUserRideHistory = (userId, historyId) => {
    setUsers(prev => prev.map(user => {
      if (user.id !== userId) return user;
      const historyRecord = (user.rideHistory || []).find(h => h.id === historyId);
      if (!historyRecord) return user;
      
      return {
        ...user,
        totalKm: user.totalKm - historyRecord.km,
        rideHistory: (user.rideHistory || []).filter(h => h.id !== historyId),
      };
    }));
  };

  // ── Kasa ──
  const addTransaction = (type, amount, description) => {
    const tx = { id: Date.now(), date: new Date().toISOString(), type, amount: Number(amount), description };
    setTreasury(prev => ({
      balance: type === 'Gelir' ? prev.balance + Number(amount) : prev.balance - Number(amount),
      transactions: [tx, ...prev.transactions],
    }));
  };
  const deleteTransaction = (txId) => {
    const tx = treasury.transactions.find(t => t.id === txId);
    if (!tx) return;
    setTreasury(prev => ({
      balance: tx.type === 'Gelir' ? prev.balance - tx.amount : prev.balance + tx.amount,
      transactions: prev.transactions.filter(t => t.id !== txId),
    }));
  };
  const assignDebt = (userId, amount, description) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, debt: (u.debt || 0) + Number(amount) } : u));
    // Kasa'ya beklenen gelir olarak not et (opsiyonel)
  };
  const collectDebt = (userId) => {
    const user = users.find(u => u.id === userId);
    if (!user || !user.debt) return;
    addTransaction('Gelir', user.debt, `${user.nick} — Aidat/Borç Tahsilatı`);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, debt: 0 } : u));
  };
  const cancelDebt = (userId) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, debt: 0 } : u));
  };

  // ── Duyurular ──
  const addAnnouncement = (data, author) => {
    setAnnouncements(prev => [{ id: Date.now(), date: data.date, title: data.title, author, desc: data.desc }, ...prev]);
  };
  const deleteAnnouncement = (id) => {
    setAnnouncements(prev => prev.filter(a => a.id !== id));
  };

  const value = {
    users, setUsers, currentUser, setCurrentUser,
    meetings, rides, treasury, announcements, kmRequests,
    setMeetings, setRides, setTreasury, setAnnouncements, setKmRequests,
    // Auth
    login, logout, changePassword,
    // Rol
    hasRole,
    // Üye
    addUser, updateUser, deleteUser, suspendUser, unsuspendUser,
    // Toplantı
    saveMeetingAttendance, deleteMeeting,
    // Sürüş & KM
    addRide, approveRide, deleteRide,
    addKmRequest, approveKmRequest, rejectKmRequest, deleteKmRequest, applyKmToUsers, deleteUserRideHistory,
    // Kasa
    addTransaction, assignDebt, collectDebt, cancelDebt, deleteTransaction,
    // Duyurular
    announcements, addAnnouncement, deleteAnnouncement,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
