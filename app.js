(() => {
  'use strict';

  const ORG_NAME = 'Centro Especializado en Investigación y Tratamientos Oncológicos S.C.';
  const ORG_SHORT = 'CENEIT';
  const CATEGORIES = [
    'Transporte',
    'Hospedaje',
    'Alimentos',
    'Casetas',
    'Insumos médicos / otros'
  ];

  const ACCEPTED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const ACCEPTED_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);

  const CATEGORY_RULES = [
    {
      category: 'Casetas',
      keywords: [
        'caseta', 'peaje', 'capufe', 'telepeaje', 'iave', 'viapass', 'autopista',
        'cuota', 'puente', 'tag pase', 'pase urbano', 'toll', 'highway'
      ]
    },
    {
      category: 'Hospedaje',
      keywords: [
        'hotel', 'motel', 'hostal', 'airbnb', 'hospedaje', 'habitacion', 'habitación',
        'estancia', 'lodging', 'resort', 'fiesta inn', 'city express', 'marriott',
        'holiday inn', 'ibis', 'one hotel', 'onehotels', 'hampton', 'suites', 'posada'
      ]
    },
    {
      category: 'Transporte',
      keywords: [
        'uber', 'didi', 'cabify', 'taxi', 'gasolina', 'combustible', 'magna', 'premium',
        'diesel', 'pemex', 'shell', 'mobil', 'g500', 'bp ', 'totalenergies', 'orsan',
        'estacion de servicio', 'estación de servicio', 'estacionamiento', 'parking',
        'pension auto', 'aeromexico', 'aeroméxico', 'volaris', 'vivaaerobus', 'viva aerobus',
        'boleto', 'autobus', 'autobús', 'ado ', 'etn ', 'primera plus', 'metro',
        'metrobus', 'metrobús', 'vuelo', 'flight', 'fuel', 'gas station', 'transport'
      ]
    },
    {
      category: 'Alimentos',
      keywords: [
        'restaurante', 'restaurant', 'cafe', 'café', 'cafeteria', 'cafetería', 'starbucks',
        'vips', 'sanborns', 'toks', 'wings', 'pizza', 'tacos', 'taqueria', 'taquería',
        'desayuno', 'comida', 'cena', 'alimentos', 'bebidas', 'consumo', 'panaderia',
        'panadería', 'cocina', 'fonda', 'burger', 'mcdonald', 'subways', 'subway',
        'oxxo', '7-eleven', 'seven eleven', 'circle k', 'supermercado', 'walmart', 'soriana',
        'chedraui', 'bakery', 'bistro', 'dining', 'lunch', 'dinner', 'breakfast'
      ]
    },
    {
      category: 'Insumos médicos / otros',
      keywords: [
        'farmacia', 'pharmacy', 'medico', 'médico', 'medica', 'médica', 'hospital',
        'clinica', 'clínica', 'laboratorio', 'oncolog', 'jeringa', 'gasa', 'guantes',
        'insumo', 'material', 'san pablo', 'benavides', 'guadalajara', 'del ahorro',
        'similares', 'office depot', 'officemax', 'lumen', 'papeleria', 'papelería'
      ]
    }
  ];

  const MONTH_MAP = {
    ene: 1, enero: 1, jan: 1, january: 1,
    feb: 2, febrero: 2, february: 2,
    mar: 3, marzo: 3, march: 3,
    abr: 4, abril: 4, apr: 4, april: 4,
    may: 5, mayo: 5,
    jun: 6, junio: 6, june: 6,
    jul: 7, julio: 7, july: 7,
    ago: 8, agosto: 8, aug: 8, august: 8,
    sep: 9, sept: 9, set: 9, septiembre: 9, september: 9,
    oct: 10, octubre: 10, october: 10,
    nov: 11, noviembre: 11, november: 11,
    dic: 12, diciembre: 12, dec: 12, december: 12
  };

  // Estado estrictamente en memoria (cero persistencia)
  const state = {
    items: [],
    nextId: 1,
    isProcessing: false,
    activeWorker: null,
    sessionToken: 1,
    currentBatchFile: '',
    currentBatchIndex: 0,
    currentBatchTotal: 0,
    activeModalId: null
  };

  // Referencias DOM
  const els = {
    libWarningBanner: document.getElementById('libWarningBanner'),
    inputColaborador: document.getElementById('inputColaborador'),
    inputArea: document.getElementById('inputArea'),
    inputMotivo: document.getElementById('inputMotivo'),
    inputPeriodoInicio: document.getElementById('inputPeriodoInicio'),
    inputPeriodoFin: document.getElementById('inputPeriodoFin'),
    dropZone: document.getElementById('dropZone'),
    fileInput: document.getElementById('fileInput'),
    btnSelectFiles: document.getElementById('btnSelectFiles'),
    chkPreprocess: document.getElementById('chkPreprocess'),
    ocrStatusBanner: document.getElementById('ocrStatusBanner'),
    ocrStatusText: document.getElementById('ocrStatusText'),
    ocrStatusPct: document.getElementById('ocrStatusPct'),
    ocrProgressFill: document.getElementById('ocrProgressFill'),
    previewEmptyHint: document.getElementById('previewEmptyHint'),
    previewStrip: document.getElementById('previewStrip'),
    kpiCount: document.getElementById('kpiCount'),
    kpiSubtotal: document.getElementById('kpiSubtotal'),
    kpiIva: document.getElementById('kpiIva'),
    kpiTotal: document.getElementById('kpiTotal'),
    categoryBreakdown: document.getElementById('categoryBreakdown'),
    chkAutoTotal: document.getElementById('chkAutoTotal'),
    btnAddRow: document.getElementById('btnAddRow'),
    btnProcessPending: document.getElementById('btnProcessPending'),
    tableEmptyState: document.getElementById('tableEmptyState'),
    tableContainer: document.getElementById('tableContainer'),
    itemsTbody: document.getElementById('itemsTbody'),
    footCountLabel: document.getElementById('footCountLabel'),
    footSubtotal: document.getElementById('footSubtotal'),
    footIva: document.getElementById('footIva'),
    footTotal: document.getElementById('footTotal'),
    chkIncludeImages: document.getElementById('chkIncludeImages'),
    btnExportPdf: document.getElementById('btnExportPdf'),
    btnExportPdfHeader: document.getElementById('btnExportPdfHeader'),
    exportHint: document.getElementById('exportHint'),
    btnClearAll: document.getElementById('btnClearAll'),
    previewModal: document.getElementById('previewModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalSubtitle: document.getElementById('modalSubtitle'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    modalImageWrap: document.getElementById('modalImageWrap'),
    modalImage: document.getElementById('modalImage'),
    modalNoImage: document.getElementById('modalNoImage'),
    modalMetaSummary: document.getElementById('modalMetaSummary'),
    modalReocrBtn: document.getElementById('modalReocrBtn'),
    modalCopyTextBtn: document.getElementById('modalCopyTextBtn'),
    modalOcrText: document.getElementById('modalOcrText'),
    toastContainer: document.getElementById('toastContainer')
  };

  /* -------------------- Utilidades -------------------- */

  function round2(n) {
    const val = Number(n);
    if (!Number.isFinite(val)) return 0;
    return Math.round((val + Number.EPSILON) * 100) / 100;
  }

  function parseInputAmount(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) && raw >= 0 ? round2(raw) : 0;
    const cleaned = String(raw || '').replace(/[^\d.-]/g, '');
    const n = parseFloat(cleaned);
    return Number.isFinite(n) && n >= 0 ? round2(n) : 0;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(round2(value));
  }

  function formatNumInput(value) {
    return round2(value).toFixed(2);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pdfSafeText(str) {
    return String(str ?? '')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/[^\x20-\x7E\xA0-\xFF–—‘’“”•…]/g, '')
      .trim();
  }

  function formatDateMX(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }

  function getTodayIsoLocal() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isValidDateParts(y, m, d) {
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function isValidRfc(str) {
    if (!str) return true;
    const clean = str.toUpperCase().trim();
    return /^[A-ZÑ&]{3,4}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[A-Z0-9]{3}$/.test(clean);
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  }

  function checkLibraries() {
    const missing = [];
    if (!window.Tesseract) missing.push('Tesseract.js (OCR)');
    if (!window.jspdf || !window.jspdf.jsPDF) missing.push('jsPDF');
    else {
      const probe = new window.jspdf.jsPDF();
      if (typeof probe.autoTable !== 'function') missing.push('jsPDF-AutoTable');
    }
    if (missing.length > 0) {
      els.libWarningBanner.textContent =
        `No se pudieron cargar las librerías externas: ${missing.join(', ')}. Verifica tu conexión a internet o que tu red permita jsDelivr CDN y recarga la página.`;
      els.libWarningBanner.classList.remove('hidden');
    } else {
      els.libWarningBanner.classList.add('hidden');
    }
  }

  /* -------------------- Procesamiento de imagen -------------------- */

  function isAcceptedFile(file) {
    if (!file) return false;
    if (ACCEPTED_MIME.has(file.type)) return true;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    return ACCEPTED_EXT.has(ext);
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo decodificar la imagen.'));
      };
      img.src = url;
    });
  }

  async function preprocessImageForOcr(file) {
    const img = await loadImageFromBlob(file);
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;

    const maxSide = 2200;
    const minWidth = 1000;
    let scale = 1;
    if (w < minWidth) scale = minWidth / w;
    if (Math.max(w * scale, h * scale) > maxSide) {
      scale = maxSide / Math.max(w, h);
    }

    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const contrast = 1.35;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const enhanced = Math.min(255, Math.max(0, contrast * (gray - 128) + 128));
      data[i] = enhanced;
      data[i + 1] = enhanced;
      data[i + 2] = enhanced;
    }
    ctx.putImageData(imageData, 0, 0);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    canvas.width = 0;
    canvas.height = 0;
    return blob || file;
  }

  async function fileToJpegDataUrl(file, maxDim = 1800, quality = 0.86) {
    const img = await loadImageFromBlob(file);
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    const largest = Math.max(w, h);
    if (largest > maxDim) {
      const ratio = maxDim / largest;
      w = Math.max(1, Math.round(w * ratio));
      h = Math.max(1, Math.round(h * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    canvas.width = 0;
    canvas.height = 0;
    return { dataUrl, width: w, height: h };
  }

  /* -------------------- Parser de texto OCR (MX / EN) -------------------- */

  function normalizeTextForMatch(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function parseCurrencyString(token) {
    if (!token) return null;
    let s = String(token)
      .trim()
      .replace(/[Oo]/g, '0')
      .replace(/\s+/g, '')
      .replace(/[^\d.,]/g, '');
    if (!s || !/\d/.test(s)) return null;

    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');

    if (lastComma > lastDot && s.length - lastComma - 1 === 2) {
      // Formato 1.234,56 o 1234,56
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (lastDot > lastComma && s.length - lastDot - 1 === 2) {
      // Formato 1,234.56 o 1234.56
      s = s.replace(/,/g, '');
    } else if (lastComma !== -1 && lastDot === -1) {
      const after = s.length - lastComma - 1;
      s = after === 2 ? s.replace(',', '.') : s.replace(/,/g, '');
    } else {
      s = s.replace(/,/g, '');
    }

    const val = parseFloat(s);
    if (!Number.isFinite(val) || val < 0 || val > 5000000) return null;
    return round2(val);
  }

  function extractAmountsFromLine(line) {
    // Quitar porcentajes (ej. "16%", "8.0%") para no confundir tasa IVA con importe
    const stripped = line.replace(/\b\d{1,2}(?:[.,]\d{1,2})?\s*%/g, ' ');
    const regex = /\$?\s*(\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{2})|\d+[.,]\d{2})/g;
    const matches = [];
    let m;
    while ((m = regex.exec(stripped)) !== null) {
      const parsed = parseCurrencyString(m[1]);
      if (parsed !== null) matches.push(parsed);
    }
    return matches;
  }

  function extractAmountByKeywords(lines, matchFn, rejectFn) {
    let best = null;
    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const norm = normalizeTextForMatch(rawLine);
      if (rejectFn && rejectFn(norm)) continue;
      if (!matchFn(norm)) continue;

      let candidates = extractAmountsFromLine(rawLine);
      if (candidates.length === 0 && i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (nextLine.length < 36) {
          candidates = extractAmountsFromLine(nextLine);
        }
      }
      if (candidates.length > 0) {
        best = candidates[candidates.length - 1];
      }
    }
    return best;
  }

  function extractRfc(text) {
    const cleanText = text.toUpperCase();
    const lines = cleanText.split(/\r?\n/);

    // Primero buscar específicamente en líneas con "RFC"
    for (const line of lines) {
      if (!/R\.?\s*F\.?\s*C/.test(line)) continue;
      const afterLabel = line.replace(/^.*?R\.?\s*F\.?\s*C\.?\s*[:\-]?\s*/, '');
      const tokenMatch = afterLabel.match(/[A-ZÑ&]{3,4}[A-Z0-9]{6}[A-Z0-9]{3}/);
      if (tokenMatch) {
        const raw = tokenMatch[0];
        const prefixLen = raw.length === 13 ? 4 : 3;
        const prefix = raw.slice(0, prefixLen);
        const datePart = raw
          .slice(prefixLen, prefixLen + 6)
          .replace(/O/g, '0')
          .replace(/[IL]/g, '1')
          .replace(/S/g, '5')
          .replace(/B/g, '8')
          .replace(/Z/g, '2');
        const homoclave = raw.slice(prefixLen + 6);
        const normalized = prefix + datePart + homoclave;
        if (isValidRfc(normalized) && normalized !== 'XAXX010101000' && normalized !== 'XEXX010101000') {
          return normalized;
        }
      }
    }

    // Respaldo: buscar patrón RFC válido en todo el documento (ignorando genérico)
    const generalRegex = /\b([A-ZÑ&]{3,4}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[A-Z0-9]{3})\b/g;
    let m;
    while ((m = generalRegex.exec(cleanText)) !== null) {
      const candidate = m[1];
      if (candidate === 'XAXX010101000' || candidate === 'XEXX010101000') continue;
      if (isValidRfc(candidate)) return candidate;
    }
    return '';
  }

  function extractDate(text) {
    // 1. Formato ISO YYYY-MM-DD / YYYY/MM/DD
    let m = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      if (isValidDateParts(y, mo, d)) {
        return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }

    // 2. Formato DD/MM/YYYY o DD-MM-YY o DD.MM.YYYY
    const dmyRegex = /\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})\b/g;
    while ((m = dmyRegex.exec(text)) !== null) {
      const d = Number(m[1]);
      const mo = Number(m[2]);
      let y = Number(m[3]);
      if (y < 100) y = y <= 70 ? 2000 + y : 1900 + y;
      if (isValidDateParts(y, mo, d)) {
        return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }

    // 3. Formato textual español/inglés: "18 de diciembre de 2026" o "18 dic 2026"
    const norm = normalizeTextForMatch(text);
    const textDateRegex = /\b(\d{1,2})\s*(?:de\s+|[-/]\s*)?([a-z]{3,10})\.?\s*(?:de\s+|del\s+|[-/]\s*|,\s*)?(20\d{2})\b/g;
    while ((m = textDateRegex.exec(norm)) !== null) {
      const d = Number(m[1]);
      const mo = MONTH_MAP[m[2]] || MONTH_MAP[m[2].slice(0, 3)];
      const y = Number(m[3]);
      if (mo && isValidDateParts(y, mo, d)) {
        return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }

    // 4. Formato inglés "DEC 18, 2026"
    const engDateRegex = /\b([a-z]{3,9})\.?\s+(\d{1,2}),?\s+(20\d{2})\b/g;
    while ((m = engDateRegex.exec(norm)) !== null) {
      const mo = MONTH_MAP[m[1]] || MONTH_MAP[m[1].slice(0, 3)];
      const d = Number(m[2]);
      const y = Number(m[3]);
      if (mo && isValidDateParts(y, mo, d)) {
        return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }

    return '';
  }

  function extractMerchant(lines, fallbackFileName) {
    const ignorePattern = /^(ticket|folio|fecha|hora|rfc|r\.f\.c|factura|cfdi|comprobante|nota|recibo|regimen|régimen|expedido|sucursal|direccion|dirección|tel|telefono|teléfono|col\.?|calle|av\.?|blvd|c\.p\.?|cp\s|cdmx|mexico|méxico|cliente|emisor|receptor|cajero|caja|mesa|orden|pagina|página|serie|uuid|sello|cadena|uso cfdi|forma de pago|metodo de pago)/i;

    for (const line of lines.slice(0, 12)) {
      const cleaned = line.replace(/\s{2,}/g, ' ').trim();
      if (cleaned.length < 3 || cleaned.length > 72) continue;
      if (ignorePattern.test(cleaned)) continue;
      if (/^[\d\s.,:/\-()$#]+$/.test(cleaned)) continue;
      if (/@|www\.|http/i.test(cleaned)) continue;
      const letters = (cleaned.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) || []).length;
      if (letters >= 3) {
        return cleaned;
      }
    }
    return fallbackFileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  }

  function detectCategory(text) {
    const norm = normalizeTextForMatch(text);
    let bestCategory = 'Insumos médicos / otros';
    let bestScore = 0;

    for (const rule of CATEGORY_RULES) {
      let score = 0;
      for (const kw of rule.keywords) {
        if (norm.includes(kw)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestCategory = rule.category;
      }
    }
    return bestCategory;
  }

  function parseReceiptOcrText(rawText, fileName) {
    const lines = String(rawText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const rfc = extractRfc(rawText);
    const fecha = extractDate(rawText);
    const comercio = extractMerchant(lines, fileName);
    const categoria = detectCategory(`${fileName} ${rawText}`);

    const subtotalRaw = extractAmountByKeywords(
      lines,
      (norm) => /\b(sub[\s\-]*total|importe\s+neto|importe\s+antes|base\s+iva)\b/.test(norm),
      (norm) => /\b(descuento|ahorro)\b/.test(norm)
    );

    const ivaRaw = extractAmountByKeywords(
      lines,
      (norm) => /\b(i\.?\s*v\.?\s*a\.?|impuesto\s+trasladado|tax|vat)\b/.test(norm),
      (norm) => /\b(iva\s+incluido|incluye\s+iva|sin\s+iva|exento|tasa\s*0)\b/.test(norm) && !/\$\s*\d/.test(norm)
    );

    const totalRaw = extractAmountByKeywords(
      lines,
      (norm) => /\b(total\s+a\s+pagar|gran\s+total|importe\s+total|grand\s+total|amount\s+due|total\s+mxn|total\s+mn|total)\b/.test(norm),
      (norm) => /\b(sub[\s\-]*total|total\s+de?\s*(articulos|piezas|productos|unidades|ahorro)|ahorro\s+total|iva\s+total|descuento|puntos)\b/.test(norm)
    );

    let subtotal = subtotalRaw;
    let iva = ivaRaw;
    let total = totalRaw;

    // Respaldo: si no se detectó "TOTAL", tomar el monto decimal más alto de líneas monetarias válidas
    if (total === null) {
      let maxVal = null;
      for (const line of lines) {
        const norm = normalizeTextForMatch(line);
        if (/\b(cambio|efectivo|pago|recibido|tarjeta|folio|autorizacion|telefono)\b/.test(norm)) continue;
        const amounts = extractAmountsFromLine(line);
        for (const a of amounts) {
          if (a > 0 && (maxVal === null || a > maxVal)) maxVal = a;
        }
      }
      total = maxVal;
    }

    // Conciliación prudente sin inventar IVA en tickets exentos o sin desglose
    if (total !== null && subtotal !== null && iva === null) {
      const diff = round2(total - subtotal);
      iva = diff >= 0 && diff <= subtotal * 0.25 ? diff : 0;
    } else if (total !== null && iva !== null && subtotal === null) {
      subtotal = total >= iva ? round2(total - iva) : total;
    } else if (total === null && subtotal !== null && iva !== null) {
      total = round2(subtotal + iva);
    } else if (total === null && subtotal !== null && iva === null) {
      iva = 0;
      total = subtotal;
    } else if (total !== null && subtotal === null && iva === null) {
      subtotal = total;
      iva = 0;
    }

    return {
      comercio: comercio || '',
      categoria,
      fecha,
      rfc,
      subtotal: round2(subtotal ?? 0),
      iva: round2(iva ?? 0),
      total: round2(total ?? 0)
    };
  }

  /* -------------------- Gestión de estado y OCR -------------------- */

  function createItemFromFile(file) {
    return {
      id: `item_${state.nextId++}`,
      file,
      fileName: file.name,
      objectUrl: URL.createObjectURL(file),
      status: 'pending',
      statusMsg: 'En espera',
      rawText: '',
      comercio: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(),
      categoria: detectCategory(file.name),
      fecha: '',
      rfc: '',
      subtotal: 0,
      iva: 0,
      total: 0
    };
  }

  function createManualItem() {
    return {
      id: `item_${state.nextId++}`,
      file: null,
      fileName: 'Registro manual',
      objectUrl: null,
      status: 'manual',
      statusMsg: 'Captura manual',
      rawText: '',
      comercio: '',
      categoria: 'Transporte',
      fecha: getTodayIsoLocal(),
      rfc: '',
      subtotal: 0,
      iva: 0,
      total: 0
    };
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const valid = [];
    let rejected = 0;
    for (const file of incoming) {
      if (isAcceptedFile(file)) valid.push(file);
      else rejected++;
    }

    if (rejected > 0) {
      showToast(`${rejected} archivo(s) omitido(s). Solo se admiten JPG, PNG o WEBP.`, 'error');
    }
    if (valid.length === 0) return;

    const newIds = [];
    for (const file of valid) {
      const item = createItemFromFile(file);
      state.items.push(item);
      newIds.push(item.id);
    }

    renderAll();
    showToast(`${valid.length} comprobante(s) agregado(s). Iniciando OCR...`);
    processQueue(newIds);
  }

  function updateOcrProgress(message, pct) {
    els.ocrStatusBanner.classList.remove('hidden');
    els.ocrStatusText.textContent = message;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    els.ocrStatusPct.textContent = `${clamped}%`;
    els.ocrProgressFill.style.width = `${clamped}%`;
  }

  function translateOcrStatus(status) {
    switch (status) {
      case 'loading tesseract core':
        return 'Cargando motor Tesseract';
      case 'initializing tesseract':
        return 'Inicializando motor OCR';
      case 'loading language traineddata':
        return 'Cargando idiomas español/inglés';
      case 'initializing api':
        return 'Preparando reconocimiento';
      case 'recognizing text':
        return 'Extrayendo texto';
      default:
        return 'Procesando';
    }
  }

  async function processQueue(itemIds) {
    if (!itemIds || itemIds.length === 0) return;
    if (!window.Tesseract) {
      showToast('Tesseract.js no está disponible. Verifica tu conexión a internet.', 'error');
      return;
    }

    if (state.isProcessing) {
      showToast('Espera a que termine el lote OCR actual para reprocesar.', 'info');
      return;
    }

    const token = state.sessionToken;
    state.isProcessing = true;
    state.currentBatchTotal = itemIds.length;
    state.currentBatchIndex = 0;

    updateOcrProgress('Inicializando motor OCR (español / inglés)...', 2);

    let worker = null;
    try {
      worker = await window.Tesseract.createWorker('spa+eng', 1, {
        logger: (m) => {
          if (token !== state.sessionToken) return;
          const filePct = typeof m.progress === 'number' ? m.progress : 0;
          const base = ((Math.max(1, state.currentBatchIndex) - 1) / Math.max(1, state.currentBatchTotal)) * 100;
          const span = 100 / Math.max(1, state.currentBatchTotal);
          const overall = m.status === 'recognizing text' ? base + filePct * span : Math.max(4, filePct * 25);
          const label = translateOcrStatus(m.status);
          updateOcrProgress(
            `${label} (${state.currentBatchIndex}/${state.currentBatchTotal}): ${state.currentBatchFile}`,
            overall
          );
        }
      });

      if (token !== state.sessionToken) {
        await worker.terminate();
        return;
      }
      state.activeWorker = worker;

      for (let i = 0; i < itemIds.length; i++) {
        if (token !== state.sessionToken) break;
        const item = state.items.find((x) => x.id === itemIds[i]);
        if (!item || !item.file) continue;

        state.currentBatchIndex = i + 1;
        state.currentBatchFile = item.fileName;
        item.status = 'processing';
        item.statusMsg = 'Extrayendo texto...';
        renderPreviewStrip();
        updateRowStatusUI(item);

        try {
          const source = els.chkPreprocess.checked
            ? await preprocessImageForOcr(item.file)
            : item.file;
          if (token !== state.sessionToken) break;

          const { data } = await worker.recognize(source);
          if (token !== state.sessionToken) break;

          item.rawText = data && typeof data.text === 'string' ? data.text.trim() : '';
          const parsed = parseReceiptOcrText(item.rawText, item.fileName);

          item.comercio = parsed.comercio;
          item.categoria = parsed.categoria;
          item.fecha = parsed.fecha;
          item.rfc = parsed.rfc;
          item.subtotal = parsed.subtotal;
          item.iva = parsed.iva;
          item.total = parsed.total;
          item.status = 'done';
          item.statusMsg = item.rawText ? 'OCR completado' : 'Sin texto legible';
        } catch (err) {
          if (token !== state.sessionToken) break;
          console.error('Error OCR en', item.fileName, err);
          item.status = 'error';
          item.statusMsg = 'Error al procesar imagen';
        }

        renderAll();
        if (state.activeModalId === item.id) {
          populateModal(item);
        }
      }

      if (token === state.sessionToken) {
        updateOcrProgress('Procesamiento OCR finalizado.', 100);
        showToast('Extracción OCR completada. Revisa y ajusta los campos si es necesario.', 'success');
        setTimeout(() => {
          if (!state.isProcessing && token === state.sessionToken) {
            els.ocrStatusBanner.classList.add('hidden');
          }
        }, 1800);
      }
    } catch (err) {
      console.error('Error al inicializar Tesseract.js:', err);
      if (token === state.sessionToken) {
        els.ocrStatusBanner.classList.add('hidden');
        showToast('No se pudo inicializar Tesseract.js. Revisa tu conexión.', 'error');
      }
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch (_) {
          // Ignorar error de cierre de worker
        }
      }
      if (token === state.sessionToken) {
        state.activeWorker = null;
        state.isProcessing = false;
        renderPreviewStrip();
        updatePendingButton();
      }
    }
  }

  function removeItem(id) {
    const idx = state.items.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const [removed] = state.items.splice(idx, 1);
    if (removed.objectUrl) URL.revokeObjectURL(removed.objectUrl);
    if (state.activeModalId === id) closeModal();
    renderAll();
  }

  async function clearAll() {
    state.sessionToken += 1;
    state.isProcessing = false;
    if (state.activeWorker) {
      const w = state.activeWorker;
      state.activeWorker = null;
      try {
        await w.terminate();
      } catch (_) {
        // Ignorar cierre forzado
      }
    }

    for (const item of state.items) {
      if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
    }
    state.items = [];
    state.nextId = 1;
    state.currentBatchFile = '';
    state.currentBatchIndex = 0;
    state.currentBatchTotal = 0;

    els.fileInput.value = '';
    els.inputColaborador.value = '';
    els.inputArea.value = '';
    els.inputMotivo.value = '';
    els.inputPeriodoInicio.value = '';
    els.inputPeriodoFin.value = '';
    els.chkIncludeImages.checked = true;
    els.chkAutoTotal.checked = true;
    els.chkPreprocess.checked = true;
    els.ocrStatusBanner.classList.add('hidden');
    closeModal();
    renderAll();
    showToast('Sesión limpiada. No quedaron datos en memoria.', 'success');
  }

  /* -------------------- Renderizado -------------------- */

  function renderAll() {
    renderPreviewStrip();
    renderTable();
    updateTotalsUI();
    updatePendingButton();
  }

  function renderPreviewStrip() {
    const withImages = state.items.filter((x) => x.objectUrl);
    if (withImages.length === 0) {
      els.previewEmptyHint.classList.remove('hidden');
      els.previewStrip.classList.add('hidden');
      els.previewStrip.innerHTML = '';
      return;
    }

    els.previewEmptyHint.classList.add('hidden');
    els.previewStrip.classList.remove('hidden');

    const statusLabelMap = {
      done: 'Listo',
      processing: 'Leyendo...',
      pending: 'En cola',
      error: 'Error'
    };

    els.previewStrip.innerHTML = withImages
      .map((item) => {
        const sClass = `status-${item.status}`;
        const sLabel = statusLabelMap[item.status] || 'Listo';
        return `
          <div class="thumb-card" data-preview-id="${escapeHtml(item.id)}" title="${escapeHtml(item.fileName)}">
            <button type="button" class="thumb-remove" data-remove-id="${escapeHtml(item.id)}" aria-label="Eliminar ${escapeHtml(item.fileName)}">×</button>
            <img src="${item.objectUrl}" alt="Vista previa de ${escapeHtml(item.fileName)}">
            <div class="thumb-meta">
              <span class="thumb-name">${escapeHtml(item.fileName)}</span>
              <span class="thumb-status ${sClass}">${sLabel}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function getRowStatusDot(item) {
    if (item.status === 'processing') return { cls: 'dot-processing', title: 'Procesando OCR...' };
    if (item.status === 'error') return { cls: 'dot-error', title: 'Error OCR; puedes capturar manualmente' };
    const diff = Math.abs(round2(item.subtotal + item.iva) - round2(item.total));
    if (diff > 0.05) {
      return {
        cls: 'dot-warning',
        title: `Diferencia de ${formatCurrency(diff)} entre (Subtotal + IVA) y Total`
      };
    }
    if (item.status === 'manual') return { cls: 'dot-manual', title: 'Registro manual' };
    return { cls: 'dot-done', title: item.statusMsg || 'OCR completado' };
  }

  function updateRowStatusUI(item) {
    const row = els.itemsTbody.querySelector(`tr[data-id="${item.id}"]`);
    if (!row) return;
    const dot = row.querySelector('.row-dot');
    const totalInput = row.querySelector('[data-field="total"]');
    const rfcInput = row.querySelector('[data-field="rfc"]');
    const info = getRowStatusDot(item);
    if (dot) {
      dot.className = `row-dot ${info.cls}`;
      dot.title = info.title;
    }
    if (totalInput) {
      const diff = Math.abs(round2(item.subtotal + item.iva) - round2(item.total));
      totalInput.classList.toggle('is-warning', diff > 0.05);
      totalInput.title = diff > 0.05 ? `Subtotal + IVA = ${formatCurrency(item.subtotal + item.iva)}` : '';
    }
    if (rfcInput) {
      const invalid = Boolean(item.rfc) && !isValidRfc(item.rfc);
      rfcInput.classList.toggle('is-warning', invalid);
      rfcInput.title = invalid ? 'Revisa el formato del RFC (12 o 13 caracteres)' : '';
    }
  }

  function renderTable() {
    if (state.items.length === 0) {
      els.tableEmptyState.classList.remove('hidden');
      els.tableContainer.classList.add('hidden');
      els.itemsTbody.innerHTML = '';
      return;
    }

    els.tableEmptyState.classList.add('hidden');
    els.tableContainer.classList.remove('hidden');

    els.itemsTbody.innerHTML = state.items
      .map((item, idx) => {
        const dot = getRowStatusDot(item);
        const diff = Math.abs(round2(item.subtotal + item.iva) - round2(item.total));
        const rfcInvalid = Boolean(item.rfc) && !isValidRfc(item.rfc);

        const optionsHtml = CATEGORIES.map(
          (cat) => `<option value="${escapeHtml(cat)}" ${item.categoria === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
        ).join('');

        const thumbHtml = item.objectUrl
          ? `<img class="mini-thumb" src="${item.objectUrl}" alt="">`
          : `<span class="mini-thumb-placeholder">MAN</span>`;

        return `
          <tr data-id="${escapeHtml(item.id)}">
            <td class="col-idx">
              <span class="idx-wrap">
                <span class="row-dot ${dot.cls}" title="${escapeHtml(dot.title)}"></span>
                ${idx + 1}
              </span>
            </td>
            <td class="col-file">
              <button type="button" class="file-cell-btn" data-action="inspect" title="Ver imagen y texto OCR: ${escapeHtml(item.fileName)}">
                ${thumbHtml}
                <span class="file-name-text">${escapeHtml(item.fileName)}</span>
              </button>
            </td>
            <td class="col-merchant">
              <input type="text" class="cell-input" data-field="comercio" value="${escapeHtml(item.comercio)}" placeholder="Nombre del comercio o concepto">
            </td>
            <td class="col-cat">
              <select class="cell-select" data-field="categoria" aria-label="Categoría de viático">${optionsHtml}</select>
            </td>
            <td class="col-date">
              <input type="date" class="cell-input" data-field="fecha" value="${escapeHtml(item.fecha)}">
            </td>
            <td class="col-rfc">
              <input type="text" class="cell-input is-rfc ${rfcInvalid ? 'is-warning' : ''}" data-field="rfc" maxlength="13" value="${escapeHtml(item.rfc)}" placeholder="RFC" title="${rfcInvalid ? 'Revisa el formato del RFC (12 o 13 caracteres)' : ''}">
            </td>
            <td class="col-num">
              <input type="number" step="0.01" min="0" class="cell-input is-num" data-field="subtotal" value="${formatNumInput(item.subtotal)}">
            </td>
            <td class="col-num">
              <input type="number" step="0.01" min="0" class="cell-input is-num" data-field="iva" value="${formatNumInput(item.iva)}">
            </td>
            <td class="col-num">
              <input type="number" step="0.01" min="0" class="cell-input is-num ${diff > 0.05 ? 'is-warning' : ''}" data-field="total" value="${formatNumInput(item.total)}" title="${diff > 0.05 ? `Subtotal + IVA = ${formatCurrency(item.subtotal + item.iva)}` : ''}">
            </td>
            <td class="col-actions">
              <div class="row-actions">
                <button type="button" class="row-btn" data-action="split-iva" title="Desglosar 16% IVA incluido desde el Total">16%</button>
                <button type="button" class="row-btn" data-action="inspect" title="Ver imagen y texto OCR">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </button>
                <button type="button" class="row-btn row-btn-danger" data-action="delete" title="Eliminar fila">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function computeSummary() {
    let subtotal = 0;
    let iva = 0;
    let total = 0;
    const byCategory = {};
    for (const cat of CATEGORIES) {
      byCategory[cat] = { count: 0, total: 0 };
    }
    for (const item of state.items) {
      subtotal += round2(item.subtotal);
      iva += round2(item.iva);
      total += round2(item.total);
      const bucket = byCategory[item.categoria] || byCategory['Insumos médicos / otros'];
      bucket.count += 1;
      bucket.total += round2(item.total);
    }
    return {
      count: state.items.length,
      subtotal: round2(subtotal),
      iva: round2(iva),
      total: round2(total),
      byCategory
    };
  }

  function updateTotalsUI() {
    const s = computeSummary();
    els.kpiCount.textContent = String(s.count);
    els.kpiSubtotal.textContent = formatCurrency(s.subtotal);
    els.kpiIva.textContent = formatCurrency(s.iva);
    els.kpiTotal.textContent = formatCurrency(s.total);

    els.footCountLabel.textContent = s.count === 1 ? '1 registro' : `${s.count} registros`;
    els.footSubtotal.textContent = formatCurrency(s.subtotal);
    els.footIva.textContent = formatCurrency(s.iva);
    els.footTotal.textContent = formatCurrency(s.total);

    const activeCats = CATEGORIES.filter((cat) => s.byCategory[cat].count > 0);
    els.categoryBreakdown.innerHTML = activeCats
      .map(
        (cat) => `
          <span class="cat-pill">
            <span>${escapeHtml(cat)} (${s.byCategory[cat].count})</span>
            <strong>${formatCurrency(s.byCategory[cat].total)}</strong>
          </span>
        `
      )
      .join('');

    const hasItems = s.count > 0;
    els.btnExportPdf.disabled = !hasItems;
    els.btnExportPdfHeader.disabled = !hasItems;
    els.exportHint.textContent = hasItems
      ? `Listo para exportar ${s.count === 1 ? '1 comprobante' : `${s.count} comprobantes`} por un total de ${formatCurrency(s.total)}.`
      : 'Agrega al menos un comprobante o fila manual para habilitar la exportación.';
  }

  function updatePendingButton() {
    const pendingCount = state.items.filter(
      (x) => x.file && (x.status === 'pending' || x.status === 'error')
    ).length;
    if (pendingCount > 0 && !state.isProcessing) {
      els.btnProcessPending.classList.remove('hidden');
      els.btnProcessPending.textContent = `Reprocesar pendientes (${pendingCount})`;
    } else {
      els.btnProcessPending.classList.add('hidden');
    }
  }

  /* -------------------- Modal -------------------- */

  function openModal(id) {
    const item = state.items.find((x) => x.id === id);
    if (!item) return;
    state.activeModalId = id;
    populateModal(item);
    els.previewModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function populateModal(item) {
    els.modalTitle.textContent = item.fileName;
    els.modalSubtitle.textContent = item.statusMsg || '';

    if (item.objectUrl) {
      els.modalImage.src = item.objectUrl;
      els.modalImageWrap.classList.remove('hidden');
      els.modalNoImage.classList.add('hidden');
      els.modalReocrBtn.classList.remove('hidden');
    } else {
      els.modalImage.removeAttribute('src');
      els.modalImageWrap.classList.add('hidden');
      els.modalNoImage.classList.remove('hidden');
      els.modalReocrBtn.classList.add('hidden');
    }

    els.modalMetaSummary.innerHTML = `
      <div><span>Comercio / Concepto</span><strong>${escapeHtml(item.comercio || '—')}</strong></div>
      <div><span>Categoría</span><strong>${escapeHtml(item.categoria)}</strong></div>
      <div><span>Fecha</span><strong>${escapeHtml(formatDateMX(item.fecha) || 'Sin fecha')}</strong></div>
      <div><span>RFC</span><strong>${escapeHtml(item.rfc || '—')}</strong></div>
      <div><span>Subtotal / IVA</span><strong>${formatCurrency(item.subtotal)} / ${formatCurrency(item.iva)}</strong></div>
      <div><span>Total</span><strong>${formatCurrency(item.total)}</strong></div>
    `;

    els.modalOcrText.textContent = item.rawText || (item.file ? 'Aún no hay texto extraído para esta imagen.' : 'Registro manual sin OCR.');
  }

  function closeModal() {
    state.activeModalId = null;
    els.previewModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /* -------------------- Exportación a PDF -------------------- */

  function getPeriodoTexto() {
    const ini = formatDateMX(els.inputPeriodoInicio.value);
    const fin = formatDateMX(els.inputPeriodoFin.value);
    if (ini && fin) return `${ini} al ${fin}`;
    if (ini) return `Desde ${ini}`;
    if (fin) return `Hasta ${fin}`;
    return 'No especificado';
  }

  function buildPdfFilename() {
    const today = getTodayIsoLocal();
    const rawColab = els.inputColaborador.value.trim();
    if (!rawColab) return `Viaticos_${ORG_SHORT}_${today}.pdf`;
    const slug = rawColab
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32);
    return `Viaticos_${ORG_SHORT}_${slug || 'Reporte'}_${today}.pdf`;
  }

  async function exportPdf() {
    if (state.items.length === 0) {
      showToast('Agrega al menos un comprobante antes de exportar.', 'error');
      return;
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showToast('jsPDF no se cargó correctamente. Verifica tu conexión.', 'error');
      return;
    }

    const { jsPDF } = window.jspdf;
    const probe = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
    if (typeof probe.autoTable !== 'function') {
      showToast('jsPDF-AutoTable no se cargó correctamente. Verifica tu conexión.', 'error');
      return;
    }

    const btnLabels = [els.btnExportPdf.querySelector('span'), els.btnExportPdfHeader];
    const origMainText = btnLabels[0].textContent;
    const origHeaderText = btnLabels[1].textContent;
    els.btnExportPdf.disabled = true;
    els.btnExportPdfHeader.disabled = true;
    btnLabels[0].textContent = 'Generando PDF...';
    btnLabels[1].textContent = 'Generando...';

    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'letter'
      });

      const pageW = doc.internal.pageSize.getWidth();   // 279.4 mm
      const pageH = doc.internal.pageSize.getHeight();  // 215.9 mm
      const margin = 12;
      const contentW = pageW - margin * 2;              // 255.4 mm

      const summary = computeSummary();
      const colaborador = pdfSafeText(els.inputColaborador.value) || 'No especificado';
      const area = pdfSafeText(els.inputArea.value);
      const colabArea = area ? `${colaborador} / ${area}` : colaborador;
      const motivo = pdfSafeText(els.inputMotivo.value) || 'No especificado';
      const periodo = getPeriodoTexto();
      const fechaEmision = formatDateMX(getTodayIsoLocal());

      // Encabezado principal (fondo blanco limpio, Helvetica 12 pt en título)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(29, 29, 31);
      doc.text(`REPORTE DE VIATICOS - ${ORG_SHORT}`, margin, 16);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(90, 90, 96);
      doc.text(pdfSafeText(ORG_NAME), margin, 21);

      doc.setFontSize(8.5);
      doc.text(`Fecha de emision: ${fechaEmision}   |   Comprobantes: ${summary.count}`, pageW - margin, 16, {
        align: 'right'
      });

      doc.setDrawColor(29, 29, 31);
      doc.setLineWidth(0.5);
      doc.line(margin, 24, pageW - margin, 24);

      // Bloque de datos de viáticos
      doc.setDrawColor(210, 210, 215);
      doc.setLineWidth(0.25);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, 27.5, contentW, 18.5, 1.5, 1.5, 'FD');

      const col2X = margin + contentW * 0.52;
      doc.setFontSize(8.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(80, 80, 86);
      doc.text('Colaborador / Area:', margin + 4, 33.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(29, 29, 31);
      doc.text(doc.splitTextToSize(colabArea, contentW * 0.5 - 38)[0] || colabArea, margin + 36, 33.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(80, 80, 86);
      doc.text('Periodo:', col2X, 33.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(29, 29, 31);
      doc.text(periodo, col2X + 16, 33.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(80, 80, 86);
      doc.text('Motivo / Destino:', margin + 4, 41.2);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(29, 29, 31);
      const motivoLines = doc.splitTextToSize(motivo, contentW - 42);
      doc.text(motivoLines[0] || motivo, margin + 36, 41.2);

      // Tabla principal (fondo blanco limpio)
      const bodyRows = state.items.map((item, idx) => [
        String(idx + 1),
        pdfSafeText(item.fileName),
        pdfSafeText(item.comercio || '-'),
        pdfSafeText(item.categoria),
        formatDateMX(item.fecha) || '-',
        pdfSafeText(item.rfc || '-'),
        formatCurrency(item.subtotal),
        formatCurrency(item.iva),
        formatCurrency(item.total)
      ]);

      doc.autoTable({
        startY: 50,
        margin: { left: margin, right: margin, bottom: 16 },
        theme: 'plain',
        head: [['#', 'Archivo', 'Comercio / Concepto', 'Categoria', 'Fecha', 'RFC', 'Subtotal', 'IVA', 'Total']],
        body: bodyRows,
        foot: [[
          { content: 'TOTAL GENERAL (MXN)', colSpan: 6, styles: { halign: 'right' } },
          { content: formatCurrency(summary.subtotal), styles: { halign: 'right' } },
          { content: formatCurrency(summary.iva), styles: { halign: 'right' } },
          { content: formatCurrency(summary.total), styles: { halign: 'right' } }
        ]],
        showFoot: 'lastPage',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          textColor: [29, 29, 31],
          fillColor: [255, 255, 255],
          lineColor: [226, 226, 231],
          lineWidth: 0.2,
          cellPadding: { top: 2.8, right: 2.2, bottom: 2.8, left: 2.2 },
          valign: 'middle',
          overflow: 'linebreak'
        },
        headStyles: {
          font: 'helvetica',
          fontStyle: 'bold',
          fontSize: 8,
          textColor: [29, 29, 31],
          fillColor: [255, 255, 255],
          lineColor: [29, 29, 31],
          lineWidth: { top: 0.35, bottom: 0.45, left: 0, right: 0 }
        },
        bodyStyles: {
          fillColor: [255, 255, 255],
          lineWidth: { top: 0, bottom: 0.18, left: 0, right: 0 }
        },
        footStyles: {
          font: 'helvetica',
          fontStyle: 'bold',
          fontSize: 8.5,
          textColor: [29, 29, 31],
          fillColor: [255, 255, 255],
          lineColor: [29, 29, 31],
          lineWidth: { top: 0.45, bottom: 0.55, left: 0, right: 0 },
          cellPadding: { top: 3.4, right: 2.2, bottom: 3.4, left: 2.2 }
        },
        columnStyles: {
          0: { cellWidth: 8, halign: 'center' },
          1: { cellWidth: 36, halign: 'left' },
          2: { cellWidth: 54, halign: 'left' },
          3: { cellWidth: 33, halign: 'left' },
          4: { cellWidth: 22, halign: 'center' },
          5: { cellWidth: 30, halign: 'left' },
          6: { cellWidth: 24, halign: 'right' },
          7: { cellWidth: 22, halign: 'right' },
          8: { cellWidth: 26.4, halign: 'right', fontStyle: 'bold' }
        }
      });

      // Resumen por categoría + Total general 12 pt + firmas
      let y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 60) + 10;
      const catEntries = CATEGORIES
        .filter((cat) => summary.byCategory[cat].count > 0)
        .map((cat) => [
          pdfSafeText(cat),
          String(summary.byCategory[cat].count),
          formatCurrency(summary.byCategory[cat].total)
        ]);

      const neededHeight = Math.max(38, 12 + catEntries.length * 6.5) + 22;
      if (y + neededHeight > pageH - 14) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(29, 29, 31);
      doc.text('Resumen por categoria', margin, y);

      doc.autoTable({
        startY: y + 3,
        margin: { left: margin, right: pageW - margin - 122 },
        theme: 'plain',
        head: [['Categoria', 'Registros', 'Total (MXN)']],
        body: catEntries,
        styles: {
          font: 'helvetica',
          fontSize: 8,
          fillColor: [255, 255, 255],
          textColor: [29, 29, 31],
          lineColor: [226, 226, 231],
          lineWidth: { bottom: 0.18 },
          cellPadding: { top: 2.2, right: 2, bottom: 2.2, left: 2 }
        },
        headStyles: {
          fontStyle: 'bold',
          fillColor: [255, 255, 255],
          lineColor: [29, 29, 31],
          lineWidth: { top: 0.25, bottom: 0.35 }
        },
        columnStyles: {
          0: { cellWidth: 66 },
          1: { cellWidth: 22, halign: 'center' },
          2: { cellWidth: 34, halign: 'right', fontStyle: 'bold' }
        }
      });

      // Cuadro destacado de Total General en Helvetica 12 pt
      const boxW = 104;
      const boxX = pageW - margin - boxW;
      doc.setDrawColor(29, 29, 31);
      doc.setLineWidth(0.35);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(boxX, y + 3, boxW, 24, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(90, 90, 96);
      doc.text(`Subtotal: ${formatCurrency(summary.subtotal)}`, boxX + 5, y + 9.5);
      doc.text(`IVA: ${formatCurrency(summary.iva)}`, boxX + boxW - 5, y + 9.5, { align: 'right' });

      doc.setDrawColor(220, 220, 225);
      doc.setLineWidth(0.2);
      doc.line(boxX + 5, y + 12.2, boxX + boxW - 5, y + 12.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(29, 29, 31);
      doc.text('TOTAL GENERAL:', boxX + 5, y + 20.5);
      doc.text(formatCurrency(summary.total), boxX + boxW - 5, y + 20.5, { align: 'right' });

      // Líneas de firma
      const afterCatsY = Math.max(doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 26, y + 27);
      let sigY = afterCatsY + 18;
      if (sigY > pageH - 18) {
        doc.addPage();
        sigY = 34;
      }

      doc.setDrawColor(130, 130, 136);
      doc.setLineWidth(0.3);
      doc.line(margin + 20, sigY, margin + 96, sigY);
      doc.line(pageW - margin - 96, sigY, pageW - margin - 20, sigY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(80, 80, 86);
      doc.text('Elaboro / Colaborador', margin + 58, sigY + 4.5, { align: 'center' });
      doc.text(`Reviso / Autorizacion ${ORG_SHORT}`, pageW - margin - 58, sigY + 4.5, { align: 'center' });

      // Anexo opcional de imágenes originales (1 por página)
      if (els.chkIncludeImages.checked) {
        const itemsWithImages = state.items.filter((x) => x.file);
        for (let i = 0; i < itemsWithImages.length; i++) {
          const item = itemsWithImages[i];
          btnLabels[0].textContent = `Anexando imagen ${i + 1}/${itemsWithImages.length}...`;
          doc.addPage();

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(12);
          doc.setTextColor(29, 29, 31);
          doc.text(`Anexo ${i + 1} de ${itemsWithImages.length} - Comprobante original`, margin, 15);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(80, 80, 86);
          const metaLine = pdfSafeText(
            `Archivo: ${item.fileName}  |  Comercio: ${item.comercio || '-'}  |  Categoria: ${item.categoria}  |  Fecha: ${formatDateMX(item.fecha) || '-'}  |  RFC: ${item.rfc || '-'}`
          );
          const totalLine = `Subtotal: ${formatCurrency(item.subtotal)}   |   IVA: ${formatCurrency(item.iva)}   |   Total: ${formatCurrency(item.total)}`;
          doc.text(doc.splitTextToSize(metaLine, contentW)[0] || metaLine, margin, 20.5);
          doc.text(totalLine, margin, 25);

          doc.setDrawColor(210, 210, 215);
          doc.setLineWidth(0.25);
          doc.line(margin, 28, pageW - margin, 28);

          const imgTop = 32;
          const boxH = pageH - imgTop - 16;
          const boxWImg = contentW;

          try {
            const converted = await fileToJpegDataUrl(item.file, 1800, 0.86);
            const ratio = Math.min(boxWImg / converted.width, boxH / converted.height);
            const drawW = converted.width * ratio;
            const drawH = converted.height * ratio;
            const drawX = margin + (boxWImg - drawW) / 2;
            const drawY = imgTop + (boxH - drawH) / 2;

            doc.setDrawColor(225, 225, 230);
            doc.setLineWidth(0.25);
            doc.rect(drawX - 1, drawY - 1, drawW + 2, drawH + 2);
            doc.addImage(converted.dataUrl, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'FAST');
          } catch (imgErr) {
            console.error('Error al anexar imagen', item.fileName, imgErr);
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(10);
            doc.setTextColor(180, 45, 40);
            doc.text('No se pudo incrustar la vista de esta imagen en el PDF.', pageW / 2, imgTop + boxH / 2, {
              align: 'center'
            });
          }
        }
      }

      // Numeración de páginas en todo el documento
      const totalPages = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(130, 130, 136);
        doc.text(`${ORG_SHORT} - Reporte generado localmente sin almacenamiento externo`, margin, pageH - 7);
        doc.text(`Pagina ${p} de ${totalPages}`, pageW - margin, pageH - 7, { align: 'right' });
      }

      doc.save(buildPdfFilename());
      showToast('Reporte PDF descargado correctamente.', 'success');
    } catch (err) {
      console.error('Error generando PDF:', err);
      showToast('Ocurrió un error al generar el PDF. Revisa la consola para más detalles.', 'error');
    } finally {
      btnLabels[0].textContent = origMainText;
      btnLabels[1].textContent = origHeaderText;
      updateTotalsUI();
    }
  }

  /* -------------------- Eventos -------------------- */

  function bindEvents() {
    els.btnSelectFiles.addEventListener('click', (e) => {
      e.stopPropagation();
      els.fileInput.click();
    });

    els.dropZone.addEventListener('click', () => {
      els.fileInput.click();
    });

    els.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.fileInput.click();
      }
    });

    els.fileInput.addEventListener('change', (e) => {
      addFiles(e.target.files);
      els.fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        els.dropZone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        els.dropZone.classList.remove('is-dragover');
      });
    });

    els.dropZone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        addFiles(e.dataTransfer.files);
      }
    });

    // Miniaturas
    els.previewStrip.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-remove-id]');
      if (removeBtn) {
        e.stopPropagation();
        removeItem(removeBtn.dataset.removeId);
        return;
      }
      const card = e.target.closest('[data-preview-id]');
      if (card) {
        openModal(card.dataset.previewId);
      }
    });

    // Edición en vivo dentro de la tabla (sin perder el foco)
    els.itemsTbody.addEventListener('input', (e) => {
      const row = e.target.closest('tr[data-id]');
      if (!row) return;
      const item = state.items.find((x) => x.id === row.dataset.id);
      if (!item) return;

      const field = e.target.dataset.field;
      if (!field) return;

      if (field === 'comercio' || field === 'fecha') {
        item[field] = e.target.value;
      } else if (field === 'rfc') {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        const upper = e.target.value.toUpperCase();
        if (e.target.value !== upper) {
          e.target.value = upper;
          try {
            e.target.setSelectionRange(start, end);
          } catch (_) {
            // Ignorar si no aplica selección
          }
        }
        item.rfc = upper.trim();
        updateRowStatusUI(item);
      } else if (field === 'subtotal' || field === 'iva') {
        item[field] = parseInputAmount(e.target.value);
        if (els.chkAutoTotal.checked) {
          item.total = round2(item.subtotal + item.iva);
          const totalInput = row.querySelector('[data-field="total"]');
          if (totalInput) totalInput.value = formatNumInput(item.total);
        }
        updateRowStatusUI(item);
        updateTotalsUI();
      } else if (field === 'total') {
        item.total = parseInputAmount(e.target.value);
        updateRowStatusUI(item);
        updateTotalsUI();
      }
    });

    els.itemsTbody.addEventListener('change', (e) => {
      const row = e.target.closest('tr[data-id]');
      if (!row) return;
      const item = state.items.find((x) => x.id === row.dataset.id);
      if (!item) return;

      const field = e.target.dataset.field;
      if (field === 'categoria') {
        item.categoria = e.target.value;
        updateTotalsUI();
      }
    });

    els.itemsTbody.addEventListener(
      'blur',
      (e) => {
        const field = e.target.dataset && e.target.dataset.field;
        if (field === 'subtotal' || field === 'iva' || field === 'total') {
          const row = e.target.closest('tr[data-id]');
          const item = row && state.items.find((x) => x.id === row.dataset.id);
          if (item) e.target.value = formatNumInput(item[field]);
        }
      },
      true
    );

    els.itemsTbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const row = btn.closest('tr[data-id]');
      if (!row) return;
      const item = state.items.find((x) => x.id === row.dataset.id);
      if (!item) return;

      const action = btn.dataset.action;
      if (action === 'delete') {
        removeItem(item.id);
      } else if (action === 'inspect') {
        openModal(item.id);
      } else if (action === 'split-iva') {
        if (item.total <= 0) {
          showToast('Ingresa un monto en Total para desglosar el 16% de IVA.', 'info');
          return;
        }
        item.subtotal = round2(item.total / 1.16);
        item.iva = round2(item.total - item.subtotal);
        const subInput = row.querySelector('[data-field="subtotal"]');
        const ivaInput = row.querySelector('[data-field="iva"]');
        if (subInput) subInput.value = formatNumInput(item.subtotal);
        if (ivaInput) ivaInput.value = formatNumInput(item.iva);
        updateRowStatusUI(item);
        updateTotalsUI();
      }
    });

    els.btnAddRow.addEventListener('click', () => {
      state.items.push(createManualItem());
      renderAll();
      const lastInput = els.itemsTbody.querySelector('tr:last-child [data-field="comercio"]');
      if (lastInput) lastInput.focus();
    });

    els.btnProcessPending.addEventListener('click', () => {
      const pendingIds = state.items
        .filter((x) => x.file && (x.status === 'pending' || x.status === 'error'))
        .map((x) => x.id);
      processQueue(pendingIds);
    });

    els.btnClearAll.addEventListener('click', () => {
      clearAll();
    });

    els.btnExportPdf.addEventListener('click', exportPdf);
    els.btnExportPdfHeader.addEventListener('click', exportPdf);

    // Modal
    els.modalCloseBtn.addEventListener('click', closeModal);
    els.previewModal.addEventListener('click', (e) => {
      if (e.target.dataset && e.target.dataset.closeModal === 'true') closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.previewModal.classList.contains('hidden')) {
        closeModal();
      }
    });

    els.modalReocrBtn.addEventListener('click', () => {
      if (!state.activeModalId) return;
      const item = state.items.find((x) => x.id === state.activeModalId);
      if (!item || !item.file) return;
      if (state.isProcessing) {
        showToast('Espera a que concluya el proceso OCR actual.', 'info');
        return;
      }
      processQueue([item.id]);
    });

    els.modalCopyTextBtn.addEventListener('click', async () => {
      const text = els.modalOcrText.textContent || '';
      if (!text.trim()) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast('Texto OCR copiado al portapapeles.', 'success');
      } catch (_) {
        showToast('No se pudo copiar automáticamente; selecciona el texto manualmente.', 'error');
      }
    });
  }

  /* -------------------- Inicio -------------------- */

  checkLibraries();
  bindEvents();
  renderAll();
})();
