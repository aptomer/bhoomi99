/**
 * Bhoomi99 - Admin Operations Module
 * 1. Registered Users & Geographic Breakdown (Region, Taluk, Village, Pincode)
 * 2. Property Click Analytics (Per Hour, Per Day, Per Week)
 * 3. Rating-Based Push Notification Sender & Delivery Logs
 * 4. Property Legal Verification Queue
 */

const BhoomiAdmin = {
  properties: [],
  users: [],
  clicks: [],
  pushLogs: [],
  clickChart: null,

  init: function() {
    this.loadAdminData();
    this.renderStats();
    this.renderUsersTable();
    this.renderClickAnalytics('hourly');
    this.renderPushTargetsPreview();
    this.renderPushLogs();
    this.renderListingsTable();
    this.bindEvents();
  },

  loadAdminData: function() {
    const customProps = JSON.parse(localStorage.getItem('bhoomi_custom_properties') || '[]');
    this.properties = [...customProps, ...(BhoomiApp.properties || [])];
    this.users = JSON.parse(localStorage.getItem('bhoomi_users_directory') || '[]');
    this.clicks = JSON.parse(localStorage.getItem('bhoomi_clicks') || '[]');
    this.pushLogs = JSON.parse(localStorage.getItem('bhoomi_push_logs') || '[]');

    if (this.pushLogs.length === 0) {
      this.pushLogs = [
        {
          id: 'push-1',
          targetName: 'Manjunath Bhat',
          targetRating: 4.90,
          filterUsed: 'Rating 4.50 - 5.00 (Buyer)',
          title: 'New Highlighted RTC + E-Swathu Land in Honnavar',
          body: '2.25 Acre riverfront Arecanut farm with verified RTC, Mutation, Family Tree & House No is now live.',
          sentAt: new Date(Date.now() - 3600 * 1000).toISOString(),
          status: 'Delivered'
        }
      ];
      localStorage.setItem('bhoomi_push_logs', JSON.stringify(this.pushLogs));
    }
  },

  bindEvents: function() {
    ['pushMinRating', 'pushMaxRating', 'pushRoleFilter', 'pushIndividualUser'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => this.renderPushTargetsPreview());
        el.addEventListener('change', () => this.renderPushTargetsPreview());
      }
    });

    const pushForm = document.getElementById('adminPushForm');
    if (pushForm) {
      pushForm.addEventListener('submit', (e) => this.sendRatingBasedPush(e));
    }
  },

  renderStats: function() {
    const totalProps = this.properties.length;
    const highlightedProps = this.properties.filter(p => LandUtils.isHighlightedProperty(p)).length;
    const totalClicks = this.clicks.length;
    const totalUsers = this.users.length;

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.innerText = val;
    };

    setVal('statTotalListings', totalProps);
    setVal('statHighlightedCount', highlightedProps);
    setVal('statTotalClicks', totalClicks);
    setVal('statTotalUsers', totalUsers);
  },

  // ----------------- 1. Registered Users & Geographic Breakdown -----------------
  renderUsersTable: function() {
    const tbody = document.getElementById('adminUsersTableBody');
    const indSelect = document.getElementById('pushIndividualUser');
    if (indSelect) {
      indSelect.innerHTML = `<option value="">-- Filter by Rating Range Below --</option>` +
        this.users.filter(u => u.role !== 'Admin').map(u =>
          `<option value="${u.id}">${u.name} (${u.role} • ★ ${Number(u.rating).toFixed(2)} • ${u.taluk})</option>`
        ).join('');
    }
    if (!tbody) return;

    tbody.innerHTML = this.users.map(u => `
      <tr>
        <td>
          <strong>${u.name}</strong>
          <div style="font-size:0.75rem; color:var(--text-muted);">${u.phone}</div>
        </td>
        <td><span class="seller-role-pill">${u.role}</span></td>
        <td><strong style="color:var(--gold);">★ ${Number(u.rating).toFixed(2)}</strong></td>
        <td>${u.region}</td>
        <td>${u.taluk}</td>
        <td>${u.village}</td>
        <td><strong>${u.pincode}</strong></td>
        <td>
          ${u.hasPush
            ? `<span class="legal-pill"><i class="fa-solid fa-bell"></i> Subscribed</span>`
            : `<span class="legal-pill missing">No Token</span>`}
        </td>
      </tr>
    `).join('');
  },

  // ----------------- 2. Property Click Analytics (Hour / Day / Week) -----------------
  renderClickAnalytics: function(granularity = 'hourly') {
    document.querySelectorAll('.click-granularity-btn').forEach(btn => {
      btn.classList.toggle('btn-primary', btn.getAttribute('data-granularity') === granularity);
      btn.classList.toggle('btn-outline', btn.getAttribute('data-granularity') !== granularity);
    });

    const buckets = {};
    const now = new Date();

    this.clicks.forEach(c => {
      const dt = new Date(c.clickedAt);
      let key = '';
      if (granularity === 'hourly') {
        if (now - dt > 24 * 3600 * 1000) return;
        key = dt.toISOString().slice(0, 13) + ':00';
      } else if (granularity === 'daily') {
        if (now - dt > 30 * 24 * 3600 * 1000) return;
        key = dt.toISOString().slice(0, 10);
      } else {
        const weekStart = new Date(dt);
        weekStart.setUTCDate(dt.getUTCDate() - dt.getUTCDay());
        key = 'Week of ' + weekStart.toISOString().slice(0, 10);
      }
      buckets[key] = (buckets[key] || 0) + 1;
    });

    const labels = Object.keys(buckets).sort();
    const counts = labels.map(l => buckets[l]);

    const summaryEl = document.getElementById('clickAnalyticsSummary');
    if (summaryEl) {
      const totalInWindow = counts.reduce((a, b) => a + b, 0);
      summaryEl.innerText = `${totalInWindow} clicks recorded (${granularity.toUpperCase()} breakdown)`;
    }

    const tbody = document.getElementById('clickAnalyticsTableBody');
    if (tbody) {
      tbody.innerHTML = labels.map((lbl, idx) => `
        <tr>
          <td><strong>${lbl}</strong></td>
          <td><span class="badge badge-top-ad">${counts[idx]} clicks</span></td>
        </tr>
      `).join('') || '<tr><td colspan="2" style="color:var(--text-muted);">No clicks in this window yet.</td></tr>';
    }

    const canvas = document.getElementById('clickAnalyticsChart');
    if (canvas && typeof Chart !== 'undefined') {
      if (this.clickChart) this.clickChart.destroy();
      this.clickChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: `Property Clicks (${granularity})`,
            data: counts,
            backgroundColor: '#047857',
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
      });
    }
  },

  // ----------------- 3. Rating-Based Push Notifications -----------------
  getMatchingPushUsers: function() {
    const minRating = parseFloat(document.getElementById('pushMinRating')?.value ?? 0);
    const maxRating = parseFloat(document.getElementById('pushMaxRating')?.value ?? 5);
    const roleFilter = document.getElementById('pushRoleFilter')?.value || 'All';
    const indId = document.getElementById('pushIndividualUser')?.value;

    return this.users.filter(u => {
      if (u.role === 'Admin') return false;
      if (indId) return String(u.id) === String(indId);
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      const r = Number(u.rating);
      return r >= minRating && r <= maxRating;
    });
  },

  renderPushTargetsPreview: function() {
    const targets = this.getMatchingPushUsers();
    const box = document.getElementById('pushTargetPreviewBox');
    if (!box) return;

    if (targets.length === 0) {
      box.innerHTML = `<span style="color:var(--danger); font-weight:700;">0 users match this rating filter.</span>`;
      return;
    }

    box.innerHTML = `
      <div style="font-size:0.8rem; font-weight:700; color:var(--primary-dark); margin-bottom:0.4rem;">
        Matching Users (${targets.length}):
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
        ${targets.map(u => `
          <span class="legal-pill">${u.name} (${u.role} • ★ ${Number(u.rating).toFixed(2)})</span>
        `).join('')}
      </div>
    `;
  },

  sendRatingBasedPush: function(e) {
    e.preventDefault();
    const title = document.getElementById('pushTitle')?.value.trim();
    const body = document.getElementById('pushBody')?.value.trim();
    if (!title || !body) return;

    const minRating = document.getElementById('pushMinRating')?.value || '0';
    const maxRating = document.getElementById('pushMaxRating')?.value || '5';
    const roleFilter = document.getElementById('pushRoleFilter')?.value || 'All';
    const indId = document.getElementById('pushIndividualUser')?.value;

    const targets = this.getMatchingPushUsers();
    if (targets.length === 0) {
      alert('No users match the selected rating filter.');
      return;
    }

    const filterDesc = indId
      ? `Individual User #${indId}`
      : `Rating ${minRating} - ${maxRating} (${roleFilter})`;

    targets.forEach(u => {
      this.pushLogs.unshift({
        id: 'push-' + Date.now() + '-' + u.id,
        targetName: u.name,
        targetRating: u.rating,
        filterUsed: filterDesc,
        title,
        body,
        sentAt: new Date().toISOString(),
        status: u.hasPush ? 'Delivered' : 'Sent'
      });
    });

    localStorage.setItem('bhoomi_push_logs', JSON.stringify(this.pushLogs));
    this.renderPushLogs();
    BhoomiApp.showToast(`Push Notification dispatched to ${targets.length} user(s) [${filterDesc}]`, 'success');
  },

  renderPushLogs: function() {
    const tbody = document.getElementById('adminPushLogsBody');
    if (!tbody) return;

    tbody.innerHTML = this.pushLogs.slice(0, 25).map(log => `
      <tr>
        <td>
          <strong>${log.targetName}</strong>
          <div style="font-size:0.75rem; color:var(--gold); font-weight:700;">★ ${Number(log.targetRating).toFixed(2)}</div>
        </td>
        <td><span class="badge" style="background:#eff6ff; color:#1d4ed8;">${log.filterUsed}</span></td>
        <td>
          <strong>${log.title}</strong>
          <div style="font-size:0.78rem; color:var(--text-muted);">${log.body}</div>
        </td>
        <td><span class="legal-pill">${log.status}</span></td>
        <td style="font-size:0.75rem; color:var(--text-muted);">${new Date(log.sentAt).toLocaleString('en-IN')}</td>
      </tr>
    `).join('');
  },

  // ----------------- 4. Property Legal Verification Table -----------------
  renderListingsTable: function() {
    const tbody = document.getElementById('adminListingsTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.properties.map(p => {
      const isHighlighted = LandUtils.isHighlightedProperty(p);
      return `
        <tr>
          <td>
            <strong>${p.title}</strong>
            <div style="font-size:0.75rem; color:var(--text-muted);">${p.village || ''}, ${p.taluk || p.place}, ${p.region || p.district} (${p.pincode})</div>
          </td>
          <td>
            <div>${p.price_display || LandUtils.formatINR(p.price, true)}</div>
            <div style="font-size:0.75rem; color:var(--text-muted);">${LandUtils.formatArea(p.area_sqft, 'acre')}</div>
          </td>
          <td>
            <div style="display:flex; flex-wrap:wrap; gap:3px;">
              <span class="legal-pill ${p.rtc_flag ? '' : 'missing'}">RTC</span>
              <span class="legal-pill ${p.mutation_flag ? '' : 'missing'}">MR</span>
              <span class="legal-pill ${p.family_tree_flag ? '' : 'missing'}">Tree</span>
              <span class="legal-pill ${p.non_agri_eswathu_flag ? '' : 'missing'}">E-Swathu</span>
              <span class="legal-pill ${p.house_number ? '' : 'missing'}">House</span>
            </div>
          </td>
          <td>
            ${isHighlighted
              ? '<span class="badge badge-featured">Highlighted (5/5)</span>'
              : '<span class="badge" style="background:#e2e8f0; color:#475569;">Standard</span>'}
          </td>
          <td>
            <button class="btn btn-outline btn-sm" onclick="window.open('property-detail.html?id=${p.id}', '_blank')">View</button>
          </td>
        </tr>
      `;
    }).join('');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('propertiesLoaded', () => BhoomiAdmin.init());
  BhoomiAdmin.init();
});
