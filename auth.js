/* MediCare — kirish / ro'yxatdan o'tish oynasi (demo, serversiz) */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const overlay = document.getElementById('authOverlay');
  if (!overlay) return;

  const modal = overlay.querySelector('.auth-modal');
  const title = document.getElementById('authTitle');
  const forms = {
    login: document.getElementById('loginForm'),
    register: document.getElementById('registerForm')
  };
  const tabs = [...overlay.querySelectorAll('.auth-tab')];
  let lastFocused = null;

  /* localStorage private rejimda xato berishi mumkin — shuning uchun try/catch */
  const store = {
    get(key) {
      try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch { /* e'tiborsiz */ }
    }
  };

  const setFeedback = (form, text, isError = false) => {
    const el = form.querySelector('.auth-feedback');
    el.textContent = text;
    el.classList.toggle('error', isError);
  };

  function setTab(which) {
    const isLogin = which === 'login';
    forms.login.hidden = !isLogin;
    forms.register.hidden = isLogin;
    title.textContent = isLogin ? 'Xush kelibsiz!' : 'Hisob yarating';
    tabs.forEach(tab => {
      const active = tab.dataset.tab === which;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
  }

  function open(which = 'login') {
    lastFocused = document.activeElement;
    setTab(which);
    Object.values(forms).forEach(f => setFeedback(f, ''));
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const first = forms[which].querySelector('input');
    if (first) first.focus();
  }

  function close() {
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
  }

  /* ---------- Ochish / yopish ---------- */
  document.addEventListener('click', e => {
    const trigger = e.target.closest('.auth-open');
    if (trigger) open(trigger.dataset.auth);
  });
  overlay.querySelector('.auth-close').addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  tabs.forEach(tab => tab.addEventListener('click', () => setTab(tab.dataset.tab)));

  document.addEventListener('keydown', e => {
    if (!overlay.classList.contains('show')) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;

    // Fokus modal ichida aylanib turadi
    const items = [...modal.querySelectorAll('button, input')].filter(el => el.offsetParent !== null);
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- Formalar ---------- */
  forms.register.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;

    const name = form.elements.namedItem('name').value.trim();
    const email = form.elements.email.value.trim().toLowerCase();
    // Demo: parol saqlanmaydi
    if (!store.set('medicareDemoUser', { name, email })) {
      return setFeedback(form, 'Brauzer ma’lumotni saqlashga ruxsat bermadi.', true);
    }
    form.reset();
    setTab('login');
    forms.login.elements.email.value = email;
    forms.login.elements.password.focus();
    setFeedback(forms.login, 'Ro‘yxatdan o‘tish muvaffaqiyatli! Endi parolingiz bilan kiring.');
  });

  forms.login.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;

    const email = form.elements.email.value.trim().toLowerCase();
    const user = store.get('medicareDemoUser');

    if (user && user.email === email) {
      store.set('medicareSession', { name: user.name });
      form.reset();
      close();
      renderSession();
    } else {
      setFeedback(form, 'Bu email bilan hisob topilmadi. Avval ro‘yxatdan o‘ting (demo rejim).', true);
    }
  });

  /* ---------- Header: kirgan foydalanuvchi holati ---------- */
  function renderSession() {
    document.querySelectorAll('.user-chip, .logout-btn').forEach(el => el.remove());
    const authButtons = [...document.querySelectorAll('.header .auth-open, .site-header .auth-open')];
    // Mobil menyudagi nusxa emas, asosiy tugmalar joylashgan blokni topamiz
    const mainButton = authButtons.find(btn => !btn.closest('.nav-auth'));
    const session = store.get('medicareSession');

    authButtons.forEach(btn => { btn.hidden = !!session; });
    if (!session || !mainButton) return;

    const host = mainButton.parentElement;
    const chip = document.createElement('span');
    chip.className = 'user-chip';
    chip.textContent = `Salom, ${session.name.split(' ')[0]}`;

    const logout = document.createElement('button');
    logout.type = 'button';
    logout.className = 'logout-btn';
    logout.textContent = 'Chiqish';
    logout.addEventListener('click', () => { store.remove('medicareSession'); renderSession(); });

    host.append(chip, logout);
  }

  renderSession();
});
