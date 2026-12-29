/**
 * PEA กฟก.3 AUC Dashboard - LINE Bot Sync & Setup Module
 * สร้างสรุปข้อมูลรายจังหวัด/กฟฟ./ทุกเกณฑ์วัด (อ้างอิงสูตรการ์ดเปรียบเทียบ + การตั้งค่า +5% ล่าสุด + SAP CLSD ล่าสุด)
 * ส่งเข้า Google Apps Script Web App เพื่อให้ LINE Official Account ตอบกลับเป็น Flex Message แบบเรียลไทม์
 */
(function () {
  'use strict';

  const STORAGE_LINE_URL_KEY = 'AUC_LINE_BOT_GAS_URL_V1';
  const STORAGE_LINE_KEY_KEY = 'AUC_LINE_BOT_SYNC_KEY_V1';
  const STORAGE_LINE_LAST_SYNC_KEY = 'AUC_LINE_BOT_LAST_SYNC_V1';
  const STORAGE_LINE_LAST_SAVE_KEY = 'AUC_LINE_BOT_LAST_SAVE_V1';
  const STORAGE_LINE_NOTIFY_KEY = 'AUC_LINE_BOT_NOTIFY_LINE_V2';
  const STORAGE_LINE_NOTIFY_MODE_KEY = 'AUC_LINE_BOT_NOTIFY_MODE_V1';
  const DEFAULT_SYNC_SECRET = 'PEA_C3_AUC_2569';
  const DEFAULT_LINE_GAS_URL = 'https://script.google.com/macros/s/AKfycbyLDbFKSlM-mbLhy_UvZtsMmWHEba9YSaMbO9OtDzVcQmbbjxE2gmpt8fr9m8Hswsd29A/exec';

  const PROVINCE_OFFICE_ORDER = {
    'นครปฐม': ['กฟจ.นครปฐม', 'กฟส.ดอนตูม', 'กฟส.สามพราน', 'กฟส.กำแพงแสน', 'กฟส.นครชัยศรี', 'กฟส.บางเลน', 'กฟส.พุทธมณฑล'],
    'สุพรรณบุรี': ['กฟจ.สุพรรณบุรี', 'กฟส.บางปลาม้า', 'กฟส.ดอนเจดีย์', 'กฟส.ศรีประจันต์', 'กฟส.สามชุก', 'กฟส.อู่ทอง', 'กฟส.สองพี่น้อง', 'กฟส.เดิมบางนางบวช', 'กฟส.ด่านช้าง', 'กฟส.หนองหญ้าไซ'],
    'กาญจนบุรี': ['กฟจ.กาญจนบุรี', 'กฟส.ท่าม่วง', 'กฟส.พนมทวน', 'กฟส.ไทรโยค', 'กฟส.ทองผาภูมิ', 'กฟส.ด่านมะขามเตี้ย', 'กฟส.ลาดหญ้า', 'กฟส.บ่อพลอย', 'กฟส.เลาขวัญ', 'กฟส.ท่ามะกา', 'กฟส.ท่าเรือ'],
    'สมุทรสาคร': ['กฟจ.สมุทรสาคร', 'กฟส.บางน้ำจืด', 'กฟส.กระทุ่มแบน', 'กฟส.อ้อมน้อย', 'กฟส.สมุทรสาคร2(บพว)', 'กฟส.โคกขาม'],
    'กอง/กฟก.3': ['กรย.', 'กสฟ.', 'กดส.', 'กบษ.', 'กปบ.', 'กบล.', 'กวว.']
  };

  const LINE_CRITERIA_DEFS = [
    { key: '1.1', label: '1.1 C.1 ก่อน 69', ju: false, match: (c) => c.includes('1.1') },
    { key: '1.2', label: '1.2 I,P ก่อน 68', ju: false, match: (c) => c.includes('1.2') },
    { key: '1.3', label: '1.3 I,P ก่อน 69', ju: false, match: (c) => c.includes('1.3') },
    { key: '2.1', label: '2.1 C.1 ปี 69', ju: false, match: (c) => c.includes('2.1') },
    { key: '2.2', label: '2.2 I,P ปี 69', ju: false, match: (c) => c.includes('2.2') && !c.toUpperCase().includes('C02') && !c.includes('ข้อ 4') && !c.includes('ข้อ4') },
    { key: '3.3', label: '3.3 TECO D2', ju: true, match: (c) => c.includes('3.') || c.toUpperCase().includes('TECO') },
    { key: '4', label: '4 C02.2 ปี 69', ju: true, match: (c) => c.includes('ข้อ 4') || c.includes('ข้อ4') || c.toUpperCase().includes('C02') },
    { key: '5', label: '5 บ้านจัดสรร', ju: false, match: (c) => c.includes('ข้อ 5') || c.includes('ข้อ5') || c.includes('บ้าน') }
  ];

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function formatThaiDateTimeShort(d) {
    const thM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const day = d.getDate();
    const mon = thM[d.getMonth()];
    const yr = String(d.getFullYear() + 543).slice(-2);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${day} ${mon} ${yr}, ${hh}:${mm} น.`;
  }

  const MONTH_NAMES_TH = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  function getLatestReportInfo() {
    const candidates = [
      { mNum: 12, name: 'ธ.ค.', arr: window.AUC_DATA_DEC },
      { mNum: 11, name: 'พ.ย.', arr: window.AUC_DATA_NOV },
      { mNum: 10, name: 'ต.ค.', arr: window.AUC_DATA_OCT },
      { mNum: 9, name: 'ก.ย.', arr: window.AUC_DATA_SEP },
      { mNum: 8, name: 'ส.ค.', arr: window.AUC_DATA_AUG },
      { mNum: 7, name: 'ก.ค.', arr: window.AUC_DATA_JUL },
      { mNum: 6, name: 'มิ.ย.', arr: window.AUC_DATA_JUN || window.AUC_INITIAL_DATA }
    ];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (Array.isArray(c.arr) && c.arr.length > 0 && c.arr.some(d => (Number(d.closedJobs) > 0 || Number(d.closedValue) > 0))) {
        return c;
      }
    }
    const fallbackArr = (window.state && Array.isArray(window.state.allData)) ? window.state.allData : [];
    return { mNum: 10, name: 'ต.ค.', arr: fallbackArr };
  }

  function getMonthTargetRatio(critDef, monthNum) {
    const matrix = Array.isArray(window.KPI_MATRIX) ? window.KPI_MATRIX : [];
    const row = matrix.find(r => Number(r.monthNum) === Number(monthNum) && critDef.match(String(r.criteria || '')));
    if (!row || !row.level5 || row.level5 === '-') return 1;
    const pct = parseFloat(String(row.level5).replace('%', '').trim());
    return isNaN(pct) ? 1 : (pct / 100);
  }

  function getCurrentSapDateLabel() {
    const selectors = ['.bar-sap-date-plain', '#wbsHeaderDatesPlain .wbs-hdr-date-sub'];
    for (let i = 0; i < selectors.length; i++) {
      const el = document.querySelector(selectors[i]);
      if (el && el.textContent) {
        const m = el.textContent.match(/(\d{1,2}\s+\S+\s+\d{2,4})/);
        if (m) return m[1];
      }
    }
    const kpiDateEl = document.getElementById('wbsKpiSapDateText');
    if (kpiDateEl && kpiDateEl.getAttribute('title')) {
      const m = kpiDateEl.getAttribute('title').match(/(\d{1,2}\s+\S+\s+\d{2,4})/);
      if (m) return m[1].replace('2569', '69');
    }
    const histBadge = document.getElementById('dataHistoryBadge');
    if (histBadge && histBadge.textContent) {
      return histBadge.textContent.trim();
    }
    return 'ล่าสุด';
  }

  function getCurrentSapUpdateDateTimeLabel() {
    const titleSelectors = [
      '#wbsHeaderDatesPlain .wbs-hdr-date-col',
      '.pill-file-04',
      '#wbsKpiSapDateText',
      '.bar-sap-date-plain'
    ];
    for (let i = 0; i < titleSelectors.length; i++) {
      const el = document.querySelector(titleSelectors[i]);
      if (!el) continue;
      const src = (el.getAttribute('title') || el.textContent || '').trim();
      const m = src.match(/(\d{1,2}\s+[ก-ฮ\.]{2,8}\s+\d{2,4})[^\d]{1,16}(\d{1,2}:\d{2}\s*น\.?)/);
      if (m) {
        const dShort = m[1].replace(/\s+25(\d{2})$/, ' $1');
        const tPart = m[2].endsWith('.') ? m[2] : (m[2] + '.');
        return `${dShort} เวลา ${tPart}`;
      }
    }
    const kpiDateEl = document.getElementById('wbsKpiSapDateText');
    if (kpiDateEl && kpiDateEl.textContent) {
      const m2 = kpiDateEl.textContent.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})\s+(\d{1,2}:\d{2}\s*น\.?)/);
      if (m2) return `${m2[1]} เวลา ${m2[2]}`;
    }
    return getCurrentSapDateLabel();
  }

  /**
   * คำนวณข้อมูลสรุปทุกพื้นที่ / กฟฟ. / ทุกเกณฑ์วัด สำหรับส่งเข้า LINE Bot
   */
  window.buildLineBotSyncPayload = function () {
    const latestInfo = getLatestReportInfo();
    const nextMonthNum = Math.min(12, latestInfo.mNum + 1);
    const nextMonthName = MONTH_NAMES_TH[nextMonthNum] || 'ธ.ค.';
    const reportRows = (latestInfo.arr || []).filter(r => !r.isSummary && r.office !== 'กฟก.3 ผลรวม');
    const wbsRows = Array.isArray(window.AUC_WBS_REMAINING_DATA) ? window.AUC_WBS_REMAINING_DATA : [];
    const fivePctCfg = (typeof window.getTargetFivePctConfig === 'function') ? window.getTargetFivePctConfig() : null;

    // รวบรวมรายชื่อพื้นที่และ กฟฟ. ตามลำดับมาตรฐาน + รายการเพิ่มเติม (ถ้ามี)
    const provinces = {};
    Object.keys(PROVINCE_OFFICE_ORDER).forEach(p => {
      provinces[p] = PROVINCE_OFFICE_ORDER[p].slice();
    });
    const officeProvMap = {};
    Object.keys(provinces).forEach(p => {
      provinces[p].forEach(o => { officeProvMap[o] = p; });
    });

    reportRows.forEach(r => {
      if (!r.province || !r.office) return;
      if (!provinces[r.province]) provinces[r.province] = [];
      if (!provinces[r.province].includes(r.office)) {
        provinces[r.province].push(r.office);
        officeProvMap[r.office] = r.province;
      }
    });

    const targetRatios = {};
    LINE_CRITERIA_DEFS.forEach(cd => {
      targetRatios[cd.key] = getMonthTargetRatio(cd, nextMonthNum);
    });

    const offices = {};
    Object.keys(provinces).forEach(prov => {
      provinces[prov].forEach(offName => {
        const offReport = reportRows.filter(r => r.office === offName);
        const offWbs = wbsRows.filter(w => w.office === offName);

        const items = LINE_CRITERIA_DEFS.map(cd => {
          const matchedRep = offReport.filter(r => cd.match(String(r.criteria || '')));
          let totalJobs = 0, totalVal = 0, baseClosedJobs = 0, baseClosedVal = 0, baseRemJobs = 0, baseRemVal = 0;
          matchedRep.forEach(r => {
            totalJobs += Number(r.totalJobs) || 0;
            totalVal += Number(r.totalValue) || 0;
            baseClosedJobs += Number(r.closedJobs) || 0;
            baseClosedVal += Number(r.closedValue) || 0;
            const rv = Number(r.remainingValue);
            baseRemVal += (!isNaN(rv) ? rv : Math.max(0, (Number(r.totalValue) || 0) - (Number(r.closedValue) || 0)));
            const rj = Number(r.remainingJobs);
            baseRemJobs += (!isNaN(rj) ? rj : Math.max(0, (Number(r.totalJobs) || 0) - (Number(r.closedJobs) || 0)));
          });

          const targetRatio = targetRatios[cd.key] || 1;
          const isFivePct = (typeof window.isTargetFivePctEnabled === 'function')
            ? window.isTargetFivePctEnabled(fivePctCfg, cd.key)
            : true;
          const fpRate = isFivePct ? 0.05 : 0;

          const reqValRaw = Math.max(0, (totalVal * targetRatio) - baseClosedVal + (fpRate * baseRemVal));
          const reqJobsRaw = Math.max(0, Math.ceil((totalJobs * targetRatio) - baseClosedJobs + (fpRate * baseRemJobs)));

          let sapCount = 0;
          let sapAuc = 0;
          let remWbsCount = 0;
          let totalCostInc = 0;
          const isCrit4 = (cd.key === '4');
          offWbs.forEach(w => {
            if (!cd.match(String(w.criteria || ''))) return;
            const inc = Number(w.cn41CostInc);
            if (!isNaN(inc)) totalCostInc += inc;
            const sap = String(w.statusSap || '').toUpperCase().trim();
            const isClosedSap = isCrit4
              ? (sap === 'CLSD F2' || sap.includes('F2') || sap.includes('CLSD 2'))
              : (sap === 'CLSD F4' || sap.includes('F4') || sap.includes('CLSD 4'));
            if (isClosedSap) {
              sapCount++;
              sapAuc += Number(w.cn41ActualCost) || 0;
            } else {
              remWbsCount++;
            }
          });

          const netTotalVal = Math.max(0, totalVal + totalCostInc);
          const netClosedVal = baseClosedVal + sapAuc;
          const netTotalJobs = totalJobs;
          const netClosedJobs = baseClosedJobs + sapCount;
          const actualClosedPct = cd.ju
            ? (netTotalJobs > 0 ? round2((netClosedJobs / netTotalJobs) * 100) : 0)
            : (netTotalVal > 0 ? round2((netClosedVal / netTotalVal) * 100) : 0);

          const gapValRaw = Math.max(0, reqValRaw - sapAuc);
          const gapJobsRaw = Math.max(0, reqJobsRaw - sapCount);

          return {
            c: cd.label,
            pct: Math.round(targetRatio * 100),
            aPct: actualClosedPct,
            fp: isFivePct ? 5 : 0,
            ju: cd.ju,
            aJ: totalJobs,
            tJ: reqJobsRaw,
            tV: round2(reqValRaw / 1e6),
            cJ: sapCount,
            cV: round2(sapAuc / 1e6),
            gJ: gapJobsRaw,
            gV: round2(gapValRaw / 1e6),
            wJ: remWbsCount
          };
        });

        offices[offName] = { prov: prov, bm: latestInfo.name, tm: nextMonthName, items: items };
      });
    });

    // คำนวณยอดรวมทั้งเขต "กฟก.3 (ทั้งหมด)" (41 หน่วยงาน) เพื่อใช้เป็น Default ใน LINE View
    const allRegionItems = LINE_CRITERIA_DEFS.map(cd => {
      const matchedRep = reportRows.filter(r => cd.match(String(r.criteria || '')));
      let totalJobs = 0, totalVal = 0, baseClosedJobs = 0, baseClosedVal = 0, baseRemJobs = 0, baseRemVal = 0;
      matchedRep.forEach(r => {
        totalJobs += Number(r.totalJobs) || 0;
        totalVal += Number(r.totalValue) || 0;
        baseClosedJobs += Number(r.closedJobs) || 0;
        baseClosedVal += Number(r.closedValue) || 0;
        const rv = Number(r.remainingValue);
        baseRemVal += (!isNaN(rv) ? rv : Math.max(0, (Number(r.totalValue) || 0) - (Number(r.closedValue) || 0)));
        const rj = Number(r.remainingJobs);
        baseRemJobs += (!isNaN(rj) ? rj : Math.max(0, (Number(r.totalJobs) || 0) - (Number(r.closedJobs) || 0)));
      });

      const targetRatio = targetRatios[cd.key] || 1;
      const isFivePct = (typeof window.isTargetFivePctEnabled === 'function')
        ? window.isTargetFivePctEnabled(fivePctCfg, cd.key)
        : true;
      const fpRate = isFivePct ? 0.05 : 0;

      const reqValRaw = Math.max(0, (totalVal * targetRatio) - baseClosedVal + (fpRate * baseRemVal));
      const reqJobsRaw = Math.max(0, Math.ceil((totalJobs * targetRatio) - baseClosedJobs + (fpRate * baseRemJobs)));

      let sapCount = 0;
      let sapAuc = 0;
      let remWbsCount = 0;
      let totalCostInc = 0;
      const isCrit4 = (cd.key === '4');
      wbsRows.forEach(w => {
        if (!cd.match(String(w.criteria || ''))) return;
        const inc = Number(w.cn41CostInc);
        if (!isNaN(inc)) totalCostInc += inc;
        const sap = String(w.statusSap || '').toUpperCase().trim();
        const isClosedSap = isCrit4
          ? (sap === 'CLSD F2' || sap.includes('F2') || sap.includes('CLSD 2'))
          : (sap === 'CLSD F4' || sap.includes('F4') || sap.includes('CLSD 4'));
        if (isClosedSap) {
          sapCount++;
          sapAuc += Number(w.cn41ActualCost) || 0;
        } else {
          remWbsCount++;
        }
      });

      const netTotalVal = Math.max(0, totalVal + totalCostInc);
      const netClosedVal = baseClosedVal + sapAuc;
      const netTotalJobs = totalJobs;
      const netClosedJobs = baseClosedJobs + sapCount;
      const actualClosedPct = cd.ju
        ? (netTotalJobs > 0 ? round2((netClosedJobs / netTotalJobs) * 100) : 0)
        : (netTotalVal > 0 ? round2((netClosedVal / netTotalVal) * 100) : 0);

      const gapValRaw = Math.max(0, reqValRaw - sapAuc);
      const gapJobsRaw = Math.max(0, reqJobsRaw - sapCount);

      return {
        c: cd.label,
        pct: Math.round(targetRatio * 100),
        aPct: actualClosedPct,
        fp: isFivePct ? 5 : 0,
        ju: cd.ju,
        aJ: totalJobs,
        tJ: reqJobsRaw,
        tV: round2(reqValRaw / 1e6),
        cJ: sapCount,
        cV: round2(sapAuc / 1e6),
        gJ: gapJobsRaw,
        gV: round2(gapValRaw / 1e6),
        wJ: remWbsCount
      };
    });

    offices['กฟก.3 (ทั้งหมด)'] = {
      prov: 'กฟก.3 (ทั้งหมด)',
      bm: latestInfo.name,
      tm: nextMonthName,
      items: allRegionItems
    };

    const wbsOffs = [];
    const wbsOffIdxMap = {};
    const wbsCrits = [];
    const wbsCritIdxMap = {};
    const wbsEngs = [];
    const wbsEngIdxMap = {};
    const wbsPackRows = [];
    wbsRows.forEach(w => {
      const critRaw = String(w.criteria || '').trim();
      const critUp = critRaw.toUpperCase();
      const isC4 = critRaw.includes('ข้อ 4') || critRaw.includes('ข้อ4') || critUp.includes('C02');
      const sapRaw = String(w.statusSap || '').trim();
      const sapUp = sapRaw.toUpperCase();
      const isClosedSap = isC4
        ? (sapUp === 'CLSD F2' || sapUp.includes('F2') || sapUp.includes('CLSD 2'))
        : (sapUp === 'CLSD F4' || sapUp.includes('F4') || sapUp.includes('CLSD 4'));
      if (isClosedSap) return;

      const offStr = String(w.office || '').trim();
      if (wbsOffIdxMap[offStr] === undefined) {
        wbsOffIdxMap[offStr] = wbsOffs.length;
        wbsOffs.push(offStr);
      }
      if (wbsCritIdxMap[critRaw] === undefined) {
        wbsCritIdxMap[critRaw] = wbsCrits.length;
        wbsCrits.push(critRaw);
      }
      const engStr = String(w.engineer || '').trim();
      let engIdx = -1;
      if (engStr && engStr !== '-') {
        if (wbsEngIdxMap[engStr] === undefined) {
          wbsEngIdxMap[engStr] = wbsEngs.length;
          wbsEngs.push(engStr);
        }
        engIdx = wbsEngIdxMap[engStr];
      }
      const aucNum = Math.round((Number(w.cn41ActualCost) || 0) * 100) / 100;
      wbsPackRows.push([
        String(w.wbs || '').trim(),
        wbsOffIdxMap[offStr],
        wbsCritIdxMap[critRaw],
        String(w.description || w.cn41ObjDesc || '').trim(),
        sapRaw,
        aucNum,
        engIdx
      ]);
    });

    return {
      sapDate: getCurrentSapDateLabel(),
      sapUpdateLabel: getCurrentSapUpdateDateTimeLabel(),
      baseMonth: latestInfo.name,
      targetMonth: nextMonthName,
      generatedAt: formatThaiDateTimeShort(new Date()),
      provinces: provinces,
      offices: offices,
      wbsPack: {
        offs: wbsOffs,
        crits: wbsCrits,
        engs: wbsEngs,
        rows: wbsPackRows
      }
    };
  };

  function getSavedLineUrl() {
    try {
      const saved = (localStorage.getItem(STORAGE_LINE_URL_KEY) || '').trim();
      if (saved) return saved;
    } catch (_) { }
    return DEFAULT_LINE_GAS_URL;
  }

  function formatCloudSyncedAtTh(rawSyncedAt) {
    const raw = String(rawSyncedAt || '').trim();
    if (!raw) return '';
    const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
    if (m) {
      const day = parseInt(m[1], 10);
      const monIdx = parseInt(m[2], 10);
      const yrNum = parseInt(m[3], 10);
      const hh = String(parseInt(m[4], 10)).padStart(2, '0');
      const mm = String(parseInt(m[5], 10)).padStart(2, '0');
      const mon = MONTH_NAMES_TH[monIdx] || '';
      const yrBe = yrNum < 2400 ? (yrNum + 543) : yrNum;
      const yrShort = String(yrBe).slice(-2);
      if (day >= 1 && mon) return `${day} ${mon} ${yrShort}, ${hh}:${mm} น.`;
    }
    const dt = new Date(raw);
    if (!isNaN(dt.getTime())) {
      return formatThaiDateTimeShort(dt);
    }
    return '';
  }

  function getSavedSyncKey() {
    try {
      const saved = (localStorage.getItem(STORAGE_LINE_KEY_KEY) || '').trim();
      if (!saved || saved === 'PEA_R3_AUC_2569') return DEFAULT_SYNC_SECRET;
      return saved;
    } catch (_) { return DEFAULT_SYNC_SECRET; }
  }

  function isNotifyLineEnabled() {
    try {
      const val = localStorage.getItem(STORAGE_LINE_NOTIFY_KEY);
      return val === null ? false : val === '1';
    } catch (_) { return false; }
  }

  function getNotifyLineMode() {
    try { return localStorage.getItem(STORAGE_LINE_NOTIFY_MODE_KEY) || 'broadcast'; } catch (_) { return 'broadcast'; }
  }

  function isGitHubPagesReadonlyHost() {
    try {
      const host = String(window.location.hostname || '').toLowerCase();
      if (host.endsWith('github.io')) return true;
      if (window.location.protocol !== 'file:' && host !== 'localhost' && host !== '127.0.0.1') {
        return true;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function applyLineBotReadonlyLock() {
    if (!isGitHubPagesReadonlyHost()) return;
    const btn = document.getElementById('btnLineBotSync');
    if (btn) {
      btn.setAttribute('data-readonly', 'true');
      btn.setAttribute('aria-disabled', 'true');
      btn.removeAttribute('onclick');
      btn.style.cursor = 'default';
      btn.title = 'แสดงสถานะ LINE Bot อย่างเดียว (กดตั้งค่าได้เฉพาะเครื่องผู้ดูแลระบบเบื้องหลัง)';
    }
  }

  function updateHeaderLineButtonStatus(cloudInfo) {
    applyLineBotReadonlyLock();
    const sub = document.getElementById('lineBotLastSyncText');
    const btn = document.getElementById('btnLineBotSync');
    if (!sub) return;
    let lastSync = '';
    try { lastSync = localStorage.getItem(STORAGE_LINE_LAST_SYNC_KEY) || ''; } catch (_) { }
    if (isGitHubPagesReadonlyHost()) {
      sub.textContent = lastSync ? ('ซิงก์ล่าสุด: ' + lastSync) : 'กำลังตรวจสถานะ...';
      if (btn && cloudInfo && cloudInfo.sapDate && lastSync) {
        btn.title = `แสดงสถานะ LINE Bot อย่างเดียว (SAP ${cloudInfo.sapDate} • ซิงก์ล่าสุด: ${lastSync})`;
      }
      return;
    }
    const url = getSavedLineUrl();
    if (!url) {
      sub.textContent = 'ยังไม่ได้เชื่อม Webhook URL';
    } else if (lastSync) {
      sub.textContent = 'ซิงก์ล่าสุด: ' + lastSync;
    } else {
      sub.textContent = 'เชื่อมต่อแล้ว • กดเพื่อซิงก์';
    }
  }

  let cloudSyncFetchStarted = false;
  async function fetchCloudLineSyncStatus(forceRefresh = false) {
    if (cloudSyncFetchStarted && !forceRefresh) return;
    cloudSyncFetchStarted = true;
    const url = getSavedLineUrl() || DEFAULT_LINE_GAS_URL;
    if (!url) return;
    try {
      const resp = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), {
        method: 'GET',
        cache: 'no-store'
      });
      if (!resp.ok) return;
      const res = await resp.json();
      if (res && res.status === 'ok' && res.syncedAt) {
        const formatted = formatCloudSyncedAtTh(res.syncedAt);
        if (formatted) {
          try { localStorage.setItem(STORAGE_LINE_LAST_SYNC_KEY, formatted); } catch (_) { }
          updateHeaderLineButtonStatus(res);
          const metaEl = document.getElementById('lineBotModalSyncMeta');
          if (metaEl && typeof window.buildLineBotSyncPayload === 'function') {
            const payload = window.buildLineBotSyncPayload();
            const offCnt = Object.keys(payload.offices || {}).length;
            metaEl.innerHTML = `ข้อมูลพร้อมส่ง: <strong>${offCnt}</strong> หน่วยงาน (SAP ${res.sapDate || payload.sapDate}) • ซิงก์ล่าสุด: <strong style="color:#34D399;">${formatted}</strong>`;
          }
        }
      }
    } catch (_) {
      // Fallback silently to existing cached status if offline/blocked
    }
  }

  window.syncDataToLineBot = async function (silent = false) {
    if (isGitHubPagesReadonlyHost()) return false;
    const url = getSavedLineUrl();
    if (!url) {
      if (!silent) {
        if (window.showToast) window.showToast('กรุณากรอก Google Apps Script Web App URL ของ LINE Bot ก่อนครับ', 'info');
        window.openLineBotSyncModal();
      }
      return false;
    }

    const btn = document.getElementById('btnDoLineBotSyncNow');
    const origBtnText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ กำลังส่งข้อมูลเข้า LINE Bot...';
    }

    try {
      const dataPayload = window.buildLineBotSyncPayload();
      dataPayload.gasUrl = url;
      const notifyChk = document.getElementById('lineBotNotifyChk');
      const modeSel = document.getElementById('lineBotNotifyModeSelect');
      const notifyLine = notifyChk ? notifyChk.checked : isNotifyLineEnabled();
      const notifyMode = modeSel ? modeSel.value : getNotifyLineMode();
      const bodyStr = JSON.stringify({
        action: 'sync_auc_data',
        syncKey: getSavedSyncKey(),
        notifyLine: notifyLine,
        notifyMode: notifyMode,
        data: dataPayload
      });

      let res = null;
      let usedNoCorsFallback = false;

      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: bodyStr
        });
        res = await resp.json();
      } catch (postErr) {
        // Google Apps Script POST มักคืน 302 redirect ซึ่งเบราว์เซอร์บล็อกการอ่าน CORS response:
        // ส่งซ้ำด้วย mode: 'no-cors' เพื่อให้ doPost(e) ทำงาน แล้วตรวจยืนยันผลผ่าน GET
        usedNoCorsFallback = true;
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: bodyStr
        });
        await new Promise(r => setTimeout(r, 900));
        try {
          const checkResp = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { method: 'GET' });
          res = await checkResp.json();
        } catch (getErr) {
          res = {
            status: 'ok',
            officeCount: Object.keys(dataPayload.offices || {}).length,
            sapDate: dataPayload.sapDate,
            unverifiedCors: true
          };
        }
      }

      if (res && res.status === 'ok') {
        const officeCount = res.officeCount || Object.keys(dataPayload.offices || {}).length;
        if (usedNoCorsFallback && !res.unverifiedCors && officeCount <= 0) {
          throw new Error('ส่งข้อมูลไม่เข้า Google Apps Script (กรุณาตรวจรหัสซิงก์หรือสิทธิ์การ Deploy เป็น "ทุกคน")');
        }
        const nowStr = (res.syncedAt && formatCloudSyncedAtTh(res.syncedAt)) || formatThaiDateTimeShort(new Date());
        try { localStorage.setItem(STORAGE_LINE_LAST_SYNC_KEY, nowStr); } catch (_) { }
        updateHeaderLineButtonStatus(res);
        const modalMeta = document.getElementById('lineBotModalSyncMeta');
        const tokenWarn = (res.tokenConfigured === false) ? ' <span style="color:#FBBF24;">(⚠️ อย่าลืมใส่ Channel Access Token ใน Code.gs)</span>' : '';
        const nr = res.notifyResult;
        const gTotal = (typeof res.groupCount === 'number') ? res.groupCount : null;
        const groupRatioText = (nr && nr.groupsSent > 0)
          ? (gTotal && gTotal > nr.groupsSent ? ` (${nr.groupsSent}/${gTotal} กลุ่ม)` : ` (${nr.groupsSent} กลุ่ม)`)
          : '';
        const escErr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const errNote = (nr && Array.isArray(nr.errors) && nr.errors.length > 0)
          ? ` <span style="color:#FBBF24;">(⚠️ ${escErr(nr.errors.join(' | '))})</span>`
          : '';
        const notifyNote = nr && nr.sent
          ? ` • 📢 ส่งเข้า LINE แล้ว${groupRatioText}`
          : (!notifyLine
            ? ' • 💾 อัปเดตฐานข้อมูลอย่างเดียว (0 โควตา • พิมพ์ "รายงานสถานะAUCล่าสุด" ในกลุ่มได้ทันที)'
            : (nr && !nr.sent ? ` • ⚠️ ยังไม่พบผู้รับ/กลุ่ม (จำกลุ่มไว้ ${gTotal !== null ? gTotal : 0} กลุ่ม)` : ''));
        const quotaNote = (res.quota && res.quota.limit)
          ? ` • โควตาเดือนนี้ ${res.quota.used}/${res.quota.limit}`
          : '';
        if (modalMeta) {
          modalMeta.innerHTML = `<span style="color:#34D399; font-weight:700;">✅ ซิงก์สำเร็จ (${officeCount} หน่วยงาน • SAP ${res.sapDate || dataPayload.sapDate}) เมื่อ ${nowStr}${notifyNote}${quotaNote}</span>${errNote}${tokenWarn}`;
        }
        if (window.showToast) {
          window.showToast(`💬 ${notifyLine ? 'ซิงก์ & ส่งการ์ดเข้า LINE สำเร็จ' : 'ซิงก์ข้อมูลเข้า LINE Bot สำเร็จ'} (${officeCount} หน่วยงาน | ${nowStr})`, 'success');
        }
        return true;
      } else {
        throw new Error((res && res.message) ? res.message : 'ไม่สำเร็จ');
      }
    } catch (err) {
      const msg = 'ไม่สามารถเชื่อมต่อ LINE Bot Web App ได้: ' + err.message;
      const modalMeta = document.getElementById('lineBotModalSyncMeta');
      if (modalMeta) {
        modalMeta.innerHTML = `<span style="color:#F87171; font-weight:700;">❌ ${msg}</span>`;
      }
      if (!silent && window.showToast) {
        window.showToast('❌ ' + msg, 'error');
      }
      return false;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origBtnText || '🚀 ส่งข้อมูลล่าสุดเข้า LINE Bot';
      }
    }
  };

  function getLineBotGasCodeTemplate() {
    return `/**
 * PEA กฟก.3 AUC Dashboard -> LINE Official Account Bot (Google Apps Script)
 */
var LINE_CHANNEL_ACCESS_TOKEN = 'วาง_CHANNEL_ACCESS_TOKEN_ของคุณที่นี่';
var SYNC_SECRET_KEY = 'PEA_C3_AUC_2569';
var DASHBOARD_WEB_URL = 'https://suphasekc3-ops.github.io/C3-auc-dashboard/';
var LINE_VIEW_URL = 'https://suphasekc3-ops.github.io/C3-auc-dashboard/line_view.html';
var DATA_PROP_PREFIX = 'AUC_LINE_DATA_V1';
var GROUPS_PROP_KEY = 'AUC_LINE_GROUPS_V1';
var ADMIN_USER_IDS = ['']; // วาง LINE User ID ของผู้ดูแลระบบ (U...) เพื่ออนุญาตให้พิมพ์ "รายงานสถานะAUCล่าสุด" ในกลุ่มได้คนเดียว

function isAllowedReportAdmin_(userId) {
  if (!userId) return false;
  for (var i = 0; i < ADMIN_USER_IDS.length; i++) {
    var uid = String(ADMIN_USER_IDS[i] || '').trim();
    if (uid && uid === userId) return true;
  }
  return false;
}

function doGet(e) {
  var saved = loadAucData_();
  var officeCount = (saved && saved.offices) ? Object.keys(saved.offices).length : 0;
  var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : '';
  if (action === 'get_data') {
    if (!saved || officeCount === 0) {
      return jsonOut_({ status: 'empty', message: 'ยังไม่มีข้อมูลในระบบ กรุณากดซิงก์จากหน้า Dashboard' });
    }
    return jsonOut_({
      status: 'ok',
      sapDate: saved.sapDate || '-',
      sapUpdateLabel: saved.sapUpdateLabel || '',
      syncedAt: saved.syncedAt || saved.generatedAt || '-',
      provinces: saved.provinces || {},
      offices: saved.offices || {},
      wbsPack: saved.wbsPack || null
    });
  }
  return jsonOut_({
    status: 'ok',
    service: 'PEA R3 AUC LINE Bot Webhook & Sync',
    tokenConfigured: isTokenConfigured_(),
    hasData: officeCount > 0,
    officeCount: officeCount,
    groupCount: loadJoinedGroups_().length,
    quota: getLineQuotaInfo_(),
    sapDate: (saved && saved.sapDate) ? saved.sapDate : '-',
    syncedAt: (saved && saved.syncedAt) ? saved.syncedAt : '-'
  });
}

function doPost(e) {
  var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '';
  if (!raw) return jsonOut_({ status: 'error', message: 'Empty POST body' });
  var body;
  try { body = JSON.parse(raw); } catch (err) { return jsonOut_({ status: 'error', message: 'Invalid JSON: ' + err.message }); }

  if (body && body.action === 'sync_auc_data') {
    if (body.syncKey !== SYNC_SECRET_KEY) return jsonOut_({ status: 'error', message: 'Sync key ไม่ถูกต้อง' });
    if (!body.data || !body.data.provinces || !body.data.offices) return jsonOut_({ status: 'error', message: 'ข้อมูลไม่ครบ' });
    body.data.syncedAt = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm:ss');
    saveAucData_(body.data);
    var notifyResult = { sent: false, broadcastOk: false, groupsSent: 0, errors: [] };
    if (body.notifyLine && isTokenConfigured_()) {
      var cardMsg = buildSinglePageLauncherFlex_(body.data, '', '', true);
      var mode = String(body.notifyMode || 'broadcast');
      if (mode === 'all' || mode === 'broadcast') {
        var bRes = broadcastLine_([cardMsg]);
        notifyResult.broadcastOk = bRes.ok;
        if (!bRes.ok && bRes.error) notifyResult.errors.push('Broadcast: ' + bRes.error);
      }
      if (mode === 'all' || mode === 'groups') {
        var groups = loadJoinedGroups_();
        for (var g = 0; g < groups.length; g++) {
          var pRes = pushLine_(groups[g], [cardMsg]);
          if (pRes.ok) notifyResult.groupsSent++;
          else if (pRes.error) notifyResult.errors.push('Group: ' + pRes.error);
        }
      }
      notifyResult.sent = notifyResult.broadcastOk || notifyResult.groupsSent > 0;
    }
    return jsonOut_({
      status: 'ok',
      message: 'อัปเดตข้อมูลเข้า LINE Bot เรียบร้อยแล้ว',
      officeCount: Object.keys(body.data.offices).length,
      groupCount: loadJoinedGroups_().length,
      notifyResult: notifyResult,
      quota: getLineQuotaInfo_(),
      sapDate: body.data.sapDate || '-',
      syncedAt: body.data.syncedAt
    });
  }

  if (body && Array.isArray(body.events)) {
    var aucData = loadAucData_();
    for (var i = 0; i < body.events.length; i++) handleLineEvent_(body.events[i], aucData);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }
  return jsonOut_({ status: 'ignored' });
}

function isTokenConfigured_() {
  return Boolean(LINE_CHANNEL_ACCESS_TOKEN && LINE_CHANNEL_ACCESS_TOKEN.indexOf('วาง_') === -1 && LINE_CHANNEL_ACCESS_TOKEN.length > 20);
}

function handleLineEvent_(ev, aucData) {
  if (!ev) return;
  if (ev.source && (ev.source.groupId || ev.source.roomId)) {
    var targetId = ev.source.groupId || ev.source.roomId;
    if (ev.type === 'leave') { removeJoinedGroup_(targetId); return; }
    saveJoinedGroup_(targetId);
  }
  if (!ev.replyToken || ev.type !== 'message' || !ev.message || ev.message.type !== 'text') return;
  var txt = String(ev.message.text || '').trim();
  var uid = (ev.source && ev.source.userId) ? String(ev.source.userId).trim() : '';
  var isPrivateChat = !(ev.source && (ev.source.groupId || ev.source.roomId));
  if (isPrivateChat && (txt.toLowerCase() === 'myid' || txt === 'เช็กid' || txt === 'id')) {
    replyLine_(ev.replyToken, [{ type: 'text', text: uid ? ('LINE User ID ของคุณคือ:\\n' + uid) : 'ไม่พบ User ID (กรุณาเพิ่มบอทเป็นเพื่อนก่อน)' }]);
    return;
  }
  if ((txt === 'รายงานสถานะAUCล่าสุด' || txt === 'สถานะรายงานAUCล่าสุด') && isAllowedReportAdmin_(uid)) {
    if (!aucData || !aucData.offices) {
      replyLine_(ev.replyToken, [{ type: 'text', text: 'ยังไม่มีข้อมูลในระบบ กรุณากดซิงก์จากหน้า Dashboard ก่อนครับ' }]);
      return;
    }
    replyLine_(ev.replyToken, [buildSinglePageLauncherFlex_(aucData, '', '', true)]);
    return;
  }
  return;
}

function formatThaiNowForFlex_() {
  var tz = 'Asia/Bangkok';
  var now = new Date();
  var d = Number(Utilities.formatDate(now, tz, 'd'));
  var m = Number(Utilities.formatDate(now, tz, 'M'));
  var y = String(Number(Utilities.formatDate(now, tz, 'yyyy')) + 543).slice(-2);
  var hm = Utilities.formatDate(now, tz, 'HH:mm');
  var thM = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return d + ' ' + (thM[m] || '') + ' ' + y + ' เวลา ' + hm + ' น.';
}

function buildSinglePageLauncherFlex_(aucData, optProv, optOffice, isPushUpdate) {
  var officeCount = (aucData && aucData.offices) ? Object.keys(aucData.offices).length : 0;
  var sapDateText = (aucData && aucData.sapDate) ? aucData.sapDate : 'ล่าสุด';
  var sapUpdateLabel = (aucData && aucData.sapUpdateLabel) ? aucData.sapUpdateLabel : sapDateText;
  var gasUrl = (aucData && aucData.gasUrl) ? aucData.gasUrl : '';
  if (!gasUrl) { try { gasUrl = ScriptApp.getService().getUrl() || ''; } catch (_) {} }
  var q = [];
  if (gasUrl) q.push('gas=' + encodeURIComponent(gasUrl));
  if (optProv) q.push('prov=' + encodeURIComponent(optProv));
  if (optOffice) q.push('office=' + encodeURIComponent(optOffice));
  q.push('openExternalBrowser=1');
  q.push('sv=' + encodeURIComponent(String(Date.now())));
  var targetUri = LINE_VIEW_URL + (q.length ? ('?' + q.join('&')) : '');
  var headerTitle = isPushUpdate ? '📢 รายงานสถานะ AUC C3' : '⚡ PEA กฟก.3 • รายงานสถานะ AUC C3';
  var headerSub1 = 'สถานะ SAP: ' + sapUpdateLabel;
  var headerSub2 = 'ส่งเมื่อ: ' + formatThaiNowForFlex_();
  var scopeDesc = optOffice
    ? ('พร้อมเปิดดูข้อมูล: ' + optOffice + ' (และสลับดูทุก กฟฟ. ได้ในหน้าเดียวกัน)')
    : (optProv
      ? ('พร้อมเปิดดูข้อมูลจังหวัด: ' + optProv + ' (และสลับดูทุก กฟฟ. ได้ในหน้าเดียวกัน)')
      : ('ดูครบทั้ง 5 พื้นที่ • ' + officeCount + ' กอง/กฟฟ. • 8 เกณฑ์วัด ในหน้าเดียว ไม่ส่งข้อความซ้ำในแชท'));
  return {
    type: 'flex',
    altText: (isPushUpdate ? '📢 รายงานสถานะ AUC C3 | ' : 'เปิดรายงาน AUC กฟก.3 ทุก กฟฟ. ในหน้าเดียว | ') + 'SAP ' + sapUpdateLabel,
    contents: {
      type: 'bubble', size: 'kilo',
      header: { type: 'box', layout: 'vertical', backgroundColor: '#4C1D95', paddingAll: '14px', contents: [
        { type: 'text', text: headerTitle, color: '#FFFFFF', weight: 'bold', size: 'md', wrap: true },
        { type: 'text', text: headerSub1, color: '#EDE9FE', size: 'xs', margin: 'xs', wrap: true },
        { type: 'text', text: headerSub2, color: '#DDD6FE', size: 'xs', margin: 'xs', wrap: true }
      ]},
      body: { type: 'box', layout: 'vertical', spacing: 'md', paddingAll: '14px', contents: [
        { type: 'text', text: scopeDesc, size: 'xs', color: '#334155', wrap: true },
        { type: 'button', style: 'primary', color: '#059669', height: 'md', action: { type: 'uri', label: '🌐 เปิดดูทุก กฟฟ. ในหน้าเดียว', uri: targetUri } }
      ]}
    }
  };
}

function buildProvincePickerFlex_(aucData) {
  var provs = Object.keys(aucData.provinces || {}), rows = [];
  for (var i = 0; i < provs.length; i += 2) {
    var rowBtns = [makeOptionBox_(provs[i], 'action=pick_prov&prov=' + encodeURIComponent(provs[i]), '#F5F3FF', '#C4B5FD', '#5B21B6')];
    rowBtns.push(i + 1 < provs.length ? makeOptionBox_(provs[i + 1], 'action=pick_prov&prov=' + encodeURIComponent(provs[i + 1]), '#F5F3FF', '#C4B5FD', '#5B21B6') : { type: 'filler' });
    rows.push({ type: 'box', layout: 'horizontal', spacing: 'sm', contents: rowBtns });
  }
  return {
    type: 'flex', altText: 'ขั้นที่ 1: กรุณาเลือกพื้นที่ / จังหวัด (PEA AUC กฟก.3)',
    contents: {
      type: 'bubble', size: 'kilo',
      header: { type: 'box', layout: 'vertical', backgroundColor: '#4C1D95', paddingAll: '12px', contents: [
        { type: 'text', text: 'ขั้นที่ 1 : เลือก "พื้นที่ / จังหวัด"', color: '#FFFFFF', weight: 'bold', size: 'md' },
        { type: 'text', text: 'SAP ' + (aucData.sapDate || 'ล่าสุด') + ' • กดเลือกเพื่อดูราย กฟฟ.', color: '#DDD6FE', size: 'xxs', margin: 'xs' }
      ]},
      body: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '12px', contents: rows }
    }
  };
}

function buildOfficePickerFlex_(aucData, provName) {
  var list = (aucData.provinces && aucData.provinces[provName]) ? aucData.provinces[provName] : [], rows = [];
  for (var i = 0; i < list.length; i += 2) {
    var rowBtns = [makeOptionBox_(list[i], 'action=pick_office&office=' + encodeURIComponent(list[i]), '#F0FDFA', '#99F6E4', '#134E4A')];
    rowBtns.push(i + 1 < list.length ? makeOptionBox_(list[i + 1], 'action=pick_office&office=' + encodeURIComponent(list[i + 1]), '#F0FDFA', '#99F6E4', '#134E4A') : { type: 'filler' });
    rows.push({ type: 'box', layout: 'horizontal', spacing: 'sm', contents: rowBtns });
  }
  return {
    type: 'flex', altText: 'ขั้นที่ 2: เลือก กอง / กฟฟ. ใน ' + provName,
    contents: {
      type: 'bubble', size: 'mega',
      header: { type: 'box', layout: 'vertical', backgroundColor: '#0F766E', paddingAll: '12px', contents: [
        { type: 'text', text: 'ขั้นที่ 2 : เลือก "กอง / กฟฟ." ใน ' + provName, color: '#FFFFFF', weight: 'bold', size: 'sm', wrap: true },
        { type: 'text', text: 'พบ ' + list.length + ' หน่วยงาน • กดเลือกเพื่อดูตารางทุกเกณฑ์วัด', color: '#CCFBF1', size: 'xxs', margin: 'xs' }
      ]},
      body: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '12px', contents: rows },
      footer: { type: 'box', layout: 'horizontal', paddingAll: '10px', contents: [
        { type: 'button', style: 'secondary', height: 'sm', action: { type: 'postback', label: '⬅️ เปลี่ยนพื้นที่ / จังหวัด', data: 'action=pick_area_menu' } }
      ]}
    }
  };
}

function buildOfficeSummaryFlex_(aucData, offName, offData) {
  var rows = offData.items || [], sapDateText = aucData.sapDate || 'ล่าสุด', sumGapV = 0, sumGapJ = 0;
  for (var k = 0; k < rows.length; k++) {
    if (rows[k].aJ > 0) { if (rows[k].ju) sumGapJ += (Number(rows[k].gJ) || 0); else sumGapV += (Number(rows[k].gV) || 0); }
  }
  var tableContents = [{
    type: 'box', layout: 'horizontal', backgroundColor: '#F1F5F9', paddingAll: '5px', spacing: 'xs', alignItems: 'center',
    contents: [
      { type: 'text', text: 'เกณฑ์', size: 'xxs', weight: 'bold', color: '#475569', flex: 4, align: 'start' },
      { type: 'separator', color: '#CBD5E1' },
      { type: 'text', text: 'เป้า ธ.ค.', size: 'xxs', weight: 'bold', color: '#475569', flex: 3, align: 'end', adjustMode: 'shrink-to-fit' },
      { type: 'separator', color: '#CBD5E1' },
      { type: 'text', text: 'ปิดแล้ว', size: 'xxs', weight: 'bold', color: '#475569', flex: 3, align: 'end', adjustMode: 'shrink-to-fit' },
      { type: 'separator', color: '#CBD5E1' },
      { type: 'text', text: 'คงเหลือจากเป้า', size: 'xxs', weight: 'bold', color: '#B91C1C', flex: 3, align: 'end', adjustMode: 'shrink-to-fit' }
    ]
  }];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], noWork = (Number(r.aJ) <= 0), gapJ = Number(r.gJ) || 0, gapV = Number(r.gV) || 0;
    var hit = !noWork && (r.ju ? (gapJ <= 0) : (gapV <= 0.005));
    var tgtText = r.ju ? (String(r.tJ) + ' งาน') : (fmtNum_(r.tV) + ' ลบ.');
    var clsText = r.ju ? (String(r.cJ) + ' งาน') : (fmtNum_(r.cV) + ' ลบ.');
    var gapText = noWork ? 'ไม่มีงาน' : (hit ? '✓ บรรลุ\\nKPI = 5' : (r.ju ? (String(gapJ) + ' งาน') : (fmtNum_(gapV) + ' ลบ.')));
    var gapColor = noWork ? '#94A3B8' : (hit ? '#059669' : '#DC2626');
    tableContents.push({ type: 'separator', color: '#CBD5E1' });
    tableContents.push({
      type: 'box', layout: 'horizontal', alignItems: 'center', paddingAll: '5px', spacing: 'xs',
      backgroundColor: (i % 2 === 1) ? '#F8FAFC' : '#FFFFFF',
      contents: [
        { type: 'box', layout: 'vertical', flex: 4, spacing: 'xs', contents: [
          { type: 'text', text: r.c, size: 'xxs', weight: 'bold', color: noWork ? '#64748B' : '#1E293B', wrap: true },
          { type: 'box', layout: 'horizontal', contents: [
            { type: 'box', layout: 'vertical', flex: 0, cornerRadius: '8px', paddingStart: '5px', paddingEnd: '5px', paddingTop: '1px', paddingBottom: '1px',
              backgroundColor: r.ju ? '#0284C7' : '#F59E0B',
              contents: [{ type: 'text', text: r.ju ? 'งาน' : 'มูลค่า', size: 'xxs', weight: 'bold', color: r.ju ? '#FFFFFF' : '#451A03' }] }
          ]}
        ]},
        { type: 'separator', color: '#CBD5E1' },
        { type: 'text', text: tgtText, size: 'xxs', weight: 'bold', color: noWork ? '#94A3B8' : '#1E293B', flex: 3, align: 'end', adjustMode: 'shrink-to-fit' },
        { type: 'separator', color: '#CBD5E1' },
        { type: 'text', text: clsText, size: 'xxs', weight: 'bold', color: noWork ? '#94A3B8' : '#059669', flex: 3, align: 'end', adjustMode: 'shrink-to-fit' },
        { type: 'separator', color: '#CBD5E1' },
        { type: 'text', text: gapText, size: 'xxs', weight: 'bold', color: gapColor, flex: 3, align: 'end', wrap: true }
      ]
    });
  }
  return {
    type: 'flex', altText: 'สรุปงาน AUC: ' + offName + ' (' + offData.prov + ') คงเหลือจากเป้า ' + fmtNum_(sumGapV) + ' ลบ. / ' + sumGapJ + ' งาน',
    contents: {
      type: 'bubble', size: 'mega',
      header: { type: 'box', layout: 'vertical', backgroundColor: '#4C1D95', paddingAll: '14px', contents: [
        { type: 'text', text: '📍 ' + offData.prov + ' • SAP ' + sapDateText, color: '#DDD6FE', size: 'xs', wrap: true },
        { type: 'text', text: offName, color: '#FFFFFF', weight: 'bold', size: 'xl', margin: 'xs', wrap: true },
        { type: 'text', text: 'สรุปครบทุกเกณฑ์วัด (เป้าหมาย ธ.ค. เทียบ SAP ล่าสุด)', color: '#FDE68A', size: 'xxs', margin: 'xs', wrap: true }
      ]},
      body: { type: 'box', layout: 'vertical', spacing: 'none', paddingAll: '10px', contents: [
        { type: 'box', layout: 'vertical', borderWidth: '1px', borderColor: '#CBD5E1', cornerRadius: '6px', contents: tableContents }
      ]},
      footer: { type: 'box', layout: 'horizontal', spacing: 'sm', paddingAll: '10px', contents: [
        { type: 'button', style: 'secondary', height: 'sm', action: { type: 'postback', label: 'เปลี่ยน กฟฟ.', data: 'action=pick_prov&prov=' + encodeURIComponent(offData.prov) } },
        { type: 'button', style: 'primary', color: '#6D28D9', height: 'sm', action: { type: 'uri', label: 'เปิดเว็บ AUC', uri: DASHBOARD_WEB_URL } }
      ]}
    }
  };
}

