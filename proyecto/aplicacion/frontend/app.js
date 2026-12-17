/* ==========================================================================
   MedFiles — Connected Care + Conexiones Multi-origen
   ========================================================================== */

let lang = 'es';
let currentRole = 'paciente';
let fuentesCache = [];
let selectedId = null;

const I18N = {
  es: {
    welcomeEyebrow: 'BIENVENIDO DE NUEVO',
    welcomeTitle: 'Welcome back',
    welcomeSub: 'Accede a tus medicamentos, citas y documentos clínicos de forma segura.',
    bullet1: 'Cifrado y trazabilidad de acceso',
    bullet2: 'Permisos revocables para cuidadores',
    bullet3: 'Datos clínicos con fuente y validación',
    signInHeading: 'Iniciar sesión',
    signInSub: 'Continúa a tu espacio protegido con Access.',
    emailLabel: 'Correo electrónico *',
    passLabel: 'Contraseña *',
    passHint: 'Mínimo 8 caracteres',
    rememberMe: 'Recordarme',
    forgotPass: '¿Olvidaste tu contraseña?',
    signInBtn: 'Iniciar sesión',
    newHere: '¿Nuevo en MedFiles?',
    createAccount: 'Crear cuenta',
    navHome: 'Inicio',
    navDocs: 'Documentos médicos',
    navAppts: 'Citas',
    navTreat: 'Tratamientos',
    navLabs: 'Laboratorios',
    navAdh: 'Adherencia',
    navFollow: 'Seguimiento',
    secIntegration: 'INTEGRACIÓN',
    navConn: 'Conexiones',
    navSettings: 'Configuración',
    accessSite: 'SITIO DE ACCESO',
    signOut: 'Cerrar sesión',
    viewLabel: 'VER',
    notifsTitle: 'Notificaciones',
    greeting: 'Buenos días, Valentina',
    greetingSub: 'Martes, 18 de mayo · Aquí tienes un resumen de tu salud para hoy.',
    quickAccess: 'ACCESO RÁPIDO',
    myHealthInfo: 'Mi información de salud',
  },
  en: {
    welcomeEyebrow: 'WELCOME BACK',
    welcomeTitle: 'Welcome back',
    welcomeSub: 'Access your medications, appointments, and clinical documents securely.',
    bullet1: 'Encrypted and traceable access',
    bullet2: 'Revocable permissions for caregivers',
    bullet3: 'Clinical data with verified source',
    signInHeading: 'Sign in',
    signInSub: 'Continue to your protected space with Access.',
    emailLabel: 'Email address *',
    passLabel: 'Password *',
    passHint: 'Minimum 8 characters',
    rememberMe: 'Remember me',
    forgotPass: 'Forgot password?',
    signInBtn: 'Sign in',
    newHere: 'New to MedFiles?',
    createAccount: 'Create Account',
    navHome: 'Home',
    navDocs: 'Medical documents',
    navAppts: 'Appointments',
    navTreat: 'Treatments',
    navLabs: 'Labs',
    navAdh: 'Adherence',
    navFollow: 'Follow up',
    secIntegration: 'INTEGRATION',
    navConn: 'Connections',
    navSettings: 'Settings',
    accessSite: 'ACCESS SITE',
    signOut: 'Sign out',
    viewLabel: 'VIEW',
    notifsTitle: 'Notifications',
    greeting: 'Good morning, Valentina',
    greetingSub: 'Tuesday, May 18 · Here is a summary of your health for today.',
    quickAccess: 'QUICK ACCESS',
    myHealthInfo: 'My health information',
  },
};

const DOCS_DATA = [
  { title: 'Resultados Laboratorio', sub: '16 May 2026 · IPS Central', badge: 'IPS Importado', tone: 'pill-ok' },
  { title: 'Fórmula médica', sub: '18 May 2026 · IPS Norte', badge: 'IPS Importado', tone: 'pill-ok' },
  { title: 'Resumen de atención', sub: '04 May 2026 · Clínica Central', badge: 'EPS Importado', tone: 'pill-ok' },
  { title: 'Imagen diagnóstica', sub: '28 Abr 2026 · Centro Imagen DX', badge: 'IPS Importado', tone: 'pill-ok' },
];

const CITAS_DATA = [
  { date: '18 MAY', title: 'Medicina general', sub: '10:00 AM · Dra. Laura Cárdenas · IPS Norte', status: 'Scheduled', tone: 'pill-info' },
  { date: '22 MAY', title: 'Cardiología', sub: '08:30 AM · Dr. Andrés Mejía · Clínica del Norte', status: 'Attended', tone: 'pill-ok' },
  { date: '29 MAY', title: 'Nutrición', sub: '02:00 PM · Dra. Sofía Pineda · IPS Central', status: 'Scheduled', tone: 'pill-info' },
  { date: '02 JUN', title: 'Laboratorio clínico', sub: '07:00 AM · Sede Principal · En ayunas', status: 'Missed', tone: 'pill-err' },
  { date: '06 JUN', title: 'Dermatología', sub: '04:00 PM · Centro Médico 80', status: 'Cancelled', tone: 'pill-err' },
];

const RX_DATA = [
  {
    code: 'PRESCRIPTION RX-2026-0021',
    doc: 'Dra. Laura Cárdenas',
    sub: 'Medicina general · 18 May 2026 · IPS Norte',
    status: 'Active',
    tone: 'pill-ok',
    meds: [
      { name: 'Atorvastatina 20 mg', freq: 'Every 24 hours', dur: '30 days', disp: 'Completed' },
      { name: 'Metformina 850 mg', freq: 'Every 12 hours', dur: '90 days', disp: 'Completed' },
    ],
  },
  {
    code: 'PRESCRIPTION RX-2026-0031',
    doc: 'Dr. Felipe Arévalo',
    sub: 'Endocrinología · 02 May 2026 · IPS Central',
    status: 'Reported',
    tone: 'pill-info',
    meds: [
      { name: 'Vitamina D3 1000 UI', freq: 'Every 24 hours', dur: '60 days', disp: 'Completed' },
    ],
  },
];

const LABS_DATA = [
  { title: 'Hemograma completo', sub: '16 May 2026 · Valores en rango', badge: 'IPS Importado' },
  { title: 'Glucosa en ayunas', sub: '16 May 2026 · 92 mg/dL · En rango', badge: 'IPS Importado' },
  { title: 'Perfil lipídico', sub: '02 May 2026 · Colesterol total 178 mg/dL', badge: 'IPS Importado' },
];

const ADH_HISTORY = [
  { when: 'Hoy · 8:00 AM', med: 'Metformina 850 mg', status: 'Tomada', tone: 'pill-ok' },
  { when: 'Ayer · 8:00 PM', med: 'Metformina 850 mg', status: 'Tomada', tone: 'pill-ok' },
  { when: 'Ayer · 8:00 AM', med: 'Metformina 850 mg', status: 'Tomada', tone: 'pill-ok' },
];

const ROLE_CONFIG = {
  paciente: { name: 'Valentina Rojas', role: 'Paciente', avatar: 'VR' },
  medico: {
    name: 'Dra. Laura Cárdenas',
    role: 'Médico',
    avatar: 'LC',
    eyebrow: 'Panel clínico · Médico',
    title: 'Pacientes asignados',
    sub: 'Revisa historias compartidas, valida registros y consulta adherencia.',
    k1Lbl: 'PACIENTES ACTIVOS', k1Val: '18', k1Bar: '72%',
    k2Lbl: 'CITAS DE HOY', k2Val: '4', k2Bar: '36%',
  },
  qf: {
    name: 'Carlos Muñoz',
    role: 'QF',
    avatar: 'CM',
    eyebrow: 'Panel clínico · Químico Farmacéutico',
    title: 'Conciliaciones pendientes',
    sub: 'Revisa interacciones, alertas de seguridad y seguimiento farmacoterapéutico.',
    k1Lbl: 'POR CONCILIAR', k1Val: '7', k1Bar: '58%',
    k2Lbl: 'SEGUIMIENTOS', k2Val: '3', k2Bar: '28%',
  },
  farmacia: {
    name: 'Punto Norte',
    role: 'Farmacia',
    avatar: 'PN',
    eyebrow: 'Operación · Farmacia',
    title: 'Órdenes por preparar',
    sub: 'Confirma dispensación con trazabilidad y origen de la prescripción.',
    k1Lbl: 'ÓRDENES NUEVAS', k1Val: '12', k1Bar: '64%',
    k2Lbl: 'LISTAS PARA ENTREGA', k2Val: '5', k2Bar: '42%',
  },
  admin: {
    name: 'Admin TI',
    role: 'Administración',
    avatar: 'AT',
    eyebrow: 'Gobierno · Administración',
    title: 'Operación y auditoría',
    sub: 'Gestiona usuarios, roles, permisos, conexiones e integridad institucional.',
    k1Lbl: 'USUARIOS ACTIVOS', k1Val: '246', k1Bar: '82%',
    k2Lbl: 'ÓRDENES A REVISAR', k2Val: '9', k2Bar: '34%',
  },
};

const TIPO_CONEXION_META = {
  mssql: {
    label: 'SQL Server',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>',
  },
  sqlite: {
    label: 'SQLite',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>',
  },
  fhir: {
    label: 'HL7 FHIR',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c2 3 6 5 6 10a6 6 0 1 1-12 0c0-2.5 1.2-4.5 2.5-6 0 2 1.5 3 2.5 3 .5-2.5 1-5 1-7z"/></svg>',
  },
  api: {
    label: 'API REST',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  },
  csv: {
    label: 'Archivo CSV',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>',
  },
};

/* ==========================================================================
   AUTH, SPLASH, THEME & I18N
   ========================================================================== */
