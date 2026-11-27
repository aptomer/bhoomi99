/**
 * Bhoomi99 - Karnataka Land Conversion & Rate Calculation Utilities
 * Standard Karnataka Conversions:
 *   1 Gunta = 1,089 Sq. Ft.
 *   1 Acre  = 40 Guntas = 43,560 Sq. Ft.
 */

const SQFT_PER_GUNTA = 1089;
const SQFT_PER_ACRE = 43560;
const GUNTAS_PER_ACRE = 40;

const LandUtils = {
  SQFT_PER_GUNTA,
  SQFT_PER_ACRE,
  GUNTAS_PER_ACRE,

  /**
   * Convert any valid area value + unit ('sqft' | 'gunta' | 'acre') to Square Feet.
   */
  toSqFt(value, unit = 'sqft') {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    const u = String(unit).toLowerCase();
    if (u === 'gunta' || u === 'guntas') return num * SQFT_PER_GUNTA;
    if (u === 'acre' || u === 'acres') return num * SQFT_PER_ACRE;
    return num;
  },

  /**
   * Return equivalent area breakdown across Sq. Ft., Gunta, and Acre.
   */
  convertFromSqFt(areaSqFt) {
    const sqft = Number(areaSqFt);
    if (!Number.isFinite(sqft) || sqft <= 0) {
      return { sqft: 0, guntas: 0, acres: 0 };
    }
    return {
      sqft: sqft,
      guntas: sqft / SQFT_PER_GUNTA,
      acres: sqft / SQFT_PER_ACRE,
    };
  },

  /**
   * Format area cleanly in the selected display unit.
   */
  formatArea(areaSqFt, unit = 'acre') {
    const conv = this.convertFromSqFt(areaSqFt);
    if (conv.sqft <= 0) return 'Area N/A';
    const u = String(unit).toLowerCase();
    if (u === 'sqft') {
      return `${Math.round(conv.sqft).toLocaleString('en-IN')} Sq. Ft.`;
    }
    if (u === 'gunta' || u === 'guntas') {
      return `${conv.guntas.toFixed(2)} Guntas`;
    }
    return `${conv.acres.toFixed(2)} Acres`;
  },

  /**
   * Calculate Price per Sq. Ft., Price per Gunta, and Price per Acre
   * safely handling division-by-zero and invalid/missing values.
   */
  calculateRates(quotedPrice, areaSqFt) {
    const price = Number(quotedPrice);
    const sqft = Number(areaSqFt);

    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(sqft) || sqft <= 0) {
      return {
        valid: false,
        pricePerSqFt: null,
        pricePerGunta: null,
        pricePerAcre: null,
        formatted: {
          sqft: 'N/A',
          gunta: 'N/A',
          acre: 'N/A',
        },
      };
    }

    const guntas = sqft / SQFT_PER_GUNTA;
    const acres = sqft / SQFT_PER_ACRE;

    const pricePerSqFt = price / sqft;
    const pricePerGunta = guntas > 0 ? price / guntas : null;
    const pricePerAcre = acres > 0 ? price / acres : null;

    return {
      valid: true,
      pricePerSqFt,
      pricePerGunta,
      pricePerAcre,
      formatted: {
        sqft: this.formatINR(pricePerSqFt) + ' / Sq. Ft.',
        gunta: pricePerGunta !== null ? this.formatINR(pricePerGunta) + ' / Gunta' : 'N/A',
        acre: pricePerAcre !== null ? this.formatINR(pricePerAcre) + ' / Acre' : 'N/A',
      },
    };
  },

  /**
   * Format INR currency compactly or full.
   */
  formatINR(amount, compact = false) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num < 0) return '₹0';
    if (compact) {
      if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
      if (num >= 100000) return `₹${(num / 100000).toFixed(2)} Lakhs`;
    }
    return '₹' + Math.round(num).toLocaleString('en-IN');
  },

  /**
   * Check whether a property qualifies as Highlighted:
   * Must have all 5 legal attributes: RTC, Mutation, Family Tree, Non-Agri/E-Swathu, House Number.
   */
  isHighlightedProperty(prop) {
    if (!prop) return false;
    const hasRtc = Boolean(prop.rtc_flag || prop.RtcFlag);
    const hasMutation = Boolean(prop.mutation_flag || prop.MutationFlag);
    const hasFamilyTree = Boolean(prop.family_tree_flag || prop.FamilyTreeFlag);
    const hasESwathu = Boolean(prop.non_agri_eswathu_flag || prop.NonAgriESwathuFlag);
    const houseNo = (prop.house_number ?? prop.HouseNumber ?? '').toString().trim();
    return hasRtc && hasMutation && hasFamilyTree && hasESwathu && houseNo.length > 0;
  },
};

window.LandUtils = LandUtils;