function makeOptionBox_(label, postbackData, bgColor, borderColor, textColor) {
  return {
    type: 'box', layout: 'vertical', flex: 1, paddingAll: '9px', backgroundColor: bgColor,
    borderWidth: '1px', borderColor: borderColor, cornerRadius: '8px', justifyContent: 'center', alignItems: 'center',
    action: { type: 'postback', data: postbackData },
    contents: [{ type: 'text', text: label, size: 'xs', weight: 'bold', color: textColor, align: 'center', wrap: true, adjustMode: 'shrink-to-fit' }]
  };
}

function replyLine_(replyToken, messages) {
  if (!isTokenConfigured_()) return;
  UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'post', contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + LINE_CHANNEL_ACCESS_TOKEN },
    payload: JSON.stringify({ replyToken: replyToken, messages: messages }),
    muteHttpExceptions: true
  });
}

function broadcastLine_(messages) {
  if (!isTokenConfigured_()) return { ok: false, error: 'Missing token' };
  try {
    var resp = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/broadcast', {
      method: 'post', contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + LINE_CHANNEL_ACCESS_TOKEN },
      payload: JSON.stringify({ messages: messages }),
      muteHttpExceptions: true
    });
    var code = resp.getResponseCode();
    return { ok: (code >= 200 && code < 300), code: code, error: (code >= 300 ? resp.getContentText() : '') };
  } catch (e) { return { ok: false, error: e.message }; }
}