function setAuthMode(mode) {
  const isStaff = mode === 'staff';
  const isLogin = mode === 'login';
  const isReg = mode === 'register';
  const formStaff = document.getElementById('form-staff');
  if (formStaff) formStaff.classList.toggle('hidden', !isStaff);
  document.getElementById('form-login').classList.toggle('hidden', !isLogin);
  document.getElementById('form-register').classList.toggle('hidden', !isReg);
  document.getElementById('auth-back-btn').classList.toggle('hidden', !isReg);
  document.getElementById('auth-top-spacer').classList.toggle('hidden', isReg);
  const sub = document.getElementById('auth-subtitle');
  if (sub) {
    sub.textContent = isStaff ? 'Acceso institucional' : (isReg ? 'Registro de paciente' : 'Acceso de paciente');
  }
  ['auth-msg-staff', 'auth-msg-login', 'auth-msg-reg'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function showAuthMsg(text, target = 'login') {
  const map = { staff: 'auth-msg-staff', reg: 'auth-msg-reg', login: 'auth-msg-login' };
  const el = document.getElementById(map[target] || 'auth-msg-login');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
}

function enterApp(role = 'paciente') {
  const splash = document.getElementById('splash-overlay');
  const authCard = document.querySelector('.auth-card');
  const logoImg = document.querySelector('.auth-logo-wrap img');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const finishTransition = () => {
    document.getElementById('login-page').classList.add('hidden');
    if (authCard) authCard.classList.remove('leaving');
    if (logoImg) logoImg.style.visibility = '';
    document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('ai-fab').classList.remove('hidden');
    const bnavEnter = document.getElementById('patient-bottom-nav');
    if (bnavEnter) bnavEnter.classList.toggle('hidden', role !== 'paciente');
    sessionStorage.setItem('medfiles_auth', '1');
    const sel = document.getElementById('role-select');
    if (sel) sel.value = role;
    changeRole(role);
    cargarFuentes(true);
    setTimeout(() => splash.classList.remove('show'), 400);
  };

  if (reduced || !logoImg) {
    splash.classList.add('show');
    setTimeout(finishTransition, 1100);
    return;
  }

  const splashHeart = splash.querySelector('.splash-heart');
  const rect = logoImg.getBoundingClientRect();
  const destRect = splashHeart ? splashHeart.getBoundingClientRect() : null;

  const clone = document.createElement('div');
  clone.className = 'fly-logo-clone';
  clone.style.top = `${rect.top}px`;
  clone.style.left = `${rect.left}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  clone.innerHTML = `<img src="${logoImg.getAttribute('src')}" alt="MedFiles" />`;
  document.body.appendChild(clone);

  logoImg.style.visibility = 'hidden';
  if (splashHeart) splashHeart.style.visibility = 'hidden';
  if (authCard) authCard.classList.add('leaving');

  const targetSize = destRect ? destRect.width : 205;
  const targetTop = destRect ? destRect.top : Math.round((window.innerHeight - targetSize) / 2 - 36);
  const targetLeft = destRect ? destRect.left : Math.round((window.innerWidth - targetSize) / 2);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      clone.style.top = `${targetTop}px`;
      clone.style.left = `${targetLeft}px`;
      clone.style.width = `${targetSize}px`;
      clone.style.height = `${targetSize}px`;
    });
  });

  setTimeout(() => {
    if (splashHeart) splashHeart.style.visibility = 'visible';
    clone.remove();
    splash.classList.add('show');
    setTimeout(finishTransition, 1550);
  }, 960);
}

function handleStaffLogin(ev) {
  ev.preventDefault();
  const user = (document.getElementById('staff-user').value || '').trim();
  const pass = (document.getElementById('staff-pass').value || '').trim();
  const role = document.getElementById('staff-role').value || 'admin';
  if (!user || !pass) {
    showAuthMsg('Ingresa tu usuario y contraseña.', 'staff');
    return;
  }
  enterApp(role);
}

function handleLogin(ev) {
  ev.preventDefault();
  const cedula = (document.getElementById('login-cedula').value || '').trim();
  const pin = (document.getElementById('login-pin').value || '').trim();
  if (!/^\d{5,}$/.test(cedula)) {
    showAuthMsg('Ingresa un número de cédula válido (solo dígitos).', 'login');
    return;
  }
  if (!/^\d{4,6}$/.test(pin)) {
    showAuthMsg('El PIN debe tener entre 4 y 6 dígitos.', 'login');
    return;
  }
  sessionStorage.setItem('medfiles_cedula', cedula);
  enterApp('paciente');
}

function handleRegister(ev) {
  ev.preventDefault();
  const nombre = (document.getElementById('reg-nombre').value || '').trim();
  const cedula = (document.getElementById('reg-cedula').value || '').trim();
  const pin = (document.getElementById('reg-pin').value || '').trim();
  const pin2 = (document.getElementById('reg-pin2').value || '').trim();
  if (!nombre) {
    showAuthMsg('Ingresa tu nombre completo.', 'reg');
    return;
  }
  if (!/^\d{5,}$/.test(cedula)) {
    showAuthMsg('Ingresa un número de cédula válido (solo dígitos).', 'reg');
    return;
  }
  if (!/^\d{4,6}$/.test(pin)) {
    showAuthMsg('El PIN debe tener entre 4 y 6 dígitos.', 'reg');
    return;
  }
  if (pin !== pin2) {
    showAuthMsg('Los PIN no coinciden.', 'reg');
    return;
  }
  ROLE_CONFIG.paciente.name = nombre;
  sessionStorage.setItem('medfiles_cedula', cedula);
  const firstName = nombre.split(' ')[0];
  I18N.es.greeting = `Buenos días, ${firstName}`;
  I18N.en.greeting = `Good morning, ${firstName}`;
  const greetEl = document.querySelector('[data-i18n="greeting"]');
  if (greetEl) greetEl.textContent = I18N[lang].greeting;
  enterApp();
}

function handleLogout() {
  sessionStorage.removeItem('medfiles_auth');
  document.getElementById('ai-panel').classList.remove('open');
  document.getElementById('ai-fab').classList.add('hidden');
  const bnavOut = document.getElementById('patient-bottom-nav');
  if (bnavOut) bnavOut.classList.add('hidden');
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-page').classList.remove('hidden');
  setAuthMode(window.innerWidth <= 768 ? 'login' : 'staff');
}

function toggleDark() {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('medfiles_dark', isDark ? '1' : '0');
  const cb = document.getElementById('cfg-dark-toggle');
  if (cb) cb.checked = isDark;
}

function setLang(newLang) {
  lang = newLang === 'en' ? 'en' : 'es';
  document.querySelectorAll('[data-lang-btn]').forEach(b => (b.textContent = lang.toUpperCase()));
  const esBtn = document.getElementById('cfg-lang-es');
  const enBtn = document.getElementById('cfg-lang-en');
  if (esBtn) esBtn.classList.toggle('active', lang === 'es');
  if (enBtn) enBtn.classList.toggle('active', lang === 'en');
  const dict = I18N[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
}

function toggleLang() {
  setLang(lang === 'es' ? 'en' : 'es');
}

/* ==========================================================================
   NAVIGATION & ROLES
   ========================================================================== */
function toggleSidebar(ev) {
  if (ev) ev.stopPropagation();
  document.getElementById('app-sidebar').classList.toggle('open');
  document.getElementById('sidebar-backdrop').classList.toggle('open');
}

function closeSidebar() {
  document.getElementById('app-sidebar').classList.remove('open');
  document.getElementById('sidebar-backdrop').classList.remove('open');
}

const SIDEBAR_MENUS = {
  paciente: [
    { view: 'inicio', label: 'Inicio', svg: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/>' },
    { view: 'horario', label: 'Horario', svg: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>' },
    { view: 'documentos', label: 'Documentos médicos', svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>' },
    { view: 'citas', label: 'Citas', svg: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { view: 'tratamientos', label: 'Tratamientos', svg: '<path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/>' },
    { view: 'laboratorios', label: 'Laboratorios', svg: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>' },
    { view: 'adherencia', label: 'Adherencia', svg: '<circle cx="12" cy="12" r="9"/><polyline points="9 12 11 14 15 10"/>' },
    { view: 'seguimiento', label: 'Seguimiento', svg: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>' },
  ],
  qf: [
    { view: 'qf-excepciones', label: 'Bandeja de excepciones', badge: () => QF_EXCEPCIONES.filter(e => !e.resuelta).length, svg: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>' },
    { view: 'qf-conciliacion', label: 'Conciliación de entregas', svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    { view: 'qf-fv', label: 'Farmacovigilancia y lotes', svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    { view: 'qf-pacientes', label: 'Perfil de pacientes', svg: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>' },
  ],
  admin: [
    { view: 'rol-dashboard', label: 'Operación y auditoría', svg: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
    { view: 'conexiones', label: 'Conexiones', svg: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M8.5 7.5l7 7M15.5 7.5l-7 7"/>' },
  ],
  medico: [
    { view: 'rol-dashboard', label: 'Pacientes asignados', svg: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
    { view: 'citas', label: 'Citas', svg: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { view: 'tratamientos', label: 'Tratamientos', svg: '<path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/>' },
  ],
  farmacia: [
    { view: 'rol-dashboard', label: 'Órdenes por preparar', svg: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
    { view: 'qf-conciliacion', label: 'Conciliación de entregas', svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
  ],
};

const QF_TEMPLATES = ['Separar tomas 2 h', 'Validar sustitución CUM', 'Marcar revisado', 'Remitir a médico'];

const QF_EXCEPCIONES = [
  {
    id: 1,
    riesgo: 'Riesgo alto',
    riesgoTone: 'pill-err',
    tipo: 'Pendiente crítico sin entregar',
    paciente: 'Valentina Rojas',
    titulo: 'Losartán 50 mg · fórmula próxima a vencer',
    meta: 'CUM 1518011000733 · Sin entrega en BOD-AMB-01 (disponible en Almacén Central). Vence en 48 h.',
    resuelta: false,
    accion: null,
    hora: null,
  },
  {
    id: 2,
    riesgo: 'Riesgo alto',
    riesgoTone: 'pill-err',
    tipo: 'Descuadre de conciliación',
    paciente: 'Andrés Gómez',
    titulo: 'Metformina 850 mg · diferencia de 12 unidades',
    meta: 'CUM 19942310-1 · Despachado: 60 · Aplicado: 42 · Devuelto: 6.',
    resuelta: false,
    accion: null,
    hora: null,
  },
  {
    id: 3,
    riesgo: 'Riesgo medio',
    riesgoTone: 'pill-warn',
    tipo: 'Reporte de síntoma adverso',
    paciente: 'Camila Torres',
    titulo: 'Atorvastatina 20 mg · mialgia moderada',
    meta: 'CUM 20031122-4 · Lote ATO-409 · Reportado día 5 de tratamiento.',
    resuelta: false,
    accion: null,
    hora: null,
  },
  {
    id: 4,
    riesgo: 'Riesgo medio',
    riesgoTone: 'pill-warn',
    tipo: 'Horario simultáneo',
    paciente: 'Valentina Rojas',
    titulo: 'Metformina 850 mg + Losartán 50 mg (8:00 AM)',
    meta: 'Paciente reporta mareo leve tras toma conjunta en ayunas.',
    resuelta: false,
    accion: null,
    hora: null,
  },
];

const QF_CONCILIACION = [
  { paciente: 'Valentina Rojas', med: 'Losartán 50 mg', cum: '1518011000733', sol: 30, desp: 0, apl: 0, dev: 0, estado: 'Sin entregar', tone: 'pill-err' },
  { paciente: 'Valentina Rojas', med: 'Metformina 850 mg', cum: '19942310-1', sol: 60, desp: 60, apl: 36, dev: 0, estado: 'En curso', tone: 'pill-ok' },
  { paciente: 'Andrés Gómez', med: 'Metformina 850 mg', cum: '19942310-1', sol: 60, desp: 60, apl: 42, dev: 6, estado: 'Descuadre (-12)', tone: 'pill-err' },
  { paciente: 'Camila Torres', med: 'Atorvastatina 20 mg', cum: '20031122-4', sol: 30, desp: 30, apl: 5, dev: 0, estado: 'Alerta FV', tone: 'pill-warn' },
  { paciente: 'Lucía Martínez', med: 'Vitamina D3 1000 UI', cum: '20098871-3', sol: 60, desp: 60, apl: 60, dev: 0, estado: 'Conciliado', tone: 'pill-ok' },
];

const QF_FV_REPORTES = [
  {
    titulo: 'Mialgia moderada — Atorvastatina 20 mg',
    meta: 'Camila Torres · CUM 20031122-4 · Lote ATO-409 · Vence 2027-04-30',
    badge: 'Seguimiento activo',
    tone: 'pill-warn',
  },
  {
    titulo: 'Mareo leve matutino — Losartán 50 mg',
    meta: 'Valentina Rojas · CUM 1518011000733 · Lote LOS-908 · Vence 2027-08-15',
    badge: 'En evaluación',
    tone: 'pill-info',
  },
];

const QF_PACIENTES = [
  { nombre: 'Valentina Rojas', sub: '3 prescripciones activas · Adherencia 92% · Próxima cita 18 May', badge: '1 pendiente crítico', tone: 'pill-warn' },
  { nombre: 'Andrés Gómez', sub: '2 prescripciones activas · Adherencia 78% · Conciliación abierta', badge: 'Descuadre -12', tone: 'pill-err' },
  { nombre: 'Camila Torres', sub: '1 prescripción activa · Reporte FV Lote ATO-409', badge: 'Farmacovigilancia', tone: 'pill-warn' },
  { nombre: 'Lucía Martínez', sub: '1 prescripción activa · Adherencia 100% · Sin alertas', badge: 'En rango', tone: 'pill-ok' },
];

function renderSidebar() {
  const nav = document.getElementById('sidebar-nav-main');
  if (!nav) return;
  const items = SIDEBAR_MENUS[currentRole] || SIDEBAR_MENUS.paciente;
  nav.innerHTML = items.map(item => {
    const count = item.badge ? item.badge() : 0;
    const badgeHtml = count > 0 ? `<span class="nav-badge">${count}</span>` : '';
    const onClick = item.subtab
      ? `navigate('${item.target || item.view}', '${item.subtab}')`
      : `navigate('${item.view}')`;
    return `
      <button type="button" class="nav-link" data-nav-id="${item.view}" onclick="${onClick}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${item.svg}</svg>
        <span>${item.label}</span>
        ${badgeHtml}
      </button>`;
  }).join('');
}

function renderQF() {
  const pend = QF_EXCEPCIONES.filter(e => !e.resuelta).length;
  const res = QF_EXCEPCIONES.length - pend;
  const pendEl = document.getElementById('qf-pend-count');
  const resEl = document.getElementById('qf-res-count');
  if (pendEl) pendEl.textContent = `${pend} pendiente${pend === 1 ? '' : 's'}`;
  if (resEl) resEl.textContent = `${res} resuelta${res === 1 ? '' : 's'}`;

  const excList = document.getElementById('qf-excepciones-list');
  if (excList) {
    excList.innerHTML = QF_EXCEPCIONES.map(e => `
      <div class="qf-card ${e.resuelta ? 'resolved' : ''}">
        <div class="qf-card-head">
          <div>
            <span class="pill ${e.resuelta ? 'pill-ok' : e.riesgoTone}">${e.resuelta ? 'Resuelta' : e.riesgo}</span>
            <span class="pill pill-neutral" style="margin-left:0.35rem;">${e.tipo}</span>
            <h2 class="qf-card-title">${e.titulo}</h2>
          </div>
          <span class="muted-cell">${e.paciente}</span>
        </div>
        <p class="qf-card-meta">${e.meta}</p>
        ${e.resuelta
          ? `<div class="qf-resolved-note">Acción registrada: "${e.accion}" · ${e.hora}</div>`
          : `<div class="qf-actions">${QF_TEMPLATES.map(t => `<button type="button" class="btn btn-sm" onclick="resolverExcepcion(${e.id}, '${t}')">${t}</button>`).join('')}</div>`
        }
      </div>
    `).join('');
  }

  const concBody = document.getElementById('qf-conciliacion-tbody');
  if (concBody) {
    concBody.innerHTML = QF_CONCILIACION.map(c => `
      <tr>
        <td><strong>${c.paciente}</strong></td>
        <td>${c.med}<div class="endpoint-sub">CUM ${c.cum}</div></td>
        <td>${c.sol}</td>
        <td>${c.desp}</td>
        <td>${c.apl}</td>
        <td>${c.dev}</td>
        <td><span class="pill ${c.tone}">${c.estado}</span></td>
      </tr>
    `).join('');
  }

  const fvList = document.getElementById('qf-fv-list');
  if (fvList) {
    fvList.innerHTML = QF_FV_REPORTES.map(r => `
      <div class="qf-card">
        <div class="qf-card-head">
          <h2 class="qf-card-title">${r.titulo}</h2>
          <span class="pill ${r.tone}">${r.badge}</span>
        </div>
        <p class="qf-card-meta" style="margin-bottom:0;">${r.meta}</p>
      </div>
    `).join('');
  }

  const pacList = document.getElementById('qf-pacientes-list');
  if (pacList) {
    pacList.innerHTML = QF_PACIENTES.map(p => `
      <div class="fu-card">
        <div class="fu-top"><strong>${p.nombre}</strong><span class="pill ${p.tone}">${p.badge}</span></div>
        <div class="fu-sub">${p.sub}</div>
      </div>
    `).join('');
  }
}

function resolverExcepcion(id, plantilla) {
  const item = QF_EXCEPCIONES.find(e => e.id === id);
  if (!item) return;
  item.resuelta = true;
  item.accion = plantilla;
  item.hora = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  renderQF();
  renderSidebar();
  setActiveSidebar('qf-excepciones');
}

function setActiveSidebar(navId) {
  document.querySelectorAll('#sidebar-nav-main .nav-link, .sidebar > .nav-link').forEach(b => {
    b.classList.toggle('active', b.dataset.navId === navId);
  });
}

function navigate(view, subtab) {
  if (view === 'conexiones' && currentRole !== 'admin') {
    view = currentRole === 'paciente' ? 'inicio' : (currentRole === 'qf' ? 'qf-excepciones' : 'rol-dashboard');
  }
  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`view-${view}`);
  if (target) target.classList.add('active');

  if (view === 'conexiones') {
    switchConnSubtab(subtab || 'fuentes');
    setActiveSidebar('conexiones');
    cargarFuentes(true);
  } else {
    setActiveSidebar(view);
  }

  const bnav = document.getElementById('patient-bottom-nav');
  if (bnav) {
    bnav.classList.toggle('hidden', currentRole !== 'paciente');
    bnav.querySelectorAll('.pt-bnav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.bnav === view);
    });
  }

  if (view.startsWith('qf-')) renderQF();
  if (view === 'horario') renderHorario();
  closeSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function changeRole(role) {
  currentRole = role;
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.paciente;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('cfg-user-name', cfg.name);
  setTxt('cfg-user-role', cfg.role);
  setTxt('cfg-avatar', cfg.avatar);

  renderSidebar();

  if (role === 'paciente') {
    navigate('inicio');
    return;
  }
  if (role === 'qf') {
    navigate('qf-excepciones');
    return;
  }

  const rolEyebrow = document.getElementById('rol-eyebrow');
  if (rolEyebrow) rolEyebrow.textContent = cfg.eyebrow;
  document.getElementById('rol-title').textContent = cfg.title;
  document.getElementById('rol-sub').textContent = cfg.sub;
  document.getElementById('rol-kpi1-lbl').textContent = cfg.k1Lbl;
  document.getElementById('rol-kpi1-val').textContent = cfg.k1Val;
  document.getElementById('rol-kpi1-bar').style.width = cfg.k1Bar;
  document.getElementById('rol-kpi2-lbl').textContent = cfg.k2Lbl;
  document.getElementById('rol-kpi2-val').textContent = cfg.k2Val;
  document.getElementById('rol-kpi2-bar').style.width = cfg.k2Bar;
  const adminBtn = document.getElementById('rol-admin-conn-btn');
  if (adminBtn) adminBtn.classList.toggle('hidden', role !== 'admin');
  navigate('rol-dashboard');
}

/* ==========================================================================
   POPOVERS (Notificaciones, Menús ⋮, Asistente IA)
   ========================================================================== */
function closePopovers() {
  document.getElementById('notif-popover').classList.remove('open');
  cerrarMenus();
}

function toggleNotifs(ev) {
  ev.stopPropagation();
  const pop = document.getElementById('notif-popover');
  const wasOpen = pop.classList.contains('open');
  closePopovers();
  if (!wasOpen) pop.classList.add('open');
}

function toggleAI() {
  document.getElementById('ai-panel').classList.toggle('open');
}

function askAI(text) {
  const body = document.getElementById('ai-body');
  const u = document.createElement('div');
  u.className = 'ai-bubble user';
  u.textContent = text;
  body.appendChild(u);

  let reply = 'Puedo ayudarte a resumir tus citas, medicamentos, documentos o el estado de las conexiones.';
  const q = text.toLowerCase();
  if (q.includes('resumen')) {
    reply = 'Hoy tienes 3 medicamentos activos (Losartán, Metformina, Vitamina D3), 1 cita de Medicina general a las 10:00 AM y 2 registros recientes.';
  } else if (q.includes('medicamento')) {
    reply = 'Tu próxima toma registrada es Metformina 850 mg a las 8:00 PM. Puedes marcarla en la vista Adherencia.';
  } else if (q.includes('cita')) {
    reply = 'Próxima cita: Medicina general con la Dra. Laura Cárdenas el 18 de mayo a las 10:00 AM (IPS Norte).';
  } else if (q.includes('conexi')) {
    const ok = fuentesCache.filter(f => f.ultimo_estado && f.ultimo_estado.startsWith('OK')).length;
    reply = `Hay ${fuentesCache.length} conexión(es) configuradas (${ok} con última prueba OK). Puedes probarlas en la vista Conexiones.`;
  }

  const bot = document.createElement('div');
  bot.className = 'ai-bubble';
  bot.textContent = reply;
  body.appendChild(bot);
  body.scrollTop = body.scrollHeight;
}

function submitAI(ev) {
  ev.preventDefault();
  const inp = document.getElementById('ai-input');
  const val = inp.value.trim();
  if (!val) return;
  inp.value = '';
  askAI(val);
}

/* ==========================================================================
   RENDER DE VISTAS CLÍNICAS
   ========================================================================== */
const WEEK_DAYS = [
  { key: 'lun', name: 'Lun', num: 17, hasMeds: true },
  { key: 'mar', name: 'Mar', num: 18, hasMeds: true },
  { key: 'mie', name: 'Mié', num: 19, hasMeds: true },
  { key: 'jue', name: 'Jue', num: 20, hasMeds: true },
  { key: 'vie', name: 'Vie', num: 21, hasMeds: true },
  { key: 'sab', name: 'Sáb', num: 22, hasMeds: true },
  { key: 'dom', name: 'Dom', num: 23, hasMeds: false },
];

let selectedDayKey = 'mar';
let selectedCalRange = 'hoy';
let activeMedId = null;

const MED_FORM_SVG = {
  tablet: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="8"/><line x1="7" y1="17" x2="17" y2="7"/></svg>',
  capsule: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/></svg>',
  drops: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
};

const HOME_MEDS = [
  {
    id: 'losartan',
    nombre: 'Losartán',
    conc: '50 mg',
    forma: 'tablet',
    formaLabel: 'Tableta oral',
    frecuencia: '1 tableta cada 24 horas',
    hora: '08:00',
    chips: ['8:00 AM', 'Con desayuno'],
    estado: 'Prescrito',
    estadoNota: 'Prescrito · pendiente de entrega',
    estadoTone: 'pill-info',
    botiquinQty: '30 pendientes',
    botiquinNote: 'Con desayuno',
    tomadasMes: 4,
    totalMes: 31,
    tomadaHoy: false,
    cum: '1518011000733',
    trazabilidad: [
      { label: 'Prescrito', sub: '18 May · Dra. Cárdenas', done: true },
      { label: 'Despachado', sub: 'Pendiente entrega', done: false },
      { label: 'Aplicado', sub: 'Sin confirmar hoy', done: false },
    ],
  },
  {
    id: 'metformina',
    nombre: 'Metformina',
    conc: '850 mg',
    forma: 'capsule',
    formaLabel: 'Tableta recubierta',
    frecuencia: '1 tableta cada 12 horas',
    hora: '10:30',
    chips: ['8:00 AM · 8:00 PM'],
    estado: 'Listo para reclamar',
    estadoNota: 'Listo para reclamar · Turno 10:30 AM',
    estadoTone: 'pill-ok',
    botiquinQty: '60 listas',
    botiquinNote: 'Turno 10:30 AM',
    tomadasMes: 12,
    totalMes: 31,
    tomadaHoy: false,
    cum: '19942310-1',
    trazabilidad: [
      { label: 'Prescrito', sub: '02 May · IPS Norte', done: true },
      { label: 'Despachado', sub: 'Listo para reclamar', done: true },
      { label: 'Aplicado', sub: 'Pendiente toma 8 PM', done: false },
    ],
  },
  {
    id: 'vitd',
    nombre: 'Vitamina D3',
    conc: '1000 UI',
    forma: 'drops',
    formaLabel: 'Cápsula blanda',
    frecuencia: '1 cápsula cada 24 horas',
    hora: '12:30',
    chips: ['12:30 PM', 'Con almuerzo'],
    estado: 'Entregado',
    estadoNota: 'Entregado',
    estadoTone: 'pill-ok',
    botiquinQty: '18 entregadas',
    botiquinNote: 'Con almuerzo',
    tomadasMes: 18,
    totalMes: 31,
    tomadaHoy: true,
    cum: '20098871-3',
    trazabilidad: [
      { label: 'Prescrito', sub: '02 May · Dr. Arévalo', done: true },
      { label: 'Despachado', sub: 'Entregado · Sede Norte', done: true },
      { label: 'Aplicado', sub: 'Confirmado hoy', done: true },
    ],
  },
];

function renderWeekStrip() {
  const strip = document.getElementById('week-strip');
  if (!strip) return;
  strip.innerHTML = WEEK_DAYS.map(d => `
    <button type="button" class="day-pill ${d.key === selectedDayKey ? 'active' : ''}" onclick="selectDay('${d.key}')">
      <span class="day-name">${d.name}</span>
      <span class="day-num">${d.num}</span>
      ${d.hasMeds ? '<span class="day-dot"></span>' : '<span style="height:5px;"></span>'}
    </button>
  `).join('');
}

function selectDay(key) {
  selectedDayKey = key;
  renderWeekStrip();
  renderHomeMeds();
}

function setCalRange(range) {
  selectedCalRange = range;
  ['hoy', 'semana', 'mes'].forEach(r => {
    const btn = document.getElementById(`cal-tab-${r}`);
    if (btn) btn.classList.toggle('active', r === range);
  });
  const heading = document.getElementById('home-meds-heading');
  if (heading) {
    heading.textContent = range === 'hoy'
      ? 'Medicamentos de hoy'
      : (range === 'semana' ? 'Medicamentos de la semana' : 'Medicamentos del mes');
  }
  renderHomeMeds();
}

function renderHomeMeds() {
  const list = document.getElementById('home-meds-list');
  if (!list) return;
  const siguientes = HOME_MEDS.filter(m => !m.tomadaHoy);
  if (!siguientes.length) {
    list.innerHTML = `
      <div class="pt-med-card done" style="justify-content:space-between;">
        <div>
          <div class="pt-med-name">Todas las tomas de hoy confirmadas</div>
          <div class="pt-med-pauta">Puedes revisar tu historial en Horario o Adherencia.</div>
        </div>
        <button type="button" class="btn btn-sm" onclick="navigate('horario')">Ver horario</button>
      </div>`;
    return;
  }
  list.innerHTML = siguientes.map(m => `
    <div class="pt-med-card">
      <button type="button" class="pt-med-main" onclick="openMedDetail('${m.id}')">
        <span class="pt-med-icon">${MED_FORM_SVG[m.forma] || MED_FORM_SVG.tablet}</span>
        <span class="pt-med-info">
          <span class="pt-med-name">${m.nombre} <span>${m.conc}</span></span>
          <span class="pt-med-pauta">${m.chips.join(' · ')}</span>
        </span>
      </button>
      <button type="button" class="pt-confirm-btn" onclick="toggleMedTaken('${m.id}')">Confirmar toma</button>
    </div>
  `).join('');
}

function toggleMedTaken(id) {
  const m = HOME_MEDS.find(x => x.id === id);
  if (!m) return;
  m.tomadaHoy = !m.tomadaHoy;
  m.tomadasMes = m.tomadaHoy
    ? Math.min(m.totalMes, m.tomadasMes + 1)
    : Math.max(0, m.tomadasMes - 1);
  m.trazabilidad[2] = { label: 'Aplicado', sub: m.tomadaHoy ? 'Confirmado hoy' : 'Sin confirmar hoy', done: m.tomadaHoy };
  renderHomeMeds();
  renderHorario();
}

function renderHorario() {
  const strip = document.getElementById('week-strip-horario');
  if (strip) {
    strip.innerHTML = WEEK_DAYS.map(d => `
      <button type="button" class="pt-cal-day ${d.key === selectedDayKey ? 'active' : ''}" onclick="selectedDayKey='${d.key}'; renderHorario();">
        <span class="num">${d.num}</span>
        <span class="lbl">${d.name}</span>
      </button>
    `).join('');
  }

  const tl = document.getElementById('timeline-container');
  if (!tl) return;
  const checkSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  const medCardHtml = (m) => `
    <div class="pt-med-card ${m.tomadaHoy ? 'done' : ''}">
      <button type="button" class="pt-med-main" onclick="openMedDetail('${m.id}')">
        <span class="pt-med-icon">${MED_FORM_SVG[m.forma] || MED_FORM_SVG.tablet}</span>
        <span class="pt-med-info">
          <span class="pt-med-name">${m.nombre} <span>${m.conc}</span></span>
          <span class="pt-med-pauta">${m.estadoNota || m.chips.join(' · ')}</span>
        </span>
      </button>
      <button type="button" class="pt-check ${m.tomadaHoy ? 'checked' : ''}" onclick="toggleMedTaken('${m.id}')" aria-label="Marcar toma">
        ${checkSvg}
      </button>
    </div>`;

  const slots = [
    { hour: '08:00', med: HOME_MEDS[0] },
    { hour: '09:00', now: true },
    { hour: '10:30', med: HOME_MEDS[1] },
    { hour: '12:30', med: HOME_MEDS[2] },
    { hour: '20:00', empty: true },
  ];

  tl.innerHTML = slots.map(s => {
    if (s.now) {
      return `
        <div class="tl-now">
          <span class="tl-now-label">09:30</span>
          <div class="tl-now-line"></div>
        </div>`;
    }
    if (s.empty) {
      return `<div class="tl-row"><span class="tl-hour">${s.hour}</span><div class="tl-empty"></div></div>`;
    }
    return `<div class="tl-row"><span class="tl-hour">${s.hour}</span>${medCardHtml(s.med)}</div>`;
  }).join('');
}

function togglePlusMenu() {
  const menu = document.getElementById('radial-menu');
  const backdrop = document.getElementById('radial-backdrop');
  const btn = document.getElementById('pt-bnav-plus');
  if (!menu || !btn) return;
  const open = !menu.classList.contains('open');
  menu.classList.toggle('open', open);
  if (backdrop) backdrop.classList.toggle('open', open);
  btn.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function closePlusMenu() {
  const menu = document.getElementById('radial-menu');
  const backdrop = document.getElementById('radial-backdrop');
  const btn = document.getElementById('pt-bnav-plus');
  if (menu) menu.classList.remove('open');
  if (backdrop) backdrop.classList.remove('open');
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

function closeModalById(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function selectPlusAction(kind) {
  closePlusMenu();
  if (kind === 'med') {
    openQuickMedModal();
  } else if (kind === 'reminder') {
    document.getElementById('modal-quick-reminder').classList.add('open');
  } else if (kind === 'symptom') {
    const sel = document.getElementById('qs-med');
    sel.innerHTML = '<option value="">Ninguno / no relacionado con medicamento</option>' +
      HOME_MEDS.map(m => `<option value="${m.nombre} ${m.conc}">Después de tomar ${m.nombre} ${m.conc}</option>`).join('');
    document.getElementById('qs-photo-preview').classList.add('hidden');
    document.getElementById('qs-feedback').className = 'status-box';
    document.getElementById('modal-quick-symptom').classList.add('open');
  } else if (kind === 'doc') {
    document.getElementById('modal-quick-doc').classList.add('open');
  }
}

function previewSymptomPhoto(input) {
  const box = document.getElementById('qs-photo-preview');
  const file = input.files && input.files[0];
  if (!file) {
    box.classList.add('hidden');
    return;
  }
  const url = URL.createObjectURL(file);
  box.innerHTML = `<img src="${url}" alt="Foto del síntoma" /><span class="field-hint">${file.name}</span>`;
  box.classList.remove('hidden');
}

function saveQuickReminder(ev) {
  ev.preventDefault();
  const title = document.getElementById('qr-title').value.trim();
  const hora = document.getElementById('qr-time').value.trim();
  const freq = document.getElementById('qr-freq').value;
  if (!title) return;
  HOME_MEDS.push({
    id: `rem-${Date.now()}`,
    nombre: title,
    conc: '',
    forma: 'drops',
    formaLabel: 'Recordatorio',
    frecuencia: freq,
    hora,
    chips: [hora, freq],
    estado: 'Recordatorio',
    estadoNota: 'Recordatorio personal',
    estadoTone: 'pill-info',
    tomadasMes: 0,
    totalMes: 30,
    tomadaHoy: false,
    cum: '—',
    trazabilidad: [
      { label: 'Creado', sub: 'Por paciente', done: true },
      { label: 'Aviso', sub: hora, done: true },
      { label: 'Completado', sub: 'Pendiente hoy', done: false },
    ],
  });
  closeModalById('modal-quick-reminder');
  ev.target.reset();
  renderHomeMeds();
  renderHorario();
}

function saveQuickSymptom(ev) {
  ev.preventDefault();
  const desc = document.getElementById('qs-desc').value.trim();
  const med = document.getElementById('qs-med').value;
  const photo = document.getElementById('qs-photo').files[0];
  if (!desc) return;
  QF_FV_REPORTES.unshift({
    titulo: `${desc}${med ? ` — ${med}` : ''}`,
    meta: `Valentina Rojas · Reportado hoy${photo ? ` · Foto adjunta: ${photo.name}` : ''}`,
    badge: 'Reportado por paciente',
    tone: 'pill-warn',
  });
  closeModalById('modal-quick-symptom');
  ev.target.reset();
  document.getElementById('qs-photo-preview').classList.add('hidden');
}

function saveQuickDoc(ev) {
  ev.preventDefault();
  const title = document.getElementById('qd-title').value.trim();
  const type = document.getElementById('qd-type').value;
  const file = document.getElementById('qd-file').files[0];
  if (!title) return;
  DOCS_DATA.unshift({
    title,
    sub: `Hoy · ${type}${file ? ` · ${file.name}` : ''}`,
    badge: 'Subido por paciente',
    tone: 'pill-info',
  });
  renderDocs();
  closeModalById('modal-quick-doc');
  ev.target.reset();
  navigate('documentos');
}

function openQuickMedModal() {
  document.getElementById('modal-quick-med').classList.add('open');
}

function closeQuickMedModal() {
  document.getElementById('modal-quick-med').classList.remove('open');
}

function saveQuickMed(ev) {
  ev.preventDefault();
  const nombre = document.getElementById('qm-name').value.trim();
  const conc = document.getElementById('qm-dose').value.trim();
  const hora = document.getElementById('qm-time').value.trim();
  const note = document.getElementById('qm-note').value;
  if (!nombre) return;
  HOME_MEDS.push({
    id: `custom-${Date.now()}`,
    nombre,
    conc,
    forma: 'capsule',
    formaLabel: 'Recordatorio personal',
    frecuencia: `1 toma · ${note}`,
    hora,
    chips: [hora, note],
    estado: 'Personal',
    estadoNota: 'Recordatorio personal',
    estadoTone: 'pill-info',
    botiquinQty: 'Activo',
    botiquinNote: note,
    tomadasMes: 0,
    totalMes: 30,
    tomadaHoy: false,
    cum: '—',
    trazabilidad: [
      { label: 'Registrado', sub: 'Por paciente', done: true },
      { label: 'Recordatorio', sub: hora, done: true },
      { label: 'Aplicado', sub: 'Sin confirmar hoy', done: false },
    ],
  });
  closeQuickMedModal();
  ev.target.reset();
  renderHomeMeds();
  renderHorario();
}

function openMedDetail(id) {
  const m = HOME_MEDS.find(x => x.id === id);
  if (!m) return;
  activeMedId = id;

  const iconEl = document.getElementById('med-modal-icon');
  iconEl.className = `med-form-icon ${m.forma === 'capsule' ? 'capsule' : (m.forma === 'drops' ? 'drops' : '')}`;
  iconEl.innerHTML = MED_FORM_SVG[m.forma] || MED_FORM_SVG.tablet;

  document.getElementById('med-modal-title').textContent = `${m.nombre} ${m.conc}`;
  document.getElementById('med-modal-sub').textContent = `${m.formaLabel} · CUM ${m.cum} · ${m.estado}`;

  const pct = Math.min(100, Math.round((m.tomadasMes / m.totalMes) * 100));
  document.getElementById('med-modal-adh-text').textContent = `${m.tomadasMes}/${m.totalMes} tomadas`;
  document.getElementById('med-modal-adh-pct').textContent = `${pct}%`;
  document.getElementById('med-modal-adh-bar').style.width = `${pct}%`;

  document.getElementById('med-modal-dosis').textContent = m.frecuencia;
  document.getElementById('med-modal-horarios').textContent = m.chips.join(' · ');

  document.getElementById('med-modal-trace').innerHTML = m.trazabilidad.map(s => `
    <div class="trace-step ${s.done ? 'done' : ''}">
      <span class="trace-dot">${s.done ? '✓' : '·'}</span>
      <span class="trace-lbl">${s.label}</span>
      <span class="trace-sub">${s.sub}</span>
    </div>
  `).join('');

  const fb = document.getElementById('med-modal-feedback');
  fb.className = 'status-box';
  const btn = document.getElementById('med-modal-confirm-btn');
  btn.textContent = m.tomadaHoy ? 'Toma confirmada hoy ✓' : 'Confirmar toma';
  btn.disabled = m.tomadaHoy;

  document.getElementById('modal-med-detail').classList.add('open');
}

function cerrarModalMed() {
  document.getElementById('modal-med-detail').classList.remove('open');
}

function onMedBackdropClick(ev) {
  if (ev.target.id === 'modal-med-detail') cerrarModalMed();
}

function confirmarTomaDesdeModal() {
  const m = HOME_MEDS.find(x => x.id === activeMedId);
  if (!m || m.tomadaHoy) return;
  m.tomadaHoy = true;
  m.tomadasMes = Math.min(m.totalMes, m.tomadasMes + 1);
  m.trazabilidad[2] = { label: 'Aplicado', sub: 'Confirmado hoy', done: true };

  ADH_HISTORY.unshift({
    when: `Hoy · ${new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`,
    med: `${m.nombre} ${m.conc}`,
    status: 'Tomada',
    tone: 'pill-ok',
  });
  renderAdherencia();
  renderHomeMeds();
  openMedDetail(m.id);
  setStatus('med-modal-feedback', 'ok', `Toma de ${m.nombre} ${m.conc} confirmada y registrada en Adherencia.`);
}

function renderDocs() {
  const q = (document.getElementById('doc-search')?.value || '').trim().toLowerCase();
  const list = document.getElementById('docs-list');
  const items = DOCS_DATA.filter(d => !q || d.title.toLowerCase().includes(q) || d.sub.toLowerCase().includes(q));
  list.innerHTML = items.map(d => `
    <div class="list-row">
      <span class="qc-icon blue" style="width:36px;height:36px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
      </span>
      <div class="list-row-body">
        <div class="list-row-title">${d.title}</div>
        <div class="list-row-sub">${d.sub}</div>
      </div>
      <span class="pill ${d.tone}">${d.badge}</span>
      <div class="row-actions">
        <button type="button" class="icon-btn" title="Ver"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button type="button" class="icon-btn" title="Descargar"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>
      </div>
    </div>
  `).join('');
}

function renderCitas() {
  document.getElementById('citas-list').innerHTML = CITAS_DATA.map(c => `
    <div class="list-row">
      <div class="date-col">${c.date}</div>
      <div class="list-row-body">
        <div class="list-row-title">${c.title} <span class="pill pill-ok">IPS Importado</span></div>
        <div class="list-row-sub">${c.sub}</div>
      </div>
      <span class="pill ${c.tone}">${c.status}</span>
    </div>
  `).join('');
}

function renderTratamientos() {
  document.getElementById('rx-container').innerHTML = RX_DATA.map(rx => `
    <div class="rx-card">
      <div class="rx-head">
        <div>
          <div class="rx-code">${rx.code}</div>
          <div class="rx-doc">${rx.doc}</div>
          <div class="rx-sub">${rx.sub}</div>
        </div>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          <span class="pill pill-ok">IPS Importado</span>
          <span class="pill ${rx.tone}">${rx.status}</span>
        </div>
      </div>
      ${rx.meds.map(m => `
        <div class="rx-med-row">
          <div><div class="rx-val">${m.name}</div></div>
          <div><div class="rx-lbl">Frequency</div><div class="rx-val">${m.freq}</div></div>
          <div><div class="rx-lbl">Duration</div><div class="rx-val">${m.dur}</div></div>
          <div><div class="rx-lbl">Dispensing</div><div class="rx-val" style="color:var(--teal)">${m.disp}</div></div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

function renderLabs() {
  document.getElementById('labs-list').innerHTML = LABS_DATA.map(l => `
    <div class="list-row">
      <span class="qc-icon teal" style="width:36px;height:36px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>
      </span>
      <div class="list-row-body">
        <div class="list-row-title">${l.title}</div>
        <div class="list-row-sub">${l.sub}</div>
      </div>
      <span class="pill pill-ok">${l.badge}</span>
    </div>
  `).join('');
}

function onLabFileSelected(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const note = document.getElementById('lab-upload-note');
  note.textContent = `Archivo original preservado: ${file.name} · Pendiente de revisión`;
  note.classList.remove('hidden');
}

function renderAdherencia() {
  document.getElementById('adh-list').innerHTML = ADH_HISTORY.map(h => `
    <div class="list-row">
      <div class="list-row-body">
        <div class="list-row-title">${h.when}</div>
        <div class="list-row-sub">${h.med}</div>
      </div>
      <span class="pill ${h.tone}">${h.status}</span>
    </div>
  `).join('');
}

function registrarToma(estado) {
  const hora = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  ADH_HISTORY.unshift({
    when: `Hoy · ${hora}`,
    med: 'Metformina 850 mg',
    status: estado,
    tone: estado === 'No tomada' ? 'pill-warn' : 'pill-ok',
  });
  renderAdherencia();
}

/* ==========================================================================
   VISTA CONEXIONES E INTEGRACIONES (Conectada a /integracion/api/*)
   ========================================================================== */
function switchConnSubtab(tab) {
  const esFuentes = tab === 'fuentes';
  const sF = document.getElementById('subtab-fuentes');
  const sM = document.getElementById('subtab-mapeo');
  if (sF) sF.classList.toggle('active', esFuentes);
  if (sM) sM.classList.toggle('active', !esFuentes);
  document.getElementById('conn-panel-fuentes').classList.toggle('hidden', !esFuentes);
  document.getElementById('conn-panel-mapeo').classList.toggle('hidden', esFuentes);
  const sw = document.getElementById('conn-search-wrap');
  if (sw) sw.classList.toggle('hidden', !esFuentes);
}

function abrirModal() {
  document.getElementById('modal-fuente').classList.add('open');
}

function cerrarModal() {
  document.getElementById('modal-fuente').classList.remove('open');
  document.getElementById('status-conexion').className = 'status-box';
}

function onBackdropClick(ev) {
  if (ev.target.id === 'modal-fuente') cerrarModal();
}

function cerrarMenus() {
  document.querySelectorAll('.menu-dropdown.open').forEach(el => el.classList.remove('open'));
}

function toggleMenu(ev, id) {
  ev.stopPropagation();
  const menu = document.getElementById(`menu-fuente-${id}`);
  if (!menu) return;
  const wasOpen = menu.classList.contains('open');
  closePopovers();
  if (!wasOpen) menu.classList.add('open');
}

document.addEventListener('click', closePopovers);
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') {
    closePopovers();
    closeSidebar();
    closePlusMenu();
    cerrarModal();
    cerrarModalMed();
    closeQuickMedModal();
    closeModalById('modal-quick-reminder');
    closeModalById('modal-quick-symptom');
    closeModalById('modal-quick-doc');
  }
});

function setStatus(id, kind, msg) {
  const el = document.getElementById(id);
  el.className = `status-box ${kind}`;
  el.textContent = msg;
}

function toggleOrigen() {
  const tipo = document.getElementById('tipo').value;
  const esSql = tipo === 'mssql' || tipo === 'sqlite';
  document.getElementById('wrap-port').style.display = tipo === 'mssql' ? 'block' : 'none';
  document.getElementById('wrap-db').style.display = tipo === 'mssql' ? 'block' : 'none';
  document.getElementById('wrap-user').style.display = tipo === 'mssql' ? 'block' : 'none';
  document.getElementById('wrap-secret').style.display = (tipo === 'mssql' || tipo === 'api' || tipo === 'fhir') ? 'block' : 'none';
  document.getElementById('wrap-vista').style.display = esSql ? 'block' : 'none';

  const lblHost = document.getElementById('lbl-host');
  const hostInput = document.getElementById('host');
  if (tipo === 'sqlite') {
    lblHost.textContent = 'Archivo SQLite (en proyecto/)';
    hostInput.placeholder = '../simulador/simulador/simulador.db';
  } else if (tipo === 'fhir') {
    lblHost.textContent = 'URL del servidor / Bundle FHIR';
    hostInput.placeholder = 'http://127.0.0.1:8000/simulador/pacientes/123456789/historial';
  } else if (tipo === 'api') {
    lblHost.textContent = 'URL del endpoint REST';
    hostInput.placeholder = 'http://127.0.0.1:8000/dgw/api/disponibilidad';
  } else if (tipo === 'csv') {
    lblHost.textContent = 'Ruta del archivo CSV';
    hostInput.placeholder = 'datos/exportacion.csv';
  } else {
    lblHost.textContent = 'Servidor / Host';
    hostInput.placeholder = '10.10.20.15 o sql.ips.local';
  }
}

function leerMapeoColumnas() {
  const mapeo = {};
  document.querySelectorAll('#tbody-mapeo-cols input[data-campo]').forEach(inp => {
    mapeo[inp.dataset.campo] = inp.value.trim();
  });
  return mapeo;
}

function leerMapeoEstados() {
  const mapeo = {};
  document.querySelectorAll('#tbody-mapeo-estados tr').forEach(tr => {
    const origen = tr.querySelector('.est-origen').value.trim();
    const norm = tr.querySelector('.est-norm').value;
    if (origen) mapeo[origen] = norm;
  });
  return mapeo;
}

function renderTablaFuentes() {
  const tbody = document.getElementById('tbody-fuentes');
  const selectMapeo = document.getElementById('select-fuente-mapeo');
  const filtro = (document.getElementById('search-conexiones')?.value || '').trim().toLowerCase();

  tbody.innerHTML = '';
  selectMapeo.innerHTML = '';

  const lista = fuentesCache.filter(f =>
    !filtro ||
    f.nombre.toLowerCase().includes(filtro) ||
    f.tipo.toLowerCase().includes(filtro) ||
    f.dominio.toLowerCase().includes(filtro) ||
    f.entidad_tipo.toLowerCase().includes(filtro)
  );

  if (!lista.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--muted);text-align:center;padding:2rem;">No hay conexiones registradas. Haz clic en "+ Nueva conexión".</td></tr>';
  }

  lista.forEach(f => {
    const tr = document.createElement('tr');
    const meta = TIPO_CONEXION_META[f.tipo] || { label: f.tipo.toUpperCase(), svg: '' };
    const esOk = f.ultimo_estado && f.ultimo_estado.startsWith('OK');
    const esErr = f.ultimo_estado && !esOk;
    const dotClass = esOk ? 'ok' : (esErr ? 'err' : '');
    const dotIcon = esOk
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
      : (esErr
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="4"/></svg>');

    tr.innerHTML = `
      <td>
        <div class="name-cell">
          <span class="status-dot ${dotClass}" title="${f.ultimo_estado || 'Sin probar'}">${dotIcon}</span>
          <span>${f.nombre}</span>
        </div>
      </td>
      <td>
        <div class="endpoint-cell">
          <span class="conn-icon ${f.tipo}">${meta.svg}</span>
          <div>
            <div class="endpoint-title">${f.entidad_tipo}</div>
            <div class="endpoint-sub">${meta.label}</div>
          </div>
        </div>
      </td>
      <td class="muted-cell">Cada ${f.freq} min</td>
      <td class="muted-cell">${f.ultimo_estado || 'Sin probar'}</td>
      <td>
        <label class="switch" title="${f.activa ? 'Desactivar' : 'Activar'}">
          <input type="checkbox" ${f.activa ? 'checked' : ''} onchange="toggleActiva(${f.id}, this.checked)" />
          <span class="slider"></span>
        </label>
      </td>
      <td style="text-align:right;">
        <div class="menu-wrap">
          <button type="button" class="btn-dots" aria-label="Acciones" onclick="toggleMenu(event, ${f.id})">⋮</button>
          <div id="menu-fuente-${f.id}" class="menu-dropdown">
            <button type="button" class="menu-item" onclick="cerrarMenus(); probarFuenteDirecta(${f.id})">Probar conexión</button>
            <button type="button" class="menu-item" onclick="cerrarMenus(); abrirModalEditar(${f.id})">Editar</button>
            <button type="button" class="menu-item" onclick="cerrarMenus(); irAMapeo(${f.id})">Configurar mapeo</button>
            <button type="button" class="menu-item danger" onclick="cerrarMenus(); eliminarFuente(${f.id})">Eliminar</button>
          </div>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  fuentesCache.forEach(f => {
    const meta = TIPO_CONEXION_META[f.tipo] || { label: f.tipo.toUpperCase() };
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.nombre} — ${meta.label}`;
    if (f.id === selectedId) opt.selected = true;
    selectMapeo.appendChild(opt);
  });
}

function irAMapeo(id) {
  selectedId = id;
  const f = fuentesCache.find(x => x.id === id);
  if (f) cargarFuenteEnMapeo(f);
  renderTablaFuentes();
  switchConnSubtab('mapeo');
}

function cargarFuenteEnMapeo(f) {
  if (!f || !f.mapeo_columnas) return;
  document.querySelectorAll('#tbody-mapeo-cols input[data-campo]').forEach(inp => {
    if (f.mapeo_columnas[inp.dataset.campo] !== undefined) {
      inp.value = f.mapeo_columnas[inp.dataset.campo];
    }
  });
}

function onCambiarFuenteMapeo() {
  const id = parseInt(document.getElementById('select-fuente-mapeo').value, 10);
  const f = fuentesCache.find(x => x.id === id);
  if (!f) return;
  selectedId = f.id;
  cargarFuenteEnMapeo(f);
}

async function toggleActiva(id, activa) {
  const f = fuentesCache.find(x => x.id === id);
  if (!f) return;
  try {
    const resp = await fetch(`/integracion/api/fuentes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...f, secret: '', activa }),
    });
    if (!resp.ok) throw new Error('No se pudo actualizar el estado.');
    f.activa = activa;
  } catch (err) {
    setStatus('status-lote', 'err', err.message);
    await cargarFuentes(false);
  }
}

function abrirModalEditar(id) {
  const f = fuentesCache.find(x => x.id === id);
  if (!f) return;
  selectedId = f.id;
  document.getElementById('editor-titulo').textContent = `Editar conexión — ${f.nombre}`;
  document.getElementById('nombre').value = f.nombre;
  document.getElementById('centro').value = f.centro || '';
  document.getElementById('entidad_tipo').value = f.entidad_tipo;
  document.getElementById('tipo').value = f.tipo;
  document.getElementById('host').value = f.host;
  document.getElementById('port').value = f.port;
  document.getElementById('db').value = f.db;
  document.getElementById('vista').value = f.vista;
  document.getElementById('user').value = f.user;
  document.getElementById('secret').value = '';
  document.getElementById('freq').value = String(f.freq || 5);
  document.getElementById('campo_inc').value = f.campo_inc || '';
  document.getElementById('hint-secret').textContent = f.has_secret
    ? 'Ya hay un secreto guardado en el servidor (déjalo vacío para conservarlo).'
    : 'Se guarda en el servidor y nunca se muestra al cliente.';
  cargarFuenteEnMapeo(f);
  toggleOrigen();
  abrirModal();
}

function abrirModalNueva() {
  selectedId = null;
  document.getElementById('editor-titulo').textContent = 'Nueva conexión';
  document.getElementById('nombre').value = '';
  document.getElementById('centro').value = '';
  document.getElementById('entidad_tipo').value = 'IPS';
  document.getElementById('tipo').value = 'mssql';
  document.getElementById('host').value = '';
  document.getElementById('port').value = '1433';
  document.getElementById('db').value = '';
  document.getElementById('vista').value = 'dbo.vw_farma_trazabilidad';
  document.getElementById('user').value = '';
  document.getElementById('secret').value = '';
  document.getElementById('freq').value = '5';
  document.getElementById('campo_inc').value = 'fecha_actualizacion';
  document.getElementById('hint-secret').textContent = 'Se guarda en el servidor y nunca se muestra al cliente.';
  toggleOrigen();
  abrirModal();
}

function aplicarPreset(preset) {
  if (preset === 'sqlite') {
    document.getElementById('tipo').value = 'sqlite';
    document.getElementById('host').value = '../simulador/simulador/simulador.db';
    document.getElementById('vista').value = 'vw_farma_trazabilidad';
    if (!document.getElementById('nombre').value) document.getElementById('nombre').value = 'IPS Sede Norte — Fórmulas';
  } else if (preset === 'fhir') {
    document.getElementById('tipo').value = 'fhir';
    document.getElementById('host').value = 'http://127.0.0.1:8000/simulador/pacientes/123456789/historial';
    document.getElementById('secret').value = 'clave-dev-simulador';
    if (!document.getElementById('nombre').value) document.getElementById('nombre').value = 'EPS Red Central — Historia Clínica';
  } else if (preset === 'mssql') {
    document.getElementById('tipo').value = 'mssql';
    document.getElementById('host').value = 'localhost';
    document.getElementById('port').value = '1433';
    document.getElementById('db').value = 'DGW_Simulador';
    document.getElementById('vista').value = 'api_vistas.vw_integracion_trazabilidad';
    document.getElementById('user').value = 'app_reader';
    document.getElementById('secret').value = 'AppReader#Dev2026';
    if (!document.getElementById('nombre').value) document.getElementById('nombre').value = 'Bodega Central — DGW';
  }
  toggleOrigen();
  setStatus('status-conexion', 'ok', `Plantilla ${preset.toUpperCase()} cargada.`);
}

async function poblarDatosPrueba() {
  const stId = document.getElementById('admin-test-status') ? 'admin-test-status' : 'status-lote';
  setStatus(stId, 'warn', 'Generando datos de prueba en el Simulador y creando vista vw_farma_trazabilidad...');
  try {
    const resp = await fetch('/integracion/api/poblar-prueba', { method: 'POST' });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'Error poblando datos.');
    setStatus(stId, 'ok', `Datos listos en SQLite (citas generadas: ${data.citas_generadas}, filas en vista: ${data.total_filas_vista}).`);
  } catch (err) {
    setStatus(stId, 'err', err.message);
  }
}

