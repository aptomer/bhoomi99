/**
 * Bhoomi99 (ಭೂಮಿ99) - Core Application Logic, RBAC & State Engine
 * Supports Guest, Buyer, Seller, and Admin roles + Unit Conversion + Click Telemetry
 */

const BhoomiApp = {
  i18n: {
    en: {
      siteTitle: "Bhoomi99",
      tagline: "Karnataka Land & Agricultural Exchange",
      heroTitle: "Find Verified Land & Homes Across Karnataka",
      heroSubtitle: "Explore surveyed agricultural lands, E-Swathu 11A/11B approved plots, and prime coastal properties with RTC, Mutation, Family Tree & GPS Pin verification.",
      searchPlaceholder: "Enter Place, Village, Pincode or Survey No...",
      buyLand: "Residential Plots",
      buyHomes: "Houses & Villas",
      agricultural: "Agricultural & Plantations",
      commercial: "Commercial NH Plots",
      verifiedOnly: "Highlighted 5/5 Legal Only",
      budget: "Budget Range",
      propertyType: "Property Type",
      searchBtn: "Search Properties",
      postPropertyBtn: "+ Post Property",
      loginBtn: "Login / Register",
      leadSuccessToast: "Lead Dispatched! Seller notified via SMS & WhatsApp.",
      verifiedBadge: "Verified RTC/MR",
      surveyNoLabel: "Survey No",
      khataLabel: "Khata Type",
      facingLabel: "Facing",
      contactSeller: "Contact Seller",
      whatsappSeller: "WhatsApp",
      callSeller: "Call Now",
      footerDesc: "Bhoomi99 is Karnataka's cadastral-verified property marketplace backed by Microsoft SQL Server, supporting RTC/Pahani, Mutation, Family Tree, E-Swathu, House Number, GPS Pin, and Border Trees."
    },
    kn: {
      siteTitle: "ಭೂಮಿ99",
      tagline: "ಕರ್ನಾಟಕದ ಆಸ್ತಿ ಮತ್ತು ಕೃಷಿ ಜಮೀನು ತಾಣ",
      heroTitle: "ಕರ್ನಾಟಕದ ಪರಿಶೀಲಿಸಿದ ಜಮೀನು ಮತ್ತು ಮನೆಗಳನ್ನು ಹುಡುಕಿ",
      heroSubtitle: "ಉತ್ತರ ಕನ್ನಡ, ಉಡುಪಿ ಸೇರಿದಂತೆ ರಾಜ್ಯಾದ್ಯಂತ ಆರ್‌ಟಿಸಿ, ಮ್ಯುಟೇಶನ್, ವಂಶವೃಕ್ಷ, ಇ-ಸ್ವತ್ತು ಮತ್ತು ಜಿಪಿಎಸ್ ಪಿನ್ ಪರಿಶೀಲಿಸಿದ ವಿಶ್ವಾಸಾರ್ಹ ಆಸ್ತಿಗಳು.",
      searchPlaceholder: "ಸ್ಥಳ, ಗ್ರಾಮ, ಪಿನ್‌ಕೋಡ್ ಅಥವಾ ಸರ್ವೆ ನಂ ನಮೂದಿಸಿ...",
      buyLand: "ವಸತಿ ನಿವೇಶನ",
      buyHomes: "ಮನೆ ಮತ್ತು ವಿಲ್ಲಾಗಳು",
      agricultural: "ಕೃಷಿ ಭೂಮಿ & ಅಡಿಕೆ ತೋಟ",
      commercial: "ವಾಣಿಜ್ಯ ಹೆದ್ದಾರಿ ಜಮೀನು",
      verifiedOnly: "5/5 ಕಾನೂನುಬದ್ಧ ಆಸ್ತಿಗಳು ಮಾತ್ರ",
      budget: "ಬಜೆಟ್ ವ್ಯಾಪ್ತಿ",
      propertyType: "ಆಸ್ತಿಯ ವಿಧ",
      searchBtn: "ಹುಡುಕಿ",
      postPropertyBtn: "+ ಆಸ್ತಿ ಸೇರಿಸಿ",
      loginBtn: "ಲಾಗಿನ್ / ನೋಂದಣಿ",
      leadSuccessToast: "ವಿವರ ರವಾನಿಸಲಾಗಿದೆ! ಮಾರಾಟಗಾರರಿಗೆ SMS ಮತ್ತು WhatsApp ಕಳುಹಿಸಲಾಗಿದೆ.",
      verifiedBadge: "ಪರಿಶೀಲಿತ RTC/MR",
      surveyNoLabel: "ಸರ್ವೆ ನಂ",
      khataLabel: "ಖಾತಾ ವಿಧ",
      facingLabel: "ದಿಕ್ಕು",
      contactSeller: "ಸಂಪರ್ಕಿಸಿ",
      whatsappSeller: "ವಾಟ್ಸಾಪ್",
      callSeller: "ಕರೆ ಮಾಡಿ",
      footerDesc: "ಭೂಮಿ99 ಕರ್ನಾಟಕದ ಕೃಷಿ, ವಸತಿ ಮತ್ತು ವಾಣಿಜ್ಯ ಜಮೀನು ವಹಿವಾಟುಗಳಿಗೆ ಅಧಿಕೃತ ಪಹಣಿ, ಮ್ಯುಟೇಶನ್, ವಂಶವೃಕ್ಷ ಮತ್ತು ಇ-ಸ್ವತ್ತು ಖಚಿತತೆ ನೀಡುವ ವೇದಿಕೆಯಾಗಿದೆ."
    }
  },

  currentLang: 'en',
  currentUnit: 'acre', // 'sqft' | 'gunta' | 'acre'
  properties: [],
  user: null, // null => Guest role
  apiBaseUrl: '/api',

  init: function() {
    this.loadLang();
    this.loadUnit();
    this.loadUserData();
    this.seedDefaultAnalyticsIfEmpty();
    this.loadProperties();
    this.renderHeaderLogo();
    this.bindGlobalEvents();
  },

  getCurrentRole: function() {
    return (this.user && this.user.role) ? this.user.role : 'Guest';
  },

  loadLang: function() {
    const saved = localStorage.getItem('bhoomi_lang');
    if (saved === 'en' || saved === 'kn') this.currentLang = saved;
    document.documentElement.lang = this.currentLang;
    document.body.classList.toggle('lang-kn', this.currentLang === 'kn');
    this.updateLanguageUI();
  },

  setLanguage: function(lang) {
    this.currentLang = lang;
    localStorage.setItem('bhoomi_lang', lang);
    document.documentElement.lang = lang;
    document.body.classList.toggle('lang-kn', lang === 'kn');
    this.updateLanguageUI();
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
  },

  updateLanguageUI: function() {
    const dict = this.i18n[this.currentLang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        if (el.tagName === 'INPUT' && el.getAttribute('placeholder')) {
          el.setAttribute('placeholder', dict[key]);
        } else {
          el.textContent = dict[key];
        }
      }
    });
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === this.currentLang);
    });
  },

  loadUnit: function() {
    const saved = localStorage.getItem('bhoomi_unit');
    if (saved === 'sqft' || saved === 'gunta' || saved === 'acre') {
      this.currentUnit = saved;
    }
    this.updateUnitUI();
  },

  setUnit: function(unit) {
    if (!['sqft', 'gunta', 'acre'].includes(unit)) return;
    this.currentUnit = unit;
    localStorage.setItem('bhoomi_unit', unit);
    this.updateUnitUI();
    window.dispatchEvent(new CustomEvent('unitChanged', { detail: { unit } }));
  },

  updateUnitUI: function() {
    document.querySelectorAll('.unit-toggle-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-unit') === this.currentUnit);
    });
  },

  loadUserData: function() {
    const raw = localStorage.getItem('bhoomi_user');
    if (raw) {
      try {
        this.user = JSON.parse(raw);
      } catch {
        this.user = null;
      }
    }
    this.renderUserAuthUI();
  },

  renderUserAuthUI: function() {
    const authContainer = document.getElementById('navAuthBox');
    if (!authContainer) return;

    if (this.user && this.user.role !== 'Guest') {
      authContainer.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <button type="button" class="role-switcher-pill" onclick="BhoomiApp.openLoginModal()" title="Switch Account / Role">
            <i class="fa-solid fa-user-shield"></i>
            <span>${this.user.name} (${this.user.role})</span>
          </button>
          <button class="btn btn-outline btn-sm" onclick="BhoomiApp.logout()" title="Logout to Guest">
            <i class="fa-solid fa-right-from-bracket"></i>
          </button>
        </div>
      `;
    } else {
      authContainer.innerHTML = `
        <button class="btn btn-outline btn-sm" onclick="BhoomiApp.openLoginModal()">
          <i class="fa-regular fa-user"></i>
          <span>Guest • Login / Register</span>
        </button>
      `;
    }
  },

  /**
   * RBAC Gate for Guest users attempting Buyer/Seller/Admin actions
   */
  requireAuth: function(allowedRoles = ['Buyer', 'Seller', 'Admin'], actionName = 'perform this action') {
    const role = this.getCurrentRole();
    if (role === 'Guest' || !allowedRoles.includes(role)) {
      this.showToast(`Please log in as ${allowedRoles.join(' or ')} to ${actionName}.`, 'lead');
      this.openLoginModal(allowedRoles[0]);
      return false;
    }
    return true;
  },

  loadProperties: async function() {
    try {
      const customPropsRaw = localStorage.getItem('bhoomi_custom_properties');
      const customProps = customPropsRaw ? JSON.parse(customPropsRaw) : [];

      const res = await fetch('data/properties.json');
      if (res.ok) {
        const seedProps = await res.json();
        this.properties = [...customProps, ...seedProps];
      } else {
        this.properties = customProps;
      }
    } catch (err) {
      console.warn("Using cached properties:", err);
      const customPropsRaw = localStorage.getItem('bhoomi_custom_properties');
      this.properties = customPropsRaw ? JSON.parse(customPropsRaw) : [];
    }

    // Apply persisted view increments & reviews
    const statsRaw = localStorage.getItem('bhoomi_prop_stats');
    if (statsRaw) {
      const stats = JSON.parse(statsRaw);
      this.properties.forEach(p => {
        if (stats[p.id]) {
          p.property_views = (p.property_views || 0) + (stats[p.id].extraViews || 0);
          if (stats[p.id].reviews && stats[p.id].reviews.length > 0) {
            p.reviews = [...stats[p.id].reviews, ...(p.reviews || [])];
            const sum = p.reviews.reduce((acc, r) => acc + Number(r.rating), 0);
            p.property_rating = Number((sum / p.reviews.length).toFixed(2));
            p.lord_reviews_count = p.reviews.filter(r => r.is_lord_review).length;
          }
        }
      });
    }

    window.dispatchEvent(new CustomEvent('propertiesLoaded', { detail: { properties: this.properties } }));
  },

  /**
   * Record timestamped Property Click (Hourly, Daily, Weekly Analytics)
   */
  recordPropertyClick: function(propId) {
    const clicksRaw = localStorage.getItem('bhoomi_clicks') || '[]';
    const clicks = JSON.parse(clicksRaw);
    clicks.push({
      propertyId: propId,
      userId: this.user ? this.user.id : null,
      role: this.getCurrentRole(),
      clickedAt: new Date().toISOString()
    });
    localStorage.setItem('bhoomi_clicks', JSON.stringify(clicks));

    const statsRaw = localStorage.getItem('bhoomi_prop_stats') || '{}';
    const stats = JSON.parse(statsRaw);
    if (!stats[propId]) stats[propId] = { extraViews: 0, reviews: [] };
    stats[propId].extraViews += 1;
    localStorage.setItem('bhoomi_prop_stats', JSON.stringify(stats));
  },

  seedDefaultAnalyticsIfEmpty: function() {
    if (!localStorage.getItem('bhoomi_clicks')) {
      const now = Date.now();
      const hour = 3600 * 1000;
      const day = 24 * hour;
      const seedClicks = [
        { propertyId: 'prop-101', role: 'Buyer', clickedAt: new Date(now - 0.5 * hour).toISOString() },
        { propertyId: 'prop-101', role: 'Guest', clickedAt: new Date(now - 1.5 * hour).toISOString() },
        { propertyId: 'prop-102', role: 'Buyer', clickedAt: new Date(now - 2 * hour).toISOString() },
        { propertyId: 'prop-102', role: 'Guest', clickedAt: new Date(now - 4 * hour).toISOString() },
        { propertyId: 'prop-103', role: 'Buyer', clickedAt: new Date(now - 6 * hour).toISOString() },
        { propertyId: 'prop-101', role: 'Buyer', clickedAt: new Date(now - 1 * day).toISOString() },
        { propertyId: 'prop-102', role: 'Guest', clickedAt: new Date(now - 2 * day).toISOString() },
        { propertyId: 'prop-104', role: 'Buyer', clickedAt: new Date(now - 3 * day).toISOString() },
        { propertyId: 'prop-101', role: 'Guest', clickedAt: new Date(now - 5 * day).toISOString() },
        { propertyId: 'prop-101', role: 'Buyer', clickedAt: new Date(now - 9 * day).toISOString() },
        { propertyId: 'prop-103', role: 'Guest', clickedAt: new Date(now - 14 * day).toISOString() }
      ];
      localStorage.setItem('bhoomi_clicks', JSON.stringify(seedClicks));
    }

    if (!localStorage.getItem('bhoomi_users_directory')) {
      const seedUsers = [
        { id: 1, name: 'Admin Coordinator', phone: '+918023456789', role: 'Admin', rating: 5.0, region: 'Uttara Kannada', taluk: 'Honnavar', village: 'Kasarkod', pincode: '581334', hasPush: true },
        { id: 2, name: 'Ganesh Hegde', phone: '+919845012345', role: 'Seller', rating: 4.85, region: 'Uttara Kannada', taluk: 'Honnavar', village: 'Kasarkod', pincode: '581334', hasPush: true },
        { id: 3, name: 'Prashanth Shetty', phone: '+919731234567', role: 'Seller', rating: 4.65, region: 'Udupi', taluk: 'Udupi', village: 'Malpe', pincode: '576108', hasPush: true },
        { id: 4, name: 'Mohd. Ismail', phone: '+919448098765', role: 'Seller', rating: 4.10, region: 'Uttara Kannada', taluk: 'Bhatkal', village: 'Mavalli', pincode: '581320', hasPush: true },
        { id: 5, name: 'Manjunath Bhat', phone: '+919980112233', role: 'Buyer', rating: 4.90, region: 'Uttara Kannada', taluk: 'Sirsi', village: 'Banavasi', pincode: '581318', hasPush: true },
        { id: 6, name: 'Kavitha Rao', phone: '+919449887766', role: 'Buyer', rating: 4.30, region: 'Udupi', taluk: 'Kundapura', village: 'Trasi', pincode: '576235', hasPush: true },
        { id: 7, name: 'Suresh Nayak', phone: '+919844332211', role: 'Buyer', rating: 3.40, region: 'Dakshina Kannada', taluk: 'Mangaluru', village: 'Surathkal', pincode: '575014', hasPush: true },
        { id: 8, name: 'Raghavendra Pai', phone: '+919448223344', role: 'Buyer', rating: 2.75, region: 'Uttara Kannada', taluk: 'Kumta', village: 'Mirjan', pincode: '581333', hasPush: false }
      ];
      localStorage.setItem('bhoomi_users_directory', JSON.stringify(seedUsers));
    }
  },

  renderHeaderLogo: function() {
    document.querySelectorAll('.brand-logo').forEach(el => {
      el.innerHTML = `
        <svg class="logo-icon-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="100" height="100" rx="20" fill="#047857"/>
          <path d="M22 68L50 24L78 68H22Z" stroke="#FDE047" stroke-width="6" stroke-linejoin="round" fill="rgba(253, 224, 71, 0.15)"/>
          <path d="M50 24V68" stroke="#FDE047" stroke-width="4" stroke-dasharray="4 4"/>
          <path d="M36 50H64" stroke="#FDE047" stroke-width="4"/>
          <circle cx="50" cy="50" r="7" fill="#ffffff"/>
          <circle cx="50" cy="50" r="3" fill="#047857"/>
        </svg>
        <div class="brand-names">
          <div class="brand-title">Bhoomi<span>99</span></div>
          <div class="brand-tagline">ಭೂಮಿ99 • Karnataka Land Exchange</div>
        </div>
      `;
    });
  },

  bindGlobalEvents: function() {
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => this.setLanguage(btn.getAttribute('data-lang')));
    });

    document.querySelectorAll('.unit-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => this.setUnit(btn.getAttribute('data-unit')));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
      }
    });
  },

  // ----------------- Gated Seller Contact & Lead Modal -----------------
  openLeadModal: function(propId) {
    if (!this.requireAuth(['Buyer', 'Seller', 'Admin'], 'contact the seller')) return;

    const prop = this.properties.find(p => p.id === propId);
    if (!prop) return;

    let modal = document.getElementById('leadModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'leadModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    const rates = window.LandUtils ? LandUtils.calculateRates(prop.price, prop.area_sqft) : null;

    modal.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <div>
            <div style="font-size:0.75rem; text-transform:uppercase; color:var(--primary); font-weight:700;">
              Verified Seller Contact
            </div>
            <div class="modal-title">${prop.title}</div>
          </div>
          <button class="modal-close-btn" onclick="document.getElementById('leadModal').classList.remove('active')">&times;</button>
        </div>
        <div class="modal-body">
          <div style="background:var(--bg-body); padding:0.85rem; border-radius:var(--radius-md); margin-bottom:1.25rem; font-size:0.85rem;">
            <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
              <span style="color:var(--text-muted);">Seller:</span>
              <strong>${prop.seller_name} (${prop.seller_phone})</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
              <span style="color:var(--text-muted);">Location & Survey:</span>
              <strong>${prop.village}, ${prop.taluk} • Survey ${prop.survey_no}</strong>
            </div>
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--text-muted);">Quoted Price:</span>
              <strong style="color:var(--primary-dark);">${prop.price_display} ${rates && rates.valid ? '(' + rates.formatted.gunta + ')' : ''}</strong>
            </div>
          </div>

          <form id="leadContactForm" onsubmit="BhoomiApp.submitLead(event, '${prop.id}')">
            <div class="form-group">
              <label class="form-label">Your Full Name *</label>
              <input type="text" id="leadName" class="form-control" required value="${this.user ? this.user.name : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Mobile Number *</label>
              <input type="tel" id="leadPhone" class="form-control" required value="${this.user ? this.user.phone.replace('+91','') : ''}">
            </div>
            <div class="form-group">
              <label class="form-label">Inquiry Note</label>
              <textarea id="leadMessage" class="form-control" rows="2">Interested in Survey No: ${prop.survey_no} (${prop.village}, ${prop.taluk}). Please share RTC & Mutation copies.</textarea>
            </div>
            <div style="display:flex; flex-direction:column; gap:0.65rem;">
              <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">
                <i class="fa-solid fa-paper-plane"></i> Send Inquiry to Seller
              </button>
              <button type="button" class="btn btn-whatsapp btn-lg" onclick="BhoomiApp.directWhatsAppConnect('${prop.id}')" style="width:100%;">
                <i class="fa-brands fa-whatsapp"></i> WhatsApp Seller Directly
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    modal.classList.add('active');
  },

  submitLead: function(e, propId) {
    e.preventDefault();
    const prop = this.properties.find(p => p.id === propId);
    if (!prop) return;

    const leads = JSON.parse(localStorage.getItem('bhoomi_leads') || '[]');
    leads.unshift({
      id: 'lead-' + Date.now(),
      property_id: prop.id,
      property_title: prop.title,
      survey_no: prop.survey_no,
      place: prop.taluk,
      seller_name: prop.seller_name,
      seller_phone: prop.seller_phone,
      buyer_name: document.getElementById('leadName')?.value || this.user?.name || 'Buyer',
      buyer_phone: document.getElementById('leadPhone')?.value || this.user?.phone || '',
      platform_commission: 500,
      created_at: new Date().toISOString()
    });
    localStorage.setItem('bhoomi_leads', JSON.stringify(leads));

    document.getElementById('leadModal')?.classList.remove('active');
    this.showToast(`Inquiry sent to ${prop.seller_name}. SMS & WhatsApp alert dispatched!`, 'lead');
  },

  directWhatsAppConnect: function(propId) {
    if (!this.requireAuth(['Buyer', 'Seller', 'Admin'], 'connect via WhatsApp')) return;
    const prop = this.properties.find(p => p.id === propId);
    if (!prop) return;
    const text = encodeURIComponent(
      `Hello ${prop.seller_name}, I saw your listing on Bhoomi99:\n` +
      `*${prop.title}*\nLocation: ${prop.village}, ${prop.taluk} (${prop.pincode})\n` +
      `Survey No: ${prop.survey_no}\nQuoted Price: ${prop.price_display}`
    );
    const phoneClean = prop.seller_phone.replace(/\D/g, '');
    window.open(`https://wa.me/${phoneClean}?text=${text}`, '_blank');
  },

  // ----------------- Role-Based Login & Registration Modal -----------------
  selectedAuthRole: 'Buyer',

  openLoginModal: function(defaultRole = 'Buyer') {
    this.selectedAuthRole = defaultRole;
    let modal = document.getElementById('authModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'authModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <div class="modal-title">Account & Role Access (Buyer / Seller)</div>
          <button class="modal-close-btn" onclick="document.getElementById('authModal').classList.remove('active')">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Select Role</label>
            <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:0.5rem;">
              <button type="button" class="btn ${defaultRole === 'Buyer' ? 'btn-primary' : 'btn-outline'} btn-sm role-btn-opt" data-role="Buyer" onclick="BhoomiApp.selectAuthRole('Buyer', this)">Buyer</button>
              <button type="button" class="btn ${defaultRole === 'Seller' ? 'btn-primary' : 'btn-outline'} btn-sm role-btn-opt" data-role="Seller" onclick="BhoomiApp.selectAuthRole('Seller', this)">Seller</button>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Full Name *</label>
              <input type="text" id="authName" class="form-control" value="Manjunath Bhat">
            </div>
            <div class="form-group">
              <label class="form-label">Mobile Number *</label>
              <input type="tel" id="authMobile" class="form-control" value="9980112233">
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Region</label>
              <input type="text" id="authRegion" class="form-control" value="Uttara Kannada">
            </div>
            <div class="form-group">
              <label class="form-label">Taluk</label>
              <input type="text" id="authTaluk" class="form-control" value="Honnavar">
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Village</label>
              <input type="text" id="authVillage" class="form-control" value="Kasarkod">
            </div>
            <div class="form-group">
              <label class="form-label">Pincode</label>
              <input type="text" id="authPincode" class="form-control" value="581334">
            </div>
          </div>

          <button type="button" class="btn btn-primary btn-lg" style="width:100%; margin-top:0.5rem;" onclick="BhoomiApp.completeLogin()">
            Sign In / Register as <span id="selectedRoleText">${defaultRole}</span>
          </button>
        </div>
      </div>
    `;

    modal.classList.add('active');
  },

  selectAuthRole: function(role, btn) {
    this.selectedAuthRole = role;
    document.querySelectorAll('.role-btn-opt').forEach(b => {
      b.classList.remove('btn-primary');
      b.classList.add('btn-outline');
    });
    btn.classList.remove('btn-outline');
    btn.classList.add('btn-primary');
    const txt = document.getElementById('selectedRoleText');
    if (txt) txt.innerText = role;
  },

  completeLogin: function() {
    const name = document.getElementById('authName')?.value.trim() || 'Registered User';
    const phone = '+91' + (document.getElementById('authMobile')?.value.trim() || '9980112233');
    const region = document.getElementById('authRegion')?.value.trim() || 'Uttara Kannada';
    const taluk = document.getElementById('authTaluk')?.value.trim() || 'Honnavar';
    const village = document.getElementById('authVillage')?.value.trim() || 'Kasarkod';
    const pincode = document.getElementById('authPincode')?.value.trim() || '581334';

    this.user = {
      id: Date.now(),
      name,
      phone,
      role: this.selectedAuthRole,
      rating: 4.8,
      region,
      taluk,
      village,
      pincode
    };

    localStorage.setItem('bhoomi_user', JSON.stringify(this.user));

    // Register in directory if not already present
    const dir = JSON.parse(localStorage.getItem('bhoomi_users_directory') || '[]');
    if (!dir.some(u => u.phone === phone && u.role === this.selectedAuthRole)) {
      dir.unshift({
        id: this.user.id,
        name,
        phone,
        role: this.selectedAuthRole,
        rating: 4.5,
        region,
        taluk,
        village,
        pincode,
        hasPush: true
      });
      localStorage.setItem('bhoomi_users_directory', JSON.stringify(dir));
    }

    document.getElementById('authModal')?.classList.remove('active');
    this.renderUserAuthUI();
    window.dispatchEvent(new CustomEvent('authChanged', { detail: { user: this.user } }));
    this.showToast(`Signed in as ${name} (${this.selectedAuthRole})`, 'success');
  },

  logout: function() {
    localStorage.removeItem('bhoomi_user');
    this.user = null;
    this.renderUserAuthUI();
    window.dispatchEvent(new CustomEvent('authChanged', { detail: { user: null } }));
    this.showToast('Switched to Guest mode', 'success');
  },

  showToast: function(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="fa-solid fa-circle-check" style="color:var(--primary-light); font-size:1.1rem;"></i>
      <div>${message}</div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.4s';
      setTimeout(() => toast.remove(), 400);
    }, 4000);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  BhoomiApp.init();
});