function pushLine_(toId, messages) {
  if (!isTokenConfigured_() || !toId) return { ok: false, error: 'Missing token/target' };
  try {
    var resp = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
      method: 'post', contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + LINE_CHANNEL_ACCESS_TOKEN },
      payload: JSON.stringify({ to: toId, messages: messages }),
      muteHttpExceptions: true
    });
    var code = resp.getResponseCode();
    return { ok: (code >= 200 && code < 300), code: code, error: (code >= 300 ? resp.getContentText() : '') };
  } catch (e) { return { ok: false, error: e.message }; }
}

function loadJoinedGroups_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(GROUPS_PROP_KEY);
    if (!raw) return [];
    var arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function saveJoinedGroup_(groupId) {
  if (!groupId) return;
  var list = loadJoinedGroups_();
  if (list.indexOf(groupId) === -1) {
    list.push(groupId);
    PropertiesService.getScriptProperties().setProperty(GROUPS_PROP_KEY, JSON.stringify(list));
  }
}

function removeJoinedGroup_(groupId) {
  if (!groupId) return;
  var list = loadJoinedGroups_().filter(function (id) { return id !== groupId; });
  PropertiesService.getScriptProperties().setProperty(GROUPS_PROP_KEY, JSON.stringify(list));
}

function getLineQuotaInfo_() {
  if (!isTokenConfigured_()) return null;
  try {
    var opts = { method: 'get', headers: { Authorization: 'Bearer ' + LINE_CHANNEL_ACCESS_TOKEN }, muteHttpExceptions: true };
    var qJson = JSON.parse(UrlFetchApp.fetch('https://api.line.me/v2/bot/message/quota', opts).getContentText() || '{}');
    var cJson = JSON.parse(UrlFetchApp.fetch('https://api.line.me/v2/bot/message/quota/consumption', opts).getContentText() || '{}');
    return {
      limit: (qJson.type === 'limited' && qJson.value) ? Number(qJson.value) : null,
      used: (cJson.totalUsage !== undefined) ? Number(cJson.totalUsage) : 0
    };
  } catch (e) { return null; }
}