async function probarConexion() {
  const btn = document.getElementById('btn-probar');
  btn.disabled = true;
  setStatus('status-conexion', 'warn', 'Probando conexión real...');

  const payload = {
    fuente_id: selectedId,
    tipo: document.getElementById('tipo').value,
    host: document.getElementById('host').value.trim(),
    port: parseInt(document.getElementById('port').value || '1433', 10),
    db: document.getElementById('db').value.trim(),
    vista: document.getElementById('vista').value.trim(),
    user: document.getElementById('user').value.trim(),
    secret: document.getElementById('secret').value,
    mapeo_columnas: leerMapeoColumnas(),
    mapeo_estados: leerMapeoEstados(),
  };

  try {
    const resp = await fetch('/integracion/api/probar-conexion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'Error al probar la conexión.');
    if (data.driver_missing) {
      setStatus('status-conexion', 'warn', data.detail);
      await cargarFuentes(false);
      return;
    }
    setStatus(
      'status-conexion',
      data.columnas_faltantes.length ? 'warn' : 'ok',
      `Conexión exitosa con ${data.destino} (${data.latencia_ms} ms) · Columnas verificadas: ${data.columnas_verificadas}/${data.columnas_esperadas}.`
    );
    renderPreview(data, document.getElementById('nombre').value.trim() || data.destino);
    await cargarFuentes(false);
  } catch (err) {
    setStatus('status-conexion', 'err', err.message);
  } finally {
    btn.disabled = false;
  }
}

async function probarFuenteDirecta(id) {
  selectedId = id;
  const f = fuentesCache.find(x => x.id === id);
  setStatus('status-lote', 'warn', `Probando "${f ? f.nombre : '#' + id}"...`);
  try {
    const resp = await fetch(`/integracion/api/fuentes/${id}/probar`, { method: 'POST' });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'Error probando fuente.');
    if (data.driver_missing) {
      setStatus('status-lote', 'warn', data.detail);
    } else {
      setStatus(
        'status-lote',
        data.columnas_faltantes.length ? 'warn' : 'ok',
        `${data.nombre}: ${data.destino} (${data.latencia_ms} ms) · Columnas: ${data.columnas_verificadas}/${data.columnas_esperadas} · Filas: ${data.total_filas ?? '—'}.`
      );
      renderPreview(data, data.nombre);
    }
    await cargarFuentes(false);
  } catch (err) {
    setStatus('status-lote', 'err', err.message);
    await cargarFuentes(false);
  }
}

