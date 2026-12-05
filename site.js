/* MediCare — umumiy skript (barcha sahifalar uchun) */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Mobil menyu (bosh sahifa) ---------- */
  function initMobileMenu() {
    const header = $('.header');
    const toggle = $('.menu-toggle');
    if (!header || !toggle) return;

    const setOpen = open => {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menyuni yopish' : 'Menyuni ochish');
    };

    toggle.addEventListener('click', () => setOpen(!header.classList.contains('menu-open')));
    $$('.main-navigation a, .main-navigation button', header).forEach(el =>
      el.addEventListener('click', () => setOpen(false))
    );
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 991) setOpen(false); });
  }

  /* ---------- 2. Scroll paytida header soyasi ---------- */
  function initHeaderShadow() {
    const header = $('.header, .site-header');
    if (!header) return;
    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ---------- 3. Kartalar scroll paytida sekin paydo bo'ladi ---------- */
  function initReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    const targets = $$('.service-card, .doctor-card, .article-card, .soft-card, .stat-item, .medicare-feature-item, .contact-info-card, .contact-form-card');

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(el => {
      // Ekranda allaqachon ko'rinib turganlar yashirilmaydi (miltillash bo'lmasligi uchun)
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      const index = [...el.parentElement.children].indexOf(el);
      el.style.setProperty('--d', `${(index % 4) * 80}ms`);
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  /* ---------- 4. Statistika raqamlari sanab chiqiladi ---------- */
  function initCounters() {
    const numbers = $$('.stat-number');
    if (!numbers.length || reduceMotion || !('IntersectionObserver' in window)) return;

    const format = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    const run = el => {
      const match = el.textContent.trim().match(/^([\d\s]+)(.*)$/);
      if (!match) return;
      const target = parseInt(match[1].replace(/\s/g, ''), 10);
      const suffix = match[2];
      const duration = 1200;
      const start = performance.now();

      const tick = now => {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = format(Math.round(target * eased)) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    numbers.forEach(el => io.observe(el));
  }

  /* ---------- 5. Bosh sahifadagi qidiruv formasi ---------- */
  function initSearchForm() {
    const form = $('.search-container');
    if (!form) return;

    const specialty = $('#specialty', form);
    const region = $('#region', form);
    const date = $('#appointment-date', form);

    // O'tgan sanani tanlab bo'lmaydi
    const now = new Date();
    date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      const params = new URLSearchParams({ specialty: specialty.value });
      if (region.value) params.set('region', region.value);
      if (date.value) params.set('date', date.value);
      window.location.href = `doctors.html?${params}`;
    });
  }

  /* ---------- 6. Shifokorlar sahifasi: filtr ---------- */
  function initDoctorFilter() {
    const bar = $('.filter-bar');
    if (!bar) return;

    const items = $$('[data-specialty]');
    const chips = $$('.chip', bar);
    const empty = $('#filterEmpty');
    const params = new URLSearchParams(window.location.search);

    const apply = key => {
      let shown = 0;
      items.forEach(item => {
        const match = key === 'all' || item.dataset.specialty === key;
        item.hidden = !match;
        if (match) shown++;
      });
      chips.forEach(chip => {
        const on = chip.dataset.filter === key;
        chip.classList.toggle('active', on);
        chip.setAttribute('aria-pressed', String(on));
      });
      empty.hidden = shown > 0;
    };

    chips.forEach(chip => chip.addEventListener('click', () => apply(chip.dataset.filter)));
    $('[data-show-all]', empty).addEventListener('click', () => apply('all'));

    // Qidiruvdan kelgan tanlov va sana/hudud "Qabulga yozilish" havolalariga uzatiladi
    $$('.js-book').forEach(link => {
      const next = new URLSearchParams({ doctor: link.dataset.doctor });
      ['region', 'date'].forEach(k => { if (params.get(k)) next.set(k, params.get(k)); });
      link.href = `contact.html?${next}`;
    });

    apply((params.get('specialty') || 'all').toLowerCase());
  }

  /* ---------- 7. Aloqa formasi ---------- */
  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;

    const message = $('#formMessage');
    const textarea = $('#c-message', form);
    const params = new URLSearchParams(window.location.search);

    // Boshqa sahifadan kelgan ma'lumotlar xabar maydoniga oldindan yoziladi
    const lines = [];
    const doctor = (params.get('doctor') || '').slice(0, 80);
    const region = (params.get('region') || '').slice(0, 40);
    const date = params.get('date') || '';
    if (doctor) lines.push(`Mutaxassis: ${doctor}.`);
    if (region) lines.push(`Hudud: ${region}.`);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) lines.push(`Qulay sana: ${date.split('-').reverse().join('.')}.`);
    if (lines.length) textarea.value = lines.join(' ');

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      form.reset();
      message.classList.remove('d-none');
      message.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initHeaderShadow();
    initReveal();
    initCounters();
    initSearchForm();
    initDoctorFilter();
    initContactForm();
  });
})();