function parseQueryString_(qs) {
  var out = {}, parts = String(qs || '').split('&');
  for (var i = 0; i < parts.length; i++) {
    var kv = parts[i].split('=');
    if (kv[0]) out[decodeURIComponent(kv[0])] = kv[1] ? decodeURIComponent(kv[1].replace(/\\+/g, ' ')) : '';
  }
  return out;
}

function fmtNum_(n) {
  var parts = (Number(n) || 0).toFixed(2).split('.');
  parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');
  return parts.join('.');
}

function saveAucData_(obj) {
  var props = PropertiesService.getScriptProperties(), str = JSON.stringify(obj);
  var chunkSize = 2500, totalChunks = Math.ceil(str.length / chunkSize);
  var oldCount = Number(props.getProperty(DATA_PROP_PREFIX + '_CHUNKS') || 0), map = {};
  map[DATA_PROP_PREFIX + '_CHUNKS'] = String(totalChunks);
  for (var i = 0; i < totalChunks; i++) map[DATA_PROP_PREFIX + '_' + i] = str.substr(i * chunkSize, chunkSize);
  props.setProperties(map, false);
  for (var j = totalChunks; j < oldCount; j++) props.deleteProperty(DATA_PROP_PREFIX + '_' + j);
}

function loadAucData_() {
  var props = PropertiesService.getScriptProperties();
  var totalChunks = Number(props.getProperty(DATA_PROP_PREFIX + '_CHUNKS') || 0);
  if (totalChunks < 1) return null;
  var allProps = props.getProperties(), buf = '';
  for (var i = 0; i < totalChunks; i++) {
    var part = allProps[DATA_PROP_PREFIX + '_' + i];
    if (part === undefined) return null;
    buf += part;
  }
  try { return JSON.parse(buf); } catch (e) { return null; }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
  }

  window.copyLineBotGasCode = function () {
    if (isGitHubPagesReadonlyHost()) return;
    const code = getLineBotGasCodeTemplate();
    if (window.copyTextToClipboard) {
      window.copyTextToClipboard(code, '📋 คัดลอกโค้ด Code.gs สำหรับ Google Apps Script เรียบร้อยแล้ว');
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => {
        if (window.showToast) window.showToast('📋 คัดลอกโค้ด Code.gs เรียบร้อยแล้ว', 'success');
      });
    }
  };

  window.openLineBotSyncModal = function () {
    if (isGitHubPagesReadonlyHost()) return;
    let modal = document.getElementById('lineBotSyncModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'lineBotSyncModal';
      modal.style.cssText = 'position:fixed; inset:0; z-index:9999; display:none; align-items:center; justify-content:center; background:rgba(9,13,26,0.78); backdrop-filter:blur(6px); padding:16px;';
      modal.innerHTML = `
        <div style="width:100%; max-width:650px; max-height:90vh; overflow-y:auto; background:#14182B; border:1px solid rgba(6,199,85,0.45); border-radius:16px; box-shadow:0 24px 60px rgba(0,0,0,0.6); color:#F8FAFC; font-family:inherit;">
          <div style="padding:14px 18px; display:flex; align-items:center; justify-content:space-between; background:linear-gradient(135deg, #064E3B 0%, #047857 100%); border-bottom:1px solid rgba(255,255,255,0.12); border-radius:16px 16px 0 0;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span style="font-size:1.3rem;">💬</span>
              <div>
                <div style="font-weight:800; font-size:1rem;">เชื่อมต่อ & ซิงก์ข้อมูลเข้า LINE Bot (กฟก.3)</div>
                <div style="font-size:0.74rem; color:#A7F3D0;">ส่งยอดเป้าหมาย ธ.ค. + SAP ล่าสุด</div>
              </div>
            </div>
            <button type="button" onclick="window.closeLineBotSyncModal()" style="background:rgba(0,0,0,0.28); border:1px solid rgba(255,255,255,0.2); color:#FFF; width:30px; height:30px; border-radius:8px; cursor:pointer; font-weight:700;">✕</button>
          </div>

          <div style="padding:16px 18px; display:flex; flex-direction:column; gap:14px; font-size:0.84rem; line-height:1.5;">
            <div style="background:rgba(15,23,42,0.75); border:1px solid rgba(148,163,184,0.25); border-radius:10px; padding:12px;">
              <div style="font-weight:700; color:#FDE047; margin-bottom:6px;">ขั้นตอนตั้งค่า Google Apps Script (ทำครั้งเดียว):</div>
              <ol style="margin:0; padding-left:18px; color:#CBD5E1; display:flex; flex-direction:column; gap:4px; font-size:0.8rem;">
                <li>กดปุ่ม <button type="button" onclick="window.copyLineBotGasCode()" style="background:#06C755; color:#052E16; border:none; border-radius:6px; padding:2px 9px; font-weight:800; cursor:pointer;">📋 คัดลอกโค้ด Code.gs</button></li>
                <li>เปิด <a href="https://script.google.com/" target="_blank" rel="noopener" style="color:#38BDF8; text-decoration:underline;">script.google.com</a> -> กด <strong>โครงการใหม่</strong> -> ลบโค้ดเดิมแล้ววางโค้ดลงไป</li>
                <li>วาง <strong>Channel Access Token</strong> ของคุณแทนคำว่า <code>วาง_CHANNEL_ACCESS_TOKEN_ของคุณที่นี่</code> ในบรรทัดแรก แล้วกดบันทึก (Ctrl+S)</li>
                <li>กด <strong>ทำให้ใช้งานได้ (Deploy)</strong> -> <strong>การทำให้ใช้งานได้รายการใหม่</strong> -> เลือกประเภท <strong>เว็บแอป (Web app)</strong> -> ผู้ที่มีสิทธิ์เข้าถึงเลือก <strong>ทุกคน (Anyone)</strong> -> กด Deploy</li>
                <li>คัดลอก <strong>URL เว็บแอป</strong> (<code>https://script.google.com/macros/s/.../exec</code>) ไปวางทั้งใน:
                  <br/>• LINE Developers Console -> แท็บ <strong>Messaging API</strong> -> <strong>Webhook URL</strong> (แล้วกด Verify & เปิด Use webhook)
                  <br/>• ช่องด้านล่างนี้ เพื่อซิงก์ข้อมูลจาก Dashboard เข้าบอทครับ</li>
              </ol>
            </div>

            <div style="display:flex; flex-direction:column; gap:8px;">
              <label style="font-weight:700; color:#6EE7B7; font-size:0.8rem;">🔗 Google Apps Script Web App URL:</label>
              <div style="display:flex; align-items:center; gap:6px;">
                <input id="lineBotGasUrlInput" type="url" readonly placeholder="https://script.google.com/macros/s/...../exec"
                  style="flex:1; min-width:0; box-sizing:border-box; padding:9px 12px; border-radius:8px; border:1px solid rgba(148,163,184,0.28); background:rgba(11,16,32,0.72); color:#CBD5E1; font-size:0.82rem; cursor:default;" />
                <button type="button" id="btnEditLineGasUrl" onclick="window.toggleLineFieldEdit('lineBotGasUrlInput', 'btnEditLineGasUrl')"
                  title="คลิกเพื่อแก้ไข URL"
                  style="flex-shrink:0; width:26px; height:26px; padding:0; border-radius:6px; border:1px solid rgba(251,191,36,0.38); background:rgba(251,191,36,0.12); color:#FDE047; cursor:pointer; font-size:0.72rem; line-height:1; display:inline-flex; align-items:center; justify-content:center;">✏️</button>
              </div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:8px; background:rgba(6,199,85,0.08); border:1px solid rgba(6,199,85,0.28);">
                <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:0.78rem; color:#D1FAE5; font-weight:600;">
                  <input type="checkbox" id="lineBotNotifyChk" />
                  <span>📢 ส่งการ์ดเข้า LINE ทันทีเมื่อกดปุ่มส่งข้อมูล</span>
                </label>
                <select id="lineBotNotifyModeSelect" style="padding:4px 8px; border-radius:6px; border:1px solid rgba(6,199,85,0.35); background:#0B1020; color:#E2E8F0; font-size:0.75rem;">
                  <option value="broadcast" selected>เฉพาะเพื่อนบอท</option>
                  <option value="groups">เฉพาะกลุ่มที่เชิญ</option>
                  <option value="all">เพื่อนบอท + กลุ่มที่เชิญ</option>
                </select>
              </div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                <div id="lineBotModalSyncMeta" style="font-size:0.78rem; color:#94A3B8; min-height:18px; flex:1;"></div>
                <div style="display:inline-flex; align-items:center; gap:6px; font-size:0.76rem; color:#94A3B8;">
                  <span>รหัสซิงก์:</span>
                  <input id="lineBotSyncKeyInput" type="text" readonly style="width:140px; padding:4px 8px; border-radius:6px; border:1px solid rgba(148,163,184,0.28); background:rgba(11,16,32,0.72); color:#CBD5E1; font-size:0.76rem; cursor:default;" />
                  <button type="button" id="btnEditLineSyncKey" onclick="window.toggleLineFieldEdit('lineBotSyncKeyInput', 'btnEditLineSyncKey')"
                    title="คลิกเพื่อแก้ไขรหัสซิงก์"
                    style="flex-shrink:0; width:21px; height:21px; padding:0; border-radius:5px; border:1px solid rgba(251,191,36,0.38); background:rgba(251,191,36,0.12); color:#FDE047; cursor:pointer; font-size:0.65rem; line-height:1; display:inline-flex; align-items:center; justify-content:center;">✏️</button>
                </div>
              </div>
            </div>

            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; padding-top:6px; border-top:1px solid rgba(255,255,255,0.08);">
              <div id="lineBotSaveTimeMeta" style="font-size:0.74rem; color:#94A3B8; flex:1; min-width:160px;"></div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                <button type="button" id="btnSaveLineUrlOnly" onclick="window.saveLineBotSettingsOnly()"
                  style="padding:8px 12px; border-radius:8px; border:1px solid rgba(148,163,184,0.35); background:rgba(255,255,255,0.06); color:#E2E8F0; font-weight:600; cursor:pointer; font-size:0.8rem; transition:all 0.15s ease;">
                  💾 บันทึก URL
                </button>
                <button type="button" id="btnDoLineBotSyncNow" onclick="window.saveAndSyncLineBotNow()"
                  style="padding:8px 16px; border-radius:8px; border:none; background:linear-gradient(135deg, #06C755 0%, #059669 100%); color:#FFFFFF; font-weight:800; cursor:pointer; font-size:0.82rem;">
                  🚀 ส่งข้อมูลล่าสุดเข้า LINE Bot
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) window.closeLineBotSyncModal();
      });
      document.body.appendChild(modal);
    }

    const urlInput = document.getElementById('lineBotGasUrlInput');
    const keyInput = document.getElementById('lineBotSyncKeyInput');
    const notifyChk = document.getElementById('lineBotNotifyChk');
    const modeSel = document.getElementById('lineBotNotifyModeSelect');
    const metaEl = document.getElementById('lineBotModalSyncMeta');

    if (urlInput) urlInput.value = getSavedLineUrl();
    if (keyInput) keyInput.value = getSavedSyncKey();
    setLineFieldEditable('lineBotGasUrlInput', 'btnEditLineGasUrl', false);
    setLineFieldEditable('lineBotSyncKeyInput', 'btnEditLineSyncKey', false);
    if (notifyChk) notifyChk.checked = isNotifyLineEnabled();
    if (modeSel) modeSel.value = getNotifyLineMode();
    if (metaEl) {
      let lastSync = '';
      try { lastSync = localStorage.getItem(STORAGE_LINE_LAST_SYNC_KEY) || ''; } catch (_) { }
      const payload = window.buildLineBotSyncPayload();
      const offCnt = Object.keys(payload.offices || {}).length;
      metaEl.innerHTML = lastSync
        ? `ข้อมูลพร้อมส่ง: <strong>${offCnt}</strong> หน่วยงาน (SAP ${payload.sapDate}) • ซิงก์ล่าสุด: <strong style="color:#34D399;">${lastSync}</strong>`
        : `ข้อมูลพร้อมส่ง: <strong>${offCnt}</strong> หน่วยงาน (SAP ${payload.sapDate})`;
    }
    setSaveUrlBtnState(false);
    updateSaveTimeMeta();

    modal.style.display = 'flex';
  };

  window.closeLineBotSyncModal = function () {
    const modal = document.getElementById('lineBotSyncModal');
    if (modal) modal.style.display = 'none';
  };

  function setLineFieldEditable(inputId, btnId, editable) {
    const inp = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (!inp) return;
    inp.readOnly = !editable;
    if (editable) {
      inp.style.background = '#0B1020';
      inp.style.borderColor = '#FBBF24';
      inp.style.color = '#FFFFFF';
      inp.style.cursor = 'text';
      if (btn) {
        btn.textContent = '🔒';
        btn.title = 'ล็อคช่อง (แสดงอย่างเดียว)';
        btn.style.background = 'rgba(16,185,129,0.18)';
        btn.style.borderColor = 'rgba(52,211,153,0.5)';
        btn.style.color = '#6EE7B7';
      }
      inp.focus();
      inp.select();
    } else {
      inp.style.background = 'rgba(11,16,32,0.72)';
      inp.style.borderColor = 'rgba(148,163,184,0.28)';
      inp.style.color = '#CBD5E1';
      inp.style.cursor = 'default';
      if (btn) {
        btn.textContent = '✏️';
        btn.title = 'คลิกเพื่อแก้ไขข้อมูล';
        btn.style.background = 'rgba(251,191,36,0.12)';
        btn.style.borderColor = 'rgba(251,191,36,0.38)';
        btn.style.color = '#FDE047';
      }
    }
  }

  window.toggleLineFieldEdit = function (inputId, btnId) {
    if (isGitHubPagesReadonlyHost()) return;
    const inp = document.getElementById(inputId);
    if (!inp) return;
    setLineFieldEditable(inputId, btnId, Boolean(inp.readOnly));
  };

  function persistLineModalInputs() {
    const urlInput = document.getElementById('lineBotGasUrlInput');
    const keyInput = document.getElementById('lineBotSyncKeyInput');
    const notifyChk = document.getElementById('lineBotNotifyChk');
    const modeSel = document.getElementById('lineBotNotifyModeSelect');
    try {
      if (urlInput) localStorage.setItem(STORAGE_LINE_URL_KEY, urlInput.value.trim());
      if (keyInput) localStorage.setItem(STORAGE_LINE_KEY_KEY, keyInput.value.trim() || DEFAULT_SYNC_SECRET);
      if (notifyChk) localStorage.setItem(STORAGE_LINE_NOTIFY_KEY, notifyChk.checked ? '1' : '0');
      if (modeSel) localStorage.setItem(STORAGE_LINE_NOTIFY_MODE_KEY, modeSel.value);
    } catch (_) { }
    setLineFieldEditable('lineBotGasUrlInput', 'btnEditLineGasUrl', false);
    setLineFieldEditable('lineBotSyncKeyInput', 'btnEditLineSyncKey', false);
    updateHeaderLineButtonStatus();
  }

  function setSaveUrlBtnState(isSaved) {
    const btn = document.getElementById('btnSaveLineUrlOnly');
    if (!btn) return;
    if (btn._saveResetTimer) {
      clearTimeout(btn._saveResetTimer);
      btn._saveResetTimer = null;
    }
    if (isSaved) {
      btn.textContent = '✓ Save แล้ว';
      btn.style.background = 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)';
      btn.style.borderColor = '#38BDF8';
      btn.style.color = '#FFFFFF';
      btn.style.fontWeight = '700';
      btn.style.boxShadow = '0 0 12px rgba(56,189,248,0.35)';
      btn._saveResetTimer = setTimeout(() => {
        setSaveUrlBtnState(false);
      }, 2000);
    } else {
      btn.textContent = '💾 บันทึก URL';
      btn.style.background = 'rgba(255,255,255,0.06)';
      btn.style.borderColor = 'rgba(148,163,184,0.35)';
      btn.style.color = '#E2E8F0';
      btn.style.fontWeight = '600';
      btn.style.boxShadow = 'none';
    }
  }

  function updateSaveTimeMeta() {
    const el = document.getElementById('lineBotSaveTimeMeta');
    if (!el) return;
    let lastSave = '';
    try { lastSave = localStorage.getItem(STORAGE_LINE_LAST_SAVE_KEY) || ''; } catch (_) { }
    el.innerHTML = lastSave
      ? `Save ล่าสุด: <strong style="color:#38BDF8;">${lastSave}</strong>`
      : '';
  }

  window.saveLineBotSettingsOnly = function () {
    if (isGitHubPagesReadonlyHost()) return;
    persistLineModalInputs();
    const savedAt = formatThaiDateTimeShort(new Date());
    try { localStorage.setItem(STORAGE_LINE_LAST_SAVE_KEY, savedAt); } catch (_) { }
    setSaveUrlBtnState(true);
    updateSaveTimeMeta();
    if (window.showToast) window.showToast('💾 บันทึกการตั้งค่า LINE Bot เรียบร้อยแล้ว (' + savedAt + ')', 'success');
  };

  window.saveAndSyncLineBotNow = function () {
    if (isGitHubPagesReadonlyHost()) return false;
    persistLineModalInputs();
    return window.syncDataToLineBot(false);
  };

  function initLineSyncHeader() {
    updateHeaderLineButtonStatus();
    fetchCloudLineSyncStatus(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLineSyncHeader);
  } else {
    initLineSyncHeader();
  }
})();