async function probarTodas() {
  const btn = document.getElementById('btn-admin-test-all');
  if (btn) btn.disabled = true;
  if (document.getElementById('admin-test-status')) {
    setStatus('admin-test-status', 'warn', 'Probando todas las fuentes activas...');
  }
  setStatus('status-lote', 'warn', 'Probando todas las conexiones activas...');
  try {
    const resp = await fetch('/integracion/api/probar-todas', { method: 'POST' });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'Error probando lote.');
    const okCount = data.resultados.filter(r => r.ok).length;
    const msg = `Prueba completada: ${okCount}/${data.total} fuentes conectadas correctamente.`;
    const kind = okCount === data.total ? 'ok' : 'warn';
    setStatus('status-lote', kind, msg);
    if (document.getElementById('admin-test-status')) {
      setStatus('admin-test-status', kind, msg);
    }
    await cargarFuentes(false);
  } catch (err) {
    setStatus('status-lote', 'err', err.message);
    if (document.getElementById('admin-test-status')) {
      setStatus('admin-test-status', 'err', err.message);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderPreview(data, titulo) {
  const card = document.getElementById('card-preview');
  document.getElementById('preview-titulo').textContent = `Vista previa — ${titulo}`;
  const usarCrudo = data.columnas_verificadas === 0 && data.muestra_origen && data.muestra_origen.length > 0;
  document.getElementById('preview-meta').textContent = `${data.tipo.toUpperCase()} · ${data.latencia_ms} ms · ${data.muestra_origen.length} fila(s)` + (usarCrudo ? ' (crudas)' : '');
  document.getElementById('preview-cols').textContent = `Columnas detectadas: ${data.columnas_origen.join(', ')}`;

  const thead = document.getElementById('preview-thead');
  const tbody = document.getElementById('preview-tbody');
  thead.innerHTML = '';
  tbody.innerHTML = '';

  if (usarCrudo) {
    const trH = document.createElement('tr');
    data.columnas_origen.forEach(c => {
      const th = document.createElement('th');
      th.textContent = c;
      trH.appendChild(th);
    });
    thead.appendChild(trH);
    data.muestra_origen.forEach(row => {
      const tr = document.createElement('tr');
      data.columnas_origen.forEach(c => {
        const td = document.createElement('td');
        const txt = row[c] === null || row[c] === undefined ? '—' : String(row[c]);
        td.textContent = txt.length > 56 ? txt.slice(0, 53) + '...' : txt;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  } else {
    thead.innerHTML = '<tr><th>codigo_cum</th><th>cant_sol</th><th>cant_desp</th><th>cant_apl</th><th>lote</th><th>vencimiento</th><th>estado_origen → normalizado</th></tr>';
    if (!data.muestra_normalizada.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted);">Origen conectado, sin filas aún. Usa "Poblar SQLite".</td></tr>';
    } else {
      data.muestra_normalizada.forEach(row => {
        const tr = document.createElement('tr');
        [
          row.codigo_cum ?? '—',
          row.cantidad_solicitada ?? '—',
          row.cantidad_despachada ?? '—',
          row.cantidad_aplicada ?? '—',
          row.lote ?? '—',
          row.fecha_vencimiento ?? '—',
          `${row.estado_origen ?? '—'} → ${row.estado_normalizado ?? '—'}`,
        ].forEach(val => {
          const td = document.createElement('td');
          td.textContent = String(val);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }
  }
  card.classList.remove('hidden');
}

async function guardarFuente() {
  const nombre = document.getElementById('nombre').value.trim();
  if (!nombre) {
    setStatus('status-conexion', 'warn', 'Ingresa un nombre para identificar esta conexión.');
    return;
  }
  const existente = selectedId ? fuentesCache.find(x => x.id === selectedId) : null;
  const payload = {
    nombre,
    centro: document.getElementById('centro').value.trim() || 'Sede Principal',
    entidad_tipo: document.getElementById('entidad_tipo').value,
    dominio: existente ? existente.dominio : 'trazabilidad',
    tipo: document.getElementById('tipo').value,
    host: document.getElementById('host').value.trim(),
    port: parseInt(document.getElementById('port').value || '1433', 10),
    db: document.getElementById('db').value.trim(),
    vista: document.getElementById('vista').value.trim(),
    user: document.getElementById('user').value.trim(),
    secret: document.getElementById('secret').value,
    freq: parseInt(document.getElementById('freq').value, 10),
    campo_inc: document.getElementById('campo_inc').value.trim(),
    activa: existente ? Boolean(existente.activa) : true,
    mapeo_columnas: leerMapeoColumnas(),
    mapeo_estados: leerMapeoEstados(),
  };
  const url = selectedId ? `/integracion/api/fuentes/${selectedId}` : '/integracion/api/fuentes';
  const method = selectedId ? 'PUT' : 'POST';
  try {
    const resp = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'No se pudo guardar.');
    selectedId = data.fuente.id;
    await cargarFuentes(true);
    cerrarModal();
    setStatus('status-lote', 'ok', `Conexión "${data.fuente.nombre}" guardada correctamente.`);
  } catch (err) {
    setStatus('status-conexion', 'err', err.message);
  }
}

async function eliminarFuente(id) {
  try {
    const resp = await fetch(`/integracion/api/fuentes/${id}`, { method: 'DELETE' });
    if (!resp.ok) throw new Error('No se pudo eliminar la conexión.');
    if (selectedId === id) selectedId = null;
    await cargarFuentes(true);
  } catch (err) {
    setStatus('status-lote', 'err', err.message);
  }
}

async function guardarMapeo() {
  if (!selectedId) {
    setStatus('status-mapeo', 'warn', 'Primero crea o selecciona una conexión.');
    return;
  }
  try {
    const resp = await fetch(`/integracion/api/fuentes/${selectedId}/mapeo`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mapeo_columnas: leerMapeoColumnas(),
        mapeo_estados: leerMapeoEstados(),
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || 'No se pudo guardar el mapeo.');
    await cargarFuentes(false);
    setStatus('status-mapeo', 'ok', 'Mapeo guardado para esta conexión.');
  } catch (err) {
    setStatus('status-mapeo', 'err', err.message);
  }
}

async function cargarFuentes(seleccionarSiFalta = true) {
  try {
    const resp = await fetch('/integracion/api/fuentes');
    if (!resp.ok) return;
    const data = await resp.json();
    fuentesCache = data.fuentes || [];
    if (seleccionarSiFalta && fuentesCache.length && (!selectedId || !fuentesCache.some(f => f.id === selectedId))) {
      selectedId = fuentesCache[0].id;
      cargarFuenteEnMapeo(fuentesCache[0]);
    }
    renderTablaFuentes();
  } catch (_) {}
}

/* ==========================================================================
   INIT
   ========================================================================== */
(function init() {
  if (localStorage.getItem('medfiles_dark') === '1') {
    document.body.classList.add('dark');
    const cb = document.getElementById('cfg-dark-toggle');
    if (cb) cb.checked = true;
  }
  renderWeekStrip();
  renderHomeMeds();
  renderHorario();
  renderDocs();
  renderCitas();
  renderTratamientos();
  renderLabs();
  renderAdherencia();
  renderQF();
  renderSidebar();
  setActiveSidebar('inicio');
  setAuthMode(window.innerWidth <= 768 ? 'login' : 'staff');
  window.addEventListener('resize', () => {
    if (window.innerWidth <= 768 && currentRole !== 'paciente') {
      const sel = document.getElementById('role-select');
      if (sel) sel.value = 'paciente';
      changeRole('paciente');
    }
  });

  if (sessionStorage.getItem('medfiles_auth') === '1') {
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('ai-fab').classList.remove('hidden');
    const bnav = document.getElementById('patient-bottom-nav');
    if (bnav) bnav.classList.toggle('hidden', currentRole !== 'paciente');
    if (window.innerWidth <= 768) {
      const sel = document.getElementById('role-select');
      if (sel) sel.value = 'paciente';
      changeRole('paciente');
    }
    cargarFuentes(true);
  }
})();
