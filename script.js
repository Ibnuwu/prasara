(function () {
  'use strict';

  const STORAGE_KEY = 'prasara_si_bookings_v1';

  /* =========================================
     Master Data: 6 Campus Facilities (3 Types)
  ========================================= */
  const FACILITIES = [
    {
      code: 'LAB-RPL-01',
      name: 'Lab Komputer Rekayasa Perangkat Lunak',
      category: 'Laboratorium',
      capacity: 'Kapasitas: 40 Mahasiswa',
      description: '40 PC Core i7, RAM 16GB, Dual Monitor Dosen • Gedung A Lt. 2',
      image: 'assets/facility-1.jpg'
    },
    {
      code: 'LAB-JAR-02',
      name: 'Lab Komputer Jaringan & Keamanan',
      category: 'Laboratorium',
      capacity: 'Kapasitas: 30 Mahasiswa',
      description: '30 Meja Praktik, Rak Router Cisco & MikroTik • Gedung B Lt. 3',
      image: 'assets/facility-2.jpg'
    },
    {
      code: 'PRJ-EPS-01',
      name: 'Proyektor Epson EB-X400',
      category: 'Proyektor',
      capacity: 'Tersedia: 4 Unit',
      description: '3.300 Lumens XGA, Kabel HDMI 3m & Tas • Loket Sarpras Pusat',
      image: 'assets/facility-3.jpg'
    },
    {
      code: 'PRJ-BEN-02',
      name: 'Proyektor Laser BenQ Full HD',
      category: 'Proyektor',
      capacity: 'Tersedia: 2 Unit',
      description: '4.000 ANSI Lumens Full HD 1080p • Loket Sarpras Pusat',
      image: 'assets/facility-4.jpg'
    },
    {
      code: 'RDS-KOL-01',
      name: 'Ruang Diskusi Kolaboratif',
      category: 'Ruang Diskusi',
      capacity: 'Kapasitas: 12 Orang',
      description: 'Meja Bundar, Papan Tulis Kaca & Smart TV • Gedung A Lt. 1',
      image: 'assets/facility-5.jpg'
    },
    {
      code: 'RDS-SEM-02',
      name: 'Ruang Diskusi & Seminar Mini',
      category: 'Ruang Diskusi',
      capacity: 'Kapasitas: 24 Orang',
      description: 'Tata Suara Terpadu & Layar Proyeksi • Gedung B Lt. 2',
      image: 'assets/facility-6.jpg'
    }
  ];

  /* =========================================
     Local Timezone Date & Time Helpers
  ========================================= */
  function getLocalDateString(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatIndonesianDate(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '-';
    const [y, m, d] = dateStr.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
  }

  function timeToMinutes(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function formatDuration(startTime, endTime) {
    const s = timeToMinutes(startTime);
    const e = timeToMinutes(endTime);
    if (s === null || e === null || e <= s) return null;
    const diff = e - s;
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    if (hrs > 0 && mins > 0) return `${hrs} Jam ${mins} Menit`;
    if (hrs > 0) return `${hrs} Jam`;
    return `${mins} Menit`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* =========================================
     localStorage Persistence (Seed 1 Today)
  ========================================= */
  const todayStr = getLocalDateString(new Date());

  function getSeedBookings() {
    return [
      {
        id: 'REQ-2026-101',
        borrowerName: 'Nadia Kusuma Wardani',
        nim: '202410370311',
        facilityCode: 'LAB-RPL-01',
        date: todayStr,
        startTime: '08:00',
        endTime: '10:00',
        purpose: 'Praktikum Rekayasa Perangkat Lunak Kelas A',
        status: 'Menunggu Persetujuan',
        createdAt: Date.now() - 3600000
      }
    ];
  }

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = getSeedBookings();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return getSeedBookings();
    }
  }

  function saveBookings(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      // Gracefully ignore storage errors
    }
  }

  /* =========================================
     Application State
  ========================================= */
  const state = {
    bookings: loadBookings(),
    searchQuery: '',
    category: 'Semua',
    statusFilter: 'Semua Status',
    selectedDate: todayStr
  };

  /* =========================================
     DOM References
  ========================================= */
  const el = {
    navLinks: document.querySelectorAll('.nav-link'),
    heroTotalFacilities: document.getElementById('hero-total-facilities'),
    heroAvailableUnits: document.getElementById('hero-available-units'),
    catalogDate: document.getElementById('catalog-date'),
    catalogSearch: document.getElementById('catalog-search'),
    pillButtons: document.querySelectorAll('.pill-btn'),
    statusFilterButtons: document.querySelectorAll('.status-filter-btn'),
    facilityGrid: document.getElementById('facility-grid'),
    catalogEmpty: document.getElementById('catalog-empty'),
    btnResetFilter: document.getElementById('btn-reset-filter'),
    bookingForm: document.getElementById('booking-form'),
    inputName: document.getElementById('input-name'),
    inputNim: document.getElementById('input-nim'),
    nimHelper: document.getElementById('nim-helper'),
    inputFacility: document.getElementById('input-facility'),
    inputDate: document.getElementById('input-date'),
    inputStart: document.getElementById('input-start'),
    inputEnd: document.getElementById('input-end'),
    durationBadge: document.getElementById('duration-badge'),
    conflictBanner: document.getElementById('conflict-banner'),
    conflictText: document.getElementById('conflict-text'),
    inputPurpose: document.getElementById('input-purpose'),
    errName: document.getElementById('err-name'),
    errNim: document.getElementById('err-nim'),
    errFacility: document.getElementById('err-facility'),
    errDate: document.getElementById('err-date'),
    errTime: document.getElementById('err-time'),
    errPurpose: document.getElementById('err-purpose'),
    summaryFacilityName: document.getElementById('summary-facility-name'),
    summaryFacilityMeta: document.getElementById('summary-facility-meta'),
    summaryBorrower: document.getElementById('summary-borrower'),
    summaryNim: document.getElementById('summary-nim'),
    summaryDate: document.getElementById('summary-date'),
    summaryTime: document.getElementById('summary-time'),
    summaryDuration: document.getElementById('summary-duration'),
    confirmBanner: document.getElementById('confirm-banner'),
    confirmBannerText: document.getElementById('confirm-banner-text'),
    submissionList: document.getElementById('submission-list'),
    submissionEmpty: document.getElementById('submission-empty'),
    btnResetDemo: document.getElementById('btn-reset-demo'),
    receiptModal: document.getElementById('receipt-modal'),
    receiptTitle: document.getElementById('receipt-title'),
    modalName: document.getElementById('modal-name'),
    modalNim: document.getElementById('modal-nim'),
    modalFacility: document.getElementById('modal-facility'),
    modalDate: document.getElementById('modal-date'),
    modalTime: document.getElementById('modal-time'),
    modalPurpose: document.getElementById('modal-purpose'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnCloseModal2: document.getElementById('btn-close-modal-2'),
    btnPrintReceipt: document.getElementById('btn-print-receipt'),
    toastContainer: document.getElementById('toast-container')
  };

  /* =========================================
     Category Fallback SVG Artwork
  ========================================= */
  function getCategoryFallbackSvg(category) {
    if (category === 'Laboratorium') {
      return `
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2"></rect>
          <line x1="8" y1="21" x2="16" y2="21"></line>
          <line x1="12" y1="17" x2="12" y2="21"></line>
        </svg>
      `;
    }
    if (category === 'Proyektor') {
      return `
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="7" width="14" height="10" rx="2"></rect>
          <circle cx="11" cy="12" r="2.5"></circle>
          <path d="M16 10l6-3v10l-6-3"></path>
        </svg>
      `;
    }
    return `
      <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </svg>
    `;
  }

  /* =========================================
     Toast Notification
  ========================================= */
  function showToast(message) {
    if (!el.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2EE59D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
      <span>${escapeHtml(message)}</span>
    `;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  /* =========================================
     Schedule & Overlap Helpers
  ========================================= */
  function getBookingsForUnitAndDate(code, dateStr) {
    return state.bookings
      .filter(b => b.facilityCode === code && b.date === dateStr)
      .sort((a, b) => (timeToMinutes(a.startTime) || 0) - (timeToMinutes(b.startTime) || 0));
  }

  function findOverlap(code, dateStr, startTime, endTime) {
    const newStart = timeToMinutes(startTime);
    const newEnd = timeToMinutes(endTime);
    if (!code || !dateStr || newStart === null || newEnd === null || newEnd <= newStart) {
      return null;
    }
    return (
      state.bookings.find(b => {
        if (b.facilityCode !== code || b.date !== dateStr) return false;
        const bStart = timeToMinutes(b.startTime);
        const bEnd = timeToMinutes(b.endTime);
        return bStart !== null && bEnd !== null && newStart < bEnd && newEnd > bStart;
      }) || null
    );
  }

  /* =========================================
     1. Update Hero Summary Strip
  ========================================= */
  function renderHeroSummary() {
    const total = FACILITIES.length;
    const availableCount = FACILITIES.filter(
      f => getBookingsForUnitAndDate(f.code, state.selectedDate).length === 0
    ).length;

    if (el.heroTotalFacilities) {
      el.heroTotalFacilities.textContent = `${total} Fasilitas`;
    }
    if (el.heroAvailableUnits) {
      el.heroAvailableUnits.textContent = `${availableCount} Tersedia`;
    }
  }

  /* =========================================
     2. Render Facility Grid
  ========================================= */
  function renderFacilityGrid() {
    if (!el.facilityGrid) return;
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = FACILITIES.filter(f => {
      if (state.category !== 'Semua' && f.category !== state.category) return false;

      const bookedList = getBookingsForUnitAndDate(f.code, state.selectedDate);
      const status = bookedList.length > 0 ? 'Terjadwal' : 'Tersedia';

      if (state.statusFilter !== 'Semua Status' && status !== state.statusFilter) return false;

      if (q) {
        const hay = `${f.code} ${f.name} ${f.category} ${f.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      el.facilityGrid.innerHTML = '';
      if (el.catalogEmpty) el.catalogEmpty.hidden = false;
      return;
    }

    if (el.catalogEmpty) el.catalogEmpty.hidden = true;

    const clockSvg = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
      </svg>
    `;

    el.facilityGrid.innerHTML = filtered
      .map(f => {
        const bookedList = getBookingsForUnitAndDate(f.code, state.selectedDate);
        const hasBooking = bookedList.length > 0;
        const statusCls = hasBooking ? 'status-booked' : 'status-available';
        const statusText = hasBooking ? 'Terjadwal' : 'Tersedia';
        const scheduleSummary = hasBooking
          ? `Terpakai: ${bookedList.map(b => `${escapeHtml(b.startTime)} – ${escapeHtml(b.endTime)} WIB`).join(', ')}`
          : '07:00 – 18:00 WIB (Tersedia penuh)';

        return `
          <article class="facility-card">
            <div class="card-media">
              <div class="card-media-fallback" aria-hidden="true">
                ${getCategoryFallbackSvg(f.category)}
              </div>
              <img src="${escapeHtml(f.image)}" alt="${escapeHtml(f.name)}" loading="lazy" onerror="this.style.display='none'" />
              <div class="card-media-fade" aria-hidden="true"></div>
              <span class="card-unit-badge">${escapeHtml(f.code)}</span>
              <span class="status-pill ${statusCls}">
                <span class="status-dot"></span>
                <span>${statusText}</span>
              </span>
            </div>

            <div class="card-body">
              <div class="card-top-meta">
                <span class="card-category-micro">${escapeHtml(f.category)}</span>
                <span class="capacity-badge">${escapeHtml(f.capacity)}</span>
              </div>
              <h3 class="card-title">${escapeHtml(f.name)}</h3>
              <p class="card-spec">${escapeHtml(f.description)}</p>
              <div class="card-schedule-strip ${hasBooking ? 'has-booking' : ''}">
                ${clockSvg}
                <span>${scheduleSummary}</span>
              </div>
            </div>

            <div class="card-footer">
              <button type="button" class="btn-card-select" data-select-facility="${escapeHtml(f.code)}">
                <span>Pilih Fasilitas</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* =========================================
     3. Live Preview & Informative Validation
  ========================================= */
  function updateSummaryTicket() {
    const nameVal = el.inputName ? el.inputName.value.trim() : '';
    const nimVal = el.inputNim ? el.inputNim.value.trim() : '';
    const facCode = el.inputFacility ? el.inputFacility.value : '';
    const dateVal = el.inputDate ? el.inputDate.value : '';
    const startVal = el.inputStart ? el.inputStart.value : '';
    const endVal = el.inputEnd ? el.inputEnd.value : '';

    const facObj = FACILITIES.find(f => f.code === facCode);
    const dur = formatDuration(startVal, endVal);

    if (el.summaryFacilityName) {
      el.summaryFacilityName.textContent = facObj ? facObj.name : '-';
    }
    if (el.summaryFacilityMeta) {
      el.summaryFacilityMeta.textContent = facObj ? `${facObj.code} • ${facObj.capacity}` : '-';
    }
    if (el.summaryBorrower) {
      el.summaryBorrower.textContent = nameVal || 'Belum diisi';
      el.summaryBorrower.classList.toggle('muted', !nameVal);
    }
    if (el.summaryNim) {
      el.summaryNim.textContent = nimVal || '-';
      el.summaryNim.classList.toggle('muted', !nimVal);
    }
    if (el.summaryDate) {
      el.summaryDate.textContent = dateVal ? formatIndonesianDate(dateVal) : '-';
    }
    if (el.summaryTime) {
      el.summaryTime.textContent = startVal && endVal ? `${startVal} – ${endVal} WIB` : '-';
    }
    if (el.summaryDuration) {
      el.summaryDuration.textContent = dur || 'Waktu tidak valid';
    }
  }

  function validateForm(showAllErrors) {
    const nameVal = el.inputName ? el.inputName.value.trim() : '';
    const nimVal = el.inputNim ? el.inputNim.value.trim() : '';
    const facVal = el.inputFacility ? el.inputFacility.value : '';
    const dateVal = el.inputDate ? el.inputDate.value : '';
    const startVal = el.inputStart ? el.inputStart.value : '';
    const endVal = el.inputEnd ? el.inputEnd.value : '';
    const purposeVal = el.inputPurpose ? el.inputPurpose.value.trim() : '';

    if (el.nimHelper) {
      el.nimHelper.textContent = `${nimVal.length}/12 digit`;
      el.nimHelper.classList.toggle('valid', /^\d{10,12}$/.test(nimVal));
    }

    const startM = timeToMinutes(startVal);
    const endM = timeToMinutes(endVal);
    const isTimeValid = startM !== null && endM !== null && endM > startM;
    const isDateValid = Boolean(dateVal && dateVal >= todayStr);

    if (el.durationBadge) {
      const dur = formatDuration(startVal, endVal);
      el.durationBadge.textContent = dur ? `Durasi: ${dur}` : 'Waktu tidak valid';
      el.durationBadge.classList.toggle('invalid', !isTimeValid);
    }

    const errors = {
      name: nameVal.length >= 3 ? '' : 'Nama peminjam wajib diisi minimal 3 karakter.',
      nim: /^\d{10,12}$/.test(nimVal) ? '' : 'NIM wajib diisi dengan 10–12 digit angka yang valid.',
      facility: facVal ? '' : 'Silakan pilih fasilitas yang akan dipinjam.',
      date: isDateValid ? '' : 'Tanggal peminjaman tidak boleh berada di masa lalu.',
      time: isTimeValid ? '' : 'Jam selesai harus lebih besar dari jam mulai.',
      purpose: purposeVal.length >= 10 ? '' : 'Kolom keperluan wajib diisi minimal 10 karakter.'
    };

    const setFieldState = (errNode, inputNode, msg, forceShow) => {
      if (!errNode) return;
      if (forceShow) {
        errNode.textContent = msg;
        if (inputNode) inputNode.classList.toggle('is-invalid', Boolean(msg));
      } else {
        errNode.textContent = '';
        if (inputNode) inputNode.classList.remove('is-invalid');
      }
    };

    setFieldState(el.errName, el.inputName, errors.name, showAllErrors);
    setFieldState(el.errNim, el.inputNim, errors.nim, showAllErrors || (nimVal.length > 0 && !/^\d*$/.test(nimVal)));
    setFieldState(el.errFacility, el.inputFacility, errors.facility, showAllErrors);
    setFieldState(el.errDate, el.inputDate, errors.date, showAllErrors || (dateVal !== '' && !isDateValid));
    setFieldState(el.errPurpose, el.inputPurpose, errors.purpose, showAllErrors);

    if (el.errTime) {
      const showTimeErr = showAllErrors || !isTimeValid;
      el.errTime.textContent = showTimeErr ? errors.time : '';
      if (el.inputStart) el.inputStart.classList.toggle('is-invalid', showTimeErr && Boolean(errors.time));
      if (el.inputEnd) el.inputEnd.classList.toggle('is-invalid', showTimeErr && Boolean(errors.time));
    }

    const conflict = isDateValid && isTimeValid ? findOverlap(facVal, dateVal, startVal, endVal) : null;
    if (el.conflictBanner && el.conflictText) {
      if (conflict) {
        el.conflictBanner.hidden = false;
        el.conflictText.textContent = `Jadwal bentrok dengan pengajuan yang sudah tercatat pada pukul ${conflict.startTime} – ${conflict.endTime} WIB (${conflict.id}).`;
      } else {
        el.conflictBanner.hidden = true;
        el.conflictText.textContent = '';
      }
    }

    updateSummaryTicket();

    return (
      !errors.name &&
      !errors.nim &&
      !errors.facility &&
      !errors.date &&
      !errors.time &&
      !errors.purpose &&
      !conflict
    );
  }

  /* =========================================
     4. On-Page Submission Summary Section
  ========================================= */
  function renderSubmissionSummary() {
    if (!el.submissionList) return;

    if (state.bookings.length === 0) {
      el.submissionList.innerHTML = '';
      if (el.submissionEmpty) el.submissionEmpty.hidden = false;
      return;
    }

    if (el.submissionEmpty) el.submissionEmpty.hidden = true;

    const sorted = [...state.bookings].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    el.submissionList.innerHTML = sorted
      .map(b => {
        const fac = FACILITIES.find(f => f.code === b.facilityCode);
        const facName = fac ? fac.name : b.facilityCode;
        const statusLabel = b.status || 'Menunggu Persetujuan';

        return `
          <article class="submission-card">
            <div>
              <div class="submission-top">
                <span class="submission-code">${escapeHtml(b.id)}</span>
                <span class="status-pending-pill">
                  <span class="status-dot"></span>
                  <span>${escapeHtml(statusLabel)}</span>
                </span>
              </div>

              <h3 class="submission-facility" style="margin-top:10px;">${escapeHtml(facName)}</h3>

              <div class="submission-details" style="margin-top:8px;">
                <span>Peminjam: <strong>${escapeHtml(b.borrowerName)}</strong> (${escapeHtml(b.nim)})</span>
                <span class="mono-field">${escapeHtml(formatIndonesianDate(b.date))} &bull; ${escapeHtml(b.startTime)} – ${escapeHtml(b.endTime)} WIB</span>
                <span>Keperluan: ${escapeHtml(b.purpose)}</span>
              </div>
            </div>

            <div class="submission-actions">
              <button type="button" class="btn-link" data-view-receipt="${escapeHtml(b.id)}">Lihat Bukti</button>
              <button type="button" class="btn-cancel" data-cancel-booking="${escapeHtml(b.id)}">Batalkan Pengajuan</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* =========================================
     Receipt Modal
  ========================================= */
  function openReceiptModal(booking) {
    if (!booking || !el.receiptModal) return;
    const fac = FACILITIES.find(f => f.code === booking.facilityCode);
    const dur = formatDuration(booking.startTime, booking.endTime) || '-';

    if (el.receiptTitle) el.receiptTitle.textContent = booking.id;
    if (el.modalName) el.modalName.textContent = booking.borrowerName;
    if (el.modalNim) el.modalNim.textContent = booking.nim;
    if (el.modalFacility) {
      el.modalFacility.textContent = fac ? `${fac.name} (${fac.code} • ${fac.capacity})` : booking.facilityCode;
    }
    if (el.modalDate) el.modalDate.textContent = formatIndonesianDate(booking.date);
    if (el.modalTime) el.modalTime.textContent = `${booking.startTime} – ${booking.endTime} WIB (${dur})`;
    if (el.modalPurpose) el.modalPurpose.textContent = booking.purpose;

    el.receiptModal.classList.add('open');
  }

  function closeReceiptModal() {
    if (el.receiptModal) el.receiptModal.classList.remove('open');
  }

  function generateRequestId() {
    const year = new Date().getFullYear();
    let maxNum = 100;
    state.bookings.forEach(b => {
      const m = /^REQ-\d{4}-(\d+)$/.exec(b.id);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return `REQ-${year}-${String(maxNum + 1).padStart(3, '0')}`;
  }

  /* =========================================
     Central UI Sync
  ========================================= */
  function syncUI() {
    renderHeroSummary();
    renderFacilityGrid();
    renderSubmissionSummary();
    validateForm(false);
  }

  function initDropdown() {
    if (!el.inputFacility) return;
    el.inputFacility.innerHTML = FACILITIES.map(
      f => `<option value="${escapeHtml(f.code)}">${escapeHtml(f.name)} (${escapeHtml(f.code)})</option>`
    ).join('');
  }

  function bindEvents() {
    // Scrollspy for navbar links
    window.addEventListener('scroll', () => {
      const ids = ['beranda', 'katalog-fasilitas', 'formulir-peminjaman', 'ringkasan-pengajuan'];
      let current = ids[0];
      const y = window.scrollY + 140;
      ids.forEach(id => {
        const sec = document.getElementById(id);
        if (sec && sec.offsetTop <= y) current = id;
      });
      el.navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('data-nav') === current);
      });
    }, { passive: true });

    // Catalog Search
    if (el.catalogSearch) {
      el.catalogSearch.addEventListener('input', e => {
        state.searchQuery = e.target.value;
        renderFacilityGrid();
      });
    }

    // Category filter pills
    el.pillButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        el.pillButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.category = btn.getAttribute('data-category') || 'Semua';
        renderFacilityGrid();
      });
    });

    // Status filter pills
    el.statusFilterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        el.statusFilterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.statusFilter = btn.getAttribute('data-status') || 'Semua Status';
        renderFacilityGrid();
      });
    });

    // Catalog Date Picker
    if (el.catalogDate) {
      el.catalogDate.addEventListener('change', e => {
        const val = e.target.value;
        state.selectedDate = !val || val < todayStr ? todayStr : val;
        el.catalogDate.value = state.selectedDate;
        if (el.inputDate) el.inputDate.value = state.selectedDate;
        syncUI();
      });
    }

    // Reset filter button
    if (el.btnResetFilter) {
      el.btnResetFilter.addEventListener('click', () => {
        state.searchQuery = '';
        state.category = 'Semua';
        state.statusFilter = 'Semua Status';
        if (el.catalogSearch) el.catalogSearch.value = '';
        el.pillButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-category') === 'Semua'));
        el.statusFilterButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-status') === 'Semua Status'));
        renderFacilityGrid();
      });
    }

    // Card "Pilih Fasilitas" -> smooth scroll, pre-select facility & date, flash focus ring
    if (el.facilityGrid) {
      el.facilityGrid.addEventListener('click', e => {
        const btn = e.target.closest('[data-select-facility]');
        if (!btn) return;
        const code = btn.getAttribute('data-select-facility');
        if (el.inputFacility && code) el.inputFacility.value = code;
        if (el.inputDate) el.inputDate.value = state.selectedDate;

        validateForm(false);

        const formSec = document.getElementById('formulir-peminjaman');
        if (formSec) formSec.scrollIntoView({ behavior: 'smooth' });
        if (el.bookingForm) {
          el.bookingForm.classList.add('focus-flash');
          setTimeout(() => el.bookingForm.classList.remove('focus-flash'), 1000);
        }
      });
    }

    // Form date syncs with catalog date
    if (el.inputDate) {
      el.inputDate.addEventListener('change', e => {
        const val = e.target.value;
        if (val && val >= todayStr) {
          state.selectedDate = val;
          if (el.catalogDate) el.catalogDate.value = val;
          renderHeroSummary();
          renderFacilityGrid();
        }
        validateForm(false);
      });
    }

    // Real-time form validation & summary updates
    [el.inputName, el.inputNim, el.inputFacility, el.inputStart, el.inputEnd, el.inputPurpose].forEach(node => {
      if (!node) return;
      node.addEventListener('input', () => validateForm(false));
      node.addEventListener('change', () => validateForm(false));
    });

    // Quick-fill chips
    document.querySelectorAll('.chip-btn').forEach(chip => {
      chip.addEventListener('click', () => {
        if (!el.inputPurpose) return;
        const text = chip.getAttribute('data-chip') || '';
        const cur = el.inputPurpose.value.trim();
        if (!cur) {
          el.inputPurpose.value = `${text}: `;
        } else if (!cur.startsWith(text)) {
          el.inputPurpose.value = `${text} — ${cur}`;
        }
        el.inputPurpose.focus();
        validateForm(false);
      });
    });

    // Form submission (DOM manipulation without page reload)
    if (el.bookingForm) {
      el.bookingForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!validateForm(true)) {
          showToast('Validasi gagal: periksa pesan kesalahan pada formulir.');
          return;
        }

        const newBooking = {
          id: generateRequestId(),
          borrowerName: el.inputName.value.trim(),
          nim: el.inputNim.value.trim(),
          facilityCode: el.inputFacility.value,
          date: el.inputDate.value,
          startTime: el.inputStart.value,
          endTime: el.inputEnd.value,
          purpose: el.inputPurpose.value.trim(),
          status: 'Menunggu Persetujuan',
          createdAt: Date.now()
        };

        state.bookings.push(newBooking);
        saveBookings(state.bookings);
        state.selectedDate = newBooking.date;
        if (el.catalogDate) el.catalogDate.value = newBooking.date;

        if (el.inputName) el.inputName.value = '';
        if (el.inputNim) el.inputNim.value = '';
        if (el.inputPurpose) el.inputPurpose.value = '';

        syncUI();

        if (el.confirmBanner && el.confirmBannerText) {
          el.confirmBannerText.textContent = `Pengajuan ${newBooking.id} berhasil ditambahkan ke Ringkasan Pengajuan.`;
          el.confirmBanner.hidden = false;
        }

        showToast(`Pengajuan ${newBooking.id} berhasil dicatat`);

        const summarySec = document.getElementById('ringkasan-pengajuan');
        if (summarySec) summarySec.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // On-Page Submission Summary actions (View Receipt & Cancel Booking)
    if (el.submissionList) {
      el.submissionList.addEventListener('click', e => {
        const viewBtn = e.target.closest('[data-view-receipt]');
        if (viewBtn) {
          const id = viewBtn.getAttribute('data-view-receipt');
          const found = state.bookings.find(b => b.id === id);
          if (found) openReceiptModal(found);
          return;
        }

        const cancelBtn = e.target.closest('[data-cancel-booking]');
        if (cancelBtn) {
          const id = cancelBtn.getAttribute('data-cancel-booking');
          const idx = state.bookings.findIndex(b => b.id === id);
          if (idx !== -1) {
            state.bookings.splice(idx, 1);
            saveBookings(state.bookings);
            if (el.confirmBanner) el.confirmBanner.hidden = true;
            syncUI();
            showToast(`Pengajuan ${id} dibatalkan dan unit kembali tersedia`);
          }
        }
      });
    }

    // Reset Demo button
    if (el.btnResetDemo) {
      el.btnResetDemo.addEventListener('click', () => {
        state.bookings = getSeedBookings();
        saveBookings(state.bookings);
        if (el.confirmBanner) el.confirmBanner.hidden = true;
        syncUI();
        showToast('Data demo telah dipulihkan ke kondisi awal');
      });
    }

    // Receipt Modal controls
    if (el.btnCloseModal) el.btnCloseModal.addEventListener('click', closeReceiptModal);
    if (el.btnCloseModal2) el.btnCloseModal2.addEventListener('click', closeReceiptModal);
    if (el.receiptModal) {
      el.receiptModal.addEventListener('click', e => {
        if (e.target === el.receiptModal) closeReceiptModal();
      });
    }
    if (el.btnPrintReceipt) {
      el.btnPrintReceipt.addEventListener('click', () => window.print());
    }

    // Escape closes modal
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && el.receiptModal && el.receiptModal.classList.contains('open')) {
        closeReceiptModal();
      }
    });
  }

  function init() {
    initDropdown();
    if (el.catalogDate) {
      el.catalogDate.min = todayStr;
      el.catalogDate.value = todayStr;
    }
    if (el.inputDate) {
      el.inputDate.min = todayStr;
      el.inputDate.value = todayStr;
    }
    bindEvents();
    syncUI();
  }

  init();
})();
