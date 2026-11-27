/**
 * Bhoomi99 - Interactive Map & Cadastral Survey Boundary Visualizer
 * Powered by Leaflet.js (Phase 2 Trust Feature of 99acres)
 */

const BhoomiMap = {
  map: null,
  markersLayer: null,
  boundariesLayer: null,
  activePolygon: null,

  init: function() {
    const mapElement = document.getElementById('leafletMap');
    if (!mapElement) return;

    // Check if Leaflet is loaded
    if (typeof L === 'undefined') {
      console.warn("Leaflet.js not loaded. Retrying in 500ms...");
      setTimeout(() => this.init(), 500);
      return;
    }

    // Default center: Coastal Karnataka (Honnavar / Bhatkal / Udupi central latitude)
    this.map = L.map('leafletMap', {
      center: [14.15, 74.48],
      zoom: 9,
      zoomControl: true
    });

    // High quality OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors | Bhoomi99 Cadastre'
    }).addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);
    this.boundariesLayer = L.layerGroup().addTo(this.map);

    // Initial markers load
    if (BhoomiApp.properties && BhoomiApp.properties.length > 0) {
      this.updateMapMarkers(BhoomiApp.properties);
    }
  },

  updateMapMarkers: function(properties) {
    if (!this.map || !this.markersLayer) return;

    this.markersLayer.clearLayers();
    this.boundariesLayer.clearLayers();

    if (!properties || properties.length === 0) return;

    const bounds = [];

    properties.forEach(prop => {
      if (!prop.lat || !prop.lng) return;

      const latlng = [prop.lat, prop.lng];
      bounds.push(latlng);

      // Custom price marker HTML
      const priceIcon = L.divIcon({
        className: 'custom-map-price-marker',
        html: `
          <div style="background:#064e3b; color:#fff; padding:4px 8px; border-radius:20px; font-weight:800; font-size:11px; white-space:nowrap; box-shadow:0 2px 6px rgba(0,0,0,0.3); border:2px solid #fff; cursor:pointer;">
            ${prop.price_display}
          </div>
        `,
        iconSize: [60, 24],
        iconAnchor: [30, 12]
      });

      const marker = L.marker(latlng, { icon: priceIcon });

      // Popup Content
      const popupContent = `
        <div style="width:230px; font-family:'Plus Jakarta Sans', sans-serif;">
          <img src="${prop.images[0]}" style="width:100%; height:110px; object-fit:cover; border-radius:8px; margin-bottom:6px;">
          <div style="font-size:11px; color:#047857; font-weight:700;">Survey No: ${prop.survey_no} • ${prop.khata_type}</div>
          <h4 style="font-size:13px; font-weight:700; margin:3px 0 6px; line-height:1.2;">${prop.title}</h4>
          <div style="font-size:15px; font-weight:800; color:#064e3b; margin-bottom:8px;">${prop.price_display}</div>
          <div style="display:flex; gap:4px;">
            <a href="property-detail.html?id=${prop.id}" class="btn btn-outline btn-sm" style="flex:1; text-align:center; padding:3px;">View Details</a>
            <button class="btn btn-primary btn-sm" onclick="BhoomiApp.openLeadModal('${prop.id}')" style="flex:1; padding:3px;">Contact</button>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);
      marker.on('click', () => {
        this.highlightSurveyBoundary(prop);
      });

      this.markersLayer.addLayer(marker);

      // Render Survey Boundaries Polygon if present (Phase 2 Key Moat)
      if (prop.survey_boundaries && prop.survey_boundaries.length > 0) {
        const polygon = L.polygon(prop.survey_boundaries, {
          color: prop.verified ? '#047857' : '#2563eb',
          weight: 2.5,
          opacity: 0.85,
          fillColor: prop.verified ? '#10b981' : '#3b82f6',
          fillOpacity: 0.25,
          dashArray: prop.verified ? null : '4, 4'
        });

        polygon.bindTooltip(`Survey No: ${prop.survey_no} (${prop.area_acres > 0 ? prop.area_acres + ' Acres' : prop.area_sqft + ' sqft'})`, {
          sticky: true,
          className: 'survey-tooltip'
        });

        polygon.on('click', () => {
          marker.openPopup();
          this.map.flyTo(latlng, 15);
        });

        this.boundariesLayer.addLayer(polygon);
      }
    });

    if (bounds.length > 0) {
      this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  },

  highlightSurveyBoundary: function(prop) {
    if (!prop.survey_boundaries || prop.survey_boundaries.length === 0) return;

    if (this.activePolygon) {
      this.boundariesLayer.removeLayer(this.activePolygon);
    }

    this.activePolygon = L.polygon(prop.survey_boundaries, {
      color: '#d97706',
      weight: 4,
      fillColor: '#f59e0b',
      fillOpacity: 0.45
    }).addTo(this.boundariesLayer);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  BhoomiMap.init();
});
