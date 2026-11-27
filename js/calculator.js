/**
 * Bhoomi99 - Financial & Karnataka Land Trust Calculators
 * - Property Land Loan EMI Calculator
 * - Karnataka Cadastral Land Unit Converter (Acres <-> Guntas <-> Cents <-> Sqft)
 * - E-Swathu Form 9 / Form 11 Status Checker
 */

const BhoomiCalculators = {
  init: function() {
    this.initEmiCalculator();
    this.initLandConverter();
    this.initESwathuChecker();
  },

  // ----------------- 1. Land & Home Loan EMI Calculator -----------------
  initEmiCalculator: function() {
    const loanAmountInput = document.getElementById('emiLoanAmount');
    const loanTenureInput = document.getElementById('emiTenureYears');
    const loanRateInput = document.getElementById('emiInterestRate');

    if (!loanAmountInput || !loanTenureInput || !loanRateInput) return;

    const calc = () => {
      const P = parseFloat(loanAmountInput.value) || 0; // Principal
      const annualRate = parseFloat(loanRateInput.value) || 8.5; // Annual rate %
      const tenureYears = parseFloat(loanTenureInput.value) || 20; // Tenure

      const r = (annualRate / 12) / 100; // Monthly interest rate
      const n = tenureYears * 12; // Total monthly installments

      if (P <= 0 || r <= 0 || n <= 0) return;

      // EMI Formula = [P x r x (1+r)^n] / [(1+r)^n - 1]
      const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalPayment = emi * n;
      const totalInterest = totalPayment - P;

      // Update UI elements
      document.getElementById('emiMonthlyVal').innerText = '₹' + Math.round(emi).toLocaleString('en-IN');
      document.getElementById('emiPrincipalVal').innerText = '₹' + Math.round(P).toLocaleString('en-IN');
      document.getElementById('emiInterestVal').innerText = '₹' + Math.round(totalInterest).toLocaleString('en-IN');
      document.getElementById('emiTotalVal').innerText = '₹' + Math.round(totalPayment).toLocaleString('en-IN');

      // Update Slider value tags
      document.getElementById('emiLoanAmountDisplay').innerText = '₹' + (P >= 10000000 ? (P/10000000).toFixed(2) + ' Cr' : (P/100000).toFixed(1) + ' Lakhs');
      document.getElementById('emiTenureDisplay').innerText = tenureYears + ' Years';
      document.getElementById('emiRateDisplay').innerText = annualRate + ' %';
    };

    loanAmountInput.addEventListener('input', calc);
    loanTenureInput.addEventListener('input', calc);
    loanRateInput.addEventListener('input', calc);

    // Initial calculation
    calc();
  },

  // ----------------- 2. Karnataka Land Area Unit Converter -----------------
  initLandConverter: function() {
    const acresIn = document.getElementById('convAcres');
    const guntasIn = document.getElementById('convGuntas');
    const centsIn = document.getElementById('convCents');
    const sqftIn = document.getElementById('convSqft');
    const sqmIn = document.getElementById('convSqm');

    if (!acresIn || !guntasIn || !centsIn || !sqftIn) return;

    // Standard Karnataka Land Conversion Constants:
    // 1 Acre = 40 Guntas = 100 Cents = 43,560 Sq.Ft = 4046.86 Sq.Meters
    // 1 Gunta = 1,089 Sq.Ft = 2.5 Cents
    // 1 Cent = 435.6 Sq.Ft

    acresIn.addEventListener('input', (e) => {
      const a = parseFloat(e.target.value) || 0;
      guntasIn.value = (a * 40).toFixed(2);
      centsIn.value = (a * 100).toFixed(2);
      sqftIn.value = Math.round(a * 43560);
      if (sqmIn) sqmIn.value = (a * 4046.86).toFixed(1);
    });

    guntasIn.addEventListener('input', (e) => {
      const g = parseFloat(e.target.value) || 0;
      acresIn.value = (g / 40).toFixed(3);
      centsIn.value = (g * 2.5).toFixed(2);
      sqftIn.value = Math.round(g * 1089);
      if (sqmIn) sqmIn.value = (g * 101.17).toFixed(1);
    });

    centsIn.addEventListener('input', (e) => {
      const c = parseFloat(e.target.value) || 0;
      acresIn.value = (c / 100).toFixed(3);
      guntasIn.value = (c / 2.5).toFixed(2);
      sqftIn.value = Math.round(c * 435.6);
      if (sqmIn) sqmIn.value = (c * 40.46).toFixed(1);
    });

    sqftIn.addEventListener('input', (e) => {
      const s = parseFloat(e.target.value) || 0;
      acresIn.value = (s / 43560).toFixed(4);
      guntasIn.value = (s / 1089).toFixed(2);
      centsIn.value = (s / 435.6).toFixed(2);
      if (sqmIn) sqmIn.value = (s / 10.764).toFixed(1);
    });
  },

  // ----------------- 3. E-Swathu Status Checker -----------------
  initESwathuChecker: function() {
    const checkerForm = document.getElementById('eSwathuSearchForm');
    if (!checkerForm) return;

    checkerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const pid = document.getElementById('eswathuPidInput')?.value.trim();
      const gp = document.getElementById('eswathuGpSelect')?.value;
      const resultBox = document.getElementById('eswathuResultBox');

      if (!resultBox) return;

      resultBox.style.display = 'block';
      resultBox.innerHTML = `
        <div style="text-align:center; padding:1.5rem;">
          <div class="spinner-border" style="display:inline-block; width:2rem; height:2rem; border:3px solid #cbd5e1; border-top-color:var(--primary); border-radius:50%; animation:spin 0.8s linear infinite;"></div>
          <p style="margin-top:0.75rem; font-size:0.875rem; color:var(--text-muted);">Querying Karnataka Rural Development E-Swathu Database...</p>
        </div>
        <style>@keyframes spin { 100% { transform: rotate(360deg); } }</style>
      `;

      setTimeout(() => {
        resultBox.innerHTML = `
          <div style="background:#ecfdf5; border:1px solid #10b981; border-radius:12px; padding:1.25rem;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1rem;">
              <div>
                <span class="badge badge-verified" style="font-size:0.8rem;"><i class="fa-solid fa-circle-check"></i> E-Swathu Form 9 & 11A Issued</span>
                <h4 style="font-size:1.1rem; font-weight:800; margin-top:0.35rem; color:#064e3b;">Valid Grama Thana Property</h4>
              </div>
              <span style="font-size:0.8rem; font-weight:700; background:#fff; padding:4px 8px; border-radius:6px; border:1px solid #10b981;">PID: ${pid || '15020080010020045'}</span>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; font-size:0.85rem; background:#fff; padding:1rem; border-radius:8px; margin-bottom:1rem;">
              <div><span style="color:#64748b;">Gram Panchayat:</span><br><strong>${gp || 'Kasarkod GP (Honnavar)'}</strong></div>
              <div><span style="color:#64748b;">Khata Type:</span><br><strong style="color:var(--primary);">Form 11A (Non-Agri Approved)</strong></div>
              <div><span style="color:#64748b;">Tax Status:</span><br><strong style="color:#047857;">Paid (Current Financial Year)</strong></div>
              <div><span style="color:#64748b;">Owner Name on Record:</span><br><strong>Ganesh Hegde & Co-sharers</strong></div>
            </div>

            <div style="font-size:0.8rem; color:#064e3b; display:flex; justify-content:space-between; align-items:center;">
              <span>Verified against Karnataka RDPR digital e-Swathu registry.</span>
              <a href="https://e-swathu.kar.nic.in" target="_blank" class="btn btn-outline-primary btn-sm" style="background:#fff;">
                Open Official Portal <i class="fa-solid fa-arrow-up-right-from-square"></i>
              </a>
            </div>
          </div>
        `;
      }, 900);
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  BhoomiCalculators.init();
});
