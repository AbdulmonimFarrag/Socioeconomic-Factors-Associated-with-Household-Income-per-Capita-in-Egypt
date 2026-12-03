(function initMLPredictor() {
  'use strict';

  const DEFAULT_API_BASE = 'http://127.0.0.1:5055';
  const STORAGE_KEY = 'ml_api_base_url';
  const IS_HOSTED = location.protocol !== 'file:' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const REQUEST_TIMEOUT_MS = IS_HOSTED ? 90000 : 5000;

  const openBtn = document.getElementById('mlOpenBtn');
  const backdrop = document.getElementById('mlBackdrop');
  const modal = document.getElementById('mlModal');
  if (!openBtn || !backdrop || !modal) return;

  const GROUPS = [
    {
      title: 'Household Composition & Geography',
      fields: ['region', 'urban_rural', 'household_size', 'num_earners', 'num_under_14', 'num_aged_65_plus']
    },
    {
      title: 'Head of Household',
      fields: ['head_age', 'head_gender', 'head_education_level', 'head_employment_status']
    },
    {
      title: 'Dwelling & Utilities',
      fields: ['dwelling_type', 'dwelling_tenure', 'num_rooms', 'has_electricity', 'water_facility', 'toilet_facility']
    },
    {
      title: 'Assets, Health & Social Coverage',
      fields: [
        'has_vehicle', 'has_computer', 'has_internet', 'has_refrigerator',
        'has_washing_machine', 'any_disabled', 'any_chronic', 'any_covered'
      ]
    }
  ];

  const LABELS = {
    region: 'Governorate / Region',
    urban_rural: 'Area Type',
    household_size: 'Household Size',
    num_earners: 'Number of Earners',
    num_under_14: 'Members Under 14',
    num_aged_65_plus: 'Members Aged 65+',
    head_age: 'Head Age',
    head_gender: 'Head Gender',
    head_education_level: 'Head Education Level',
    head_employment_status: 'Head Employment Status',
    dwelling_type: 'Dwelling Type',
    dwelling_tenure: 'Dwelling Tenure',
    num_rooms: 'Number of Rooms',
    has_electricity: 'Electricity Access',
    water_facility: 'Water Facility',
    toilet_facility: 'Toilet Facility',
    has_vehicle: 'Owns Vehicle',
    has_computer: 'Owns Computer',
    has_internet: 'Internet Access',
    has_refrigerator: 'Owns Refrigerator',
    has_washing_machine: 'Owns Washing Machine',
    any_disabled: 'Any Member Disabled',
    any_chronic: 'Any Chronic Illness',
    any_covered: 'Any Health Coverage'
  };

  const PREFERRED_DEFAULTS = {
    region: 'Cairo',
    urban_rural: 'Urban',
    household_size: 4,
    num_earners: 1,
    num_under_14: 1,
    num_aged_65_plus: 0,
    head_age: 42,
    head_gender: 'Male',
    head_education_level: 'Secondary',
    head_employment_status: 'Employee',
    dwelling_type: 'Apartment',
    dwelling_tenure: 'Owned',
    num_rooms: 3,
    has_electricity: 'Electrified',
    water_facility: 'Piped supply',
    toilet_facility: 'Yes and connected to sewage',
    has_vehicle: false,
    has_computer: false,
    has_internet: true,
    has_refrigerator: true,
    has_washing_machine: true,
    any_disabled: false,
    any_chronic: false,
    any_covered: true
  };

  let isOpen = false;
  let schemaData = null;
  let metricsData = null;
  let apiOnline = false;
  let isLoading = false;
  let isPredicting = false;
  let apiBarOpen = false;

  function normalizeBaseUrl(raw) {
    const val = String(raw || '').trim().replace(/\/+$/, '');
    if (!val) return '';
    try {
      const parsed = new URL(val);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      return parsed.origin + parsed.pathname.replace(/\/+$/, '');
    } catch {
      return '';
    }
  }

  function resolveApiBase() {
    if (IS_HOSTED) return location.origin;

    const stored = normalizeBaseUrl(localStorage.getItem(STORAGE_KEY));
    if (stored) return stored;
    const globalBase = normalizeBaseUrl(window.ML_API_BASE);
    if (globalBase) return globalBase;
    const paramBase = normalizeBaseUrl(new URLSearchParams(location.search).get('mlApi'));
    if (paramBase) return paramBase;
    return DEFAULT_API_BASE;
  }

  let apiBase = resolveApiBase();

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function prettyName(key) {
    if (LABELS[key]) return LABELS[key];
    return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  async function fetchJson(path, options) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(apiBase + path, Object.assign({}, options || {}, { signal: ctrl.signal }));
      const data = await res.json().catch(() => null);
      return { ok: res.ok, status: res.status, data };
    } finally {
      clearTimeout(timer);
    }
  }

  function buildShell() {
    modal.innerHTML = `
      <div class="ml-head">
        <div class="ml-title-wrap">
          <div>
            <div class="ml-eyebrow">Supervised XGBoost Classifier · Threshold 0.30</div>
            <h2 class="ml-title" id="mlModalTitle">Household Economic Vulnerability Predictor</h2>
          </div>
          <span class="ml-pill checking" id="mlStatusPill">Checking API…</span>
        </div>
        <div class="ml-head-actions">
          <button type="button" class="ml-btn" id="mlApiToggleBtn">API URL</button>
          <button type="button" class="ml-btn" id="mlRetryBtn">Refresh</button>
          <button type="button" class="ml-btn ml-close" id="mlCloseBtn" aria-label="Close ML Predictor">✕</button>
        </div>
      </div>
      <div class="ml-api-bar" id="mlApiBar">
        <label for="mlApiInput">Flask API Base URL</label>
        <input id="mlApiInput" type="url" value="${esc(apiBase)}" placeholder="http://127.0.0.1:5055" />
        <button type="button" class="ml-btn ml-btn-gold" id="mlApiSaveBtn">Save & Connect</button>
        <button type="button" class="ml-btn" id="mlApiResetBtn">Default (5055)</button>
        <span class="ml-api-hint">Endpoint namespace: <code>/ml/*</code></span>
      </div>
      <div class="ml-banner" id="mlBanner" role="status"></div>
      <div class="ml-body">
        <div class="ml-form-pane">
          <form class="ml-card" id="mlForm" novalidate>
            <div class="ml-card-head">
              <h3 class="ml-card-title">Household Profile (24 Inputs)</h3>
              <span class="ml-card-sub" id="mlSchemaMeta">Loading schema…</span>
            </div>
            <div class="ml-groups" id="mlFieldsRoot">
              <div class="ml-result-empty">Connect to the ML API to load all 24 feature definitions dynamically.</div>
            </div>
            <div class="ml-form-actions">
              <span class="ml-form-note">Predictions use the frozen notebook pipeline &amp; 0.30 vulnerability threshold.</span>
              <div class="ml-btn-row">
                <button type="button" class="ml-btn" id="mlResetBtn" disabled>Reset Defaults</button>
                <button type="submit" class="ml-btn ml-btn-gold" id="mlSubmitBtn" disabled>Predict Vulnerability</button>
              </div>
            </div>
          </form>
        </div>
        <div class="ml-side-pane">
          <div class="ml-card" id="mlResultCard">
            <div class="ml-card-head">
              <h3 class="ml-card-title">Prediction Result</h3>
              <span class="ml-card-sub" id="mlThresholdTag">Threshold: 0.30</span>
            </div>
            <div id="mlResultBody">
              <div class="ml-result-empty">Submit the 24 household features to view class probabilities and the 0.30 threshold decision.</div>
            </div>
          </div>
          <div class="ml-card" id="mlMetricsCard">
            <div class="ml-card-head">
              <h3 class="ml-card-title">Held-Out Test Evaluation</h3>
              <span class="ml-card-sub" id="mlMetricsMeta">From /ml/metrics</span>
            </div>
            <div id="mlMetricsBody">
              <div class="ml-result-empty">Waiting for API connection…</div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('mlCloseBtn').addEventListener('click', closeModal);
    document.getElementById('mlRetryBtn').addEventListener('click', loadApiState);
    document.getElementById('mlApiToggleBtn').addEventListener('click', () => {
      apiBarOpen = !apiBarOpen;
      document.getElementById('mlApiBar').classList.toggle('open', apiBarOpen);
    });
    document.getElementById('mlApiSaveBtn').addEventListener('click', () => {
      const next = normalizeBaseUrl(document.getElementById('mlApiInput').value);
      if (!next) {
        showBanner('err', 'Invalid API URL. Enter a valid http:// or https:// base URL (e.g. http://127.0.0.1:5055).');
        return;
      }
      apiBase = next;
      localStorage.setItem(STORAGE_KEY, apiBase);
      apiBarOpen = false;
      document.getElementById('mlApiBar').classList.remove('open');
      loadApiState();
    });
    document.getElementById('mlApiResetBtn').addEventListener('click', () => {
      apiBase = DEFAULT_API_BASE;
      localStorage.removeItem(STORAGE_KEY);
      document.getElementById('mlApiInput').value = apiBase;
      loadApiState();
    });
    document.getElementById('mlResetBtn').addEventListener('click', applyDefaults);
    document.getElementById('mlForm').addEventListener('submit', handleSubmit);
  }

  function setStatus(state, label) {
    const pill = document.getElementById('mlStatusPill');
    if (!pill) return;
    pill.className = 'ml-pill ' + state;
    pill.textContent = label;
  }

  function showBanner(type, html, withRetry) {
    const el = document.getElementById('mlBanner');
    if (!el) return;
    if (!type) {
      el.className = 'ml-banner';
      el.innerHTML = '';
      return;
    }
    el.className = 'ml-banner show ' + type;
    el.innerHTML = `<div>${html}</div>` + (withRetry ? '<button type="button" class="ml-btn" id="mlBannerRetry">Retry Connection</button>' : '');
    if (withRetry) {
      document.getElementById('mlBannerRetry').addEventListener('click', loadApiState);
    }
  }

  function defaultValueFor(key, spec) {
    const pref = PREFERRED_DEFAULTS[key];
    if (spec.type === 'category') {
      const opts = Array.isArray(spec.options) ? spec.options : [];
      if (pref !== undefined && opts.includes(pref)) return pref;
      return opts.length ? opts[0] : '';
    }
    if (spec.type === 'boolean') {
      return typeof pref === 'boolean' ? pref : false;
    }
    const min = Number.isFinite(spec.min) ? spec.min : 0;
    const max = Number.isFinite(spec.max) ? spec.max : 30;
    const val = Number.isFinite(pref) ? pref : min;
    return Math.min(max, Math.max(min, val));
  }

  function renderSchemaFields(schema) {
    const root = document.getElementById('mlFieldsRoot');
    const features = (schema && schema.features) || {};
    const keys = Object.keys(features);
    const assigned = new Set();

    const groupsToRender = GROUPS.map(g => ({
      title: g.title,
      fields: g.fields.filter(k => Object.prototype.hasOwnProperty.call(features, k))
    })).filter(g => g.fields.length > 0);

    groupsToRender.forEach(g => g.fields.forEach(k => assigned.add(k)));
    const remaining = keys.filter(k => !assigned.has(k));
    if (remaining.length) groupsToRender.push({ title: 'Additional Features', fields: remaining });

    root.innerHTML = groupsToRender.map(group => {
      const hasBooleansOnly = group.fields.every(k => features[k].type === 'boolean');
      const itemsHtml = group.fields.map(key => {
        const spec = features[key];
        const id = 'ml_f_' + key;
        if (spec.type === 'boolean') {
          return `
            <div class="ml-field" data-field="${esc(key)}">
              <label class="ml-check" for="${esc(id)}">
                <span>${esc(prettyName(key))}</span>
                <input id="${esc(id)}" name="${esc(key)}" type="checkbox" />
              </label>
              <div class="ml-err-msg" id="ml_err_${esc(key)}"></div>
            </div>
          `;
        }
        if (spec.type === 'category') {
          const optsHtml = (spec.options || []).map(opt => `<option value="${esc(opt)}">${esc(opt)}</option>`).join('');
          return `
            <div class="ml-field" data-field="${esc(key)}">
              <label for="${esc(id)}">${esc(prettyName(key))}</label>
              <select id="${esc(id)}" name="${esc(key)}" required>${optsHtml}</select>
              <div class="ml-err-msg" id="ml_err_${esc(key)}"></div>
            </div>
          `;
        }
        return `
          <div class="ml-field" data-field="${esc(key)}">
            <label for="${esc(id)}">${esc(prettyName(key))} <span class="ml-range">${esc(spec.min)}–${esc(spec.max)}</span></label>
            <input id="${esc(id)}" name="${esc(key)}" type="number" step="1" min="${esc(spec.min)}" max="${esc(spec.max)}" required />
            <div class="ml-err-msg" id="ml_err_${esc(key)}"></div>
          </div>
        `;
      }).join('');

      return `
        <div class="ml-group">
          <h4 class="ml-group-title">${esc(group.title)}</h4>
          <div class="${hasBooleansOnly ? 'ml-bool-grid' : 'ml-grid'}">${itemsHtml}</div>
        </div>
      `;
    }).join('');

    document.getElementById('mlSchemaMeta').textContent = `${keys.length} fields · ${(schema.classes || []).length} classes`;
    const thr = Number(schema.threshold ?? 0.3);
    document.getElementById('mlThresholdTag').textContent = `Threshold: ${thr.toFixed(2)}`;
    applyDefaults();
  }

  function applyDefaults() {
    if (!schemaData || !schemaData.features) return;
    clearFieldErrors();
    for (const [key, spec] of Object.entries(schemaData.features)) {
      const el = document.getElementById('ml_f_' + key);
      if (!el) continue;
      const val = defaultValueFor(key, spec);
      if (spec.type === 'boolean') el.checked = Boolean(val);
      else el.value = String(val);
    }
  }

  function clearFieldErrors() {
    modal.querySelectorAll('.ml-field-err').forEach(el => el.classList.remove('ml-field-err'));
    modal.querySelectorAll('.ml-err-msg').forEach(el => { el.textContent = ''; });
  }

  function applyFieldErrors(fieldsMap) {
    clearFieldErrors();
    if (!fieldsMap) return;
    for (const [key, msg] of Object.entries(fieldsMap)) {
      const wrap = modal.querySelector(`.ml-field[data-field="${CSS.escape(key)}"]`);
      const errEl = document.getElementById('ml_err_' + key);
      if (wrap) wrap.classList.add('ml-field-err');
      if (errEl) errEl.textContent = String(msg);
    }
  }

  function collectAndValidatePayload() {
    const features = (schemaData && schemaData.features) || {};
    const payload = {};
    const errors = {};

    for (const [key, spec] of Object.entries(features)) {
      const el = document.getElementById('ml_f_' + key);
      if (!el) {
        errors[key] = 'missing';
        continue;
      }
      if (spec.type === 'boolean') {
        payload[key] = Boolean(el.checked);
      } else if (spec.type === 'category') {
        const val = String(el.value || '');
        if (!val) errors[key] = 'missing';
        else if (Array.isArray(spec.options) && !spec.options.includes(val)) errors[key] = 'invalid category';
        else payload[key] = val;
      } else {
        const raw = String(el.value || '').trim();
        if (!raw) {
          errors[key] = 'missing';
          continue;
        }
        const num = Number(raw);
        if (!Number.isFinite(num) || !Number.isInteger(num)) {
          errors[key] = 'must be a whole number';
          continue;
        }
        if (num < spec.min || num > spec.max) {
          errors[key] = `must be between ${spec.min} and ${spec.max}`;
          continue;
        }
        payload[key] = num;
      }
    }

    if (Object.keys(errors).length === 0) {
      const size = payload.household_size;
      for (const part of ['num_earners', 'num_under_14', 'num_aged_65_plus']) {
        if (payload[part] > size) errors[part] = 'cannot exceed household_size';
      }
      if (payload.num_under_14 + payload.num_aged_65_plus > size) {
        errors.num_under_14 = 'under-14 plus 65+ cannot exceed household_size';
      }
    }

    return { payload, errors };
  }

  function renderPrediction(result) {
    const box = document.getElementById('mlResultBody');
    const pred = result.predicted_class || 'Unknown';
    const probs = result.probabilities || {};
    const decision = result.decision || {};
    const threshold = Number(decision.threshold ?? 0.3);
    const vulnProb = Number(decision.vulnerable_probability ?? probs['Economically Vulnerable'] ?? 0);
    const flagged = Boolean(decision.flagged_by_threshold);
    const argmax = decision.argmax_class || pred;

    const verdictCls = pred === 'Economically Vulnerable' ? 'vuln' : (pred === 'High Income' ? 'high' : 'mid');
    const overrideNote = flagged && argmax !== pred
      ? `Threshold override active: raw argmax was <strong>${esc(argmax)}</strong>, flagged as <strong>Economically Vulnerable</strong> because P(Vulnerable) = ${(vulnProb * 100).toFixed(1)}% ≥ ${(threshold * 100).toFixed(0)}%.`
      : flagged
        ? `P(Economically Vulnerable) = ${(vulnProb * 100).toFixed(1)}% ≥ ${(threshold * 100).toFixed(0)}% threshold.`
        : `P(Economically Vulnerable) = ${(vulnProb * 100).toFixed(1)}% < ${(threshold * 100).toFixed(0)}% threshold; assigned higher remaining class (${esc(pred)}).`;

    const order = (schemaData && Array.isArray(schemaData.classes) && schemaData.classes.length)
      ? schemaData.classes
      : ['Economically Vulnerable', 'Middle Income', 'High Income'];

    const barsHtml = order.map(cls => {
      const p = Math.max(0, Math.min(1, Number(probs[cls] ?? 0)));
      const pct = (p * 100).toFixed(1);
      const clsTag = cls === 'Economically Vulnerable' ? 'vuln' : (cls === 'High Income' ? 'high' : 'mid');
      const tick = cls === 'Economically Vulnerable'
        ? `<div class="ml-thresh-tick" style="left:${(threshold * 100).toFixed(1)}%" title="Decision threshold ${(threshold * 100).toFixed(0)}%"></div>`
        : '';
      const sub = cls === 'Economically Vulnerable'
        ? `<div class="ml-thresh-label">Vertical marker = ${(threshold * 100).toFixed(0)}% vulnerability threshold</div>`
        : '';
      return `
        <div class="ml-prob-row ${clsTag}">
          <div class="ml-prob-top"><span>${esc(cls)}</span><strong>${pct}%</strong></div>
          <div class="ml-prob-track"><div class="ml-prob-fill" style="width:${pct}%"></div>${tick}</div>
          ${sub}
        </div>
      `;
    }).join('');

    box.innerHTML = `
      <div class="ml-verdict ${verdictCls}">
        <div class="ml-verdict-kicker">Predicted Classification</div>
        <div class="ml-verdict-class">${esc(pred)}</div>
        <div class="ml-verdict-note">${overrideNote}</div>
      </div>
      <div class="ml-prob-list">${barsHtml}</div>
    `;
  }

  function renderMetrics(m) {
    const body = document.getElementById('mlMetricsBody');
    const meta = document.getElementById('mlMetricsMeta');
    if (!m) {
      meta.textContent = 'Unavailable';
      body.innerHTML = '<div class="ml-result-empty">Metrics unavailable from <code>/ml/metrics</code>.</div>';
      return;
    }

    const pct = v => (Number(v) * 100).toFixed(1) + '%';
    meta.textContent = `n = ${Number(m.n_test || 0).toLocaleString()} · Threshold ${Number(m.threshold ?? 0.3).toFixed(2)}`;

    const cm = m.confusion_matrix || {};
    const labels = Array.isArray(cm.labels) ? cm.labels : ['Economically Vulnerable', 'Middle Income', 'High Income'];
    const shortLabel = s => s === 'Economically Vulnerable' ? 'Vulnerable' : (s === 'Middle Income' ? 'Middle' : 'High');
    const values = Array.isArray(cm.values) ? cm.values : [];

    const cmRows = values.map((row, rIdx) => `
      <tr>
        <th>${esc(shortLabel(labels[rIdx] || `C${rIdx}`))}</th>
        ${row.map((val, cIdx) => `<td class="${rIdx === cIdx ? 'diag' : ''}">${esc(val)}</td>`).join('')}
      </tr>
    `).join('');

    body.innerHTML = `
      <div class="ml-kpi-grid">
        <div class="ml-kpi"><span>Test Accuracy</span><b>${pct(m.accuracy)}</b></div>
        <div class="ml-kpi"><span>Macro F1</span><b>${pct(m.macro && m.macro.f1)}</b></div>
        <div class="ml-kpi"><span>Vuln. Recall</span><b>${pct(m.vulnerable && m.vulnerable.recall)}</b></div>
        <div class="ml-kpi"><span>Vuln. Precision</span><b>${pct(m.vulnerable && m.vulnerable.precision)}</b></div>
        <div class="ml-kpi"><span>Vuln. F1</span><b>${pct(m.vulnerable && m.vulnerable.f1)}</b></div>
        <div class="ml-kpi"><span>Pred. Vuln. Share</span><b>${Number(m.vulnerable && m.vulnerable.predicted_share_pct || 0).toFixed(1)}%</b></div>
      </div>
      <div class="ml-cm-wrap">
        <table class="ml-cm" aria-label="Confusion Matrix">
          <thead>
            <tr>
              <th>Actual \\ Pred</th>
              ${labels.map(l => `<th>${esc(shortLabel(l))}</th>`).join('')}
            </tr>
          </thead>
          <tbody>${cmRows}</tbody>
        </table>
        <div class="ml-cm-cap">${esc(m.source || 'Held-out test set confusion matrix')}</div>
      </div>
    `;
  }

  function setControlsEnabled(enabled) {
    const submitBtn = document.getElementById('mlSubmitBtn');
    const resetBtn = document.getElementById('mlResetBtn');
    if (submitBtn) submitBtn.disabled = !enabled;
    if (resetBtn) resetBtn.disabled = !enabled;
  }

  async function loadApiState() {
    if (isLoading) return;
    isLoading = true;
    setStatus('checking', 'Connecting…');
    showBanner(null);
    setControlsEnabled(false);

    try {
      const health = await fetchJson('/ml/health');
      if (!health.ok || !health.data || health.data.status !== 'ok') {
        throw new Error(`Health check failed (HTTP ${health.status})`);
      }
      apiOnline = true;
      setStatus('online', 'API Online');

      const [schemaRes, metricsRes] = await Promise.all([
        fetchJson('/ml/schema'),
        fetchJson('/ml/metrics').catch(() => ({ ok: false, status: 0, data: null }))
      ]);

      if (!schemaRes.ok || !schemaRes.data || !schemaRes.data.features) {
        throw new Error(`Failed to load /ml/schema (HTTP ${schemaRes.status})`);
      }

      schemaData = schemaRes.data;
      renderSchemaFields(schemaData);
      metricsData = metricsRes.ok ? metricsRes.data : null;
      renderMetrics(metricsData);
      setControlsEnabled(true);
    } catch (err) {
      apiOnline = false;
      setStatus('offline', 'API Offline');
      const reason = err && err.name === 'AbortError' ? 'Connection timed out' : (err && err.message ? err.message : 'Unable to reach Flask API');
      showBanner(
        'err',
        `ML Predictor API is offline at <code>${esc(apiBase)}</code> (${esc(reason)}). Start it in <code>Python/Dashboard/ml_predictor</code> with <code>python app.py</code>, or change the URL above.`,
        true
      );
      if (!schemaData) {
        document.getElementById('mlSchemaMeta').textContent = 'Offline';
        document.getElementById('mlMetricsBody').innerHTML = '<div class="ml-result-empty">API offline — metrics could not be loaded.</div>';
      } else {
        setControlsEnabled(false);
      }
    } finally {
      isLoading = false;
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isPredicting || !apiOnline || !schemaData) return;

    const { payload, errors } = collectAndValidatePayload();
    if (Object.keys(errors).length > 0) {
      applyFieldErrors(errors);
      showBanner('err', `Please fix ${Object.keys(errors).length} highlighted input field(s) before predicting.`);
      return;
    }

    clearFieldErrors();
    showBanner(null);
    isPredicting = true;
    const submitBtn = document.getElementById('mlSubmitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Predicting…';

    try {
      const res = await fetchJson('/ml/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.status === 422 && res.data && res.data.fields) {
        applyFieldErrors(res.data.fields);
        showBanner('err', 'Server validation rejected one or more fields. See highlighted inputs below.');
        return;
      }
      if (!res.ok || !res.data) {
        const msg = (res.data && res.data.message) || `Prediction request failed (HTTP ${res.status})`;
        showBanner('err', esc(msg));
        return;
      }
      renderPrediction(res.data);
    } catch (err) {
      apiOnline = false;
      setStatus('offline', 'API Offline');
      showBanner('err', `Lost connection to <code>${esc(apiBase)}</code> while predicting. Ensure <code>python app.py</code> is running and click Refresh.`, true);
    } finally {
      isPredicting = false;
      submitBtn.disabled = !apiOnline;
      submitBtn.textContent = 'Predict Vulnerability';
    }
  }

  function openModal() {
    if (!modal.childElementCount) buildShell();
    isOpen = true;
    backdrop.classList.add('open');
    modal.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    modal.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    if (!apiOnline || !schemaData) {
      loadApiState();
    }
  }

  function closeModal() {
    isOpen = false;
    backdrop.classList.remove('open');
    modal.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    modal.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.focus();
  }

  openBtn.addEventListener('click', openModal);
  backdrop.addEventListener('click', closeModal);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) {
      e.stopImmediatePropagation();
      closeModal();
    }
  }, true);
})();
