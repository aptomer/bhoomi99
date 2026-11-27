/**
 * Bhoomi99 - Search, Filtering & Property Card Renderer
 * Supports Unit Toggle (Sq. Ft. / Gunta / Acre), Highlighted Legal Properties,
 * Dynamic Rate Calculation, Lord Review (+) Badge, and Click Tracking.
 */

const BhoomiSearch = {
  currentFilters: {
    query: '',
    place: 'all',
    type: 'all',
    khata: 'all',
    budgetMax: 50000000,
    highlightedOnly: false
  },

  filteredResults: [],

  init: function() {
    this.readUrlParams();
    this.bindSearchEvents();
    window.addEventListener('propertiesLoaded', () => this.applyFilters());
    window.addEventListener('languageChanged', () => this.renderResults());
    window.addEventListener('unitChanged', () => this.renderResults());
  },

  readUrlParams: function() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('place')) this.currentFilters.place = params.get('place');
    if (params.get('type')) this.currentFilters.type = params.get('type');
    if (params.get('khata')) this.currentFilters.khata = params.get('khata');
    if (params.get('query')) this.currentFilters.query = params.get('query');
    if (params.get('highlighted') === 'true') this.currentFilters.highlightedOnly = true;

    const placeSelect = document.getElementById('filterPlace');
    if (placeSelect && this.currentFilters.place !== 'all') placeSelect.value = this.currentFilters.place;

    const typeSelect = document.getElementById('filterType');
    if (typeSelect && this.currentFilters.type !== 'all') typeSelect.value = this.currentFilters.type;

    const searchInput = document.getElementById('searchQueryInput');
    if (searchInput && this.currentFilters.query) searchInput.value = this.currentFilters.query;

    const highlightedCheck = document.getElementById('filterVerifiedOnly');
    if (highlightedCheck && this.currentFilters.highlightedOnly) highlightedCheck.checked = true;
  },

  bindSearchEvents: function() {
    const searchForm = document.getElementById('heroSearchForm');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('heroSearchInput')?.value.trim() || '';
        const place = document.getElementById('heroPlaceSelect')?.value || 'all';
        const khata = document.getElementById('heroKhataSelect')?.value || 'all';
        const budget = document.getElementById('heroBudgetSelect')?.value || 'all';

        const params = new URLSearchParams({ query, place, khata, budget });
        window.location.href = `search.html?${params.toString()}`;
      });
    }

    const filterPlace = document.getElementById('filterPlace');
    if (filterPlace) {
      filterPlace.addEventListener('change', (e) => {
        this.currentFilters.place = e.target.value;
        this.applyFilters();
      });
    }

    const filterType = document.getElementById('filterType');
    if (filterType) {
      filterType.addEventListener('change', (e) => {
        this.currentFilters.type = e.target.value;
        this.applyFilters();
      });
    }

    const filterKhata = document.getElementById('filterKhata');
    if (filterKhata) {
      filterKhata.addEventListener('change', (e) => {
        this.currentFilters.khata = e.target.value;
        this.applyFilters();
      });
    }

    const verifiedToggle = document.getElementById('filterVerifiedOnly');
    if (verifiedToggle) {
      verifiedToggle.addEventListener('change', (e) => {
        this.currentFilters.highlightedOnly = e.target.checked;
        this.applyFilters();
      });
    }

    const budgetSlider = document.getElementById('filterBudgetSlider');
    const budgetLabel = document.getElementById('budgetSliderLabel');
    if (budgetSlider && budgetLabel) {
      budgetSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        this.currentFilters.budgetMax = val;
        budgetLabel.innerText = LandUtils.formatINR(val, true);
        this.applyFilters();
      });
    }
  },

  applyFilters: function() {
    const list = BhoomiApp.properties || [];

    this.filteredResults = list.filter(prop => {
      if (this.currentFilters.query) {
        const q = this.currentFilters.query.toLowerCase();
        const matchesQuery =
          (prop.title && prop.title.toLowerCase().includes(q)) ||
          (prop.place && prop.place.toLowerCase().includes(q)) ||
          (prop.village && prop.village.toLowerCase().includes(q)) ||
          (prop.pincode && prop.pincode.includes(q)) ||
          (prop.survey_no && prop.survey_no.toLowerCase().includes(q)) ||
          (prop.taluk && prop.taluk.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      }

      if (this.currentFilters.place && this.currentFilters.place !== 'all') {
        const pl = this.currentFilters.place.toLowerCase();
        if ((prop.place || '').toLowerCase() !== pl && (prop.taluk || '').toLowerCase() !== pl) {
          return false;
        }
      }

      if (this.currentFilters.type && this.currentFilters.type !== 'all') {
        if (prop.property_type !== this.currentFilters.type) return false;
      }

      if (this.currentFilters.khata && this.currentFilters.khata !== 'all') {
        if (prop.khata_type !== this.currentFilters.khata) return false;
      }

      if (prop.price > this.currentFilters.budgetMax) return false;

      if (this.currentFilters.highlightedOnly && !LandUtils.isHighlightedProperty(prop)) {
        return false;
      }

      return true;
    });

    // Prioritize Highlighted Properties first
    this.filteredResults.sort((a, b) => {
      const ha = LandUtils.isHighlightedProperty(a) ? 1 : 0;
      const hb = LandUtils.isHighlightedProperty(b) ? 1 : 0;
      return hb - ha;
    });

    this.renderResults();

    if (window.BhoomiMap && typeof window.BhoomiMap.updateMapMarkers === 'function') {
      window.BhoomiMap.updateMapMarkers(this.filteredResults);
    }
  },

  openPropertyDetail: function(propId) {
    BhoomiApp.recordPropertyClick(propId);
    window.location.href = `property-detail.html?id=${propId}`;
  },

  toggleFavorite: function(propId) {
    if (!BhoomiApp.requireAuth(['Buyer', 'Seller', 'Admin'], 'save favorite properties')) return;
    const favs = JSON.parse(localStorage.getItem('bhoomi_favorites') || '[]');
    const exists = favs.includes(propId);
    const updated = exists ? favs.filter(id => id !== propId) : [...favs, propId];
    localStorage.setItem('bhoomi_favorites', JSON.stringify(updated));
    BhoomiApp.showToast(exists ? 'Removed from saved favorites' : 'Saved to your Buyer Favorites!', 'success');
  },

  renderResults: function() {
    const container = document.getElementById('propertiesGrid');
    if (!container) return;

    const countContainer = document.getElementById('resultsCount');
    if (countContainer) {
      countContainer.innerText = `${this.filteredResults.length} Properties Found`;
    }

    if (this.filteredResults.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; background:#fff; border-radius:var(--radius-lg); border:1px dashed var(--border-color);">
          <div style="font-size:3rem; color:var(--text-light); margin-bottom:1rem;"><i class="fa-solid fa-magnifying-glass-location"></i></div>
          <h3 style="font-size:1.25rem; font-weight:700; margin-bottom:0.5rem;">No matching listings found</h3>
          <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:1.5rem;">Try clearing filters or searching across Honnavar, Bhatkal, Udupi, or Kumta.</p>
          <button class="btn btn-outline" onclick="BhoomiSearch.resetFilters()">Clear All Filters</button>
        </div>
      `;
      return;
    }

    const isKn = BhoomiApp.currentLang === 'kn';
    const unit = BhoomiApp.currentUnit || 'acre';
    const isGuest = BhoomiApp.getCurrentRole() === 'Guest';

    container.innerHTML = this.filteredResults.map(prop => {
      const displayTitle = (isKn && prop.title_kn) ? prop.title_kn : prop.title;
      const areaSqFt = prop.area_sqft || (prop.area_acres ? prop.area_acres * 43560 : 0);
      const areaDisplay = LandUtils.formatArea(areaSqFt, unit);
      const rates = LandUtils.calculateRates(prop.price, areaSqFt);
      const isHighlighted = LandUtils.isHighlightedProperty(prop);
      const lordCount = prop.lord_reviews_count || (prop.reviews ? prop.reviews.filter(r => r.is_lord_review).length : 0);
      const views = prop.property_views || 0;
      const rating = prop.property_rating || 4.5;

      return `
        <article class="property-card ${isHighlighted ? 'highlighted-legal' : ''}" id="card-${prop.id}">
          ${isHighlighted ? `
            <div class="highlighted-banner">
              <span><i class="fa-solid fa-award"></i> Highlighted Property • 5/5 Legal Docs Complete</span>
              <span>House #${prop.house_number}</span>
            </div>
          ` : ''}

          <div class="property-card-image-wrap" style="cursor:pointer;" onclick="BhoomiSearch.openPropertyDetail('${prop.id}')">
            <img src="${prop.images[0]}" alt="${displayTitle}" class="property-card-img" loading="lazy">
            <div class="card-badges-top">
              ${lordCount > 0 ? `
                <span class="lord-review-badge" title="Verified Lord Review Highlight">
                  <span class="lord-plus-mark">+</span> Lord Review (${lordCount})
                </span>
              ` : ''}
            </div>
            <div class="card-photo-count">
              <i class="fa-solid fa-star" style="color:#fde047;"></i> ${rating}
              &nbsp;•&nbsp;
              <i class="fa-regular fa-eye"></i> ${views} views
            </div>
          </div>

          <div class="property-card-body">
            <div class="property-price-row">
              <div class="property-price">${prop.price_display || LandUtils.formatINR(prop.price, true)}</div>
              <div class="property-unit-price" style="color:var(--accent-dark); font-weight:700;">
                ${areaDisplay}
              </div>
            </div>

            <h3 class="property-title">
              <a href="javascript:void(0)" onclick="BhoomiSearch.openPropertyDetail('${prop.id}')">${displayTitle}</a>
            </h3>

            <div class="property-location">
              <i class="fa-solid fa-location-dot" style="color:var(--primary);"></i>
              <span>${prop.village ? prop.village + ', ' : ''}${prop.taluk || prop.place}, ${prop.region || prop.district} (${prop.pincode})</span>
            </div>

            <!-- Front-end Dynamic Price-Per-Unit Rates -->
            <div class="rate-breakdown-strip">
              <div><span>Per Sq. Ft.</span><strong>${rates.valid ? LandUtils.formatINR(rates.pricePerSqFt) : 'N/A'}</strong></div>
              <div><span>Per Gunta</span><strong>${rates.valid ? LandUtils.formatINR(rates.pricePerGunta) : 'N/A'}</strong></div>
              <div><span>Per Acre</span><strong>${rates.valid ? LandUtils.formatINR(rates.pricePerAcre, true) : 'N/A'}</strong></div>
            </div>

            <!-- 5 Legal Attributes Checklist -->
            <div class="legal-checklist-pills">
              <span class="legal-pill ${prop.rtc_flag ? '' : 'missing'}">${prop.rtc_flag ? '✓' : '✕'} RTC</span>
              <span class="legal-pill ${prop.mutation_flag ? '' : 'missing'}">${prop.mutation_flag ? '✓' : '✕'} Mutation</span>
              <span class="legal-pill ${prop.family_tree_flag ? '' : 'missing'}">${prop.family_tree_flag ? '✓' : '✕'} Family Tree</span>
              <span class="legal-pill ${prop.non_agri_eswathu_flag ? '' : 'missing'}">${prop.non_agri_eswathu_flag ? '✓' : '✕'} NA / E-Swathu</span>
              <span class="legal-pill ${prop.house_number ? '' : 'missing'}">${prop.house_number ? '✓ House #' + prop.house_number : '✕ House No'}</span>
            </div>

            <div class="property-card-footer">
              <div class="seller-role-tag">
                <i class="fa-solid fa-location-crosshairs" style="color:var(--primary);"></i>
                <span>GPS: ${Number(prop.lat).toFixed(3)}, ${Number(prop.lng).toFixed(3)}</span>
              </div>

              <div class="card-action-btns">
                <button class="btn btn-outline btn-sm" onclick="BhoomiSearch.toggleFavorite('${prop.id}')" title="${isGuest ? 'Login to Save' : 'Save Favorite'}">
                  <i class="fa-regular fa-heart"></i>
                </button>
                <button class="btn btn-outline-primary btn-sm" onclick="BhoomiSearch.openPropertyDetail('${prop.id}')">
                  Details
                </button>
                <button class="btn btn-primary btn-sm" onclick="BhoomiApp.openLeadModal('${prop.id}')">
                  <i class="fa-solid fa-phone"></i> ${isGuest ? 'Login to Contact' : 'Contact'}
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  },

  resetFilters: function() {
    this.currentFilters = {
      query: '',
      place: 'all',
      type: 'all',
      khata: 'all',
      budgetMax: 50000000,
      highlightedOnly: false
    };
    ['filterPlace', 'filterType', 'filterKhata'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = 'all';
    });
    const verifiedCheck = document.getElementById('filterVerifiedOnly');
    if (verifiedCheck) verifiedCheck.checked = false;
    this.applyFilters();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  BhoomiSearch.init();
});
