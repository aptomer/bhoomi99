/**
 * Bhoomi99 - Seller Property Listing & Required Document Upload Module
 */

const BhoomiPost = {
  currentStep: 1,
  totalSteps: 5,
  gpsMap: null,
  gpsMarker: null,
  uploadedDocs: {},
  formData: {
    seller_name: '',
    seller_phone: '',
    region: 'Uttara Kannada',
    taluk: 'Honnavar',
    village: 'Kasarkod',
    pincode: '581334',
    survey_no: '142/2A',
    hissa_no: '2A',
    lat: 14.2812,
    lng: 74.4439,
    property_type: 'agricultural',
    area_sqft: 43560,
    total_amount: 4500000,
    rtc_flag: true,
    mutation_flag: true,
    family_tree_flag: true,
    non_agri_eswathu_flag: true,
    house_number: 'GP-108',
    border_trees_info: '',
    agricultural_notes: '',
    title: '',
    images: []
  },

  init: function() {
    this.bindEvents();
    this.updateStepperUI();
    this.initUnitAndRateCalculator();
    this.updateHighlightStatusBadge();
  },

  bindEvents: function() {
    const distSelect = document.getElementById('propDistrict');
    if (distSelect) {
      distSelect.addEventListener('change', (e) => this.updateTalukOptions(e.target.value));
    }

    const photoInput = document.getElementById('propPhotosInput');
    if (photoInput) {
      photoInput.addEventListener('change', (e) => this.handlePhotoUpload(e));
    }

    ['flagRtc', 'flagMutation', 'flagFamilyTree', 'flagESwathu', 'propHouseNo'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => this.updateHighlightStatusBadge());
        el.addEventListener('input', () => this.updateHighlightStatusBadge());
      }
    });
  },

  updateHighlightStatusBadge: function() {
    const rtc = document.getElementById('flagRtc')?.checked;
    const mut = document.getElementById('flagMutation')?.checked;
    const fam = document.getElementById('flagFamilyTree')?.checked;
    const esw = document.getElementById('flagESwathu')?.checked;
    const house = (document.getElementById('propHouseNo')?.value || '').trim().length > 0;

    const badge = document.getElementById('sellerHighlightStatus');
    if (!badge) return;

    const count = [rtc, mut, fam, esw, house].filter(Boolean).length;
    if (count === 5) {
      badge.innerHTML = `<span class="badge badge-featured"><i class="fa-solid fa-award"></i> 5/5 Complete — Property Will Be HIGHLIGHTED!</span>`;
    } else {
      badge.innerHTML = `<span class="badge" style="background:#e2e8f0; color:#475569;">${count}/5 Legal Attributes (Provide all 5 for Highlighted Status)</span>`;
    }
  },

  updateTalukOptions: function(region) {
    const talukSelect = document.getElementById('propTaluk');
    if (!talukSelect) return;

    const map = {
      'Uttara Kannada': ['Honnavar', 'Bhatkal', 'Kumta', 'Karwar', 'Ankola', 'Sirsi', 'Siddapur'],
      'Udupi': ['Udupi', 'Kundapura', 'Karkala', 'Brahmavara', 'Kaup', 'Byndoor'],
      'Dakshina Kannada': ['Mangaluru', 'Bantwal', 'Puttur', 'Belthangady', 'Moodabidri'],
      'Shivamogga': ['Shivamogga', 'Sagar', 'Thirthahalli', 'Soraba'],
      'Bengaluru Urban': ['Bengaluru North', 'Bengaluru South', 'Bengaluru East', 'Anekal']
    };
    const taluks = map[region] || ['Honnavar'];
    talukSelect.innerHTML = taluks.map(t => `<option value="${t}">${t}</option>`).join('');
  },

  initUnitAndRateCalculator: function() {
    const acresIn = document.getElementById('propAcres');
    const guntasIn = document.getElementById('propGuntas');
    const sqftIn = document.getElementById('propSqft');
    const amountIn = document.getElementById('propAmount');

    if (!acresIn || !guntasIn || !sqftIn || !amountIn) return;

    const updateRatePreview = () => {
      const sqft = parseFloat(sqftIn.value) || 0;
      const price = parseFloat(amountIn.value) || 0;
      const rates = LandUtils.calculateRates(price, sqft);

      const box = document.getElementById('sellerRatePreview');
      if (box) {
        box.innerHTML = `
          <div><span>Price / Sq. Ft.</span><strong>${rates.formatted.sqft}</strong></div>
          <div><span>Price / Gunta</span><strong>${rates.formatted.gunta}</strong></div>
          <div><span>Price / Acre</span><strong>${rates.valid ? LandUtils.formatINR(rates.pricePerAcre, true) + ' / Acre' : 'N/A'}</strong></div>
        `;
      }
    };

    acresIn.addEventListener('input', (e) => {
      const a = parseFloat(e.target.value) || 0;
      guntasIn.value = (a * 40).toFixed(2);
      sqftIn.value = Math.round(a * 43560);
      updateRatePreview();
    });

    guntasIn.addEventListener('input', (e) => {
      const g = parseFloat(e.target.value) || 0;
      acresIn.value = (g / 40).toFixed(3);
      sqftIn.value = Math.round(g * 1089);
      updateRatePreview();
    });

    sqftIn.addEventListener('input', (e) => {
      const s = parseFloat(e.target.value) || 0;
      acresIn.value = (s / 43560).toFixed(4);
      guntasIn.value = (s / 1089).toFixed(2);
      updateRatePreview();
    });

    amountIn.addEventListener('input', updateRatePreview);
    updateRatePreview();
  },

  initGpsPickerMap: function() {
    if (typeof L === 'undefined') return;
    const mapEl = document.getElementById('sellerGpsPickerMap');
    if (!mapEl) return;

    if (this.gpsMap) {
      setTimeout(() => this.gpsMap.invalidateSize(), 200);
      return;
    }

    const latInput = document.getElementById('propLat');
    const lngInput = document.getElementById('propLng');
    const lat = parseFloat(latInput?.value) || 14.2812;
    const lng = parseFloat(lngInput?.value) || 74.4439;

    this.gpsMap = L.map('sellerGpsPickerMap').setView([lat, lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.gpsMap);

    this.gpsMarker = L.marker([lat, lng], { draggable: true }).addTo(this.gpsMap);

    const syncCoords = (newLat, newLng) => {
      if (latInput) latInput.value = newLat.toFixed(6);
      if (lngInput) lngInput.value = newLng.toFixed(6);
      this.formData.lat = Number(newLat.toFixed(6));
      this.formData.lng = Number(newLng.toFixed(6));
    };

    this.gpsMarker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      syncCoords(pos.lat, pos.lng);
    });

    this.gpsMap.on('click', (e) => {
      this.gpsMarker.setLatLng(e.latlng);
      syncCoords(e.latlng.lat, e.latlng.lng);
    });
  },

  handlePhotoUpload: function(e) {
    const files = e.target.files;
    const previewContainer = document.getElementById('photoPreviewGrid');
    if (!previewContainer) return;

    previewContainer.innerHTML = '';
    this.formData.images = [];

    Array.from(files).slice(0, 6).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        this.formData.images.push(loadEvt.target.result);
        const div = document.createElement('div');
        div.style.cssText = 'height:95px; border-radius:8px; overflow:hidden; border:1px solid var(--border-color);';
        div.innerHTML = `<img src="${loadEvt.target.result}" style="width:100%; height:100%; object-fit:cover;">`;
        previewContainer.appendChild(div);
      };
      reader.readAsDataURL(file);
    });
  },

  handleDocUpload: function(docType, inputEl) {
    const file = inputEl.files && inputEl.files[0];
    const statusEl = document.getElementById(`docStatus-${docType}`);
    if (!file) return;

    this.uploadedDocs[docType] = {
      type: docType,
      name: file.name,
      size: file.size,
      status: 'Uploaded'
    };

    if (statusEl) {
      statusEl.innerHTML = `<span class="legal-pill"><i class="fa-solid fa-circle-check"></i> Uploaded: ${file.name}</span>`;
    }
    BhoomiApp.showToast(`Document ${docType} attached (${file.name})`, 'success');
  },

  goToStep: function(step) {
    if (step > this.currentStep && !this.validateCurrentStep()) return;

    for (let i = 1; i <= this.totalSteps; i++) {
      const el = document.getElementById(`stepSection${i}`);
      if (el) el.style.display = i === step ? 'block' : 'none';
    }

    this.currentStep = step;
    this.updateStepperUI();

    if (step === 2) {
      this.initGpsPickerMap();
    }
    if (step === 5) {
      this.generateLiveSummaryPreview();
    }
    window.scrollTo({ top: 80, behavior: 'smooth' });
  },

  nextStep: function() {
    if (this.currentStep < this.totalSteps) this.goToStep(this.currentStep + 1);
  },

  prevStep: function() {
    if (this.currentStep > 1) this.goToStep(this.currentStep - 1);
  },

  validateCurrentStep: function() {
    if (this.currentStep === 1) {
      const name = document.getElementById('propSellerName')?.value.trim();
      const phone = document.getElementById('propSellerPhone')?.value.trim();
      if (!name || !phone || phone.length < 10) {
        alert('Please enter Seller Name and 10-digit mobile number.');
        return false;
      }
      this.formData.seller_name = name;
      this.formData.seller_phone = '+91' + phone;
    }

    if (this.currentStep === 2) {
      this.formData.region = document.getElementById('propDistrict')?.value || 'Uttara Kannada';
      this.formData.taluk = document.getElementById('propTaluk')?.value || 'Honnavar';
      this.formData.village = document.getElementById('propVillage')?.value.trim() || '';
      this.formData.pincode = document.getElementById('propPincode')?.value.trim() || '';
      this.formData.survey_no = document.getElementById('propSurveyNo')?.value.trim() || '';
      this.formData.lat = parseFloat(document.getElementById('propLat')?.value) || 14.2812;
      this.formData.lng = parseFloat(document.getElementById('propLng')?.value) || 74.4439;

      if (!this.formData.village || !this.formData.pincode || !this.formData.survey_no) {
        alert('Please enter Village, Pincode, and Survey Number.');
        return false;
      }
    }

    if (this.currentStep === 3) {
      this.formData.area_sqft = parseFloat(document.getElementById('propSqft')?.value) || 0;
      this.formData.total_amount = parseFloat(document.getElementById('propAmount')?.value) || 0;
      if (this.formData.area_sqft <= 0 || this.formData.total_amount <= 0) {
        alert('Please enter valid Land Size and Quoted Price.');
        return false;
      }
      this.formData.property_type = document.getElementById('propType')?.value || 'agricultural';
      this.formData.rtc_flag = Boolean(document.getElementById('flagRtc')?.checked);
      this.formData.mutation_flag = Boolean(document.getElementById('flagMutation')?.checked);
      this.formData.family_tree_flag = Boolean(document.getElementById('flagFamilyTree')?.checked);
      this.formData.non_agri_eswathu_flag = Boolean(document.getElementById('flagESwathu')?.checked);
      this.formData.house_number = (document.getElementById('propHouseNo')?.value || '').trim();
      this.formData.border_trees_info = (document.getElementById('propBorderTrees')?.value || '').trim();
      this.formData.agricultural_notes = (document.getElementById('propAgriNotes')?.value || '').trim();
    }

    return true;
  },

  updateStepperUI: function() {
    for (let i = 1; i <= this.totalSteps; i++) {
      const stepItem = document.getElementById(`stepBadge${i}`);
      if (stepItem) {
        stepItem.classList.toggle('active', i === this.currentStep);
        stepItem.classList.toggle('completed', i < this.currentStep);
      }
    }
  },

  generateLiveSummaryPreview: function() {
    const box = document.getElementById('finalSummaryBox');
    if (!box) return;

    const conv = LandUtils.convertFromSqFt(this.formData.area_sqft);
    const rates = LandUtils.calculateRates(this.formData.total_amount, this.formData.area_sqft);
    const isHighlighted = LandUtils.isHighlightedProperty(this.formData);
    const title = (document.getElementById('propTitle')?.value || '').trim() ||
      `${conv.acres.toFixed(2)} Acre Land in ${this.formData.village}, ${this.formData.taluk}`;
    this.formData.title = title;

    const docsCount = Object.keys(this.uploadedDocs).length;

    box.innerHTML = `
      <div style="background:#f8fafc; border:2px solid ${isHighlighted ? '#d97706' : '#cbd5e1'}; border-radius:12px; padding:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          ${isHighlighted ? '<span class="badge badge-featured">★ Highlighted 5/5 Legal Property</span>' : '<span class="badge badge-verified">Standard Listing</span>'}
          <span style="font-size:1.35rem; font-weight:800; color:var(--primary-dark);">${LandUtils.formatINR(this.formData.total_amount, true)}</span>
        </div>
        <h4 style="font-size:1.1rem; font-weight:800; margin-bottom:0.4rem;">${title}</h4>
        <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:0.75rem;">
          ${this.formData.village}, ${this.formData.taluk}, ${this.formData.region} (${this.formData.pincode}) • GPS: ${this.formData.lat}, ${this.formData.lng}
        </p>
        <div class="rate-breakdown-strip">
          <div><span>Per Sq. Ft.</span><strong>${rates.formatted.sqft}</strong></div>
          <div><span>Per Gunta</span><strong>${rates.formatted.gunta}</strong></div>
          <div><span>Per Acre</span><strong>${rates.valid ? LandUtils.formatINR(rates.pricePerAcre, true) : 'N/A'}</strong></div>
        </div>
        <div style="font-size:0.8rem; color:var(--primary-dark); font-weight:700;">
          Uploaded Required Documents: ${docsCount} file(s) attached
        </div>
      </div>
    `;
  },

  submitListing: function() {
    if (this.formData.images.length === 0) {
      this.formData.images = [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop&q=80'
      ];
    }

    const conv = LandUtils.convertFromSqFt(this.formData.area_sqft);
    const newProperty = {
      id: 'prop-custom-' + Date.now(),
      title: this.formData.title,
      title_kn: this.formData.title,
      property_type: this.formData.property_type,
      price: this.formData.total_amount,
      price_display: LandUtils.formatINR(this.formData.total_amount, true),
      area_sqft: this.formData.area_sqft,
      area_guntas: Number(conv.guntas.toFixed(2)),
      area_acres: Number(conv.acres.toFixed(3)),
      state: 'Karnataka',
      region: this.formData.region,
      district: this.formData.region,
      taluk: this.formData.taluk,
      place: this.formData.taluk,
      village: this.formData.village,
      pincode: this.formData.pincode,
      survey_no: this.formData.survey_no,
      hissa_no: this.formData.hissa_no,
      khata_type: this.formData.non_agri_eswathu_flag ? '11A' : 'RTC',
      rtc_flag: this.formData.rtc_flag,
      mutation_flag: this.formData.mutation_flag,
      family_tree_flag: this.formData.family_tree_flag,
      non_agri_eswathu_flag: this.formData.non_agri_eswathu_flag,
      house_number: this.formData.house_number,
      border_trees_info: this.formData.border_trees_info,
      agricultural_notes: this.formData.agricultural_notes,
      property_views: 1,
      property_rating: 5.0,
      lord_reviews_count: 0,
      verified: true,
      role: 'Seller',
      seller_name: this.formData.seller_name,
      seller_phone: this.formData.seller_phone,
      images: this.formData.images,
      documents: Object.values(this.uploadedDocs),
      reviews: [],
      description: this.formData.agricultural_notes || 'Verified Karnataka land listing.',
      lat: this.formData.lat,
      lng: this.formData.lng,
      created_at: new Date().toISOString()
    };

    const customProps = JSON.parse(localStorage.getItem('bhoomi_custom_properties') || '[]');
    customProps.unshift(newProperty);
    localStorage.setItem('bhoomi_custom_properties', JSON.stringify(customProps));

    BhoomiApp.showToast('Property listing & documents published!', 'success');
    window.location.href = `property-detail.html?id=${newProperty.id}`;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  BhoomiPost.init();
});
