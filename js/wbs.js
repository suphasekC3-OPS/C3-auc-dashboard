/**
 * PEA AUC Dashboard - WBS Remaining Jobs Module
 * (03 WBSคงเหลือ ผสานไฟล์ 04 WBS ZBUDR064 และไฟล์ 05 WBS CN41 มูลค่า AUC)
 * Connected with Executive Dashboard Filters (Month, Criteria, Province, Office, Search)
 * Fully interactive with Sort, Pagination, Visual Analytics, Column Filtering, and CSV Export
 */

(function () {
  'use strict';

  // Group definitions for Column Selector
  const WBS_COL_GROUPS = [
    { id: '03', label: 'ข้อมูลงาน WBS (จากไฟล์ 03)', icon: '📋' },
    { id: 'custom', label: 'คอลัมน์สร้างใหม่ (CUSTOM)', icon: '✨' },
    { id: '04_info', label: 'รายละเอียดโครงการ & สถานะ SAP เต็ม (ไฟล์ 04)', icon: '🏷️' },
    { id: '04_budget', label: 'งบประมาณ (ไฟล์ 04 ZBUDR064)', icon: '💰' },
    { id: '04_act', label: 'ค่าใช้จ่ายจริง Actual (ไฟล์ 04 ZBUDR064)', icon: '⚡' },
    { id: '04_plan', label: 'แผนงาน Plan (ไฟล์ 04 ZBUDR064)', icon: '📊' },
    { id: '05_cn41', label: 'ข้อมูล CN41 วันเริ่มบัญชี 14 ธ.ค. (ไฟล์ 05)', icon: '📁' },
    { id: '06_cn41', label: 'ข้อมูล CN41 มูลค่า AUC ล่าสุด (ไฟล์ 06)', icon: '📑' },
    { id: '06_sheet', label: 'แผนงานแล้วเสร็จ (G-Sheet)', icon: '📅' }
  ];

  // LocalStorage keys for Google Sheet synchronization persistence
  const WBS_SHEET_CACHE_KEY = 'AUC_WBS_SYNCED_SHEET_DATA_V1';
  const WBS_SHEET_TIME_KEY = 'AUC_WBS_SYNCED_SHEET_TIME_V1';
  const WBS_SHEET_OPTIONS_KEY = 'AUC_WBS_SYNCED_PLAN_OPTIONS_V1';

  /**
   * Helper: Format Google Sheet sync time for display in table header & top badges
   */
  function getGoogleSheetSyncTimeText(includeTime = true) {
    const savedTime = localStorage.getItem(WBS_SHEET_TIME_KEY);
    const thMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    if (savedTime && Number(savedTime) > 0) {
      const d = new Date(Number(savedTime));
      const day = d.getDate();
      const mStr = thMonths[d.getMonth()];
      const yStr = String(d.getFullYear() + 543).slice(-2);
      const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} น.`;
      return includeTime ? `ซิงค์ล่าสุด: ${day} ${mStr} ${yStr} ${timeStr}` : `ซิงค์ล่าสุด: ${day} ${mStr} ${yStr}`;
    }
    return includeTime ? `ซิงค์ล่าสุด: 27 ต.ค. 69 08:33 น.` : `ซิงค์ล่าสุด: 27 ต.ค. 69`;
  }

  function getGoogleSheetFullSyncTimeText() {
    const savedTime = localStorage.getItem(WBS_SHEET_TIME_KEY);
    const thMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    if (savedTime && Number(savedTime) > 0) {
      const d = new Date(Number(savedTime));
      const day = d.getDate();
      const mStr = thMonths[d.getMonth()];
      const yStr = d.getFullYear() + 543;
      const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')} น.`;
      return `${day} ${mStr} ${yStr} เวลา ${timeStr}`;
    }
    return `27 ต.ค. 2569 เวลา 08:33 น.`;
  }

  // Comprehensive Column definitions (03 WBS base + 04 WBS ZBUDR064 + 05 WBS CN41 + 06 WBS CN41)
  const WBS_COL_DEFS = [
    // --- Group 1: File 03 Base Columns ---
    { id: 'id', label: 'ที่', width: '38px', minWidth: '35px', maxWidth: '42px', align: 'center', sortKey: 'id', defaultVisible: true, group: '03' },
    { id: 'wbs', label: 'WBS (เลขที่งาน)', minWidth: '160px', align: 'left', sortKey: 'wbs', defaultVisible: true, group: '03' },
    { id: 'criteria', label: 'ประเภทเกณฑ์วัด', minWidth: '150px', align: 'left', sortKey: 'criteria', defaultVisible: false, group: '03' },
    { id: 'province', label: 'พื้นที่', minWidth: '90px', align: 'left', sortKey: 'province', defaultVisible: false, group: '03' },
    { id: 'office', label: 'กอง / กฟฟ.', minWidth: '120px', align: 'left', sortKey: 'office', defaultVisible: true, group: '03' },
    { id: 'budget', label: 'งบ', width: '65px', align: 'center', sortKey: 'budget', defaultVisible: false, group: '03' },
    { id: 'engineer', label: 'ช่างคุมงาน', minWidth: '150px', align: 'left', sortKey: 'engineer', defaultVisible: false, group: '03' },
    { id: 'department', label: 'สังกัด', minWidth: '135px', align: 'left', sortKey: 'department', defaultVisible: false, group: '03' },
    { id: 'type', label: 'ประเภท', width: '70px', align: 'center', sortKey: 'type', defaultVisible: false, group: '03' },

    // --- Group 2: File 04 Project Info & SAP Status ---
    { id: 'description', label: 'คำอธิบายภาษาไทย (ชื่องาน)', minWidth: '155px', align: 'left', sortKey: 'description', defaultVisible: true, group: '04_info' },
    { id: 'statusSap', label: 'สถานะ SAP', minWidth: '100px', width: '105px', align: 'center', sortKey: 'statusSap', defaultVisible: true, group: 'custom' },
    { id: 'status', label: 'Status (สถานะ SAP เต็ม)', minWidth: '145px', align: 'left', sortKey: 'status', defaultVisible: false, group: '04_info' },
    { id: 'level', label: 'Lv', width: '50px', align: 'center', sortKey: 'level', defaultVisible: false, isNumeric: true, group: '04_info' },

    // --- Group 3: File 04 Budgets ---
    { id: 'budgetOrigin', label: 'งบประมาณต้นแบบ', minWidth: '115px', align: 'right', sortKey: 'budgetOrigin', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_budget' },
    { id: 'budgetCurrent', label: 'งบประมาณปัจจุบัน', minWidth: '115px', align: 'right', sortKey: 'budgetCurrent', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_budget' },
    { id: 'budgetAlloc', label: 'ที่จัดสรร', minWidth: '105px', align: 'right', sortKey: 'budgetAlloc', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_budget' },
    { id: 'budgetDist', label: 'ที่กระจายได้', minWidth: '105px', align: 'right', sortKey: 'budgetDist', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_budget' },
    { id: 'budgetRemain', label: 'งบประมาณคงเหลือ', minWidth: '115px', align: 'right', sortKey: 'budgetRemain', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_budget' },

    // --- Group 4: File 04 Actual Costs ---
    { id: 'actTotalCtrl', label: 'รวม Act.ทั้งหมดที่ควบคุม งปม.', minWidth: '135px', align: 'right', sortKey: 'actTotalCtrl', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'prPo', label: 'PR/PO', minWidth: '95px', align: 'right', sortKey: 'prPo', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actMat121', label: 'Act.ค่าวัสดุ 121*', minWidth: '110px', align: 'right', sortKey: 'actMat121', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actMatCheck', label: 'Act.ค่าวัสดุ(เช็คงบ)', minWidth: '115px', align: 'right', sortKey: 'actMatCheck', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actMatPost', label: 'Act.ค่าวัสดุ(Post ย้อน 2016)', minWidth: '120px', align: 'right', sortKey: 'actMatPost', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actMatNoCheck', label: 'Act.ค่าวัสดุ(ไม่เช็คงบ)', minWidth: '115px', align: 'right', sortKey: 'actMatNoCheck', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actMatSite', label: 'Act.ค่าวัสดุเข้างาน (53051080)', minWidth: '125px', align: 'right', sortKey: 'actMatSite', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actLabor', label: 'Act.ค่าจ้างเหมา', minWidth: '110px', align: 'right', sortKey: 'actLabor', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actCoord', label: 'Act.ค่าประสานงาน', minWidth: '110px', align: 'right', sortKey: 'actCoord', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },
    { id: 'actOtherSite', label: 'Act.คชจ.หน้างานอื่นๆ', minWidth: '115px', align: 'right', sortKey: 'actOtherSite', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_act' },

    // --- Group 5: File 04 Plan & Approvals ---
    { id: 'planMat', label: 'Plan ค่าวัสดุ', minWidth: '110px', align: 'right', sortKey: 'planMat', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_plan' },
    { id: 'pctMatWithdraw', label: '% เบิกพัสดุ', minWidth: '78px', width: '82px', align: 'right', sortKey: 'pctMatWithdraw', defaultVisible: true, isPercent: true, isNumeric: true, group: 'custom' },
    { id: 'planMatSite', label: 'Plan ค่าวัสดุเข้างาน (53051080)', minWidth: '125px', align: 'right', sortKey: 'planMatSite', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_plan' },
    { id: 'planSite', label: 'Plan คชจ.หน้างาน', minWidth: '110px', align: 'right', sortKey: 'planSite', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_plan' },
    { id: 'pctExpenseWithdraw', label: '% เบิก คชจ.', minWidth: '78px', width: '82px', align: 'right', sortKey: 'pctExpenseWithdraw', defaultVisible: true, isPercent: true, isNumeric: true, group: 'custom' },
    { id: 'apprSite', label: 'อนุมัติ คชจ.หน้างาน', minWidth: '110px', align: 'right', sortKey: 'apprSite', defaultVisible: false, isMoney: true, isNumeric: true, group: '04_plan' },

    // --- Group 6: File 06 CN41 AUC Values & Differences ---
    { id: 'cn41ActualCost', label: 'มูลค่า AUC(บาท)', minWidth: '122px', width: '126px', align: 'right', sortKey: 'cn41ActualCost', defaultVisible: true, isMoney: true, isNumeric: true, group: '06_cn41' },
    { id: 'cn41CostInc', label: 'มูลค่าAUCที่เพิ่มขึ้น', minWidth: '125px', align: 'right', sortKey: 'cn41CostInc', defaultVisible: false, isMoney: true, isNumeric: true, group: 'custom' },
    { id: 'cn41Cost05', label: 'ต้นทุนจริง (ไฟล์ 05)', minWidth: '125px', align: 'right', sortKey: 'cn41Cost05', defaultVisible: false, isMoney: true, isNumeric: true, group: '05_cn41' },
    { id: 'cn41ObjDesc', label: 'ออบเจคโครงการ (CN41)', minWidth: '160px', align: 'left', sortKey: 'cn41ObjDesc', defaultVisible: false, group: '06_cn41' },
    { id: 'cn41Level', label: 'ระดับ (CN41)', width: '65px', align: 'center', sortKey: 'cn41Level', defaultVisible: false, group: '06_cn41' },
    { id: 'cn41Currency', label: 'สกุลเงิน (CN41)', width: '65px', align: 'center', sortKey: 'cn41Currency', defaultVisible: false, group: '06_cn41' },
    { id: 'cn41Row', label: 'ลำดับ CN41 (.)', width: '65px', align: 'center', sortKey: 'cn41Row', defaultVisible: false, group: '06_cn41' },

    // --- Group 7: Google Sheet แผนงานแล้วเสร็จ ---
    { id: 'planClose', label: 'แผนปิดงาน (G-Sheet)', minWidth: '125px', width: '130px', align: 'center', sortKey: 'planClose', defaultVisible: true, group: '06_sheet' },
    { id: 'note', label: 'หมายเหตุ (G-Sheet)', minWidth: '135px', align: 'left', sortKey: 'note', defaultVisible: true, group: '06_sheet' }
  ];

  /**
   * Helper: Format full SAP status into short status (e.g. 'REL D1', 'TECO D2', 'CLSD F4')
   * ตัดอักษรตรงกลางออก คงเหลือ 3-4 อักษรตัวแรก (REL, CLSD, TECO ฯลฯ) และ 2 อักษรตัวสุดท้าย (D1, F4, C1 ฯลฯ)
   */
  function formatSapStatusShort(status) {
    if (!status || typeof status !== 'string') return '';
    const s = status.trim();
    if (!s) return '';

    // Extract first 3-4 letters (REL, CLSD, TECO, CRTD, etc.)
    let first = '';
    const firstMatch = s.match(/^([A-Za-z]{3,4})\b/);
    if (firstMatch) {
      first = firstMatch[1].toUpperCase();
    } else {
      const parts = s.split(/\s+/);
      first = parts[0] ? parts[0].toUpperCase() : '';
    }

    // Extract last 2 characters (e.g. D1, F4, C1, etc. after // or at end)
    let last = '';
    const slashMatch = s.match(/\/\/\s*([A-Za-z0-9]{2})\s*$/);
    if (slashMatch) {
      last = slashMatch[1].toUpperCase();
    } else {
      const endMatch = s.match(/([A-Za-z0-9]{2})\s*$/);
      if (endMatch) {
        last = endMatch[1].toUpperCase();
      }
    }

    if (first && last) {
      return `${first} ${last}`;
    }
    return first || s;
  }

  function getSapBadgeClass(val) {
    if (!val) return '';
    const upper = String(val).toUpperCase().trim();
    if (upper.startsWith('CLSD') || upper.includes('CLSD')) return 'badge-sap-clsd';
    if (upper.startsWith('TECO') || upper.includes('TECO')) return 'badge-sap-teco';
    if (upper.startsWith('REL') || upper.includes('REL')) return 'badge-sap-rel';
    return '';
  }

  const DEFAULT_WBS_COL_ORDER = [
    'id',
    'wbs',
    'office',
    'description',
    'statusSap',
    'cn41ActualCost',
    'pctMatWithdraw',
    'pctExpenseWithdraw',
    'planClose',
    'note'
  ];

  function getDefaultColumnOrder() {
    const defaultSet = new Set(DEFAULT_WBS_COL_ORDER);
    const remaining = WBS_COL_DEFS.map(c => c.id).filter(id => !defaultSet.has(id));
    return [...DEFAULT_WBS_COL_ORDER, ...remaining];
  }

  const WBS_COL_STORAGE_KEY = 'auc_wbs_visible_cols_v11';
  const WBS_COL_ORDER_KEY = 'auc_wbs_col_order_v7';

  function loadVisibleColumns() {
    try {
      const saved = localStorage.getItem(WBS_COL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const res = {};
          WBS_COL_DEFS.forEach(c => {
            res[c.id] = (parsed[c.id] !== undefined) ? !!parsed[c.id] : c.defaultVisible;
          });
          return res;
        }
      }
    } catch (e) { }
    const def = {};
    WBS_COL_DEFS.forEach(c => { def[c.id] = c.defaultVisible; });
    return def;
  }

  function saveVisibleColumns() {
    try {
      localStorage.setItem(WBS_COL_STORAGE_KEY, JSON.stringify(wbsState.visibleColumns));
    } catch (e) { }
  }

  function loadColumnOrder() {
    try {
      const saved = localStorage.getItem(WBS_COL_ORDER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validIds = new Set(WBS_COL_DEFS.map(c => c.id));
          const ordered = parsed.filter(id => validIds.has(id));
          // Append or insert any newly added columns that were not in saved order
          WBS_COL_DEFS.forEach((c) => {
            if (!ordered.includes(c.id)) {
              ordered.push(c.id);
            }
          });
          return ordered;
        }
      }
    } catch (e) { }
    return getDefaultColumnOrder();
  }

  function saveColumnOrder() {
    try {
      localStorage.setItem(WBS_COL_ORDER_KEY, JSON.stringify(wbsState.columnOrder));
    } catch (e) { }
  }

  function getOrderedColDefs() {
    const colMap = new Map();
    WBS_COL_DEFS.forEach(c => colMap.set(c.id, c));
    const ordered = [];
    (wbsState.columnOrder || []).forEach(id => {
      const col = colMap.get(id);
      if (col) ordered.push(col);
    });
    // Fallback: append any missing defs
    WBS_COL_DEFS.forEach(c => {
      if (!ordered.some(o => o.id === c.id)) {
        ordered.push(c);
      }
    });
    return ordered;
  }

  // Local state for WBS Tab
  const wbsState = {
    search: '',
    budget: 'ALL',
    office: 'ALL',
    engineer: 'ALL',
    planClose: 'ALL',
    sapStatus: 'ALL',
    selectedSapStatuses: new Set(),
    tableSapStatuses: new Set(),
    tablePlanCloseStatuses: new Set(),
    selectedWbs: new Set(),
    exemptWbs: new Set(), // รายการงานที่ดับเบิลคลิกตั้งค่า "ยกเว้นเกณฑ์" ชั่วคราวในรอบที่เปิดอยู่ (รีเฟรช F5 จะรีเซ็ต)
    selectionCriteriaKey: '',
    selectionInitialized: false,
    lastFilterSignature: '',
    kpiTargetMonth: null, // selected month number (e.g. 10 for ต.ค.)
    sortCol: 'statusSap',
    sortAsc: true,
    page: 1,
    pageSize: 999999, // แสดงรายการทั้งหมดตลอดตามคำสั่งผู้ใช้งาน
    visibleColumns: loadVisibleColumns(),
    columnOrder: loadColumnOrder(),
    colViewMode: 'order', // 'order' (ลำดับการแสดง)
    colSearchQuery: '',
    chartMode: 'stacked', // 'stacked' or 'grouped'
    chartScope: 'all', // 'all' (แสดงทั้งหมดที่มีงานคงเหลือ) or 'top10' (10 อันดับแรก)
    showAucLine: false, // ค่าเริ่มต้นปิดเส้นกราฟมูลค่า AUC รวม (ผู้ใช้คลิกเปิดเองได้)
    showAvgAucLine: false, // ค่าเริ่มต้นปิดเส้นค่าเฉลี่ย มูลค่า/งาน (ผู้ใช้คลิกเปิดเองได้)
    charts: {}
  };

  /**
   * Helper: Format Currency / Money
   */
  function formatMoney(val) {
    if (val === null || val === undefined || val === '') return '-';
    const num = Number(val);
    if (isNaN(num)) return escapeHtml(val);
    return num.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /**
   * Helper: Format Currency / Money without decimals (จำนวนเต็ม ไม่มีจุดทศนิยม สำหรับแสดงในการ์ด)
   */
  function formatMoneyNoDecimals(val) {
    if (val === null || val === undefined || val === '') return '0';
    const num = Number(val);
    if (isNaN(num)) return escapeHtml(val);
    return Math.round(num).toLocaleString('th-TH');
  }

  /**
   * Helper: Match Criteria with potential suffix variations
   */
  function matchesCriteria(itemCrit, filterCrit) {
    if (!filterCrit || filterCrit === 'ALL' || filterCrit === 'เลือกทั้งหมด' || filterCrit === 'ทุกเกณฑ์วัด' || filterCrit === 'ทั้งหมด') return true;
    if (!itemCrit) return false;
    if (itemCrit === filterCrit) return true;

    const getPrefix = (s) => (s.match(/^(ข้อ\s*[\d\.]+)/) || [])[1] || s;
    const p1 = getPrefix(itemCrit).replace(/\s+/g, '');
    const p2 = getPrefix(filterCrit).replace(/\s+/g, '');
    if (p1 && p2 && p1 === p2) return true;

    return itemCrit.includes(p2) || filterCrit.includes(p1);
  }

  /**
   * Helper: Escape HTML
   */
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Helper: Copy text to clipboard with toast notification
   */
  function copyTextToClipboard(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (window.showToast) window.showToast(msg || 'คัดลอกเรียบร้อยแล้ว', 'success');
      }).catch(() => fallbackCopy(text, msg));
    } else {
      fallbackCopy(text, msg);
    }
  }

  function fallbackCopy(text, msg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      if (window.showToast) window.showToast(msg || 'คัดลอกเรียบร้อยแล้ว', 'success');
    } catch (e) {
      if (window.showToast) window.showToast('ไม่สามารถคัดลอกได้: ' + e.message, 'error');
    }
    document.body.removeChild(ta);
  }

  /**
   * Helper: Check if a search query is targeting SAP status keywords or codes (TECO, REL, CLSD, CRTD, D1, D2, F4, etc.)
   * เพื่อป้องกันไม่ให้คำว่า TECO ในหมายเหตุ (note) ของงานที่สถานะ SAP ยังเป็น REL แสดงขึ้นมาปะปน
   */
  function isStatusKeyword(term) {
    if (!term) return false;
    const t = term.trim().toLowerCase();
    if (/^(teco|rel|clsd|crtd)\b/i.test(t)) return true;
    if (['teco', 'rel', 'clsd', 'crtd'].some(s => s.startsWith(t) && t.length >= 2)) return true;
    if (/\b(teco|rel|clsd|crtd)\b/i.test(t)) return true;
    if (/^(d\d|f\d|e\d|b\d)\b/i.test(t)) return true;
    return false;
  }

  /**
   * Helper: สร้าง Signature รวมของตัวกรองทั้งหมดที่ส่งผลต่อตาราง WBS
   * ตามคำสั่งผู้ใช้งาน: ล้างค่าที่เลือกปุ่ม Checkbox เมื่อเปลี่ยนตัวกรองหลัก
   * แต่ "ไม่" เคลียร์ Checkbox เมื่อเปลี่ยน 2 ปุ่มตัวกรองบนหัวตาราง (สถานะ SAP: tableSapStatuses และ แผนปิดงาน: tablePlanCloseStatuses)
   * @param {boolean} includeTableHeaderFilters - true = รวมตัวกรองหัวตารางทั้ง 2 ปุ่ม (สำหรับตรวจการเรนเดอร์ซ้ำ), false = ไม่รวม (สำหรับตรวจการล้าง Checkbox)
   */
  function getWbsFilterSignature(includeTableHeaderFilters = true) {
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};

    const monthEl = document.getElementById('filterMonth');
    const critEl = document.getElementById('filterCriteria');
    const provEl = document.getElementById('filterProvince');
    const offEl = document.getElementById('filterOffice');
    const searchEl = document.getElementById('searchInput');

    const topMonth = (globalFilters.month !== undefined && globalFilters.month !== null)
      ? String(globalFilters.month)
      : (monthEl ? String(monthEl.value) : '');
    const topCrit = (globalFilters.criteria !== undefined && globalFilters.criteria !== null)
      ? String(globalFilters.criteria)
      : (critEl ? String(critEl.value) : 'ALL');
    const topProv = (globalFilters.province !== undefined && globalFilters.province !== null)
      ? String(globalFilters.province)
      : (provEl ? String(provEl.value) : 'ALL');
    const topOff = (globalFilters.office !== undefined && globalFilters.office !== null)
      ? String(globalFilters.office)
      : (offEl ? String(offEl.value) : 'ALL');
    const topSearch = ((globalFilters.search !== undefined && globalFilters.search !== null)
      ? String(globalFilters.search)
      : (searchEl ? String(searchEl.value) : '')).trim().toLowerCase();

    const localSearch = (wbsState.search || '').trim().toLowerCase();
    const localBudget = wbsState.budget || 'ALL';
    const localOffice = wbsState.office || 'ALL';
    const localEng = wbsState.engineer || 'ALL';
    const localPlanClose = wbsState.planClose || 'ALL';
    const localSap = wbsState.sapStatus || 'ALL';
    const selSap = Array.from(wbsState.selectedSapStatuses || []).sort().join('|');

    const parts = [
      topMonth, topCrit, topProv, topOff, topSearch,
      localSearch, localBudget, localOffice, localEng, localPlanClose,
      localSap, selSap
    ];

    if (includeTableHeaderFilters) {
      const tblSap = Array.from(wbsState.tableSapStatuses || []).sort().join('|');
      const tblPlan = Array.from(wbsState.tablePlanCloseStatuses || []).sort().join('|');
      parts.push(tblSap, tblPlan);
    }

    return parts.join(':::');
  }

  let _wbsDataVersion = 1;
  let _wbsFilterCacheBaseKey = '';
  const _wbsFilterCache = new Map();
  let _lastRenderedWbsSig = '';
  let _lastRenderedWbsVersion = -1;
  let _wbsTableRenderToken = 0;
  let _wbsTableRafId = 0;

  function invalidateWbsFilterCache() {
    _wbsDataVersion++;
    _wbsFilterCacheBaseKey = '';
    _wbsFilterCache.clear();
  }

  /**
   * Get filtered WBS records based on both Top Global Filters and In-table Filters
   * (Cached per render/filter state so 5 downstream queries reuse 1 base scan)
   */
  function getFilteredWbsData(skipLocalOffice = false, skipLocalSap = false, skipTableSap = false, skipTablePlanClose = false) {
    const rawData = window.AUC_WBS_REMAINING_DATA;
    if (!rawData || !Array.isArray(rawData)) return [];

    // Global Top Filters
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};

    const critEl = document.getElementById('filterCriteria');
    const provEl = document.getElementById('filterProvince');
    const offEl = document.getElementById('filterOffice');
    const searchEl = document.getElementById('searchInput');

    const topCrit = globalFilters.criteria || (critEl ? critEl.value : 'ALL');
    const topProv = globalFilters.province || (provEl ? provEl.value : 'ALL');
    const topOff = globalFilters.office || (offEl ? offEl.value : 'ALL');
    const topSearch = (globalFilters.search !== undefined ? globalFilters.search : (searchEl ? searchEl.value : '')).trim().toLowerCase();

    // Local WBS Sub-filters
    const localSearch = (wbsState.search || '').trim().toLowerCase();
    const localBudget = wbsState.budget || 'ALL';
    const localOffice = skipLocalOffice ? 'ALL' : (wbsState.office || 'ALL');
    const localEng = wbsState.engineer || 'ALL';
    const localPlanClose = wbsState.planClose || 'ALL';
    const isNoteVisible = !!(wbsState.visibleColumns && wbsState.visibleColumns['note']);

    const baseKey = [
      _wbsDataVersion, rawData.length, topCrit, topProv, topOff, topSearch,
      localSearch, localBudget, localEng, localPlanClose, isNoteVisible ? 1 : 0
    ].join('||');

    if (_wbsFilterCacheBaseKey !== baseKey) {
      _wbsFilterCache.clear();
      _wbsFilterCacheBaseKey = baseKey;
    }

    const useSelSap = !skipLocalSap && wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.size > 0;
    const useLocalSap = !skipLocalSap && !useSelSap && wbsState.sapStatus && wbsState.sapStatus !== 'ALL';
    const useTblSap = !skipTableSap && wbsState.tableSapStatuses && wbsState.tableSapStatuses.size > 0;
    const useTblPlan = !skipTablePlanClose && wbsState.tablePlanCloseStatuses && wbsState.tablePlanCloseStatuses.size > 0;

    const fullKey = [
      baseKey,
      localOffice,
      useSelSap ? Array.from(wbsState.selectedSapStatuses).sort().join('|') : (useLocalSap ? wbsState.sapStatus : 'SAP_ALL'),
      useTblSap ? Array.from(wbsState.tableSapStatuses).sort().join('|') : 'TSAP_ALL',
      useTblPlan ? Array.from(wbsState.tablePlanCloseStatuses).sort().join('|') : 'TPLAN_ALL'
    ].join('##');

    if (_wbsFilterCache.has(fullKey)) {
      return _wbsFilterCache.get(fullKey);
    }

    let baseFiltered = _wbsFilterCache.get('__BASE__');
    if (!baseFiltered) {
      const hasTopCrit = topCrit !== 'ALL' && topCrit !== 'เลือกทั้งหมด';
      const hasTopProv = topProv !== 'ALL';
      const hasTopOff = topOff !== 'ALL';
      const isTopStatusTerm = topSearch ? isStatusKeyword(topSearch) : false;
      const isLocalStatusTerm = localSearch ? isStatusKeyword(localSearch) : false;

      baseFiltered = rawData.filter(item => {
        if (hasTopCrit && !matchesCriteria(item.criteria, topCrit)) return false;
        if (hasTopProv && item.province !== topProv) return false;
        if (hasTopOff && item.office !== topOff) return false;

        if (topSearch) {
          const matchGlobal =
            (item.wbs && item.wbs.toLowerCase().includes(topSearch)) ||
            (item.description && item.description.toLowerCase().includes(topSearch)) ||
            (item.statusSap && item.statusSap.toLowerCase().includes(topSearch)) ||
            (item.office && item.office.toLowerCase().includes(topSearch)) ||
            (item.province && item.province.toLowerCase().includes(topSearch)) ||
            (item.engineer && item.engineer.toLowerCase().includes(topSearch)) ||
            (item.department && item.department.toLowerCase().includes(topSearch)) ||
            (item.criteria && item.criteria.toLowerCase().includes(topSearch)) ||
            (item.budget && item.budget.toLowerCase().includes(topSearch)) ||
            (item.planClose && item.planClose.toLowerCase().includes(topSearch)) ||
            (!isTopStatusTerm && isNoteVisible && item.note && item.note.toLowerCase().includes(topSearch));
          if (!matchGlobal) return false;
        }

        if (localBudget !== 'ALL') {
          if (localBudget === 'C.1' && !item.budget.includes('C.1')) return false;
          if (localBudget === 'C02.2' && !item.budget.includes('C02')) return false;
          if (localBudget === 'I' && (item.budget !== 'I' && !item.budget.includes('I'))) return false;
          if (localBudget === 'P' && (item.budget !== 'P' && !item.budget.includes('P'))) return false;
        }

        if (localEng !== 'ALL' && item.engineer !== localEng) return false;

        if (localPlanClose !== 'ALL') {
          const p = (item.planClose || '').trim();
          if (localPlanClose === 'NOT_IN_SHEET') {
            if (!item.notFoundInSheet) return false;
          } else if (localPlanClose === 'EMPTY') {
            if (p) return false;
          } else {
            if (!p.includes(localPlanClose)) return false;
          }
        }

        if (localSearch) {
          const matchLocal =
            (item.wbs && item.wbs.toLowerCase().includes(localSearch)) ||
            (item.description && item.description.toLowerCase().includes(localSearch)) ||
            (item.statusSap && item.statusSap.toLowerCase().includes(localSearch)) ||
            (item.engineer && item.engineer.toLowerCase().includes(localSearch)) ||
            (item.department && item.department.toLowerCase().includes(localSearch)) ||
            (item.office && item.office.toLowerCase().includes(localSearch)) ||
            (item.province && item.province.toLowerCase().includes(localSearch)) ||
            (item.criteria && item.criteria.toLowerCase().includes(localSearch)) ||
            (item.budget && item.budget.toLowerCase().includes(localSearch)) ||
            (item.planClose && item.planClose.toLowerCase().includes(localSearch)) ||
            (!isLocalStatusTerm && isNoteVisible && item.note && item.note.toLowerCase().includes(localSearch));
          if (!matchLocal) return false;
        }

        return true;
      });
      _wbsFilterCache.set('__BASE__', baseFiltered);
    }

    if (localOffice === 'ALL' && !useSelSap && !useLocalSap && !useTblSap && !useTblPlan) {
      _wbsFilterCache.set(fullKey, baseFiltered);
      return baseFiltered;
    }

    const result = baseFiltered.filter(item => {
      if (localOffice !== 'ALL' && item.office !== localOffice) {
        return false;
      }

      if (useSelSap || useLocalSap || useTblSap) {
        const itemSap = item.statusSap || formatSapStatusShort(item.status);
        if (useSelSap && !wbsState.selectedSapStatuses.has(itemSap)) return false;
        if (useLocalSap && itemSap !== wbsState.sapStatus) return false;
        if (useTblSap && !wbsState.tableSapStatuses.has(itemSap)) return false;
      }

      if (useTblPlan) {
        const itemPlan = (item.planClose && item.planClose.trim()) ? item.planClose.trim() : 'EMPTY';
        if (!wbsState.tablePlanCloseStatuses.has(itemPlan)) {
          return false;
        }
      }

      return true;
    });

    _wbsFilterCache.set(fullKey, result);
    return result;
  }

  /**
   * Sort WBS Data (Supports both numeric/currency and Thai text)
   */
  function sortWbsData(data) {
    const colId = wbsState.sortCol;
    const asc = wbsState.sortAsc;
    const colDef = WBS_COL_DEFS.find(c => c.sortKey === colId);

    const getSapSortRank = (status) => {
      const up = String(status || '').toUpperCase().trim();
      if (up.startsWith('CLSD') || up.includes('CLSD')) return 0;
      if (up.startsWith('TECO') || up.includes('TECO')) return 1;
      if (up.startsWith('REL') || up.includes('REL')) return 2;
      return 3;
    };

    return [...data].sort((a, b) => {
      if (colId === 'statusSap') {
        const sapA = String(a.statusSap || formatSapStatusShort(a.status) || '').trim();
        const sapB = String(b.statusSap || formatSapStatusShort(b.status) || '').trim();
        const rankA = getSapSortRank(sapA);
        const rankB = getSapSortRank(sapB);
        if (rankA !== rankB) {
          return asc ? (rankA - rankB) : (rankB - rankA);
        }
        const subOf = (s) => {
          const m = String(s || '').toUpperCase().match(/([A-Z])\s*(\d+)\s*$/);
          return m ? { l: m[1], n: parseInt(m[2], 10) } : { l: '', n: -1 };
        };
        const sa = subOf(sapA), sb = subOf(sapB);
        // ภายในกลุ่ม: อักษรมากสุดก่อน แล้วเลขมากสุดก่อน (เช่น CLSD F4, F2, E2)
        let cmp = 0;
        if (sa.l !== sb.l) cmp = sa.l < sb.l ? 1 : -1;
        else if (sa.n !== sb.n) cmp = sb.n - sa.n;
        else cmp = sapA.localeCompare(sapB, 'th');
        if (cmp !== 0) {
          return asc ? cmp : -cmp;
        }
        return (Number(a.id) || 0) - (Number(b.id) || 0);
      }

      let va = a[colId];
      let vb = b[colId];

      if (va === undefined || va === null) va = '';
      if (vb === undefined || vb === null) vb = '';

      if (colDef && colDef.isNumeric) {
        const na = Number(va) || 0;
        const nb = Number(vb) || 0;
        return asc ? na - nb : nb - na;
      }

      if (typeof va === 'number' && typeof vb === 'number') {
        return asc ? va - vb : vb - va;
      }

      va = String(va).toLowerCase();
      vb = String(vb).toLowerCase();
      return asc ? va.localeCompare(vb, 'th') : vb.localeCompare(va, 'th');
    });
  }

  /**
   * Main Render Function for WBS Tab
   */
  function renderWbsTab(forceRender = false) {
    const rawData = window.AUC_WBS_REMAINING_DATA;
    if (!rawData || !Array.isArray(rawData)) {
      console.warn('WBS Data not loaded yet.');
      return;
    }

    // Ensure statusSap is populated across all items if missing
    if (rawData.length > 0 && !rawData[0].statusSap && rawData[0].status) {
      rawData.forEach(item => {
        if (!item.statusSap && item.status) {
          item.statusSap = formatSapStatusShort(item.status);
        }
      });
    }

    // Get current criteria & determine excluded closed SAP status:
    // เกณฑ์วัดข้อ 1, 2, 3, 5: ยกเว้น CLSD F4
    // เกณฑ์วัดข้อ 4: ยกเว้น CLSD F2
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    // Auto-initialize or reset selection when main filters change (Default: ทุกช่องไม่ถูกเลือก Unchecked)
    // ยกเว้น 2 ปุ่มตัวกรองบนหัวตาราง (สถานะ SAP: tableSapStatuses และ แผนปิดงาน: tablePlanCloseStatuses) จะไม่ล้าง Checkbox ตามคำสั่งผู้ใช้งาน
    const currentSelectionSig = getWbsFilterSignature(false);
    const currentFullSig = getWbsFilterSignature(true);
    if (!wbsState.selectionInitialized) {
      if (wbsState.selectedWbs) wbsState.selectedWbs.clear();
      if (wbsState.exemptWbs) wbsState.exemptWbs.clear();
      wbsState.selectionInitialized = true;
      wbsState.lastFilterSignature = currentSelectionSig;
      wbsState.selectionCriteriaKey = currentCrit;
    } else if (wbsState.lastFilterSignature !== currentSelectionSig) {
      if (wbsState.selectedWbs && wbsState.selectedWbs.size > 0) {
        wbsState.selectedWbs.clear();
      }
      if (wbsState.exemptWbs && wbsState.exemptWbs.size > 0) {
        wbsState.exemptWbs.clear();
      }
      wbsState.lastFilterSignature = currentSelectionSig;
      wbsState.selectionCriteriaKey = currentCrit;
      wbsState.kpiTargetMonthForced = false;
      wbsState.page = 1;
    }

    const filtered = getFilteredWbsData(false, false, true, true);

    // 1. Update Navigation Tab Badge
    const tabBadge = document.getElementById('wbsTabTotalBadge');
    if (tabBadge) {
      tabBadge.textContent = filtered.length.toLocaleString('th-TH');
    }

    // Lazy defer heavy DOM/Chart render when WBS tab is not active
    const wbsPane = document.getElementById('tab-wbs');
    if (!forceRender && wbsPane && !wbsPane.classList.contains('active')) {
      wbsState._dirtyRender = true;
      return;
    }
    wbsState._dirtyRender = false;
    _lastRenderedWbsSig = currentFullSig;
    _lastRenderedWbsVersion = _wbsDataVersion;

    const baseFiltered = getFilteredWbsData(true, true, true, true);
    const sapFiltered = getFilteredWbsData(false, true, true, true);
    const tableFiltered = getFilteredWbsData(false, false, false, false);
    const sorted = sortWbsData(tableFiltered);

    // 2. Update Top Active Filter Pills Banner
    renderActiveFilterPills(filtered);

    // 2.1 Render SAP Status Summary Section (ตำแหน่งตามรูป 41 ชี้ระหว่างกราฟแท่งกับตาราง WBS)
    renderWbsSapSummary(sapFiltered, wbsState.sapStatus);

    // 2.2 Render Selected Items Summary Card (ต่อจากแถวสรุปสถานะ sap - ใช้ sapFiltered เพื่อให้คงรายการที่เลือกไว้ทั้งหมดแม้กรองสถานะ SAP)
    renderWbsSelectedSummaryCard(sapFiltered, currentCrit, excludedSap);

    // 2.3 Render Target Comparison & Progress Simulation Section (กราฟแนวนอน 2 ชั้น เปรียบเทียบเป้าหมาย KPI ระดับ 5)
    renderWbsTargetComparisonSection(sapFiltered, currentCrit, excludedSap);

    // 2.3.1 Update Floating Selection Badge on Table (มุมขวาด้านล่าง บนตารางตลอด พื้นสีฟ้า - ซิงค์ตามการ์ดรูปที่ 55)
    updateWbsFloatingSelection();

    // 3. Update KPI Stat Cards
    renderWbsStatCards(filtered, rawData.length);

    // 4. Update Responsible Office, Engineer & Plan Close Dropdown Options
    updateWbsOfficeDropdown(baseFiltered);
    updateWbsEngineerDropdown(filtered);
    updateWbsPlanCloseDropdown(filtered);

    // 5. Update Column Visibility Dropdown & Table Head
    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead(sorted);

    // 6. Render Master Table & Pagination (กรองเฉพาะในตาราง WBS หน้านั้น)
    renderWbsTable(sorted, tableFiltered.length);

    // 7. Render Visual Charts: หากเลือกสถานะ SAP ที่การ์ด ให้กราฟแสดงเฉพาะที่เลือกในการ์ด ทุกๆ สถานะ
    const hasSapFilter = (wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.size > 0) || (wbsState.sapStatus && wbsState.sapStatus !== 'ALL');
    const chartFiltered = hasSapFilter ? getFilteredWbsData(true, false, true, true) : baseFiltered;
    renderWbsCharts(chartFiltered);
  }

  /**
   * Render Active Filter Pills on WBS Banner
   * แสดงวันที่ และเวลา ที่แก้ไขไฟล์ 03 04 05 06 ตามคำสั่งผู้ใช้งาน (นำป้ายที่กากบาทออก)
   */
  function renderActiveFilterPills(filtered) {
    const pillsWrap = document.getElementById('wbsActiveFilterPills');
    if (!pillsWrap) return;

    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const crit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const prov = globalFilters.province || (document.getElementById('filterProvince') ? document.getElementById('filterProvince').value : 'ALL');
    const off = globalFilters.office || (document.getElementById('filterOffice') ? document.getElementById('filterOffice').value : 'ALL');

    // Update criteria indicator above table
    const tableCritVal = document.getElementById('wbsTableActiveCriteriaVal');
    if (tableCritVal) {
      const isAllCrit = !crit || crit === 'ALL' || crit === 'เลือกทั้งหมด' || crit === 'ทุกเกณฑ์วัด';
      if (!isAllCrit) {
        tableCritVal.textContent = crit;
      } else {
        tableCritVal.textContent = `เลือกทั้งหมด (ทุกเกณฑ์วัด ${filtered.length.toLocaleString('th-TH')} งาน)`;
      }
    }

    let html = '';

    // วันที่/เวลา นำเข้าข้อมูล และชื่อเต็มไฟล์ 03, 04, 05, 06 ตามคำสั่งผู้ใช้งาน
    html += `
      <span class="wbs-pill pill-gold" style="font-weight:700;" title="วันที่และเวลานำเข้าข้อมูลไฟล์ WBS เข้าสู่ระบบ">
        📥 วันที่/เวลา นำเข้าข้อมูล:
      </span>
      <span class="wbs-pill pill-file pill-file-03" onclick="if(window.openDhModelModal)window.openDhModelModal('src_03')" title="วันที่/เวลา แก้ไขไฟล์: 22 ธ.ค. 2569, 10:26 น. (ไฟล์ 03 WBSงานคงเหลือเดือนล่าสุด.xlsx)">
        📋 <strong>03 WBSงานคงเหลือเดือนล่าสุด.xlsx:</strong> 22 ธ.ค. 2569, 10:26 น.
      </span>
      <span class="wbs-pill pill-file pill-file-04" onclick="if(window.openDhModelModal)window.openDhModelModal('src_04')" title="วันที่/เวลา แก้ไขไฟล์: 24 ธ.ค. 2569, 09:46 น. (ไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx)">
        ⚡ <strong>04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx:</strong> 24 ธ.ค. 2569, 09:46 น.
      </span>
      <span class="wbs-pill pill-file pill-file-05" onclick="if(window.openDhModelModal)window.openDhModelModal('src_06')" title="วันที่/เวลา แก้ไขไฟล์: 24 ธ.ค. 2569, 11:25 น. (ไฟล์ 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx)">
        📑 <strong>06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด:</strong> 24 ธ.ค. 2569, 11:25 น.
      </span>
      <span class="wbs-pill pill-file pill-file-06" onclick="if(window.openDhModelModal)window.openDhModelModal('src_sheet')" title="วันที่/เวลา ซิงค์ข้อมูล: 22 ต.ค. 2569, 17:23 น. (Google Sheet แผนงานแล้วเสร็จ ออนไลน์)">
        📊 <strong>Google Sheet แผนงานแล้วเสร็จ:</strong> 22 ต.ค. 2569 (Live API)
      </span>
    `;

    // Province Pill (if filtered)
    if (prov && prov !== 'ALL') {
      html += `<span class="wbs-pill pill-gold" title="พื้นที่ที่เลือก">
        📍 <span>${escapeHtml(prov)}</span>
      </span>`;
    }

    // Office Pill (if filtered)
    if (off && off !== 'ALL') {
      html += `<span class="wbs-pill pill-gold" title="หน่วยงานที่เลือก">
        🏢 <span>${escapeHtml(off)}</span>
      </span>`;
    }

    // Active SAP Status Pill (if filtered)
    const activeSapList = wbsState.selectedSapStatuses ? Array.from(wbsState.selectedSapStatuses) : [];
    if (activeSapList.length > 0) {
      const label = activeSapList.length >= 9 ? `ทุกสถานะ (${activeSapList.length} สถานะ)` : (activeSapList.length === 1 ? activeSapList[0] : `${activeSapList.join(', ')} (${activeSapList.length} สถานะ)`);
      html += `<span class="wbs-pill" style="background:rgba(168,85,247,0.25); color:#E9D5FF; border-color:rgba(168,85,247,0.6); cursor:pointer;" onclick="window.setWbsSapStatusFilter('ALL')" title="คลิกเพื่อล้างตัวกรองสถานะ SAP (${activeSapList.length} สถานะ)">
        🏷️ สถานะ SAP: <strong>${escapeHtml(label)}</strong> <span style="margin-left:4px; font-weight:bold;">✕</span>
      </span>`;
    } else if (wbsState.sapStatus && wbsState.sapStatus !== 'ALL') {
      html += `<span class="wbs-pill" style="background:rgba(168,85,247,0.25); color:#E9D5FF; border-color:rgba(168,85,247,0.6); cursor:pointer;" onclick="window.setWbsSapStatusFilter('ALL')" title="คลิกเพื่อล้างตัวกรองสถานะ SAP">
        🏷️ สถานะ SAP: <strong>${escapeHtml(wbsState.sapStatus)}</strong> <span style="margin-left:4px; font-weight:bold;">✕</span>
      </span>`;
    }

    pillsWrap.innerHTML = html;
  }

  /**
   * Set SAP Status Filter (from clicking SAP Summary Cards)
   * รองรับการเลือกสถานะ SAP หลายประเภทพร้อมกัน
   */
  window.setWbsSapStatusFilter = function (sapStatus) {
    if (!wbsState.selectedSapStatuses) {
      wbsState.selectedSapStatuses = new Set();
    }

    if (!sapStatus || sapStatus === 'ALL') {
      wbsState.selectedSapStatuses.clear();
      wbsState.sapStatus = 'ALL';
      if (window.showToast) window.showToast('แสดงสถานะ SAP ทั้งหมด', 'info');
    } else {
      if (wbsState.selectedSapStatuses.has(sapStatus)) {
        wbsState.selectedSapStatuses.delete(sapStatus);
        if (window.showToast) window.showToast(`ปลดการกรองสถานะ: ${sapStatus}`, 'info');
      } else {
        wbsState.selectedSapStatuses.add(sapStatus);
        if (window.showToast) window.showToast(`กรองสถานะ: ${sapStatus} (เลือกแล้ว ${wbsState.selectedSapStatuses.size} สถานะ)`, 'success');
      }

      if (wbsState.selectedSapStatuses.size === 0) {
        wbsState.sapStatus = 'ALL';
      } else if (wbsState.selectedSapStatuses.size === 1) {
        wbsState.sapStatus = Array.from(wbsState.selectedSapStatuses)[0];
      } else {
        wbsState.sapStatus = Array.from(wbsState.selectedSapStatuses).join(', ');
      }
    }

    wbsState.page = 1;
    renderWbsTab();
  };

  /**
   * Render SAP Status Summary Section (Horizontal Badges / Stat Cards Strip)
   * แสดงตำแหน่งตามรูป 41 ชี้ระหว่างกราฟแท่งหน่วยงานกับตาราง WBS
   */
  /**
   * ตารางที่ 4.1 คำอธิบายสถานะงานในระบบ SAP (รหัสสถานะผู้ใช้ A0-Z0)
   */
  const WBS_SAP_USER_STATUS_META = {
    A0: { desc: 'สร้างหมายเลขงาน WBS', unit: '' },
    A1: { desc: 'ตรวจสอบข้อมูลทางบัญชี', unit: 'บัญชี' },
    A2: { desc: 'สำรวจ ออกแบบ ประมาณการ', unit: 'ก่อสร้าง' },
    A5: { desc: 'อนุมัติประมาณการ', unit: 'ก่อสร้าง' },
    B1: { desc: 'จัดงานเข้าโครงการ/ชำระเงินแล้ว', unit: 'ก่อสร้าง' },
    B2: { desc: 'บันทึก-โอนงบประมาณเข้า WBS', unit: 'งบประมาณ' },
    C1: { desc: 'อยู่ระหว่างงานก่อสร้าง', unit: 'ก่อสร้าง' },
    C2: { desc: 'อยู่ระหว่างจัดซื้อ-จัดจ้าง', unit: 'ก่อสร้าง' },
    C3: { desc: 'หยุดงาน รอจัดหาพัสดุ', unit: 'ก่อสร้าง' },
    C4: { desc: 'หยุดงานชั่วคราว-กฟภ.', unit: 'ก่อสร้าง' },
    C5: { desc: 'หยุดงานชั่วคราว-ผชฟ.', unit: 'ก่อสร้าง' },
    C6: { desc: 'หยุดงานชั่วคราว-บ้านจัดสรร', unit: 'ก่อสร้าง' },
    C9: { desc: 'ยกเลิกสถานะ TECO', unit: 'ก่อสร้าง' },
    D1: { desc: 'แล้วเสร็จ-ตรวจสอบพัสดุ/ค่าใช้จ่าย', unit: 'ก่อสร้าง' },
    D2: { desc: 'แล้วเสร็จทางเทคนิค (TECO)', unit: 'ก่อสร้าง' },
    D3: { desc: 'รับเอกสารปิดงาน', unit: 'บัญชี' },
    D9: { desc: 'ยกเลิกสถานะ CLSD', unit: 'บัญชี' },
    F0: { desc: 'ตรวจสอบค่าใช้จ่าย และแจ้งโอนคืนงบ', unit: 'บัญชี' },
    F1: { desc: 'โอนคืนงบประมาณเรียบร้อยแล้ว', unit: 'งบประมาณ' },
    F2: { desc: 'ปิดงานทางบัญชีระดับ WBS', unit: 'บัญชี' },
    F3: { desc: 'ปิดงานทางบัญชี-บางส่วน', unit: 'บัญชี' },
    E2: { desc: 'ยกเลิกหมายเลขงานระดับ WBS', unit: 'บัญชี/ก่อสร้าง' },
    F4: { desc: 'ขึ้นสินทรัพย์ถาวรแล้ว', unit: 'บัญชี' },
    Z0: { desc: 'ข้อมูล WBS ระดับ Node', unit: '' }
  };

  function getWbsSapStatusMeta(statusStr) {
    const code = (String(statusStr || '').toUpperCase().match(/\b([A-Z]\d)\b/) || [])[1] || '';
    if (code && WBS_SAP_USER_STATUS_META[code]) return WBS_SAP_USER_STATUS_META[code];
    return { desc: 'สถานะงานในระบบ SAP', unit: '' };
  }

  function renderWbsSapSummary(records, currentSap) {
    const container = document.getElementById('wbsSapSummarySection');
    if (!container) return;

    if (!records || !records.length) {
      container.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 0.75rem; font-size: 0.85rem;">
          ไม่พบข้อมูลสถานะ SAP ตามเงื่อนไขตัวกรองปัจจุบัน
        </div>
      `;
      return;
    }

    const totalJobs = records.length;
    let totalAuc = 0;
    let totalSelectedJobs = 0;
    let totalSelectedAuc = 0;
    const sapMap = {};

    records.forEach(item => {
      const sap = item.statusSap || formatSapStatusShort(item.status) || 'ไม่ระบุ';
      const auc = Number(item.cn41ActualCost) || 0;
      totalAuc += auc;

      if (!sapMap[sap]) {
        sapMap[sap] = {
          status: sap,
          count: 0,
          auc: 0,
          selectedCount: 0,
          selectedAuc: 0
        };
      }
      sapMap[sap].count++;
      sapMap[sap].auc += auc;

      // ตรวจสอบและนับรายการที่เลือก Checkbox
      if (wbsState.selectedWbs && wbsState.selectedWbs.has(item.wbs)) {
        totalSelectedJobs++;
        totalSelectedAuc += auc;
        sapMap[sap].selectedCount++;
        sapMap[sap].selectedAuc += auc;
      }
    });

    // เรียงลำดับ: CLSD -> TECO -> REL/อื่นๆ ท้ายสุด
    // ภายในกลุ่มเดียวกัน ดูรหัสท้ายสถานะ (ตัวอักษรอังกฤษ + ตัวเลข): ตัวอักษรมาก->น้อย (F ... B) และตัวเลขมาก->น้อย (F4 แรกสุด, B1 ท้ายสุด)
    const sapGroupRank = (status) => {
      const up = String(status || '').toUpperCase().trim();
      if (up.startsWith('CLSD')) return 0;
      if (up.startsWith('TECO')) return 1;
      if (up.startsWith('REL')) return 2;
      return 3;
    };
    const parseSapCode = (status) => {
      const m = String(status || '').toUpperCase().match(/\b([A-Z])\s*0*(\d+)\s*$/);
      if (!m) return null;
      return { letter: m[1], num: parseInt(m[2], 10) };
    };
    const sortedList = Object.values(sapMap).sort((a, b) => {
      const ra = sapGroupRank(a.status);
      const rb = sapGroupRank(b.status);
      if (ra !== rb) return ra - rb;

      const ca = parseSapCode(a.status);
      const cb = parseSapCode(b.status);
      if (ca && cb) {
        if (ca.letter !== cb.letter) return ca.letter < cb.letter ? 1 : -1; // Z -> A
        if (ca.num !== cb.num) return cb.num - ca.num;                      // สูง -> ต่ำ
        return 0;
      }
      if (ca && !cb) return -1; // ไม่มีรหัสไปท้ายกลุ่ม
      if (!ca && cb) return 1;
      return b.auc - a.auc;
    });

    // Build Header
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');

    const activeSapList = wbsState.selectedSapStatuses ? Array.from(wbsState.selectedSapStatuses) : [];
    const isFiltered = activeSapList.length > 0;
    const isAllSelected = sortedList.length > 0 && activeSapList.length >= sortedList.length;
    let filterLabel = '';
    if (isAllSelected) {
      filterLabel = `ทุกสถานะ (${activeSapList.length} สถานะ)`;
    } else if (activeSapList.length === 1) {
      filterLabel = activeSapList[0];
    } else {
      filterLabel = `${activeSapList.join(', ')} (${activeSapList.length} สถานะ)`;
    }

    let headerHtml = `
      <div class="wbs-sap-summary-header">
        <div class="wbs-sap-summary-title">
          <span>🏷️ สรุปสถานะ SAP</span>
          <span class="wbs-sap-summary-subtitle">(แยกทุกประเภทงาน &amp; มูลค่า AUC รวม ${sortedList.length} สถานะ)</span>
        </div>
        <div class="wbs-sap-summary-actions">
          <span style="font-size:0.75rem; color:var(--text-dim);">💡 คลิกที่การ์ดสถานะเพื่อกรองตารางด้านล่าง (สามารถเลือกหลายสถานะพร้อมกันได้)</span>
        </div>
      </div>
    `;

    // Build Cards Grid (รวมข้อมูลรายการที่เลือก Checkbox ไว้ในแต่ละการ์ด)
    let cardsHtml = `<div class="wbs-sap-summary-grid">`;

    // 1. ALL Card
    const isAllActive = activeSapList.length === 0;
    const hasFilterActive = activeSapList.length > 0;
    const allAucFmt = formatMoneyNoDecimals(totalAuc);
    const hasAllSelection = totalSelectedJobs > 0;
    const allSelectedJobsPct = totalJobs > 0 ? ((totalSelectedJobs / totalJobs) * 100).toFixed(1) : '0';
    const allSelectedAucFmt = formatMoneyNoDecimals(totalSelectedAuc);

    cardsHtml += `
      <div class="wbs-sap-card card-all ${isAllActive ? 'active' : ''} ${hasFilterActive ? 'is-dimmed' : ''}"
        style="border-color: rgba(56, 189, 248, 0.4); position: relative;"
        onclick="window.setWbsSapStatusFilter('ALL')"
        title="คลิกเพื่อแสดงสถานะ SAP ทั้งหมด (${totalJobs.toLocaleString('th-TH')} งาน | มูลค่า ${allAucFmt} บาท)">
        <div class="wbs-sap-card-accent" style="position:absolute; top:0; left:0; right:0; height:3px; background:#38BDF8; border-radius:8px 8px 0 0;"></div>
        
        <div class="wbs-sap-card-main-info">
          <div class="wbs-sap-card-top">
            <span class="wbs-sap-card-badge badge-all" style="background:rgba(56, 189, 248, 0.2); color:#38BDF8; border:1px solid rgba(56, 189, 248, 0.5); font-weight:700;">ทั้งหมด</span>
            <div class="wbs-sap-card-check-pill ${isAllActive ? 'is-active' : 'is-inactive'}"
              title="${isAllActive ? 'กำลังแสดงทุกสถานะ (เลือกอยู่)' : 'คลิกเพื่อเลือกแสดงทุกสถานะ'}">
              <span class="check-pill-icon">
                ${isAllActive ? `
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                ` : `
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                `}
              </span>
            </div>
          </div>
          <div class="wbs-sap-card-jobs">
            <span class="wbs-sap-jobs-val">${totalJobs.toLocaleString('th-TH')}</span>
            <span class="wbs-sap-jobs-unit">งาน</span>
          </div>
          <div class="wbs-sap-card-auc">
            <span class="wbs-sap-auc-label">มูลค่า AUC รวม</span>
            <span class="wbs-sap-auc-val">฿${allAucFmt}</span>
          </div>
          <div class="wbs-sap-card-desc" title="แสดงงานคงเหลือทุกสถานะ SAP">ทุกสถานะงานในระบบ SAP</div>
        </div>
      </div>
    `;

    // 2. Each Distinct SAP Status Card (ปรับสี สถานะกราฟในการ์ด ให้ตรงกับสีกราฟแท่ง, นำข้อมูล Checkbox มารวมไว้ด้านล่าง)
    sortedList.forEach(item => {
      const isActive = wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.has(item.status);
      const pctJobs = totalJobs > 0 ? ((item.count / totalJobs) * 100).toFixed(1) : '0';
      const pctAuc = totalAuc > 0 ? ((item.auc / totalAuc) * 100).toFixed(1) : '0';
      const aucFmt = formatMoneyNoDecimals(item.auc);
      const style = getSapSegmentStyle(item.status, currentCrit);

      let badgeStyleAttr = '';
      let cardStyleAttr = '';
      let topBarColor = style.bgTop || '#A855F7';
      let jobsColor = '#FFFFFF';

      if (style.hasPattern) {
        if (style.cat === 'CLSD') {
          // CLSD F4 / F2 with Mint Green diagonal stripes pattern matching the bar chart
          badgeStyleAttr = `background: repeating-linear-gradient(45deg, #48D0A2, #48D0A2 3px, #10B981 3px, #10B981 6px); color: #022C22; border: 1.5px solid #A1FCDB; font-weight: 800; text-shadow: 0 1px 0 rgba(255,255,255,0.4); box-shadow: 0 0 8px rgba(72, 208, 162, 0.35);`;
          cardStyleAttr = `border-color: rgba(72, 208, 162, 0.45);`;
          topBarColor = '#48D0A2';
          jobsColor = '#A1FCDB';
        } else if (style.cat === 'TECO') {
          // TECO D2 with Golden Amber diagonal stripes pattern matching the bar chart (สีคงเดิม)
          badgeStyleAttr = `background: repeating-linear-gradient(45deg, #FBBF24, #FBBF24 3px, #F59E0B 3px, #F59E0B 6px); color: #451A03; border: 1.5px solid #FDE047; font-weight: 800; text-shadow: 0 1px 0 rgba(255,255,255,0.35); box-shadow: 0 0 8px rgba(251, 191, 36, 0.35);`;
          cardStyleAttr = `border-color: rgba(245, 158, 11, 0.55);`;
          topBarColor = '#F59E0B';
          jobsColor = '#FDE047';
        } else {
          // REL C3 with Coral Red diagonal stripes pattern matching the bar chart (สีคงเดิม)
          badgeStyleAttr = `background: repeating-linear-gradient(45deg, #F87171, #F87171 3px, #EF4444 3px, #EF4444 6px); color: #FFFFFF; border: 1.5px solid #FCA5A5; font-weight: 800; text-shadow: 0 1px 1px rgba(0,0,0,0.5); box-shadow: 0 0 8px rgba(239, 68, 68, 0.35);`;
          cardStyleAttr = `border-color: rgba(239, 68, 68, 0.55);`;
          topBarColor = '#EF4444';
          jobsColor = '#FCA5A5';
        }
      } else {
        badgeStyleAttr = `background: linear-gradient(135deg, ${style.bgTop}, ${style.bgBottom}); color: ${style.textColor}; border: 1px solid ${style.stroke}; font-weight: 700;`;
        cardStyleAttr = `border-color: ${style.stroke};`;
        if (style.cat === 'TECO') {
          jobsColor = '#FDE047';
        } else if (style.cat === 'REL') {
          jobsColor = '#FCA5A5';
        }
      }

      let cardTypeCls = 'card-rel';
      let cbCatCls = 'cat-rel';
      if (style.cat === 'CLSD') {
        cardTypeCls = 'card-clsd';
        cbCatCls = 'cat-clsd';
      } else if (style.cat === 'TECO') {
        cardTypeCls = 'card-teco';
        cbCatCls = 'cat-teco';
      }

      const hasStatusSelection = item.selectedCount > 0;
      const statusSelectedJobsPct = item.count > 0 ? ((item.selectedCount / item.count) * 100).toFixed(0) : '0';
      const statusSelectedAucFmt = formatMoneyNoDecimals(item.selectedAuc);

      const isDimmed = hasFilterActive && !isActive;
      const sapMeta = getWbsSapStatusMeta(item.status);
      const sapDesc = sapMeta.desc || '';
      const sapDescTitle = sapMeta.unit ? `${sapDesc} (หน่วยงาน: ${sapMeta.unit})` : sapDesc;

      cardsHtml += `
        <div class="wbs-sap-card ${cardTypeCls} ${isActive ? 'active' : ''} ${isDimmed ? 'is-dimmed' : ''}"
          style="${cardStyleAttr} position: relative;"
          onclick="window.setWbsSapStatusFilter('${escapeHtml(item.status)}')"
          title="สถานะ SAP: ${escapeHtml(item.status)} — ${escapeHtml(sapDescTitle)} | ${item.count} งาน (${pctJobs}%) | มูลค่า ${aucFmt} บาท (${pctAuc}% ของ AUC รวม) | คลิกเพื่อเลือก/ปลดเลือกตัวกรองนี้">
          <div class="wbs-sap-card-accent" style="position:absolute; top:0; left:0; right:0; height:3px; background:${topBarColor}; border-radius:8px 8px 0 0;"></div>
          
          <div class="wbs-sap-card-main-info">
            <div class="wbs-sap-card-top">
              <span class="badge-sap-short" style="border-radius:4px; ${badgeStyleAttr}">
                ${escapeHtml(item.status)}
              </span>
              <div class="wbs-sap-card-check-pill ${isActive ? 'is-active' : 'is-inactive'}"
                title="${isActive ? 'สถานะ ' + escapeHtml(item.status) + ' ถูกเลือกอยู่ (คลิกเพื่อยกเลิก)' : 'คลิกเพื่อเลือกสถานะ ' + escapeHtml(item.status)}">
                <span class="check-pill-icon">
                  ${isActive ? `
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  ` : `
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  `}
                </span>
              </div>
            </div>
            <div class="wbs-sap-card-jobs">
              <span class="wbs-sap-jobs-val" style="color:${jobsColor};">${item.count.toLocaleString('th-TH')}</span>
              <span class="wbs-sap-jobs-unit">งาน (${pctJobs}%)</span>
            </div>
            <div class="wbs-sap-card-auc">
              <span class="wbs-sap-auc-label">มูลค่า AUC</span>
              <span class="wbs-sap-auc-val">฿${aucFmt}</span>
            </div>
            <div class="wbs-sap-card-desc" title="${escapeHtml(sapDescTitle)}">${escapeHtml(sapDesc)}</div>
          </div>
        </div>
      `;
    });

    cardsHtml += `</div>`;

    // ประกอบโครงสร้าง: หัวข้อสรุป + การ์ดสถานะ (นำปุ่มล้างข้อมูลที่เลือกจาก Check Box ออกตามคำสั่งผู้ใช้งาน)
    container.innerHTML = headerHtml + cardsHtml;

    // Update select all button active state on top header
    const selectAllBtn = document.getElementById('wbsOfficeChartSelectAllBtn');
    if (selectAllBtn) {
      if (isAllSelected) {
        selectAllBtn.classList.add('active');
        selectAllBtn.title = 'กำลังเลือกการ์ดทุกสถานะ (คลิกเพื่อยกเลิกการเลือก)';
      } else {
        selectAllBtn.classList.remove('active');
        selectAllBtn.title = 'เลือกการ์ดสถานะ SAP ทั้งหมด (แสดงข้อมูลทุกสถานะ)';
      }
    }

    // Update clear button in WBS chart header (ล้างข้อมูลทุกสถานะ: ทั้ง Checkbox, สถานะการ์ด และ กราฟ - ไม่แสดงตัวเลข)
    const clearBtn = document.getElementById('wbsOfficeChartClearBtn');
    const clearBtnLabel = document.getElementById('wbsOfficeChartClearLabel');
    if (clearBtnLabel) {
      clearBtnLabel.textContent = 'ล้างข้อมูลทุกสถานะ';
    }
    const clearBtnCount = document.getElementById('wbsOfficeChartClearCount');
    if (clearBtnCount) {
      clearBtnCount.style.display = 'none'; // คำสั่งผู้ใช้งาน: ไม่ต้องมีตัวเลข
    }

    if (clearBtn) {
      const selWbsCount = wbsState.selectedWbs ? wbsState.selectedWbs.size : 0;
      const selSapCount = activeSapList.length;
      const isOfficeFiltered = (wbsState.office && wbsState.office !== 'ALL');
      if (selWbsCount > 0 || selSapCount > 0 || isOfficeFiltered) {
        clearBtn.removeAttribute('disabled');
        clearBtn.style.opacity = '1';
        clearBtn.style.pointerEvents = 'auto';
        clearBtn.title = 'ล้างข้อมูลทุกสถานะ (ทั้งสถานะการ์ด กราฟ และรายการที่เลือก)';
      } else {
        clearBtn.setAttribute('disabled', 'true');
        clearBtn.style.opacity = '0.45';
        clearBtn.style.pointerEvents = 'none';
        clearBtn.title = 'ล้างข้อมูลทุกสถานะ (ทั้งสถานะการ์ด กราฟ และรายการที่เลือก)';
      }
    }
  }

  /**
   * Helper: Determine excluded closed SAP status by Criteria
   * ข้อ 1, 2, 3, 5: ยกเว้น CLSD F4
   * ข้อ 4: ยกเว้น CLSD F2
   */
  function getExcludedSapForCriteria(crit) {
    if (!crit || crit === 'ALL') return 'CLSD F4';
    const c = String(crit).trim();
    if (c.includes('ข้อ 4') || c.includes('ข้อ4') || c.includes('C02.2')) {
      return 'CLSD F2';
    }
    return 'CLSD F4';
  }

  /**
   * Helper: Check if a WBS item should be excluded from having a checkbox
   * กฎเกณฑ์วัด:
   * 1. หากเป็น CLSD E2 ให้เอา Checkbox ออกทั้งหมด (ไม่มี Checkbox ในทุกเกณฑ์วัด)
   * 2. ข้อ 4 (งบ C02.2): ปิดงาน SAP คือ CLSD F2 -> ยกเว้นเฉพาะ CLSD F2 (ไม่มี Checkbox)
   * 3. ข้อ 1, 2, 3, 5: ปิดงาน SAP คือ CLSD F4 -> ยกเว้นเฉพาะ CLSD F4 (ไม่มี Checkbox)
   *    ส่วน CLSD F2 ในข้อ 1, 2, 3, 5 จะต้องมี Checkbox ให้เลือกได้ตามคำสั่งผู้ใช้งาน!
   */
  function isWbsItemExcludedFromCheckbox(sapVal, currentCrit) {
    if (!sapVal) return false;
    const sap = String(sapVal).toUpperCase().trim();

    // หากเป็น CLSD E2 ให้เอา Checkbox ออกทั้งหมดทุกเกณฑ์วัด
    if (sap === 'CLSD E2' || sap.includes('E2') || sap.includes('CLSD 2.0') || sap.includes('E 2')) {
      return true;
    }

    const cStr = String(currentCrit || '').trim();
    const isCrit4 = (cStr.includes('ข้อ 4') || cStr.includes('ข้อ4') || cStr.includes('C02.2'));

    if (isCrit4) {
      // ข้อ 4: ยกเว้นเฉพาะ CLSD F2 (และ CLSD E2 ที่เช็คไปแล้วข้างต้น)
      return (sap === 'CLSD F2' || sap.includes('F2') || sap.includes('CLSD 2'));
    } else {
      // ข้อ 1, 2, 3, 5 (และเกณฑ์วัดอื่นๆ): ยกเว้นเฉพาะ CLSD F4 เท่านั้น!
      // ถ้าเป็น CLSD F2 จะต้องมี Checkbox ให้เลือกได้ตามคำสั่งผู้ใช้งาน
      return (sap === 'CLSD F4' || sap.includes('F4') || sap.includes('CLSD 4'));
    }
  }

  /**
   * Toggle Individual WBS Row Checkbox
   */
  window.toggleWbsRowCheckbox = function (wbs, isChecked) {
    if (wbsState.exemptWbs && wbsState.exemptWbs.has(wbs)) {
      wbsState.selectedWbs.delete(wbs);
      return;
    }
    if (isChecked) {
      wbsState.selectedWbs.add(wbs);
    } else {
      wbsState.selectedWbs.delete(wbs);
    }

    // Real-time update row background class
    const cb = document.querySelector(`.wbs-sap-row-cb[data-wbs="${CSS.escape(wbs)}"]`);
    if (cb) {
      const tr = cb.closest('tr');
      if (tr) {
        if (isChecked) tr.classList.add('wbs-row-checked');
        else tr.classList.remove('wbs-row-checked');
      }
    }

    const filtered = getFilteredWbsData(false, false);
    const sapFiltered = getFilteredWbsData(false, true, true, true);
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    renderWbsSelectedSummaryCard(sapFiltered, currentCrit, excludedSap);
    renderWbsTargetComparisonSection(sapFiltered, currentCrit, excludedSap);
    renderWbsSapSummary(sapFiltered, wbsState.sapStatus);
    updateWbsFloatingSelection();

    // Update master header checkbox state if present (zero temporary array allocation)
    const masterCb = document.getElementById('wbsMasterHeaderCb');
    if (masterCb && filtered.length > 0) {
      let hasCheckable = false;
      let allChecked = true;
      for (let i = 0; i < filtered.length; i++) {
        const item = filtered[i];
        const sap = item.statusSap || formatSapStatusShort(item.status);
        if (!isWbsItemExcludedFromCheckbox(sap, currentCrit) && !(wbsState.exemptWbs && wbsState.exemptWbs.has(item.wbs))) {
          hasCheckable = true;
          if (!wbsState.selectedWbs.has(item.wbs)) {
            allChecked = false;
            break;
          }
        }
      }
      masterCb.checked = hasCheckable && allChecked;
    }
  };

  /**
   * Build inner HTML for a WBS row checkbox slot (Normal Checkbox OR Red X "ยกเว้นเกณฑ์")
   */
  function buildWbsCbSlotInnerHtml(wbsCodeRaw, isExempt, isChecked) {
    const wbsAttr = escapeHtml(wbsCodeRaw);
    const safeJsArg = escapeHtml(wbsCodeRaw).replace(/'/g, "\\'");
    if (isExempt) {
      return `<span class="wbs-cb-exempt-box" role="button" tabindex="0" title="ตั้งค่า 'ยกเว้นเกณฑ์' ชั่วคราว (ดับเบิลคลิกเพื่อยกเลิก กลับเป็นช่อง Checkbox ปกติ)">✕</span><span class="wbs-cb-exempt-tag">ยกเว้นเกณฑ์</span>`;
    }
    return `<input type="checkbox" class="wbs-sap-row-cb" style="accent-color: #0284C7 !important;" data-wbs="${wbsAttr}" ${isChecked ? 'checked' : ''} onchange="window.toggleWbsRowCheckbox('${safeJsArg}', this.checked)" title="${isChecked ? 'คลิกเพื่อยกเลิกการเลือกงานนี้ | ดับเบิลคลิกเพื่อตั้งเป็น ❌ ยกเว้นเกณฑ์' : 'คลิกเพื่อเลือกงานนี้ | ดับเบิลคลิกเพื่อตั้งเป็น ❌ ยกเว้นเกณฑ์'}">`;
  }

  /**
   * Toggle "ยกเว้นเกณฑ์" Visual Marker on Double-Click (Temporary in-memory; resets on F5 refresh)
   * แสดงสัญลักษณ์กากบาทสีแดง (✕) และป้าย "ยกเว้นเกณฑ์" บนขวาช่อง Checkbox (ยังไม่เปลี่ยนสูตรคำนวณ %)
   */
  window.toggleWbsRowExempt = function (wbs) {
    if (!wbs) return;
    if (!wbsState.exemptWbs) wbsState.exemptWbs = new Set();

    const willExempt = !wbsState.exemptWbs.has(wbs);
    let selectionChanged = false;
    if (willExempt) {
      wbsState.exemptWbs.add(wbs);
      if (wbsState.selectedWbs && wbsState.selectedWbs.has(wbs)) {
        wbsState.selectedWbs.delete(wbs);
        selectionChanged = true;
      }
    } else {
      wbsState.exemptWbs.delete(wbs);
      if (wbsState.selectedWbs && wbsState.selectedWbs.has(wbs)) {
        wbsState.selectedWbs.delete(wbs);
        selectionChanged = true;
      }
    }

    document.querySelectorAll(`.wbs-cb-slot[data-wbs="${CSS.escape(wbs)}"]`).forEach(slot => {
      const tr = slot.closest('tr');
      if (tr) {
        tr.classList.toggle('wbs-row-exempt', willExempt);
        if (willExempt) tr.classList.remove('wbs-row-checked');
      }
      slot.classList.toggle('is-exempt', willExempt);
      slot.innerHTML = buildWbsCbSlotInnerHtml(wbs, willExempt, false);
    });

    const filtered = getFilteredWbsData(false, false);
    const sapFiltered = getFilteredWbsData(false, true, true, true);
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    if (selectionChanged) {
      renderWbsSelectedSummaryCard(sapFiltered, currentCrit, excludedSap);
      renderWbsTargetComparisonSection(sapFiltered, currentCrit, excludedSap);
      renderWbsSapSummary(sapFiltered, wbsState.sapStatus);
    } else if (typeof window.syncWbsSideKpiCard === 'function') {
      window.syncWbsSideKpiCard();
    }
    updateWbsFloatingSelection();

    const masterCb = document.getElementById('wbsMasterHeaderCb');
    if (masterCb && filtered.length > 0) {
      let hasCheckable = false;
      let allChecked = true;
      for (let i = 0; i < filtered.length; i++) {
        const item = filtered[i];
        const sap = item.statusSap || formatSapStatusShort(item.status);
        if (!isWbsItemExcludedFromCheckbox(sap, currentCrit) && !(wbsState.exemptWbs && wbsState.exemptWbs.has(item.wbs))) {
          hasCheckable = true;
          if (!wbsState.selectedWbs.has(item.wbs)) {
            allChecked = false;
            break;
          }
        }
      }
      masterCb.checked = hasCheckable && allChecked;
    }

    if (window.showToast) {
      window.showToast(
        willExempt
          ? `ตั้งค่า ❌ ยกเว้นเกณฑ์ (${wbs}) แล้ว — ดับเบิลคลิกซ้ำเพื่อยกเลิก`
          : `ยกเลิก ❌ ยกเว้นเกณฑ์ (${wbs}) กลับเป็นช่อง Checkbox ปกติแล้ว`,
        'info'
      );
    }
  };

  /**
   * Toggle Master Header Checkbox
   */
  window.toggleMasterHeaderCheckbox = function (isChecked) {
    const filtered = getFilteredWbsData(false, false);
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    if (isChecked) {
      filtered.forEach(i => {
        const sap = i.statusSap || formatSapStatusShort(i.status);
        if (!isWbsItemExcludedFromCheckbox(sap, currentCrit) && !(wbsState.exemptWbs && wbsState.exemptWbs.has(i.wbs))) {
          wbsState.selectedWbs.add(i.wbs);
        }
      });
    } else {
      filtered.forEach(i => {
        wbsState.selectedWbs.delete(i.wbs);
      });
    }
    renderWbsTab();
  };

  /**
   * Select according to criteria exception preset
   * ข้อ 1, 2, 3, 5: ยกเว้น CLSD F4 (ไม่มี Checkbox)
   * ข้อ 4: ยกเว้น CLSD F2 (ไม่มี Checkbox)
   */
  window.selectWbsPresetCriteria = function () {
    const filtered = getFilteredWbsData(false, false);
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    wbsState.selectedWbs.clear();
    let count = 0;
    filtered.forEach(item => {
      const sap = item.statusSap || formatSapStatusShort(item.status);
      if (!isWbsItemExcludedFromCheckbox(sap, currentCrit) && !(wbsState.exemptWbs && wbsState.exemptWbs.has(item.wbs))) {
        wbsState.selectedWbs.add(item.wbs);
        count++;
      }
    });

    renderWbsTab();
    if (window.showToast) window.showToast(`เลือกงานที่มี Checkbox ทั้งหมด ${count.toLocaleString('th-TH')} รายการ`, 'success');
  };

  /**
   * Select All WBS (Only items with checkboxes)
   */
  window.selectAllWbs = function () {
    window.selectWbsPresetCriteria();
  };

  /**
   * Select All SAP Status Cards (ปุ่มเลือกการ์ด ทุกสถานะทั้งหมด ไว้ด้านบน)
   * เมื่อคลิกจะเลือกการ์ดสถานะ SAP ทุกใบให้ Active พร้อมอัปเดตกราฟและตาราง
   * หากเลือกครบทุกสถานะอยู่แล้ว การคลิกอีกครั้งจะเป็นการสลับ (Toggle) ยกเลิกการเลือกกลับสู่การแสดงผลทั้งหมดแบบปกติ
   */
  window.selectAllWbsSapStatuses = function () {
    if (!wbsState.selectedSapStatuses) {
      wbsState.selectedSapStatuses = new Set();
    }

    // ดึงข้อมูลก่อนการกรองสถานะ SAP เพื่อให้ได้ทุกสถานะที่มีในตัวกรองหลักปัจจุบัน
    const sapFiltered = getFilteredWbsData(false, true);
    if (!sapFiltered || !sapFiltered.length) return;

    // รวบรวมสถานะ SAP ทั้งหมดที่มีอยู่จริง
    const distinctStatuses = new Set();
    sapFiltered.forEach(item => {
      const sap = item.statusSap || formatSapStatusShort(item.status) || 'ไม่ระบุ';
      if (sap) distinctStatuses.add(sap);
    });

    const totalDistinct = distinctStatuses.size;
    if (totalDistinct === 0) return;

    // ตรวจสอบว่าเลือกครบทุกสถานะอยู่แล้วหรือไม่
    const allAlreadySelected = totalDistinct === wbsState.selectedSapStatuses.size &&
      Array.from(distinctStatuses).every(s => wbsState.selectedSapStatuses.has(s));

    if (allAlreadySelected) {
      // หากเลือกครบอยู่แล้ว คลิกอีกครั้งจะเป็นการยกเลิกการเลือกสถานะการ์ด (กลับสู่โหมดเริ่มต้น)
      wbsState.selectedSapStatuses.clear();
      wbsState.sapStatus = 'ALL';
      if (window.showToast) window.showToast('ยกเลิกการเลือกสถานะการ์ด แสดงทุกสถานะตามปกติ', 'info');
    } else {
      // เลือกการ์ดทุกสถานะลงใน selectedSapStatuses
      wbsState.selectedSapStatuses.clear();
      distinctStatuses.forEach(s => wbsState.selectedSapStatuses.add(s));
      wbsState.sapStatus = Array.from(wbsState.selectedSapStatuses).join(', ');
      if (window.showToast) window.showToast(`เลือกการ์ดทุกสถานะแล้ว (${totalDistinct} สถานะ)`, 'success');
    }

    wbsState.page = 1;
    renderWbsTab();
  };

  /* ==========================================================================
   * WBS Table Header: Multi-select SAP Status Dropdown Filter Functions
   * ========================================================================== */

  /**
   * Render SAP Status Multi-select Dropdown List Items inside #wbsSapThDropdownList
   */
  function renderWbsSapThDropdownList() {
    const listContainer = document.getElementById('wbsSapThDropdownList');
    if (!listContainer) return;

    // ดึงข้อมูลก่อนกรองสถานะ SAP เพื่อให้ได้ทุกสถานะที่มีในตัวกรองหลักปัจจุบัน (ข้ามทั้ง localSap และ tableSap)
    const sapFiltered = getFilteredWbsData(false, true, true);
    if (!sapFiltered || !sapFiltered.length) {
      listContainer.innerHTML = '<div style="padding:0.75rem; text-align:center; color:var(--text-muted); font-size:0.8rem;">ไม่พบข้อมูลสถานะ SAP</div>';
      return;
    }

    const sapMap = {};
    sapFiltered.forEach(item => {
      const sap = item.statusSap || formatSapStatusShort(item.status) || 'ไม่ระบุ';
      if (!sapMap[sap]) {
        sapMap[sap] = { status: sap, count: 0 };
      }
      sapMap[sap].count++;
    });

    const sapGroupRank = (status) => {
      const up = String(status || '').toUpperCase().trim();
      if (up.startsWith('CLSD')) return 0;
      if (up.startsWith('TECO')) return 1;
      if (up.startsWith('REL')) return 2;
      return 3;
    };

    const sortedStatuses = Object.keys(sapMap).sort((a, b) => {
      const rankA = sapGroupRank(a);
      const rankB = sapGroupRank(b);
      if (rankA !== rankB) return rankA - rankB;
      // ภายในกลุ่มเดียวกัน: อักษรอังกฤษมากสุดก่อน แล้วตามด้วยเลขมากสุดก่อน (เช่น REL D1, C3, C2, C1)
      const parseSub = (s) => {
        const m = String(s || '').toUpperCase().match(/([A-Z])\s*(\d+)\s*$/);
        return m ? { l: m[1], n: parseInt(m[2], 10) } : { l: '', n: -1 };
      };
      const pa = parseSub(a), pb = parseSub(b);
      if (pa.l !== pb.l) return pa.l < pb.l ? 1 : -1;
      if (pa.n !== pb.n) return pb.n - pa.n;
      return b.localeCompare(a, 'th');
    });

    const activeSet = wbsState.tableSapStatuses || new Set();
    const hasFilter = activeSet.size > 0;

    let itemsHtml = '';
    sortedStatuses.forEach(status => {
      const statInfo = sapMap[status] || { count: 0 };
      const isChecked = activeSet.has(status);
      const badgeClass = getSapBadgeClass(status);

      itemsHtml += `
        <div class="sap-dropdown-item ${isChecked ? 'is-selected' : ''}" 
             onclick="window.toggleWbsSapDropdownStatus('${escapeHtml(status)}', event)"
             title="คลิกเพื่อเลือก / ปลดสถานะ ${escapeHtml(status)} (${statInfo.count.toLocaleString('th-TH')} งาน)">
          <span class="badge-sap-short ${badgeClass}">${escapeHtml(status)}</span>
          <span class="sap-dropdown-item-count">${statInfo.count.toLocaleString('th-TH')} งาน</span>
        </div>
      `;
    });

    listContainer.innerHTML = itemsHtml;

    // Update count badge in header
    const badgeEl = document.getElementById('wbsSapDropdownCountBadge');
    if (badgeEl) {
      if (hasFilter) {
        badgeEl.textContent = `(เลือก ${activeSet.size}/${sortedStatuses.length})`;
        badgeEl.style.color = '#38BDF8';
      } else {
        badgeEl.textContent = `(ทุกสถานะ ${sortedStatuses.length})`;
        badgeEl.style.color = 'var(--pea-gold-400)';
      }
    }

    // Update summary text in footer
    const summaryEl = document.getElementById('wbsSapDropdownSummaryText');
    if (summaryEl) {
      if (!hasFilter) {
        const totalAll = Object.values(sapMap).reduce((sum, s) => sum + s.count, 0);
        summaryEl.textContent = `แสดงทุกสถานะ (${sortedStatuses.length} สถานะ: ${totalAll.toLocaleString('th-TH')} งาน)`;
      } else {
        const totalJobs = Array.from(activeSet).reduce((sum, s) => sum + (sapMap[s] ? sapMap[s].count : 0), 0);
        summaryEl.textContent = `กรอง ${activeSet.size} สถานะ (${totalJobs.toLocaleString('th-TH')} งาน)`;
      }
    }
  }

  /**
   * Reposition Multi-select SAP Status Dropdown directly under button (อยู่ด้านล่างอย่างเดียว ไม่ขึ้นข้างบน)
   */
  function repositionWbsSapDropdown() {
    const panel = document.getElementById('wbsSapThDropdownPanel');
    const btn = document.getElementById('btnWbsSapThDropdown');
    if (!panel || panel.style.display === 'none' || !btn) return;

    if (panel.parentNode !== document.body) {
      document.body.appendChild(panel);
    }

    const rect = btn.getBoundingClientRect();
    const panelWidth = 200;
    let left = rect.left + (rect.width / 2) - (panelWidth / 2);
    if (left + panelWidth > window.innerWidth - 12) {
      left = window.innerWidth - panelWidth - 12;
    }
    if (left < 12) left = 12;

    // ตำแหน่งแนวตั้ง: อยู่ด้านล่างปุ่มเสมอ (ไม่ให้พลิกกลับไปด้านบน)
    const top = rect.bottom + 4;

    // ปรับ max-height ของรายการให้พอดีกับพื้นที่ด้านล่างหน้าจอ ไม่ให้ล้นจอ
    const listEl = document.getElementById('wbsSapThDropdownList');
    if (listEl) {
      const availableHeight = Math.max(120, window.innerHeight - top - 75);
      listEl.style.maxHeight = `${Math.min(240, availableHeight)}px`;
    }

    panel.style.position = 'fixed';
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    panel.style.zIndex = '999999';
  }

  /**
   * Toggle Multi-select SAP Status Dropdown Popover
   */
  window.toggleWbsSapThDropdown = function (evt) {
    if (evt) evt.stopPropagation();
    const panel = document.getElementById('wbsSapThDropdownPanel');
    if (!panel) return;

    const isVisible = panel.style.display !== 'none';
    if (isVisible) {
      window.closeWbsSapThDropdown();
      return;
    }

    renderWbsSapThDropdownList();

    const btn = document.getElementById('btnWbsSapThDropdown') || (evt && evt.currentTarget);
    if (btn) btn.classList.add('is-open');

    panel.style.display = 'flex';
    repositionWbsSapDropdown();

    window.removeEventListener('scroll', repositionWbsSapDropdown, true);
    window.addEventListener('scroll', repositionWbsSapDropdown, true);
    window.removeEventListener('resize', repositionWbsSapDropdown);
    window.addEventListener('resize', repositionWbsSapDropdown);
  };

  /**
   * Close Multi-select SAP Status Dropdown Popover
   */
  window.closeWbsSapThDropdown = function () {
    const panel = document.getElementById('wbsSapThDropdownPanel');
    if (panel) panel.style.display = 'none';
    const btn = document.getElementById('btnWbsSapThDropdown');
    if (btn) btn.classList.remove('is-open');

    window.removeEventListener('scroll', repositionWbsSapDropdown, true);
    window.removeEventListener('resize', repositionWbsSapDropdown);
  };

  /**
   * Toggle Single SAP Status Selection inside Dropdown (กรองเฉพาะในตาราง WBS เท่านั้น)
   */
  window.toggleWbsSapDropdownStatus = function (status, evt) {
    if (evt) evt.stopPropagation();
    if (!wbsState.tableSapStatuses) {
      wbsState.tableSapStatuses = new Set();
    }

    if (wbsState.tableSapStatuses.has(status)) {
      wbsState.tableSapStatuses.delete(status);
    } else {
      wbsState.tableSapStatuses.add(status);
    }

    wbsState.page = 1;
    renderWbsTab();

    // Re-render dropdown list if panel is open and keep it anchored right under the button
    const panel = document.getElementById('wbsSapThDropdownPanel');
    if (panel && panel.style.display !== 'none') {
      renderWbsSapThDropdownList();
      repositionWbsSapDropdown();
      const btn = document.getElementById('btnWbsSapThDropdown');
      if (btn) btn.classList.add('is-open');
    }
  };

  /**
   * Clear WBS Table SAP Status Filter via Header Eraser Button (ยางลบ ล้างตัวกรองสถานะ SAP ในตาราง)
   */
  window.clearWbsTableSapFilter = function (evt) {
    if (evt) evt.stopPropagation();
    if (wbsState.tableSapStatuses) {
      wbsState.tableSapStatuses.clear();
    }
    wbsState.page = 1;
    renderWbsTab();

    // ปิดหน้าต่างตัวกรองหากเปิดอยู่
    window.closeWbsSapThDropdown();

    if (window.showToast) {
      window.showToast('ล้างตัวกรองสถานะ SAP ในตารางเรียบร้อยแล้ว (แสดงทุกสถานะ)', 'info');
    }
  };

  /**
   * Select All or Clear All SAP Statuses from Dropdown Actions (กรองเฉพาะในตาราง WBS เท่านั้น)
   */
  window.selectAllWbsSapDropdownStatuses = function (selectAll) {
    if (!wbsState.tableSapStatuses) {
      wbsState.tableSapStatuses = new Set();
    }

    if (selectAll) {
      const sapFiltered = getFilteredWbsData(false, true, true);
      const distinct = new Set();
      (sapFiltered || []).forEach(item => {
        const sap = item.statusSap || formatSapStatusShort(item.status) || 'ไม่ระบุ';
        if (sap) distinct.add(sap);
      });
      wbsState.tableSapStatuses.clear();
      distinct.forEach(s => wbsState.tableSapStatuses.add(s));
      if (window.showToast) window.showToast(`เลือกทุกสถานะ SAP ในตาราง (${distinct.size} สถานะ)`, 'success');
    } else {
      wbsState.tableSapStatuses.clear();
      if (window.showToast) window.showToast('ล้างการเลือกสถานะ (แสดงทุกสถานะ SAP ในตาราง)', 'info');
    }

    wbsState.page = 1;
    renderWbsTab();

    const panel = document.getElementById('wbsSapThDropdownPanel');
    if (panel && panel.style.display !== 'none') {
      renderWbsSapThDropdownList();
    }
  };

  /* ==========================================================================
   * WBS Table Header: Multi-select Plan Close (งวดบัญชี) Dropdown Filter Functions
   * ========================================================================== */

  /**
   * Render Plan Close (งวดบัญชี) Multi-select Dropdown List Items inside #wbsPlanCloseThDropdownList
   */
  function renderWbsPlanCloseThDropdownList() {
    const listContainer = document.getElementById('wbsPlanCloseThDropdownList');
    if (!listContainer) return;

    // ดึงข้อมูลก่อนกรองงวดบัญชีในตาราง เพื่อให้ได้ทุกงวดบัญชีที่มีในชุดข้อมูลปัจจุบัน
    const planFiltered = getFilteredWbsData(false, false, false, true);
    if (!planFiltered || !planFiltered.length) {
      listContainer.innerHTML = '<div style="padding:0.75rem; text-align:center; color:var(--text-muted); font-size:0.8rem;">ไม่พบข้อมูลงวดบัญชี</div>';
      return;
    }

    const planMap = {};
    planFiltered.forEach(item => {
      const p = (item.planClose && item.planClose.trim()) ? item.planClose.trim() : 'EMPTY';
      if (!planMap[p]) {
        planMap[p] = { plan: p, count: 0 };
      }
      planMap[p].count++;
    });

    const planMonthRank = (plan) => {
      if (!plan || plan === 'EMPTY') return 999;
      if (plan.includes('ต.ค.')) return 10;
      if (plan.includes('พ.ย.')) return 11;
      if (plan.includes('ธ.ค.')) return 12;
      if (plan.includes('ม.ค.')) return 1;
      if (plan.includes('ก.พ.')) return 2;
      if (plan.includes('มี.ค.')) return 3;
      if (plan.includes('เม.ย.')) return 4;
      if (plan.includes('พ.ค.')) return 5;
      if (plan.includes('มิ.ย.')) return 6;
      if (plan.includes('ก.ค.')) return 7;
      if (plan.includes('ส.ค.')) return 8;
      if (plan.includes('ก.ย.')) return 9;
      return 100;
    };

    const sortedPlans = Object.keys(planMap).sort((a, b) => {
      const rankA = planMonthRank(a);
      const rankB = planMonthRank(b);
      if (rankA !== rankB) return rankA - rankB;
      return a.localeCompare(b, 'th');
    });

    const activeSet = wbsState.tablePlanCloseStatuses || new Set();
    const hasFilter = activeSet.size > 0;

    let itemsHtml = '';
    sortedPlans.forEach(plan => {
      const statInfo = planMap[plan] || { count: 0 };
      const isChecked = activeSet.has(plan);
      const isNullPlan = (plan === 'EMPTY');
      const displayLabel = isNullPlan ? 'ยังไม่มีแผน' : plan;
      const badgeStyle = isNullPlan
        ? 'background: rgba(100, 116, 139, 0.16); color: #94A3B8; border-color: rgba(100, 116, 139, 0.35);'
        : '';
      const badgeIcon = isNullPlan ? '⚪' : '📅';

      itemsHtml += `
        <div class="sap-dropdown-item ${isChecked ? 'is-selected' : ''}" 
             onclick="window.toggleWbsPlanCloseDropdownStatus('${escapeHtml(plan)}', event)"
             title="คลิกเพื่อเลือก / ปลดงวดบัญชี ${escapeHtml(displayLabel)} (${statInfo.count.toLocaleString('th-TH')} งาน)">
          <span class="badge-plan-close" style="${badgeStyle}">${badgeIcon} ${escapeHtml(displayLabel)}</span>
          <span class="sap-dropdown-item-count">${statInfo.count.toLocaleString('th-TH')} งาน</span>
        </div>
      `;
    });

    listContainer.innerHTML = itemsHtml;

    // Update count badge in header if exists
    const badgeEl = document.getElementById('wbsPlanCloseDropdownCountBadge');
    if (badgeEl) {
      if (hasFilter) {
        badgeEl.textContent = `(เลือก ${activeSet.size}/${sortedPlans.length})`;
        badgeEl.style.color = '#38BDF8';
      } else {
        badgeEl.textContent = `(ทุกงวด ${sortedPlans.length})`;
        badgeEl.style.color = 'var(--pea-gold-400)';
      }
    }

    // Update summary text in footer
    const summaryEl = document.getElementById('wbsPlanCloseDropdownSummaryText');
    if (summaryEl) {
      if (!hasFilter) {
        const totalAll = Object.values(planMap).reduce((sum, s) => sum + s.count, 0);
        summaryEl.textContent = `แสดงทุกงวดบัญชี (${sortedPlans.length} รายการ: ${totalAll.toLocaleString('th-TH')} งาน)`;
      } else {
        const totalJobs = Array.from(activeSet).reduce((sum, s) => sum + (planMap[s] ? planMap[s].count : 0), 0);
        summaryEl.textContent = `กรอง ${activeSet.size} งวดบัญชี (${totalJobs.toLocaleString('th-TH')} งาน)`;
      }
    }
  }

  /**
   * Reposition Multi-select Plan Close Dropdown directly under button
   */
  function repositionWbsPlanCloseDropdown() {
    const panel = document.getElementById('wbsPlanCloseThDropdownPanel');
    const btn = document.getElementById('btnWbsPlanCloseThDropdown');
    if (!panel || panel.style.display === 'none' || !btn) return;

    if (panel.parentNode !== document.body) {
      document.body.appendChild(panel);
    }

    const rect = btn.getBoundingClientRect();
    const panelWidth = 235;
    let left = rect.left + (rect.width / 2) - (panelWidth / 2);
    if (left + panelWidth > window.innerWidth - 12) {
      left = window.innerWidth - panelWidth - 12;
    }
    if (left < 12) left = 12;

    const top = rect.bottom + 4;

    const listEl = document.getElementById('wbsPlanCloseThDropdownList');
    if (listEl) {
      const availableHeight = Math.max(120, window.innerHeight - top - 75);
      listEl.style.maxHeight = `${Math.min(260, availableHeight)}px`;
    }

    panel.style.position = 'fixed';
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    panel.style.zIndex = '999999';
  }

  /**
   * Toggle Multi-select Plan Close Dropdown Popover
   */
  window.toggleWbsPlanCloseThDropdown = function (evt) {
    if (evt) evt.stopPropagation();
    const panel = document.getElementById('wbsPlanCloseThDropdownPanel');
    if (!panel) return;

    const isVisible = panel.style.display !== 'none';
    if (isVisible) {
      window.closeWbsPlanCloseThDropdown();
      return;
    }

    // Close SAP dropdown if open
    window.closeWbsSapThDropdown();

    renderWbsPlanCloseThDropdownList();

    const btn = document.getElementById('btnWbsPlanCloseThDropdown') || (evt && evt.currentTarget);
    if (btn) btn.classList.add('is-open');

    panel.style.display = 'flex';
    repositionWbsPlanCloseDropdown();

    window.removeEventListener('scroll', repositionWbsPlanCloseDropdown, true);
    window.addEventListener('scroll', repositionWbsPlanCloseDropdown, true);
    window.removeEventListener('resize', repositionWbsPlanCloseDropdown);
    window.addEventListener('resize', repositionWbsPlanCloseDropdown);
  };

  /**
   * Close Multi-select Plan Close Dropdown Popover
   */
  window.closeWbsPlanCloseThDropdown = function () {
    const panel = document.getElementById('wbsPlanCloseThDropdownPanel');
    if (panel) panel.style.display = 'none';
    const btn = document.getElementById('btnWbsPlanCloseThDropdown');
    if (btn) btn.classList.remove('is-open');

    window.removeEventListener('scroll', repositionWbsPlanCloseDropdown, true);
    window.removeEventListener('resize', repositionWbsPlanCloseDropdown);
  };

  /**
   * Toggle Single Plan Close Selection inside Dropdown (กรองเฉพาะในตาราง WBS เท่านั้น)
   */
  window.toggleWbsPlanCloseDropdownStatus = function (plan, evt) {
    if (evt) evt.stopPropagation();
    if (!wbsState.tablePlanCloseStatuses) {
      wbsState.tablePlanCloseStatuses = new Set();
    }

    if (wbsState.tablePlanCloseStatuses.has(plan)) {
      wbsState.tablePlanCloseStatuses.delete(plan);
    } else {
      wbsState.tablePlanCloseStatuses.add(plan);
    }

    wbsState.page = 1;
    renderWbsTab();

    const panel = document.getElementById('wbsPlanCloseThDropdownPanel');
    if (panel && panel.style.display !== 'none') {
      renderWbsPlanCloseThDropdownList();
      repositionWbsPlanCloseDropdown();
      const btn = document.getElementById('btnWbsPlanCloseThDropdown');
      if (btn) btn.classList.add('is-open');
    }
  };

  /**
   * Clear WBS Table Plan Close Filter via Header Eraser Button (ยางลบ ล้างตัวกรองงวดบัญชีในตาราง)
   */
  window.clearWbsTablePlanCloseFilter = function (evt) {
    if (evt) evt.stopPropagation();
    if (wbsState.tablePlanCloseStatuses) {
      wbsState.tablePlanCloseStatuses.clear();
    }
    wbsState.page = 1;
    renderWbsTab();

    window.closeWbsPlanCloseThDropdown();

    if (window.showToast) {
      window.showToast('ล้างตัวกรองงวดบัญชีในตารางเรียบร้อยแล้ว (แสดงทุกงวดบัญชี)', 'info');
    }
  };

  /**
   * Select All or Clear All Plan Close from Dropdown Actions (กรองเฉพาะในตาราง WBS เท่านั้น)
   */
  window.selectAllWbsPlanCloseDropdownStatuses = function (selectAll) {
    if (!wbsState.tablePlanCloseStatuses) {
      wbsState.tablePlanCloseStatuses = new Set();
    }

    if (selectAll) {
      const planFiltered = getFilteredWbsData(false, false, false, true);
      const distinct = new Set();
      (planFiltered || []).forEach(item => {
        const p = (item.planClose && item.planClose.trim()) ? item.planClose.trim() : 'EMPTY';
        distinct.add(p);
      });
      wbsState.tablePlanCloseStatuses.clear();
      distinct.forEach(p => wbsState.tablePlanCloseStatuses.add(p));
      if (window.showToast) window.showToast(`เลือกทุกงวดบัญชีในตาราง (${distinct.size} รายการ)`, 'success');
    } else {
      wbsState.tablePlanCloseStatuses.clear();
      if (window.showToast) window.showToast('ล้างการเลือกงวดบัญชี (แสดงทุกงวดบัญชีในตาราง)', 'info');
    }

    wbsState.page = 1;
    renderWbsTab();

    const panel = document.getElementById('wbsPlanCloseThDropdownPanel');
    if (panel && panel.style.display !== 'none') {
      renderWbsPlanCloseThDropdownList();
    }
  };

  /**
   * Clear All WBS Selection
   * ล้างทั้งสถานะการ์ด กราฟแท่ง และรายการ Checkbox ที่เลือกทั้งหมดตามคำสั่งผู้ใช้งาน
   */
  window.clearAllWbsSelection = function () {
    // 1. ล้างการเลือก Checkbox งาน WBS และสถานะยกเว้นเกณฑ์ทั้งหมด
    wbsState.selectedWbs.clear();
    if (wbsState.exemptWbs) wbsState.exemptWbs.clear();

    // 2. ล้างการเลือกสถานะการ์ด SAP และตัวกรองสถานะ SAP ในตารางทั้งหมด (คืนค่าเป็นการแสดงผลทุกสถานะ)
    if (wbsState.selectedSapStatuses) {
      wbsState.selectedSapStatuses.clear();
    }
    if (wbsState.tableSapStatuses) {
      wbsState.tableSapStatuses.clear();
    }
    if (wbsState.tablePlanCloseStatuses) {
      wbsState.tablePlanCloseStatuses.clear();
    }
    wbsState.sapStatus = 'ALL';
    window.closeWbsPlanCloseThDropdown();

    // 3. ล้างการเลือกหน่วยงานจากกราฟแท่ง (คืนค่าแสดงทุกหน่วยงาน)
    wbsState.office = 'ALL';
    const oSelect = document.getElementById('wbsOfficeFilterSelect');
    if (oSelect) oSelect.value = 'ALL';

    // 4. รีเซ็ตสถานะ hover/focus และ tooltip ของกราฟ
    wbsChartHoverIdx = -1;
    const tooltipEl = document.getElementById('wbsChartTooltip');
    if (tooltipEl) tooltipEl.style.display = 'none';

    // 5. รีเซ็ตหน้าตารางเป็นหน้า 1 และเรนเดอร์ใหม่ทั้งหมด
    wbsState.page = 1;
    renderWbsTab();

    if (window.showToast) window.showToast('ล้างข้อมูลสถานะการ์ด กราฟ และรายการที่เลือกเรียบร้อยแล้ว', 'info');
  };

  /**
   * Clear WBS Checkbox Selection Only (ล้างข้อมูลเฉพาะที่เลือกจาก Checkbox เท่านั้น)
   * ไม่ล้างการเลือกสถานะการ์ด SAP และไม่ล้างการเลือกหน่วยงานบนกราฟ
   */
  window.clearWbsCheckboxSelection = function () {
    const prevCount = wbsState.selectedWbs ? wbsState.selectedWbs.size : 0;
    const prevExemptCount = wbsState.exemptWbs ? wbsState.exemptWbs.size : 0;
    if (prevCount === 0 && prevExemptCount === 0) return;

    // 1. ล้าง Set ของ WBS ที่ถูก Checkbox และรายการยกเว้นเกณฑ์ (Double Click)
    if (wbsState.selectedWbs) wbsState.selectedWbs.clear();
    if (wbsState.exemptWbs) wbsState.exemptWbs.clear();

    // 2. ปลดเครื่องหมาย Master Checkbox ที่หัวตาราง
    const masterCb = document.getElementById('wbsMasterHeaderCb');
    if (masterCb) masterCb.checked = false;

    // 3. ปลด Checkbox ทุกช่องในตาราง
    document.querySelectorAll('.wbs-sap-row-cb').forEach(cb => {
      cb.checked = false;
    });

    // 4. เรนเดอร์อัปเดตหน้า WBS ใหม่ โดยคงตัวกรองสถานะการ์ด SAP และหน่วยงานไว้ตามเดิม
    renderWbsTab();
    updateWbsFloatingSelection();

    if (window.showToast) {
      const parts = [];
      if (prevCount > 0) parts.push(`เลือก ${prevCount.toLocaleString('th-TH')} งาน`);
      if (prevExemptCount > 0) parts.push(`ยกเว้นเกณฑ์ ${prevExemptCount.toLocaleString('th-TH')} งาน`);
      window.showToast(`ล้างรายการที่เลือกจาก Checkbox เรียบร้อยแล้ว (${parts.join(', ')})`, 'info');
    }
  };

  /**
   * Clear All Selections & Table Filters in This Table (ล้างตัวเลือกทั้งหมดในตารางนี้)
   * ดำเนินการตามคำสั่งผู้ใช้งาน: วางปุ่มข้างๆ ปุ่มขยายจอ
   * 1. ปลดเครื่องหมาย Checkbox ทุกแถวในตาราง
   * 2. ปลด Master Checkbox หัวตาราง
   * 3. ล้างตัวกรองสถานะ SAP ในตาราง (wbsState.tableSapStatuses)
   * 4. ล้างตัวกรองงวดบัญชี ในตาราง (wbsState.tablePlanCloseStatuses)
   * 5. ปิดป๊อปอัปตัวกรองในตาราง
   * 6. รีเซ็ตหน้ากลับเป็นหน้าแรก (page 1)
   * 7. รีเรนเดอร์ตารางและแถบข้อมูล
   */
  window.clearAllWbsTableSelections = function () {
    let clearedItems = [];

    // 1. ล้าง Checkbox รายแถว และสถานะยกเว้นเกณฑ์ชั่วคราว
    const prevCbCount = wbsState.selectedWbs ? wbsState.selectedWbs.size : 0;
    if (wbsState.selectedWbs && wbsState.selectedWbs.size > 0) {
      wbsState.selectedWbs.clear();
      clearedItems.push(`ปลด Checkbox ${prevCbCount.toLocaleString('th-TH')} รายการ`);
    }
    const prevExCount = wbsState.exemptWbs ? wbsState.exemptWbs.size : 0;
    if (wbsState.exemptWbs && wbsState.exemptWbs.size > 0) {
      wbsState.exemptWbs.clear();
      clearedItems.push(`ยกเลิกยกเว้นเกณฑ์ ${prevExCount.toLocaleString('th-TH')} รายการ`);
    }

    // 2. ปลด Master Checkbox หัวตาราง
    const masterCb = document.getElementById('wbsMasterHeaderCb');
    if (masterCb) masterCb.checked = false;

    // 3. ปลด Checkbox ทุกแถวใน DOM
    document.querySelectorAll('.wbs-sap-row-cb').forEach(cb => {
      cb.checked = false;
    });

    // 4. ล้างตัวกรองสถานะ SAP ในตาราง
    if (wbsState.tableSapStatuses && wbsState.tableSapStatuses.size > 0) {
      wbsState.tableSapStatuses.clear();
      clearedItems.push('ล้างตัวกรองสถานะ SAP');
    }

    // 5. ล้างตัวกรองงวดบัญชี ในตาราง
    if (wbsState.tablePlanCloseStatuses && wbsState.tablePlanCloseStatuses.size > 0) {
      wbsState.tablePlanCloseStatuses.clear();
      clearedItems.push('ล้างตัวกรองงวดบัญชี');
    }

    // 6. ปิดหน้าต่าง Dropdown ถ้าเปิดอยู่
    if (typeof window.closeWbsSapThDropdown === 'function') {
      window.closeWbsSapThDropdown();
    }
    if (typeof window.closeWbsPlanCloseThDropdown === 'function') {
      window.closeWbsPlanCloseThDropdown();
    }

    // 7. รีเซ็ตหน้ากลับเป็นหน้าแรก
    wbsState.page = 1;

    // 8. เรนเดอร์ตารางและแถบข้อมูลใหม่
    renderWbsTab();
    if (typeof updateWbsFloatingSelection === 'function') {
      updateWbsFloatingSelection();
    }

    if (window.showToast) {
      if (clearedItems.length > 0) {
        window.showToast(`ล้างตัวเลือกทั้งหมดในตารางเรียบร้อยแล้ว (${clearedItems.join(', ')})`, 'success');
      } else {
        window.showToast('ล้างตัวเลือกและตัวกรองในตารางนี้เรียบร้อยแล้ว', 'info');
      }
    }
  };

  /**
   * Helper: Calculate Selected Checkbox Items Summary (จำนวนงาน และมูลค่า AUC ตามไฟล์ 06)
   * กรองตามรายการในมุมมองปัจจุบัน (เช่น เกณฑ์วัด / กฟฟ.) และไม่นับเลข WBS ซ้ำกันระหว่างเกณฑ์วัด
   */
  function getWbsSelectedSummary(filteredItems) {
    const selectedSet = wbsState.selectedWbs || new Set();
    const sourceData = Array.isArray(filteredItems)
      ? filteredItems
      : (typeof getFilteredWbsData === 'function'
        ? (getFilteredWbsData(false, true, true, true) || [])
        : (window.AUC_WBS_REMAINING_DATA || []));
    const seenWbs = new Set();
    let count = 0;
    let totalAuc = 0;

    if (selectedSet.size > 0 && sourceData.length > 0) {
      for (let i = 0; i < sourceData.length; i++) {
        const item = sourceData[i];
        if (item && item.wbs && selectedSet.has(item.wbs) && !seenWbs.has(item.wbs)) {
          seenWbs.add(item.wbs);
          count++;
          totalAuc += (Number(item.cn41ActualCost) || 0);
        }
      }
    }

    return { count, totalAuc };
  }

  /**
   * Helper: Get currently selected Target Month info from KPI Simulation (ตามรูป 52 ที่กดเลือก)
   */
  /**
   * คำนวณยอดปิดงานสะสมจาก SAP (CLSD F4 หรือ CLSD F2 สำหรับเกณฑ์ 4)
   */
  function computeWbsSapClosedStats(items, currentCrit) {
    const cStr = String(currentCrit || '').trim();
    const isCrit4 = (cStr.includes('ข้อ 4') || cStr.includes('ข้อ4') || cStr.includes('C02.2') || cStr === 'C04');
    const sapTargetStatus = isCrit4 ? 'CLSD F2' : 'CLSD F4';
    let clsdSapCount = 0;
    let clsdSapAuc = 0;

    (items || []).forEach(item => {
      const sap = (item.statusSap || (typeof formatSapStatusShort === 'function' ? formatSapStatusShort(item.status) : '') || '').toUpperCase().trim();
      const auc = Number(item.cn41ActualCost) || 0;
      if (isCrit4) {
        if (sap === 'CLSD F2' || sap.includes('F2') || sap.includes('CLSD 2')) {
          clsdSapCount++;
          clsdSapAuc += auc;
        }
      } else {
        if (sap === 'CLSD F4' || sap.includes('F4') || sap.includes('CLSD 4')) {
          clsdSapCount++;
          clsdSapAuc += auc;
        }
      }
    });

    return { isCrit4, sapTargetStatus, clsdSapCount, clsdSapAuc };
  }

  /**
   * รวมสถานะบรรลุเป้าหมายระดับ 5 ทั้งจากฐานเดิมและยอด SAP ล่าสุด (CLSD F4/F2)
   */
  function resolveWbsTargetMonthsState(sapFiltered, currentCrit) {
    const targetMonths = (typeof window.getKpiSimulationTargetMonths === 'function')
      ? window.getKpiSimulationTargetMonths(currentCrit)
      : [];
    const availableRaw = (targetMonths || []).filter(m => m.hasTarget !== false);
    const sapStats = computeWbsSapClosedStats(sapFiltered, currentCrit);
    const availableMonths = availableRaw.map(m => {
      const isValMonth = (m.unit === 'val');
      const sapClosedForMonth = isValMonth ? sapStats.clsdSapAuc : sapStats.clsdSapCount;
      const targetAmt = Math.max(0, Number(m.amt) || 0);
      const isSapAchieved = Boolean(m.isAchieved || (targetAmt > 0 && sapClosedForMonth >= targetAmt));
      return {
        ...m,
        isBaseAchieved: Boolean(m.isAchieved),
        isAchieved: isSapAchieved,
        sapClosedForMonth: sapClosedForMonth
      };
    });
    const selectableMonths = availableMonths.filter(m => !m.isAchieved);
    return { availableMonths, selectableMonths, sapStats };
  }

  function getWbsSelectedTargetMonthInfo() {
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');

    const sapFiltered = (typeof getFilteredWbsData === 'function')
      ? (getFilteredWbsData(false, true, true, true) || [])
      : [];
    const { availableMonths, selectableMonths } = resolveWbsTargetMonthsState(sapFiltered, currentCrit);
    if (!availableMonths.length) return null;

    const validPool = wbsState.kpiTargetMonthForced ? availableMonths : (selectableMonths.length ? selectableMonths : availableMonths);
    const isCurrentValid = wbsState.kpiTargetMonth && validPool.some(m => m.monthNum === wbsState.kpiTargetMonth);

    if (!isCurrentValid) {
      wbsState.kpiTargetMonth = selectableMonths.length ? selectableMonths[0].monthNum : availableMonths[availableMonths.length - 1].monthNum;
    }

    const selectedMonth = availableMonths.find(m => m.monthNum === wbsState.kpiTargetMonth) || selectableMonths[0] || availableMonths[availableMonths.length - 1];
    if (!selectedMonth) return null;
    const segIdx = Math.max(0, availableMonths.findIndex(m => m.monthNum === selectedMonth.monthNum)) + 1;
    return { ...selectedMonth, segIndex: segIdx, availableMonths: availableMonths };
  }

  /**
   * Update Floating Selection Badge on Table (มุมขวาด้านล่าง บนตารางตลอด พื้นสีฟ้า)
   * 1. แถวบน: แสดงเป้าหมายเดือนที่เลือก และจำนวน ลบ./งาน (นำตัวเลขบาทเต็มออกตามคำสั่งผู้ใช้งาน)
   * 2. แถวที่ 2: แสดงจำนวนงานที่เลือกใน Checkbox + ปุ่มล้าง
   * 3. แถวที่ 3: แสดงมูลค่าตามไฟล์ 06 ในหน่วย ลบ.
   * 4. แถวล่างสุด: แสดง ต้องปิดอีก ... ลบ. (อ้างอิงจากยอดคงเหลือต้องปิดเพิ่มในการ์ดเปรียบเทียบ KPI)
   */
  function updateWbsFloatingSelection() {
    const container = document.getElementById('wbsTableFloatingSelection');
    if (!container) return;

    const countEl = document.getElementById('wbsFloatingSelCount');
    const aucEl = document.getElementById('wbsFloatingSelAuc');
    const aucUnitEl = document.getElementById('wbsFloatingSelAucUnit');
    const clearBtn = document.getElementById('wbsFloatingSelClearBtn');

    // แถวบนสุด: เป้าหมายเดือนที่เลือก (คงเหลือเลข ลบ./งาน)
    const targetRowEl = document.getElementById('wbsFloatingTargetRow');
    const targetMonthEl = document.getElementById('wbsFloatingTargetMonth');
    const targetMonthSelectEl = document.getElementById('wbsFloatingTargetMonthSelect');
    const targetMbEl = document.getElementById('wbsFloatingTargetMb');

    // แถวล่างสุด: ต้องปิดอีก ... ลบ.
    const remainRowEl = document.getElementById('wbsFloatingRemainRow');
    const remainIconEl = document.getElementById('wbsFloatingRemainIcon');
    const remainLblEl = document.getElementById('wbsFloatingRemainLbl');
    const remainPillEl = document.getElementById('wbsFloatingRemainPill');
    const remainValEl = document.getElementById('wbsFloatingRemainVal');
    const remainUnitEl = document.getElementById('wbsFloatingRemainUnit');

    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const cStr = String(currentCrit || '').trim();
    const isCrit4 = (cStr.includes('ข้อ 4') || cStr.includes('ข้อ4') || cStr.includes('C02.2') || cStr === 'C04');

    const selectedMonth = getWbsSelectedTargetMonthInfo();
    if (selectedMonth) {
      if (targetRowEl) targetRowEl.style.display = 'flex';
      if (targetMonthEl) {
        targetMonthEl.textContent = selectedMonth.shortName || 'ต.ค.';
        targetMonthEl.className = `wbs-floating-target-month target-seg-${selectedMonth.segIndex || 1} target-m-${selectedMonth.monthNum || 10}`;
      }
      if (targetMonthSelectEl) {
        const availableMonths = selectedMonth.availableMonths || [];
        let optsHtml = '';
        availableMonths.forEach((m) => {
          const isSel = (m.monthNum === selectedMonth.monthNum);
          optsHtml += `<option value="${m.monthNum}" ${isSel ? 'selected' : ''}>${m.shortName}${m.isAchieved ? ' (✓)' : ''}</option>`;
        });
        targetMonthSelectEl.innerHTML = optsHtml;
        targetMonthSelectEl.value = String(selectedMonth.monthNum);
        targetMonthSelectEl.className = `wbs-floating-target-month-select target-seg-${selectedMonth.segIndex || 1} target-m-${selectedMonth.monthNum || 10}`;
        targetMonthSelectEl.title = `คลิกเพื่อเลือกเปลี่ยนเดือนเป้าหมาย (ปัจจุบัน: ${selectedMonth.fullName || selectedMonth.shortName})`;
      }
      const targetAmt = Math.max(0, Number(selectedMonth.amt) || 0);
      const isVal = selectedMonth.unit === 'val';

      if (targetMbEl) {
        if (isVal) {
          targetMbEl.textContent = `(${selectedMonth.amtStr || `${(targetAmt / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.`})`;
        } else {
          targetMbEl.textContent = `(${targetAmt.toLocaleString('th-TH')} งาน)`;
        }
        targetMbEl.style.display = 'inline-block';
      }

      // คำนวณยอดคงเหลือต้องปิดอีก (อ้างอิงสูตรเดียวกับการ์ดเปรียบเทียบ KPI ระดับ 5)
      const sapFiltered = (typeof getFilteredWbsData === 'function')
        ? (getFilteredWbsData(false, true, true, true) || [])
        : [];
      const { clsdSapCount, clsdSapAuc } = computeWbsSapClosedStats(sapFiltered, currentCrit);

      const selectedSummaryForGoal = getWbsSelectedSummary(sapFiltered);
      const selectedCheckboxCount = selectedSummaryForGoal.count;
      const selectedCheckboxAuc = selectedSummaryForGoal.totalAuc;

      const closedInSap = isVal ? clsdSapAuc : clsdSapCount;
      const selectedFromCheckbox = isVal ? selectedCheckboxAuc : selectedCheckboxCount;
      const currentProgress = closedInSap + selectedFromCheckbox;
      const diff = targetAmt - currentProgress;
      const isGoalReached = (diff <= 0);
      const remainingAmount = Math.max(0, diff);
      const overAmount = Math.max(0, currentProgress - targetAmt);

      if (remainRowEl) remainRowEl.style.display = 'flex';
      if (isGoalReached) {
        const overShortVal = isVal
          ? (overAmount / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : overAmount.toLocaleString('th-TH');
        const overShortUnit = isVal ? 'ลบ.' : 'งาน';
        if (remainIconEl) remainIconEl.textContent = '🎉';
        if (remainLblEl) remainLblEl.textContent = 'บรรลุเป้า (เกินเป้า):';
        if (remainPillEl) {
          remainPillEl.classList.remove('is-pending');
          remainPillEl.classList.add('is-achieved');
          remainPillEl.title = `บรรลุเป้าหมายเดือน ${selectedMonth.shortName} 69 แล้ว (เกินเป้า +${overShortVal} ${overShortUnit})`;
        }
        if (remainValEl) remainValEl.textContent = `+${overShortVal}`;
        if (remainUnitEl) remainUnitEl.textContent = overShortUnit;
      } else {
        if (remainIconEl) remainIconEl.textContent = '⚠️';
        if (remainLblEl) remainLblEl.textContent = 'ต้องปิดอีก:';
        if (remainPillEl) {
          remainPillEl.classList.remove('is-achieved');
          remainPillEl.classList.add('is-pending');
          remainPillEl.title = isVal
            ? `คงเหลือต้องปิดเพิ่ม: ฿${formatMoney(remainingAmount)} (ต้องปิดอีก ${(remainingAmount / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.)`
            : `คงเหลือต้องปิดเพิ่ม: ${remainingAmount.toLocaleString('th-TH')} งาน`;
        }
        if (remainValEl) {
          remainValEl.textContent = isVal
            ? (remainingAmount / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : remainingAmount.toLocaleString('th-TH');
        }
        if (remainUnitEl) {
          remainUnitEl.textContent = isVal ? 'ลบ.' : 'งาน';
        }
      }
    } else {
      if (targetMonthEl) {
        targetMonthEl.textContent = '-';
        targetMonthEl.className = 'wbs-floating-target-month';
      }
      if (targetMbEl) targetMbEl.style.display = 'none';
      if (remainRowEl) remainRowEl.style.display = 'none';
    }

    const summary = getWbsSelectedSummary();
    const count = summary.count;
    const auc = summary.totalAuc;
    const aucMbStr = (auc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    if (countEl) countEl.textContent = count.toLocaleString('th-TH');
    if (aucEl) {
      aucEl.textContent = aucMbStr;
      aucEl.title = `มูลค่า AUC: ${formatMoney(auc)} บาท (${aucMbStr} ลบ.)`;
    }
    if (aucUnitEl) {
      aucUnitEl.textContent = 'ลบ.';
    }

    const exemptCnt = wbsState.exemptWbs ? wbsState.exemptWbs.size : 0;
    if (clearBtn) {
      clearBtn.disabled = (count === 0 && exemptCnt === 0);
    }

    const miniCountEl = document.getElementById('wbsFloatingMiniCount');
    if (miniCountEl) {
      if (count > 0) {
        miniCountEl.textContent = `✓ ${count.toLocaleString('th-TH')}`;
        miniCountEl.style.display = 'inline-flex';
      } else {
        miniCountEl.textContent = '0';
        miniCountEl.style.display = 'none';
      }
    }

    // อัปเดตตัวเลขจำนวนที่เลือกบนปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้" (#btnClearWbsTableSelections)
    // แสดงครบทั้ง ปุ่มตัวกรองหัวตาราง (สถานะ SAP, แผนปิดงาน), จำนวนที่ติ๊ก Checkbox และรายการยกเว้นเกณฑ์
    const tableClearCountEl = document.getElementById('wbsClearTableSelCount');
    const tableClearBtn = document.getElementById('btnClearWbsTableSelections');
    const sapFilterList = wbsState.tableSapStatuses ? Array.from(wbsState.tableSapStatuses) : [];
    const planFilterList = wbsState.tablePlanCloseStatuses ? Array.from(wbsState.tablePlanCloseStatuses) : [];
    const sapFilterCnt = sapFilterList.length;
    const planFilterCnt = planFilterList.length;
    const hasAnyTableSel = (count > 0 || sapFilterCnt > 0 || planFilterCnt > 0 || exemptCnt > 0);

    if (tableClearCountEl) {
      if (!hasAnyTableSel) {
        tableClearCountEl.innerHTML = '<span class="wbs-clear-sel-count-badge is-zero">0</span>';
      } else {
        const badges = [];
        if (count > 0) {
          badges.push(`<span class="wbs-clear-sel-count-badge is-cb">✓ ${count.toLocaleString('th-TH')}</span>`);
        }
        if (exemptCnt > 0) {
          badges.push(`<span class="wbs-clear-sel-count-badge is-exempt">✕ ${exemptCnt.toLocaleString('th-TH')}</span>`);
        }
        if (sapFilterCnt > 0) {
          badges.push(`<span class="wbs-clear-sel-count-badge is-sap">SAP ${sapFilterCnt}</span>`);
        }
        if (planFilterCnt > 0) {
          badges.push(`<span class="wbs-clear-sel-count-badge is-plan">แผน ${planFilterCnt}</span>`);
        }
        tableClearCountEl.innerHTML = badges.join('');
      }
    }
    if (tableClearBtn) {
      tableClearBtn.classList.toggle('has-selection', hasAnyTableSel);
      const tipParts = [`Checkbox: ${count.toLocaleString('th-TH')} งาน`];
      if (exemptCnt > 0) tipParts.push(`ยกเว้นเกณฑ์: ${exemptCnt.toLocaleString('th-TH')} งาน`);
      if (sapFilterCnt > 0) tipParts.push(`สถานะ SAP (${sapFilterCnt}): ${sapFilterList.join(', ')}`);
      if (planFilterCnt > 0) {
        const planNames = planFilterList.map(p => p === 'EMPTY' ? 'ยังไม่ระบุงวดบัญชี' : p);
        tipParts.push(`แผนปิดงาน (${planFilterCnt}): ${planNames.join(', ')}`);
      }
      tableClearBtn.title = `ล้างตัวเลือกทั้งหมดในตารางนี้ (${tipParts.join(' | ')})`;
    }

    if (count > 0) {
      container.classList.add('has-selection');
    } else {
      container.classList.remove('has-selection');
    }

    if (!isFloatingDragInitialized) {
      initDraggableFloatingCard();
    }
  }
  window.updateWbsFloatingSelection = updateWbsFloatingSelection;

  let isFloatingDragInitialized = false;

  /**
   * Initialize Draggable Floating Card (ลากแล้วย้ายตำแหน่งตามที่ต้องการได้อิสระ)
   */
  function initDraggableFloatingCard() {
    const el = document.getElementById('wbsTableFloatingSelection');
    if (!el || isFloatingDragInitialized) return;
    isFloatingDragInitialized = true;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;
    let hasMoved = false;

    // Restore saved position from localStorage
    let hasValidSavedPos = false;
    try {
      const saved = localStorage.getItem('AUC_WBS_FLOATING_CARD_POS_V1');
      if (saved) {
        const pos = JSON.parse(saved);
        if (typeof pos.left === 'number' && typeof pos.top === 'number') {
          const parent = el.offsetParent || el.parentElement;
          if (parent) {
            const maxLeft = Math.max(0, parent.clientWidth - el.offsetWidth);
            const maxTop = Math.max(0, parent.clientHeight - el.offsetHeight);
            const clampedLeft = Math.min(Math.max(0, pos.left), maxLeft);
            const clampedTop = Math.min(Math.max(0, pos.top), maxTop);
            el.style.left = `${clampedLeft}px`;
            el.style.top = `${clampedTop}px`;
            el.style.right = 'auto';
            el.style.bottom = 'auto';
            hasValidSavedPos = true;
          }
        }
      }
    } catch (err) { }

    if (!hasValidSavedPos) {
      el.style.left = '28px';
      el.style.top = '8px';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    }

    el.addEventListener('pointerdown', (e) => {
      // Do not drag if clicking the clear button, hide button, or target month select dropdown
      if (e.target && (e.target.closest('#wbsFloatingSelClearBtn') || e.target.closest('#wbsFloatingHideBtn') || e.target.closest('.wbs-floating-hide-btn') || e.target.closest('#wbsFloatingTargetMonthSelect') || e.target.closest('.wbs-floating-target-month-select'))) return;
      if (e.button !== 0) return; // Only primary mouse button

      isDragging = true;
      hasMoved = false;
      startX = e.clientX;
      startY = e.clientY;

      const rect = el.getBoundingClientRect();
      const parent = el.offsetParent || el.parentElement;
      const parentRect = parent ? parent.getBoundingClientRect() : { left: 0, top: 0 };

      initialLeft = rect.left - parentRect.left;
      initialTop = rect.top - parentRect.top;

      el.classList.add('is-dragging');
      try {
        el.setPointerCapture(e.pointerId);
      } catch (err) { }
      e.preventDefault();
    });

    el.addEventListener('pointermove', (e) => {
      if (!isDragging) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        hasMoved = true;
      }

      const parent = el.offsetParent || el.parentElement;
      const maxLeft = parent ? Math.max(0, parent.clientWidth - el.offsetWidth) : 1000;
      const maxTop = parent ? Math.max(0, parent.clientHeight - el.offsetHeight) : 800;

      const newLeft = Math.min(Math.max(0, initialLeft + dx), maxLeft);
      const newTop = Math.min(Math.max(0, initialTop + dy), maxTop);

      el.style.left = `${newLeft}px`;
      el.style.top = `${newTop}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    });

    const onPointerUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      el.classList.remove('is-dragging');
      try {
        el.releasePointerCapture(e.pointerId);
      } catch (err) { }

      if (hasMoved) {
        try {
          const left = parseFloat(el.style.left) || 0;
          const top = parseFloat(el.style.top) || 0;
          localStorage.setItem('AUC_WBS_FLOATING_CARD_POS_V1', JSON.stringify({ left, top }));
        } catch (err) { }
      }
    };

    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);

    // Double click to reset to default position
    el.addEventListener('dblclick', (e) => {
      if (e.target && (e.target.closest('#wbsFloatingSelClearBtn') || e.target.closest('#wbsFloatingHideBtn') || e.target.closest('.wbs-floating-hide-btn') || e.target.closest('#wbsFloatingTargetMonthSelect') || e.target.closest('.wbs-floating-target-month-select'))) return;
      resetFloatingCardPosition();
    });

    // Restore saved hidden state
    try {
      const isHidden = localStorage.getItem('AUC_WBS_FLOATING_CARD_HIDDEN_V1') === '1';
      if (isHidden) {
        window.toggleWbsFloatingCard(false);
      }
    } catch (err) { }
  }

  function resetFloatingCardPosition() {
    const el = document.getElementById('wbsTableFloatingSelection');
    if (!el) return;
    el.style.left = '28px';
    el.style.top = '8px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    try {
      localStorage.removeItem('AUC_WBS_FLOATING_CARD_POS_V1');
    } catch (err) { }
    if (window.showToast) {
      window.showToast('รีเซ็ตตำแหน่งการ์ดสีฟ้ากลับด้านบนตารางซ้ายมือเรียบร้อย', 'info');
    }
  }
  window.resetFloatingCardPosition = resetFloatingCardPosition;

  /**
   * สลับแสดง/ซ่อนการ์ดลอยสีฟ้า (เป้าหมายเดือน/Checkbox)
   */
  window.toggleWbsFloatingCard = function (show, event) {
    if (event) {
      if (event.stopPropagation) event.stopPropagation();
      if (event.preventDefault) event.preventDefault();
    }
    const card = document.getElementById('wbsTableFloatingSelection');
    const mini = document.getElementById('wbsFloatingMiniPill');
    const tbBtn = document.getElementById('btnToggleFloatingCard');
    if (!card) return;

    const isCurrentlyHidden = (card.style.display === 'none' || card.classList.contains('is-hidden'));
    const willShow = (typeof show === 'boolean') ? show : isCurrentlyHidden;

    if (willShow) {
      card.style.display = '';
      card.classList.remove('is-hidden');
      if (mini) mini.style.display = 'none';
      if (tbBtn) {
        tbBtn.classList.remove('is-hidden-mode');
        tbBtn.classList.add('active');
        tbBtn.title = 'คลิกเพื่อซ่อนการ์ดลอยสีฟ้า (เป้าหมายเดือน)';
      }
      try { localStorage.setItem('AUC_WBS_FLOATING_CARD_HIDDEN_V1', '0'); } catch (err) { }
    } else {
      card.style.display = 'none';
      card.classList.add('is-hidden');
      if (mini) mini.style.display = 'inline-flex';
      if (tbBtn) {
        tbBtn.classList.remove('active');
        tbBtn.classList.add('is-hidden-mode');
        tbBtn.title = 'คลิกเพื่อแสดงการ์ดลอยสีฟ้า (เป้าหมายเดือน)';
      }
      try { localStorage.setItem('AUC_WBS_FLOATING_CARD_HIDDEN_V1', '1'); } catch (err) { }
    }
  };

  /**
   * Toggle WBS selection by specific SAP Status
   */
  window.toggleWbsSapSelection = function (sapStatus) {
    const filtered = getFilteredWbsData(false, false);
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    const itemsOfSap = filtered.filter(item => {
      const sap = item.statusSap || formatSapStatusShort(item.status);
      return !isWbsItemExcludedFromCheckbox(sap, currentCrit) && sap === sapStatus;
    });

    if (!itemsOfSap.length) return;

    const allSelected = itemsOfSap.every(item => wbsState.selectedWbs.has(item.wbs));

    if (allSelected) {
      itemsOfSap.forEach(item => wbsState.selectedWbs.delete(item.wbs));
      if (window.showToast) window.showToast(`ปลดการเลือกสถานะ ${sapStatus} (${itemsOfSap.length} งาน)`, 'info');
    } else {
      itemsOfSap.forEach(item => wbsState.selectedWbs.add(item.wbs));
      if (window.showToast) window.showToast(`เลือกสถานะ ${sapStatus} ทั้งหมด ${itemsOfSap.length} งาน`, 'success');
    }

    renderWbsTab();
  };

  /**
   * Toggle All WBS Selection (Switch between select-all and deselect-all)
   */
  window.toggleWbsAllSelection = function () {
    const filtered = getFilteredWbsData(false, false);
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const excludedSap = getExcludedSapForCriteria(currentCrit);

    const checkable = filtered.filter(item => {
      const sap = item.statusSap || formatSapStatusShort(item.status);
      return !isWbsItemExcludedFromCheckbox(sap, currentCrit);
    });

    const allSelected = checkable.length > 0 && checkable.every(item => wbsState.selectedWbs.has(item.wbs));
    if (allSelected) {
      window.clearAllWbsSelection();
    } else {
      window.selectAllWbs();
    }
  };

  /**
   * Render Selected WBS Items Summary Card
   * (นำการ์ดสรุปรายการที่เลือกด้านล่างออกตามคำสั่งผู้ใช้งาน โดยย้ายข้อมูลการเลือก Checkbox ไปแสดงอยู่ในการ์ดสรุปสถานะ SAP ด้านบนแล้ว)
   */
  function renderWbsSelectedSummaryCard(filtered, currentCrit, excludedSap) {
    const container = document.getElementById('wbsSelectedSummaryCard');
    if (!container) return;
    container.innerHTML = '';
    container.style.display = 'none';
  }

  function isWbsKpiFormulaShown() {
    try {
      return localStorage.getItem('AUC_WBS_KPI_SHOW_FORMULA_V1') === '1';
    } catch (_) {
      return false;
    }
  }

  window.toggleWbsKpiFormula = function (forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !isWbsKpiFormulaShown();
    try {
      localStorage.setItem('AUC_WBS_KPI_SHOW_FORMULA_V1', next ? '1' : '0');
    } catch (_) {}
    const btn = document.getElementById('btnToggleWbsKpiFormula');
    const valBox = document.getElementById('wbsKpiValFormulaBox');
    const jobBox = document.getElementById('wbsKpiJobFormulaBox');
    if (btn) {
      btn.classList.toggle('active', next);
      btn.textContent = next ? '🧮 ซ่อนคำนวณ' : '🧮 ดูวิธีคำนวณ';
      btn.title = next ? 'คลิกเพื่อซ่อนตัวเลขและวิธีคำนวณ %' : 'คลิกเพื่อแสดงมูลค่าและวิธีคำนวณ %';
    }
    if (valBox) valBox.style.display = next ? 'block' : 'none';
    if (jobBox) jobBox.style.display = next ? 'block' : 'none';
  };

  /**
   * Render WBS Target Comparison Section (กราฟแนวนอน 2 ชั้น เปรียบเทียบเป้าหมาย KPI ระดับ 5 กับ CLSD SAP + Checkbox)
   */
  function renderWbsTargetComparisonSection(filtered, currentCrit, excludedSap) {
    const container = document.getElementById('wbsTargetComparisonSection');
    if (!container) return;

    // 1. Get KPI Simulation Target Months + SAP CLSD achievement state
    const { availableMonths, selectableMonths, sapStats } = resolveWbsTargetMonthsState(filtered, currentCrit);
    if (!availableMonths.length) {
      container.innerHTML = '';
      container.style.display = 'none';
      return;
    }
    container.style.display = '';

    const validPool = wbsState.kpiTargetMonthForced ? availableMonths : (selectableMonths.length ? selectableMonths : availableMonths);
    const isCurrentValid = wbsState.kpiTargetMonth && validPool.some(m => m.monthNum === wbsState.kpiTargetMonth);

    if (!isCurrentValid) {
      wbsState.kpiTargetMonth = selectableMonths.length ? selectableMonths[0].monthNum : availableMonths[availableMonths.length - 1].monthNum;
    }

    const selectedMonth = availableMonths.find(m => m.monthNum === wbsState.kpiTargetMonth) || selectableMonths[0] || availableMonths[availableMonths.length - 1];

    // Determine Criteria Type & Target SAP Status (from resolveWbsTargetMonthsState)
    const isVal = selectedMonth.unit === 'val';
    const isCrit4 = sapStats.isCrit4;
    const sapTargetStatus = sapStats.sapTargetStatus;
    const clsdSapCount = sapStats.clsdSapCount;
    const clsdSapAuc = sapStats.clsdSapAuc;

    // Compute Total cn41CostInc (มูลค่า AUC ที่เพิ่มขึ้น/ลดลง ตามคำสั่งผู้ใช้งาน)
    let totalCn41CostInc = 0;
    (filtered || []).forEach(item => {
      const inc = Number(item.cn41CostInc);
      if (!isNaN(inc)) {
        totalCn41CostInc += inc;
      }
    });
    const incSign = totalCn41CostInc > 0 ? '+' : '';
    const incColor = totalCn41CostInc > 0 ? '#10B981' : (totalCn41CostInc < 0 ? '#F59E0B' : '#94A3B8');
    const incBg = totalCn41CostInc > 0 ? 'rgba(16, 185, 129, 0.14)' : (totalCn41CostInc < 0 ? 'rgba(245, 158, 11, 0.14)' : 'rgba(148, 163, 184, 0.10)');
    const incBorder = totalCn41CostInc > 0 ? 'rgba(16, 185, 129, 0.45)' : (totalCn41CostInc < 0 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(148, 163, 184, 0.3)');

    // Compute Selected from Checkbox
    let selectedCheckboxCount = 0;
    let selectedCheckboxAuc = 0;
    (filtered || []).forEach(item => {
      if (wbsState.selectedWbs.has(item.wbs)) {
        selectedCheckboxCount++;
        selectedCheckboxAuc += (Number(item.cn41ActualCost) || 0);
      }
    });

    // Determine quantities based on unit
    const targetAmount = Math.max(0, selectedMonth.amt || 0);
    const closedInSap = isVal ? clsdSapAuc : clsdSapCount;
    const selectedFromCheckbox = isVal ? selectedCheckboxAuc : selectedCheckboxCount;
    const currentProgress = closedInSap + selectedFromCheckbox;

    const diff = targetAmount - currentProgress;
    const isGoalReached = (diff <= 0);
    const overAmount = Math.max(0, currentProgress - targetAmount);
    const remainingAmount = Math.max(0, diff);

    const pctAchievedNum = targetAmount > 0 ? ((currentProgress / targetAmount) * 100) : (currentProgress > 0 ? 100 : 0);
    const pctAchievedStr = pctAchievedNum.toFixed(1);
    const progressPct = pctAchievedNum;

    // Scaling
    const maxVal = Math.max(targetAmount, currentProgress, 1);
    const targetBarPct = Math.min(100, Math.max(3, (targetAmount / maxVal) * 100));
    const progressBarPct = Math.min(100, Math.max(3, (currentProgress / maxVal) * 100));

    const sapSegPct = currentProgress > 0 ? ((closedInSap / currentProgress) * 100) : 0;
    const selectedSegPct = currentProgress > 0 ? ((selectedFromCheckbox / currentProgress) * 100) : 0;

    const formatFull = (val) => {
      if (isVal) {
        return `฿${formatMoney(val)} (${(val / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.)`;
      }
      return `${Number(val || 0).toLocaleString('th-TH')} งาน`;
    };

    const formatShort = (val) => {
      if (isVal) {
        return `${(val / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.`;
      }
      return `${Number(val || 0).toLocaleString('th-TH')} งาน`;
    };

    const formatCardVal = (val) => {
      if (isVal) {
        return `฿${formatMoney(val)}`;
      }
      return `${Number(val || 0).toLocaleString('th-TH')} งาน`;
    };

    const targetDisplay = formatFull(targetAmount);
    const progressDisplay = formatFull(currentProgress);
    const sapDisplay = formatFull(closedInSap);
    const selectedDisplay = formatFull(selectedFromCheckbox);
    const overDisplay = formatFull(overAmount);
    const remainingDisplay = formatFull(remainingAmount);

    const unitTitle = isVal ? 'มูลค่า' : 'จำนวนงาน';
    const sapBadgeLabel = isCrit4 ? 'CLSD F2' : 'CLSD F4';
    const critDisplay = currentCrit && currentCrit !== 'ALL' ? currentCrit : 'ทุกเกณฑ์วัด';

    // 1. Month Selector Buttons HTML (รูป 31: Chevron Segmented Arrow Track พร้อมกรอบสีเหลืองอร่าม)
    const monthButtonsHtml = availableMonths.map((m, idx) => {
      const isSelected = (m.monthNum === wbsState.kpiTargetMonth);
      const segClass = `m-seg-${idx + 1}`;
      if (m.isAchieved) {
        // ข้อ 2: หากเดือนไหนบรรลุเป้าแล้ว (ทั้งจากฐานเดิมหรือยอด SAP CLSD ล่าสุด) ให้แสดงป้าย ✓ บรรลุเป้า และเลือกไม่ได้
        const achievedTitle = m.isBaseAchieved
          ? `เดือน ${m.shortName}: เป้า KPI ${m.kpiPct} (บรรลุเป้าหมายระดับ 5 แล้ว)`
          : `เดือน ${m.shortName}: เป้า KPI ${m.kpiPct} (บรรลุเป้า ${m.amtStr} จาก SAP ${sapTargetStatus} แล้ว)`;
        return `
          <button type="button" class="btn-wbs-kpi-month ${segClass} is-achieved${isSelected ? ' active' : ''}" disabled
            title="${achievedTitle}">
            <span class="btn-wbs-kpi-inner">
              <span class="m-title">${m.shortName}</span>
              <span class="m-kpi-badge">เป้า KPI: ${m.kpiPct}</span>
              <span class="m-amt">(${m.amtStr})</span>
              <span class="m-achieved-pill">✓ บรรลุเป้า</span>
            </span>
          </button>
        `;
      } else {
        return `
          <button type="button" class="btn-wbs-kpi-month ${segClass} ${isSelected ? 'active' : ''}"
            onclick="window.setWbsKpiTargetMonth(${m.monthNum})"
            title="คลิกเพื่อเลือกเป้าหมายเดือน ${m.shortName} 69 (เป้า KPI: ${m.kpiPct} | ต้องปิดเพิ่ม ${m.amtStr})">
            <span class="btn-wbs-kpi-inner">
              <span class="m-title">${m.shortName}</span>
              <span class="m-kpi-badge">เป้า KPI: ${m.kpiPct}</span>
              <span class="m-amt">(${m.amtStr})</span>
              ${isSelected ? '<span class="m-active-dot"><span class="m-active-pulse-beacon"></span>กำลังเลือก</span>' : ''}
            </span>
          </button>
        `;
      }
    }).join('');

    // Target Marker Position on Progress Bar
    const targetMarkerLeft = `${targetBarPct}%`;
    const markerAlignClass = targetBarPct < 25 ? 'label-right' : 'label-left';
    const flagAlignClass = targetBarPct > 82 ? 'align-inward' : 'align-standard';

    // Selected Target Month Color Classes (แสดงสีกราฟตามเป้าหมายที่เลือก)
    const selectedMonthIndex = Math.max(0, availableMonths.findIndex(m => m.monthNum === selectedMonth.monthNum));
    const targetMonthClass = `target-seg-${selectedMonthIndex + 1} target-m-${selectedMonth.monthNum}`;

    container.innerHTML = `
      <div class="wbs-comparison-unified-grid">
        <!-- Left Column: ภาพรวมมูลค่า & งาน AUC (ขยายขนาดการ์ดและตัวอักษรให้ใหญ่ขึ้น สมส่วนกับการ์ดเปรียบเทียบด้านขวา) -->
        <div class="wbs-side-summary-col">
          <div class="content-card executive-donut-kpi-card wbs-side-kpi-card wbs-new-combined-kpi-card" id="wbsExecutiveDonutKpiCard">
            <!-- แถบหัวการ์ด -->
            <div class="exec-donut-top-summary">
              <div class="exec-summary-title-row" style="display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px;">
                <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                  <span class="badge-pea-tag" id="wbsKpiCard1ScopeBadge">กฟก.3</span>
                  <span class="exec-summary-title">ภาพรวมมูลค่า & งาน AUC</span>
                </div>
                <div class="wbs-kpi-card-dates-stack" style="display: flex; flex-direction: row; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 5px; margin-left: auto; width: 100%; white-space: nowrap;">
                  <span class="wbs-sap-date-plain-text" id="wbsKpiSapDateText" onclick="if(window.openDhModelModal)window.openDhModelModal('src_04')" title="ข้อมูลสถานะ SAP จากไฟล์ 04 ZBUDR064 แก้ไขล่าสุด: 24 ธ.ค. 2569 เวลา 09:46 น. (คลิกเพื่อดูผัง Model View)">สถานะ SAP Update 24/12/69 09:46 น.</span>
                  <span class="wbs-kpi-date-sep" aria-hidden="true">|</span>
                  <span class="wbs-sap-date-plain-text" id="wbsKpiAucDateText" onclick="if(window.openDhModelModal)window.openDhModelModal('src_06')" title="ข้อมูลมูลค่า AUC จากไฟล์ 06 CN41 แก้ไขล่าสุด: 24 ธ.ค. 2569 เวลา 11:25 น. (คลิกเพื่อดูผัง Model View)">มูลค่า AUC Update 24/12/69 11:25 น.</span>
                </div>
              </div>
            </div>

            <!-- ส่วนที่ 1: ภาพรวมมูลค่า (ทำแบบแท่งกราฟ แสดงอักษร มูลค่า / งาน และส่วนเพิ่ม/ลดเป็นสีต่างออกไป) -->
            <div class="wbs-metric-card-box box-total">
              <div class="wbs-box-head">
                <div class="wbs-box-title-wrap">
                  <span class="box-icon">📊</span>
                  <span>ภาพรวมมูลค่าทั้งหมด</span>
                </div>
                <div class="wbs-card-metric-job-badge" id="wbsKpiTotalJobsSubBadge">
                  <span>งาน: <strong id="wbsKpiTotalJobsSub">0</strong> งาน</span>
                </div>
              </div>
              <div class="wbs-val-line">
                <div class="wbs-val-main-group">
                  <span class="wbs-val-prefix">มูลค่า:</span>
                  <span class="wbs-val-number" id="wbsKpiTotalVal">0.00 ฿</span>
                </div>
                <span class="wbs-val-mb-pill" id="wbsKpiTotalValMb">(0.00 ลบ.)</span>
              </div>
              <!-- แท่งกราฟภาพรวม (ส่วนเพิ่ม/ลด และส่วนยกเว้นเกณฑ์สีแดง) -->
              <div class="wbs-segment-track" id="wbsTotalSegmentTrack" title="แท่งกราฟภาพรวมมูลค่า (แสดงส่วนเพิ่ม/ลดและส่วนยกเว้นเกณฑ์)">
                <div class="wbs-seg-bar wbs-seg-base-total" id="wbsTotalSegBase" style="width: 96%;" title="มูลค่าเดิมก่อนปรับปรุง"></div>
                <div class="wbs-seg-bar wbs-seg-inc-total" id="wbsTotalSegInc" style="width: 4%;" title="ส่วนเพิ่ม/ลด"></div>
                <div class="wbs-seg-bar wbs-seg-exempt-total" id="wbsTotalSegExempt" style="width: 0%; display: none;" title="ส่วนที่ยกเว้นเกณฑ์"></div>
              </div>
              <div class="wbs-box-sub">
                <span id="wbsKpiTotalBaseSubText" style="color: #FFFFFF; font-weight: 700;">เดิม 0.00 ลบ.</span>
                <span id="wbsKpiTotalIncSubText" style="color: #F59E0B; font-weight: 700;">ส่วนต่าง: 0.00 ลบ.</span>
              </div>
              <div class="wbs-box-sub-row row-exempt-summary" id="wbsKpiTotalExemptRow" style="display: none;">
                <span id="wbsKpiTotalExemptDetail">✕ - ยกเว้นเกณฑ์: -0.00 ลบ.</span>
                <span id="wbsKpiTotalExemptJobs">(-0 งาน)</span>
              </div>
            </div>

            <!-- ส่วนที่ 2: มูลค่าปิดงาน (ทำเหมือนกันใช้แท่งกราฟ มีแสดงอักษร มูลค่า / งาน และส่วน SAP สีต่างออกไป) -->
            <div class="wbs-metric-card-box box-closed">
              <div class="wbs-box-head">
                <div class="wbs-box-title-wrap">
                  <span class="donut-stat-dot dot-closed" style="background: #00FF88; box-shadow: 0 0 8px #00FF88;"></span>
                  <span style="color: #00FF88;">มูลค่าปิดงานแล้ว</span>
                </div>
                <div class="wbs-card-metric-job-badge badge-green" id="wbsKpiClosedJobsSubBadge">
                  <span>งาน: <strong id="wbsKpiClosedJobs">0</strong> งาน</span>
                </div>
              </div>
              <div class="wbs-val-line">
                <div class="wbs-val-main-group">
                  <span class="wbs-val-prefix" style="color: #6EE7B7;">มูลค่า:</span>
                  <span class="wbs-val-number text-success" id="wbsKpiClosedVal">0.00 ฿</span>
                </div>
                <span class="wbs-val-mb-pill pill-green" id="wbsKpiClosedValMb">(0.00 ลบ.)</span>
              </div>
              <!-- แท่งกราฟปิดงาน (ส่วน SAP สีต่างออกไป และส่วนที่เลือกสีฟ้า) -->
              <div class="wbs-segment-track" id="wbsClosedSegmentTrack" title="แท่งกราฟปิดงาน (SAP สีเขียว / ส่วนที่เลือกสีฟ้า)">
                <div class="wbs-seg-bar wbs-seg-base-closed" id="wbsClosedSegBase" style="width: 95%;" title="ปิดงานเดิมก่อนรวม SAP"></div>
                <div class="wbs-seg-bar wbs-seg-inc-closed" id="wbsClosedSegSap" style="width: 5%;" title="ปิดงานใน SAP"></div>
                <div class="wbs-seg-bar wbs-seg-selected-closed" id="wbsClosedSegSelected" style="width: 0%; display: none;" title="ส่วนที่เลือกจาก Checkbox"></div>
              </div>
              <div class="wbs-box-sub sub-stacked">
                <div class="wbs-box-sub-row" style="color: #00FF88;">
                  <span id="wbsKpiSapClosedDetail">+ SAP (${sapTargetStatus}): 0.00 ลบ.</span>
                  <span id="wbsKpiSapClosedJobs" style="font-weight: 700;">(0 งาน)</span>
                </div>
                <div class="wbs-box-sub-row row-selected" id="wbsKpiSelectedClosedRow" style="color: #00E5FF; display: none;">
                  <span id="wbsKpiSelectedClosedDetail">+ ที่เลือก: 0.00 ลบ.</span>
                  <span id="wbsKpiSelectedClosedJobs" style="font-weight: 700;">(0 งาน)</span>
                </div>
                <div class="wbs-box-sub-row">
                  <span id="wbsKpiBaseClosedDetail" style="color: #FFFFFF; font-weight: 700;">เดิม: 0.00 ลบ.</span>
                  <span id="wbsKpiBaseClosedJobs" style="color: #FFFFFF; font-weight: 700;">(0 งาน)</span>
                </div>
              </div>
            </div>

            <!-- ส่วนที่ 3: % ปิดงานมูลค่า AUC และ % ปิดจำนวนงาน (ส่วนที่เพิ่มขึ้นใช้แท่งกราฟสีต่างออกไป) -->
            <div class="exec-dual-progress-section">
              <!-- แถบ 1: % ปิดงานมูลค่า AUC -->
              <div class="exec-progress-block">
                <div class="exec-progress-head-row">
                  <div class="exec-progress-label-wrap">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3">
                      <circle cx="12" cy="12" r="10"></circle>
                      <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <span>% ปิดงานมูลค่า AUC</span>
                  </div>
                  <div style="display:inline-flex; align-items:center; gap:6px; margin-left:auto;">
                    <button type="button" class="btn-wbs-kpi-formula${isWbsKpiFormulaShown() ? ' active' : ''}" id="btnToggleWbsKpiFormula"
                      onclick="window.toggleWbsKpiFormula()"
                      title="${isWbsKpiFormulaShown() ? 'คลิกเพื่อซ่อนตัวเลขและวิธีคำนวณ %' : 'คลิกเพื่อแสดงมูลค่าและวิธีคำนวณ %'}">
                      ${isWbsKpiFormulaShown() ? '🧮 ซ่อนคำนวณ' : '🧮 ดูวิธีคำนวณ'}
                    </button>
                    <div class="exec-progress-target-badge" id="wbsKpiTargetCircleBadge" title="เป้าหมายเดือน ธ.ค.">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                        <circle cx="12" cy="12" r="9"></circle>
                        <polyline points="9 12 11 14 15 10"></polyline>
                      </svg>
                    </div>
                  </div>
                </div>
                <div class="exec-progress-val-row" style="display: flex; justify-content: space-between; align-items: baseline; gap: 6px 10px; flex-wrap: wrap;">
                  <span class="wbs-pct-breakdown-tag" id="wbsKpiPctValSubText"></span>
                  <span class="exec-progress-big-val text-gold" id="wbsKpiPctVal" style="margin-left: auto;">0.00%</span>
                </div>
                <div class="progress-track track-gold-pattern">
                  <div class="progress-fill-composite" id="wbsBarMainComposite" style="width: 0%;">
                    <div class="progress-fill fill-gold-stripe fill-base-part" id="wbsBarMainBaseSeg"></div>
                    <div class="fill-inc-part" id="wbsBarMainIncSeg" title="ส่วนปรับปรุงที่เพิ่มขึ้น"></div>
                    <div class="fill-inc-part fill-selected-part" id="wbsBarMainSelectedSeg" style="display: none;" title="ส่วนที่เลือกจาก Checkbox"></div>
                    <div class="pea-ev-runner" title="รถบริการเคลื่อนที่ กฟภ. (PEA EV)">
                      <div class="pea-ev-car-body">
                        <img src="assets/pea_truck_right.png" alt="รถบริการเคลื่อนที่ กฟภ." class="pea-ev-truck-img" />
                        <span class="pea-ev-beam"></span>
                        <span class="pea-ev-sparkle">⚡</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="wbs-kpi-formula-box" id="wbsKpiValFormulaBox" style="display: ${isWbsKpiFormulaShown() ? 'block' : 'none'};"></div>
              </div>

              <!-- แถบ 2: % ปิดจำนวนงาน -->
              <div class="exec-progress-block">
                <div class="exec-progress-head-row">
                  <div class="exec-progress-label-wrap">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3">
                      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                      <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                      <polyline points="9 14 11 16 15 12"></polyline>
                    </svg>
                    <span>% ปิดจำนวนงาน</span>
                  </div>
                </div>
                <div class="exec-progress-val-row" style="display: flex; justify-content: space-between; align-items: baseline; gap: 6px 10px; flex-wrap: wrap;">
                  <span class="wbs-pct-breakdown-tag" id="wbsKpiJobPctSubText"></span>
                  <span class="exec-progress-big-val text-gold" id="wbsKpiJobPctClosed" style="margin-left: auto;">0.00%</span>
                </div>
                <div class="progress-track track-gold-pattern">
                  <div class="progress-fill-composite" id="wbsBarJobComposite" style="width: 0%;">
                    <div class="progress-fill fill-gold-stripe fill-base-part" id="wbsBarJobBaseSeg"></div>
                    <div class="fill-inc-part" id="wbsBarJobIncSeg" title="ส่วนปรับปรุงที่เพิ่มขึ้น"></div>
                    <div class="fill-inc-part fill-selected-part" id="wbsBarJobSelectedSeg" style="display: none;" title="ส่วนที่เลือกจาก Checkbox"></div>
                    <div class="pea-ev-runner" title="รถบริการเคลื่อนที่ กฟภ. (PEA EV)">
                      <div class="pea-ev-car-body">
                        <img src="assets/pea_truck_right.png" alt="รถบริการเคลื่อนที่ กฟภ." class="pea-ev-truck-img" />
                        <span class="pea-ev-beam"></span>
                        <span class="pea-ev-sparkle">⚡</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="wbs-kpi-formula-box" id="wbsKpiJobFormulaBox" style="display: ${isWbsKpiFormulaShown() ? 'block' : 'none'};"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: การ์ดเปรียบเทียบมูลค่า/งาน -->
        <div class="wbs-comparison-main-col">
          <div class="wbs-kpi-comparison-card" id="wbsTargetComparisonCard">
            <!-- Card Header -->
            <div class="wbs-kpi-comp-header">
              <div class="wbs-kpi-comp-title-group">
                <div class="wbs-kpi-comp-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3">
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="6"></circle>
                    <circle cx="12" cy="12" r="2"></circle>
                  </svg>
                </div>
                <div>
                  <div class="wbs-kpi-comp-title">
                    <span>เปรียบเทียบการปิด${unitTitle}ตามเป้าหมายระดับ KPI 5</span>
                    <span class="wbs-kpi-crit-tag">${escapeHtml(critDisplay)}</span>
                    <span class="wbs-kpi-unit-tag">${isVal ? '💰 มูลค่า (บาท)' : '⚡ จำนวนงาน (งาน)'}</span>
                  </div>
                </div>
              </div>
              <div class="wbs-kpi-comp-meta-info">
                <span class="kpi-meta-chip">
                  <span>ฐานเป้าหมาย:</span>
                  <strong style="color:var(--pea-gold-400);">${selectedMonth.shortName} 69 (${selectedMonth.kpiPct})</strong>
                </span>
              </div>
            </div>

            <!-- Month Selection Buttons (Requirement 2: หากเดือนไหนบรรลุเป้าให้แสดงด้วย แต่เลือกไม่ได้) -->
            <div class="wbs-kpi-month-selector-strip">
              <div class="wbs-kpi-month-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>เลือกเดือนเป้าหมาย:</span>
              </div>
              <div class="wbs-kpi-month-btn-group">
                ${monthButtonsHtml}
              </div>
            </div>

            <!-- 2-Column KPI Comparison: Left Bars + Right Outcome Panel (ย้ายแถวล่างมาเป็นคอลัมน์ขวาตามคำขอ) -->
            <div class="wbs-kpi-main-grid">
              <!-- Left: 2-Layer Horizontal Graph (Requirement 1) -->
              <div class="wbs-kpi-bars-box">
                <!-- Top Bar: เป้าหมายปิดเพิ่ม (รูป 22) -->
                <div class="wbs-kpi-bar-block bar-top-target">
                  <div class="wbs-kpi-bar-header">
                    <div class="bar-header-left">
                      <span class="bar-tag tag-target">🎯 กราฟบน (เป้าหมายปิดเพิ่ม)</span>
                      <span class="bar-month-pill">${selectedMonth.shortName} 69</span>
                      <span class="bar-kpi-pill">เป้า KPI: ${selectedMonth.kpiPct}</span>
                    </div>
                    <div class="bar-header-right">
                      <span class="bar-amount-lbl">เป้าหมาย:</span>
                      <span class="bar-amount-main target-text">${targetDisplay}</span>
                    </div>
                  </div>
                  <div class="wbs-kpi-track track-target" title="เป้าหมายปิดเพิ่มเดือน ${selectedMonth.shortName} 69: ${targetDisplay}">
                    <div class="wbs-kpi-fill fill-target ${targetMonthClass}" style="width: ${targetBarPct}%;">
                      <div class="bar-inner-content">
                        <span class="bar-inner-label">เป้าหมาย KPI ระดับ 5 (${selectedMonth.shortName} 69)</span>
                        <span class="bar-inner-val">${formatShort(targetAmount)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Bottom Bar: ปิดงาน SAP + รายการที่เลือก (รูป 23) -->
                <div class="wbs-kpi-bar-block bar-bottom-progress">
                  <div class="wbs-kpi-bar-header">
                    <div class="bar-header-left">
                      <span class="bar-tag tag-progress">⚡ กราฟล่าง (ยอดดำเนินการ)</span>
                      <span class="bar-month-pill">${selectedMonth.shortName} 69</span>
                      <span class="bar-sap-date-plain" onclick="if(window.openDhModelModal)window.openDhModelModal('src_04')" style="cursor:pointer;" title="ข้อมูลสถานะ SAP จากไฟล์ 04 ZBUDR064 แก้ไขล่าสุด: 24 ธ.ค. 2569 เวลา 09:46 น. (คลิกเพื่อดูผัง Model View)">สถานะ SAP แก้ไขล่าสุด: 24 ธ.ค. 69</span>
                    </div>
                    <div class="bar-header-right">
                      <!-- CLSD F4 / F2: ขนาดอักษรเท่ากับจำนวนเงิน -->
                      <div class="bar-stat-group stat-sap">
                        <span class="bar-amount-lbl lbl-sap">${sapBadgeLabel}:</span>
                        <span class="bar-amount-main sap-text">${sapDisplay} ${isVal ? `<span class="sap-jobs-count">(${clsdSapCount.toLocaleString('th-TH')} งาน)</span>` : ''}</span>
                      </div>
                      <span class="bar-stat-divider">|</span>
                      <!-- ส่วนที่เลือก: ย้ายตำแหน่ง ที่เลือกงาน มาไว้ที่นี่ และขนาดอักษรเท่ากับจำนวนเงิน -->
                      <div class="bar-stat-group stat-selected">
                        <span class="bar-amount-lbl lbl-selected">ส่วนที่เลือก:</span>
                        <span class="bar-amount-main selected-text">${selectedFromCheckbox > 0 ? '+' : ''}${selectedDisplay} ${isVal && selectedCheckboxCount > 0 ? `<span class="selected-jobs-count">(${selectedCheckboxCount.toLocaleString('th-TH')} งาน)</span>` : ''}</span>
                      </div>
                      <span class="bar-stat-divider">|</span>
                      <!-- ตัวเลขรวม: สีเขียวอร่ามเรืองแสง -->
                      <div class="bar-stat-group stat-total">
                        <span class="bar-amount-lbl lbl-total">รวมทำได้:</span>
                        <span class="bar-amount-main progress-text">${progressDisplay}</span>
                      </div>
                    </div>
                  </div>
                  <div class="wbs-kpi-track track-progress" title="ยอดดำเนินการรวม: ${progressDisplay}">
                    <!-- Target Line Marker: เสาธงและคนขับรถ กฟภ. (น้องสว่าง) ชักธงสีทองทำหน้าที่เป็นเส้นบอกระดับเป้าหมาย -->
                    <div class="target-marker-line ${isGoalReached ? 'is-passed' : ''}"
                      style="left: ${targetMarkerLeft};"
                      title="เส้นเป้าหมาย KPI ระดับ 5: ${targetDisplay} ${isGoalReached ? '(ประสบความสำเร็จแล้ว!)' : ''}">

                      <!-- คนขับรถ กฟภ. (น้องสว่าง) ชักธงสีทอง ทำหน้าที่เป็นเส้นเป้าหมายแทนแท่งสีเหลืองทองเดิม -->
                      <div class="pea-victory-hoist-wrapper ${isGoalReached ? 'is-achieved' : 'is-pending'} ${flagAlignClass}"
                        title="${isGoalReached ? '🎉 บรรลุเป้าหมาย KPI ระดับ 5 แล้ว' : `🚩 เป้าหมาย KPI ระดับ 5 (${formatShort(targetAmount)}) - น้องสว่างกำลังชักธงทองสู่ยอดเสา`}">
                        
                        <!-- เสาธงสีทองพร้อมหัวยอดเสาเรืองแสง -->
                        <div class="pea-gold-flagpole">
                          <div class="pea-flagpole-finial">
                            <span class="finial-orb"></span>
                            <span class="finial-sparkle">✨</span>
                          </div>
                          <div class="pea-flagpole-shaft"></div>
                          
                          <!-- ผืนธงสีทองโบกสะบัด ชักธงขึ้นสู่ยอดเสา -->
                          <div class="pea-gold-flag-banner">
                            <svg class="pea-gold-flag-svg" viewBox="0 0 52 34" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <defs>
                                <linearGradient id="goldFlagGradLive" x1="0%" y1="0%" x2="100%" y2="100%">
                                  <stop offset="0%" stop-color="#FFFDF0" />
                                  <stop offset="25%" stop-color="#FDE047" />
                                  <stop offset="60%" stop-color="#FFB81C" />
                                  <stop offset="88%" stop-color="#D97706" />
                                  <stop offset="100%" stop-color="#B45309" />
                                </linearGradient>
                                <filter id="goldFlagShadowLive" x="-15%" y="-15%" width="130%" height="130%">
                                  <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#78350F" flood-opacity="0.5" />
                                </filter>
                              </defs>
                              <path class="flag-cloth" d="M 1,2 C 14,5 26,-1 50,3 L 50,23 C 26,19 14,26 1,22 Z" fill="url(#goldFlagGradLive)" filter="url(#goldFlagShadowLive)" />
                              <path d="M 15,3 C 19,10 21,18 23,23 C 19,17 15,8 15,3 Z" fill="rgba(255,255,255,0.45)" />
                              <path d="M 31,1 C 35,9 37,17 39,22 C 35,15 31,6 31,1 Z" fill="rgba(146,64,14,0.3)" />
                              <g transform="translate(20, 6) scale(0.75)">
                                <polygon points="12,1 15,9 23,9 17,14 19,22 12,17 5,22 7,14 1,9 9,9" fill="#FFFBEB" stroke="#B45309" stroke-width="0.8" />
                                <circle cx="12" cy="12" r="3.2" fill="#682C91" />
                                <text x="12" y="14.2" font-family="'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="4" fill="#FDE047" text-anchor="middle">5</text>
                              </g>
                              <line x1="1" y1="2" x2="1" y2="22" stroke="#FFF" stroke-width="2" stroke-linecap="round" />
                            </svg>
                          </div>

                          <!-- เชือกชักธงสีทอง (Hoist Rope) -->
                          <div class="pea-flag-rope"></div>
                        </div>

                        <!-- น้องสว่าง (คนขับรถที่วิ่งของ % มูลค่าปิดงาน) -->
                        <div class="pea-flag-driver-mascot">
                          <svg class="pea-driver-svg" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                              <linearGradient id="driverSkinLive" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#FFF1E6" />
                                <stop offset="100%" stop-color="#FCE7D6" />
                              </linearGradient>
                              <linearGradient id="driverHardhatLive" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#FEF08A" />
                                <stop offset="40%" stop-color="#FACC15" />
                                <stop offset="100%" stop-color="#CA8A04" />
                              </linearGradient>
                            </defs>
                            <path d="M 17 28 Q 12 24 9 19" stroke="#D6C4B0" stroke-width="3.5" stroke-linecap="round" />
                            <circle cx="8.5" cy="18.5" r="3.2" fill="#F97316" stroke="#262626" stroke-width="0.8" />
                            <path d="M 16 34 C 15 28 31 28 30 34 L 31 46 C 31 47 15 47 15 46 Z" fill="#D6C4B0" stroke="#262626" stroke-width="1.1" />
                            <path d="M 23 29 L 23 38" stroke="#78350F" stroke-width="0.9" />
                            <path d="M 29 28 Q 38 23 41 18" stroke="#D6C4B0" stroke-width="3.5" stroke-linecap="round" />
                            <g transform="translate(39, 13)">
                              <circle cx="4" cy="4" r="3.8" fill="#F97316" stroke="#262626" stroke-width="0.8" />
                              <path d="M 6 2 Q 8 0.5 9 3 Q 7.5 5.5 5 4.5" fill="#F97316" stroke="#262626" stroke-width="0.8" />
                              <path d="M 7 4.5 Q 10 3.8 10 6 Q 8.5 7.5 5.5 6" fill="#F97316" stroke="#262626" stroke-width="0.8" />
                              <circle cx="3" cy="3" r="1.2" fill="#FDBA74" />
                            </g>
                            <ellipse cx="23" cy="20" rx="10.5" ry="9.5" fill="url(#driverSkinLive)" stroke="#262626" stroke-width="1.2" />
                            <ellipse cx="16" cy="22" rx="2" ry="1.2" fill="#FCA5A5" opacity="0.85" />
                            <ellipse cx="30" cy="22" rx="2" ry="1.2" fill="#FCA5A5" opacity="0.85" />
                            <path d="M 16 18 Q 18.5 20.5 21 18" fill="none" stroke="#262626" stroke-width="1.4" stroke-linecap="round" />
                            <circle cx="27" cy="17.5" r="2.5" fill="#FFFFFF" stroke="#262626" stroke-width="1" />
                            <circle cx="27" cy="17.5" r="1.3" fill="#1E293B" />
                            <circle cx="26.3" cy="16.8" r="0.5" fill="#FFFFFF" />
                            <path d="M 20.5 22 Q 23 25.5 25.5 22" fill="none" stroke="#262626" stroke-width="1.3" stroke-linecap="round" />
                            <path d="M 12 16 C 12 6.5, 34 6.5, 34 16 Z" fill="url(#driverHardhatLive)" stroke="#262626" stroke-width="1.2" />
                            <path d="M 10 16 Q 23 13.5 36 16 L 34.5 18.5 Q 23 16 11.5 18.5 Z" fill="#EAB308" stroke="#262626" stroke-width="1" />
                            <ellipse cx="23" cy="11.5" rx="3.5" ry="2.4" fill="#682C91" />
                            <text x="23" y="12.8" font-family="'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="2.6" fill="#FDE047" text-anchor="middle">PEA</text>
                          </svg>
                        </div>
                      </div>

                      <span class="target-marker-label ${markerAlignClass}">เส้นเป้าหมาย (${formatShort(targetAmount)}) ▲</span>
                    </div>

                    <!-- Multi-segment Fill -->
                    <div class="wbs-kpi-fill-group" style="width: ${progressBarPct}%;">
                      <!-- Segment 1: Closed in SAP (คำสั่งวงที่ 2 เพิ่มจำนวนงานด้วย) -->
                      <div class="bar-segment seg-sap" style="width: ${sapSegPct}%;"
                        title="ปิดงานใน SAP (${sapBadgeLabel}): ${sapDisplay} (${clsdSapCount.toLocaleString('th-TH')} งาน)">
                        <span class="seg-title">SAP ${sapBadgeLabel}: ${formatShort(closedInSap)} ${isVal ? `(${clsdSapCount.toLocaleString('th-TH')} งาน)` : ''}</span>
                      </div>
                      <!-- Segment 2: Selected from Checkbox -->
                      ${selectedFromCheckbox > 0 ? `
                        <div class="bar-segment seg-selected" style="width: ${selectedSegPct}%;"
                          title="รายการที่เลือกจาก Checkbox: ${selectedDisplay} (${selectedCheckboxCount} งาน)">
                          <span class="seg-title">+ ที่เลือก: ${formatShort(selectedFromCheckbox)}</span>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Right Column: Comparison Result & Action Column (ย้ายแถวล่างมาเป็นคอลัมน์ชิดขวา) -->
              <div class="wbs-kpi-outcome-col ${isGoalReached ? 'status-achieved' : 'status-pending'}">
                <div class="outcome-col-header">
                  <span class="outcome-status-title">
                    <span class="outcome-icon">${isGoalReached ? '🎉' : '⚠️'}</span>
                    ${isGoalReached ? 'บรรลุเป้าหมายแล้ว!' : 'ยังต้องปิดเพิ่มอีก'}
                  </span>
                  <span class="outcome-month-badge">${selectedMonth.shortName} 69</span>
                </div>
                <div class="outcome-col-body">
                  <span class="outcome-col-lbl">${isGoalReached ? 'ยอดเกินเป้าหมาย (+)' : 'คงเหลือต้องปิดเพิ่ม'}</span>
                  <span class="outcome-col-val ${isGoalReached ? 'val-success' : 'val-pending'}">
                    ${isGoalReached ? `+${formatCardVal(overAmount)}` : formatCardVal(remainingAmount)}
                  </span>
                  <span class="outcome-col-sub">
                    ${isGoalReached ? `(เกินเป้า ${formatShort(overAmount)})` : `(ต้องปิดอีก ${formatShort(remainingAmount)})`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    if (typeof window.syncWbsSideKpiCard === 'function') {
      window.syncWbsSideKpiCard();
    }
    if (typeof updateWbsFloatingSelection === 'function') {
      updateWbsFloatingSelection();
    }
  }

  window.syncWbsSideKpiCard = function () {
    const card = document.getElementById('wbsExecutiveDonutKpiCard');
    if (!card) return;

    // 1. ซิงก์ป้ายขอบเขตข้อมูลจากการ์ดภาพรวม
    const badgeSrc = document.getElementById('kpiCard1ScopeBadge');
    const badgeTgt = document.getElementById('wbsKpiCard1ScopeBadge');
    if (badgeSrc && badgeTgt) {
      badgeTgt.innerHTML = badgeSrc.innerHTML;
    }

    // 2. ดึงค่าฐานจากหน้าภาพรวม (หน้า Overview ยังคงค่าเดิม 100% ไม่ได้รับผลกระทบ)
    const srcTotalValEl = document.getElementById('kpiTotalVal');
    const srcTotalJobsEl = document.getElementById('kpiTotalJobsSub');
    const srcClosedValEl = document.getElementById('kpiClosedVal');
    const srcClosedJobsEl = document.getElementById('kpiClosedJobs');

    const parseMoneyStr = (el) => {
      if (!el) return 0;
      const txt = el.textContent.replace(/[฿, ]/g, '').trim();
      const n = parseFloat(txt);
      return isNaN(n) ? 0 : n;
    };
    const parseIntStr = (el) => {
      if (!el) return 0;
      const txt = el.textContent.replace(/[^0-9]/g, '').trim();
      const n = parseInt(txt, 10);
      return isNaN(n) ? 0 : n;
    };

    const baseTotalVal = parseMoneyStr(srcTotalValEl);
    const baseTotalJobs = parseIntStr(srcTotalJobsEl);
    const baseClosedVal = parseMoneyStr(srcClosedValEl);
    const baseClosedJobs = parseIntStr(srcClosedJobsEl);

    // 3. คำนวณส่วนเพิ่ม/ลด (cn41CostInc) และปิดงานใน SAP (CLSD F4 หรือ CLSD F2) จากข้อมูล WBS
    let totalCostInc = 0;
    let clsdSapCount = 0;
    let clsdSapAuc = 0;

    const filteredItems = (typeof getFilteredWbsData === 'function')
      ? (getFilteredWbsData(false, false, true) || [])
      : [];

    const globalState = window.state || window.dashboardState || {};
    const globalFilters = globalState.filters || {};
    let resolvedGlobalCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    if ((!resolvedGlobalCrit || resolvedGlobalCrit === 'ALL') && Array.isArray(globalFilters.selectedCriteria) && globalFilters.selectedCriteria.length === 1) {
      resolvedGlobalCrit = globalFilters.selectedCriteria[0];
    }
    const currentCrit = (typeof wbsState !== 'undefined' && wbsState.selectedCriteria && wbsState.selectedCriteria !== 'ALL')
      ? wbsState.selectedCriteria
      : (resolvedGlobalCrit || 'ALL');
    const cStr = String(currentCrit || '').trim();
    const isCrit4 = (cStr.includes('ข้อ 4') || cStr.includes('ข้อ4') || cStr.includes('C02.2') || cStr === 'C04');
    const sapTargetStatus = isCrit4 ? 'CLSD F2' : 'CLSD F4';

    const hasExemptSet = (typeof wbsState !== 'undefined' && wbsState.exemptWbs && wbsState.exemptWbs.size > 0);
    let exemptCount = 0;
    let exemptAuc = 0;

    filteredItems.forEach(i => {
      const inc = Number(i.cn41CostInc);
      if (!isNaN(inc)) totalCostInc += inc;

      const auc = Number(i.cn41ActualCost) || 0;
      const isExempt = hasExemptSet && wbsState.exemptWbs.has(i.wbs);
      if (isExempt) {
        exemptCount++;
        exemptAuc += auc;
        return;
      }

      const sap = (i.statusSap || (typeof formatSapStatusShort === 'function' ? formatSapStatusShort(i.status) : '') || '').toUpperCase().trim();
      if (isCrit4) {
        if (sap === 'CLSD F2' || sap.includes('F2') || sap.includes('CLSD 2')) {
          clsdSapCount++;
          clsdSapAuc += auc;
        }
      } else {
        if (sap === 'CLSD F4' || sap.includes('F4') || sap.includes('CLSD 4')) {
          clsdSapCount++;
          clsdSapAuc += auc;
        }
      }
    });

    // 4. คำนวณส่วนที่เลือกจาก Checkbox (wbsState.selectedWbs)
    let selectedCheckboxCount = 0;
    let selectedCheckboxAuc = 0;
    if (typeof wbsState !== 'undefined' && wbsState.selectedWbs && wbsState.selectedWbs.size > 0) {
      filteredItems.forEach(i => {
        if (hasExemptSet && wbsState.exemptWbs.has(i.wbs)) return;
        if (wbsState.selectedWbs.has(i.wbs)) {
          selectedCheckboxCount++;
          selectedCheckboxAuc += (Number(i.cn41ActualCost) || 0);
        }
      });
    }

    // 5. นำมารวมกันตามคำสั่งผู้ใช้งาน (การ์ดใหม่ + หักยกเว้นเกณฑ์):
    // วงกลม 1: ภาพรวมมูลค่า + มูลค่าที่เพิ่มขึ้น/ลดลง - มูลค่ายกเว้นเกณฑ์
    const rawNetTotalVal = baseTotalVal + totalCostInc;
    const rawNetTotalJobs = baseTotalJobs || filteredItems.length;
    const netTotalVal = Math.max(0, rawNetTotalVal - exemptAuc);
    const netTotalJobs = Math.max(0, rawNetTotalJobs - exemptCount);

    // วงกลม 2: ปิดงานแล้ว + SAP CLSD + ส่วนที่เลือก (Checkbox)
    const netClosedVal = baseClosedVal + clsdSapAuc + selectedCheckboxAuc;
    const netClosedJobs = baseClosedJobs + clsdSapCount + selectedCheckboxCount;

    // เปอร์เซ็นต์ก่อนการปรับปรุง (Base Percentage)
    const basePctVal = baseTotalVal > 0 ? (baseClosedVal / baseTotalVal) * 100 : 0;
    const basePctJobs = baseTotalJobs > 0 ? (baseClosedJobs / baseTotalJobs) * 100 : 0;

    // เปอร์เซ็นต์ส่วน SAP (SAP Increment Percentage)
    const sapIncPctVal = netTotalVal > 0 ? (clsdSapAuc / netTotalVal) * 100 : 0;
    const sapIncPctJobs = netTotalJobs > 0 ? (clsdSapCount / netTotalJobs) * 100 : 0;

    // เปอร์เซ็นต์ส่วนที่เลือกจาก Checkbox (Selected from Checkbox Percentage)
    const selectedIncPctVal = netTotalVal > 0 ? (selectedCheckboxAuc / netTotalVal) * 100 : 0;
    const selectedIncPctJobs = netTotalJobs > 0 ? (selectedCheckboxCount / netTotalJobs) * 100 : 0;

    // เปอร์เซ็นต์ความสำเร็จสุทธิใหม่ (Net Percentage) และส่วนเพิ่มจากยกเว้นเกณฑ์
    const rawPctVal = rawNetTotalVal > 0 ? (netClosedVal / rawNetTotalVal) * 100 : 0;
    const rawPctJobs = rawNetTotalJobs > 0 ? (netClosedJobs / rawNetTotalJobs) * 100 : 0;
    const netPctVal = netTotalVal > 0 ? (netClosedVal / netTotalVal) * 100 : 0;
    const netPctJobs = netTotalJobs > 0 ? (netClosedJobs / netTotalJobs) * 100 : 0;
    const exemptBoostPctVal = Math.max(0, netPctVal - rawPctVal);
    const exemptBoostPctJobs = Math.max(0, netPctJobs - rawPctJobs);

    // 6. แสดงผลในการ์ดใหม่ (#wbsExecutiveDonutKpiCard)
    // 6.1 ส่วนภาพรวมมูลค่า (ทำแบบแท่งกราฟ มีอักษร มูลค่า / งาน, ส่วนเพิ่ม/ลด และแถบสรุป - ยกเว้นเกณฑ์ สีแดง)
    const wbsTotalVal = document.getElementById('wbsKpiTotalVal');
    const wbsTotalValMb = document.getElementById('wbsKpiTotalValMb');
    const wbsTotalJobsBadge = document.getElementById('wbsKpiTotalJobsSubBadge');
    const totalBaseSub = document.getElementById('wbsKpiTotalBaseSubText');
    const totalIncSub = document.getElementById('wbsKpiTotalIncSubText');
    const totalSegBase = document.getElementById('wbsTotalSegBase');
    const totalSegInc = document.getElementById('wbsTotalSegInc');
    const totalSegExempt = document.getElementById('wbsTotalSegExempt');
    const totalExemptRow = document.getElementById('wbsKpiTotalExemptRow');
    const totalExemptDetail = document.getElementById('wbsKpiTotalExemptDetail');
    const totalExemptJobs = document.getElementById('wbsKpiTotalExemptJobs');

    const s = totalCostInc > 0 ? '+' : '';
    const incColor = totalCostInc > 0 ? '#10B981' : (totalCostInc < 0 ? '#F59E0B' : '#94A3B8');
    const fmtMb = (v) => (v / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtBaht = (v) => Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtInt = (v) => Number(v || 0).toLocaleString('th-TH');

    if (wbsTotalVal) {
      wbsTotalVal.textContent = `${netTotalVal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿`;
    }
    if (wbsTotalValMb) {
      if (exemptAuc > 0) {
        wbsTotalValMb.innerHTML = `<span>(${(netTotalVal / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.)</span> <span class="val-exempt-pill" style="color:#F87171; font-weight:800; font-size:0.72rem; padding:1px 4px; background:rgba(239,68,68,0.18); border-radius:4px;">(-${(exemptAuc / 1e6).toFixed(2)})</span>`;
      } else {
        wbsTotalValMb.textContent = `(${(netTotalVal / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.)`;
      }
    }
    if (wbsTotalJobsBadge) {
      if (exemptCount > 0) {
        wbsTotalJobsBadge.innerHTML = `<span>งาน: <strong id="wbsKpiTotalJobsSub">${netTotalJobs.toLocaleString('th-TH')}</strong> <span class="badge-exempt-pill" style="color:#F87171; font-weight:800; font-size:0.72rem; padding:1px 4px; background:rgba(239,68,68,0.18); border-radius:4px;">(-${exemptCount.toLocaleString('th-TH')})</span></span>`;
      } else {
        wbsTotalJobsBadge.innerHTML = `<span>งาน: <strong id="wbsKpiTotalJobsSub">${netTotalJobs.toLocaleString('th-TH')}</strong> งาน</span>`;
      }
    }
    if (totalBaseSub) {
      totalBaseSub.textContent = `เดิม ${(baseTotalVal / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.`;
      totalBaseSub.style.color = '#FFFFFF';
      totalBaseSub.style.fontWeight = '700';
    }
    if (totalIncSub) {
      totalIncSub.style.color = incColor;
      totalIncSub.innerHTML = `ส่วนต่าง: <strong>${s}${(totalCostInc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.</strong>`;
      totalIncSub.title = `ส่วนต่างจริง: ${s}${totalCostInc.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿`;
    }
    if (totalSegBase && totalSegInc) {
      const hasExSeg = (exemptAuc > 0 && rawNetTotalVal > 0);
      const exWidthPx = hasExSeg ? Math.min(48, Math.max(16, Math.round((exemptAuc / rawNetTotalVal) * 260))) : 0;
      totalSegBase.style.width = hasExSeg ? `calc(100% - ${24 + exWidthPx}px)` : 'calc(100% - 24px)';
      totalSegInc.style.width = '24px';
      totalSegInc.style.background = totalCostInc < 0
        ? 'linear-gradient(90deg, #F59E0B, #EF4444)'
        : 'linear-gradient(90deg, #10B981, #00FF88)';
      totalSegInc.title = `ส่วนเพิ่ม/ลด: ${s}${(totalCostInc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ. (${s}${totalCostInc.toLocaleString('th-TH', { minimumFractionDigits: 2 })} ฿)`;
      if (totalSegExempt) {
        if (hasExSeg || exemptCount > 0) {
          totalSegExempt.style.display = 'block';
          totalSegExempt.style.width = `${Math.max(14, exWidthPx)}px`;
          totalSegExempt.title = `ยกเว้นเกณฑ์: -${(exemptAuc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ. (-${exemptCount.toLocaleString('th-TH')} งาน)`;
        } else {
          totalSegExempt.style.display = 'none';
          totalSegExempt.style.width = '0%';
        }
      }
    }
    if (totalExemptRow) {
      if (exemptCount > 0) {
        totalExemptRow.style.display = 'flex';
        if (totalExemptDetail) {
          totalExemptDetail.innerHTML = `✕ - ยกเว้นเกณฑ์: <strong>-${(exemptAuc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.</strong>`;
          totalExemptDetail.title = `หักออก ${exemptAuc.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท (${exemptCount.toLocaleString('th-TH')} งาน)`;
        }
        if (totalExemptJobs) {
          totalExemptJobs.textContent = `(-${exemptCount.toLocaleString('th-TH')} งาน)`;
        }
      } else {
        totalExemptRow.style.display = 'none';
      }
    }

    // 6.2 ส่วนมูลค่าปิดงาน (แสดง ส่วนที่เลือก เป็นสีฟ้า ทั้งมูลค่าและจำนวนงาน ตามคำสั่งผู้ใช้งาน)
    const wbsClosedVal = document.getElementById('wbsKpiClosedVal');
    const wbsClosedValMb = document.getElementById('wbsKpiClosedValMb');
    const wbsClosedJobs = document.getElementById('wbsKpiClosedJobs');
    const jobBadgeEl = document.getElementById('wbsKpiClosedJobsSubBadge');
    const wbsBaseDetail = document.getElementById('wbsKpiBaseClosedDetail');
    const wbsBaseJobs = document.getElementById('wbsKpiBaseClosedJobs');
    const wbsSapDetail = document.getElementById('wbsKpiSapClosedDetail');
    const wbsSapJobs = document.getElementById('wbsKpiSapClosedJobs');
    const selectedClosedRow = document.getElementById('wbsKpiSelectedClosedRow');
    const selectedClosedDetail = document.getElementById('wbsKpiSelectedClosedDetail');
    const selectedClosedJobs = document.getElementById('wbsKpiSelectedClosedJobs');
    const closedSegBase = document.getElementById('wbsClosedSegBase');
    const closedSegSap = document.getElementById('wbsClosedSegSap');
    const closedSegSelected = document.getElementById('wbsClosedSegSelected');

    if (wbsClosedVal) {
      wbsClosedVal.textContent = `${netClosedVal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ฿`;
    }
    if (wbsClosedValMb) {
      if (selectedCheckboxAuc > 0) {
        wbsClosedValMb.innerHTML = `<span>(${(netClosedVal / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.)</span> <span class="val-selected-pill" style="color:#00E5FF; font-weight:800; font-size:0.72rem; padding:1px 4px; background:rgba(0,229,255,0.18); border-radius:4px;">(+${(selectedCheckboxAuc / 1e6).toFixed(2)})</span>`;
      } else {
        wbsClosedValMb.textContent = `(${(netClosedVal / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.)`;
      }
    }
    if (wbsClosedJobs) {
      wbsClosedJobs.textContent = netClosedJobs.toLocaleString('th-TH');
    }
    if (jobBadgeEl) {
      if (selectedCheckboxCount > 0) {
        jobBadgeEl.innerHTML = `<span>งาน: <strong id="wbsKpiClosedJobs">${netClosedJobs.toLocaleString('th-TH')}</strong> <span class="badge-selected-pill" style="color:#00E5FF; font-weight:800; font-size:0.72rem; padding:1px 4px; background:rgba(0,229,255,0.16); border-radius:4px;">(+${selectedCheckboxCount.toLocaleString('th-TH')})</span></span>`;
      } else {
        jobBadgeEl.innerHTML = `<span>งาน: <strong id="wbsKpiClosedJobs">${netClosedJobs.toLocaleString('th-TH')}</strong> งาน</span>`;
      }
    }

    if (wbsBaseDetail) {
      wbsBaseDetail.innerHTML = `เดิม: <strong style="color: #FFFFFF; font-weight: 700;">${(baseClosedVal / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.</strong>`;
      wbsBaseDetail.style.color = '#FFFFFF';
      wbsBaseDetail.style.fontWeight = '700';
    }
    if (wbsBaseJobs) {
      wbsBaseJobs.textContent = `(${baseClosedJobs.toLocaleString('th-TH')} งาน)`;
      wbsBaseJobs.style.color = '#FFFFFF';
      wbsBaseJobs.style.fontWeight = '700';
    }

    if (wbsSapDetail) {
      const sapPlus = clsdSapAuc > 0 ? '+' : '';
      wbsSapDetail.innerHTML = `+ SAP (${sapTargetStatus}): <strong>${sapPlus}${(clsdSapAuc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.</strong>`;
    }
    if (wbsSapJobs) {
      const sapJobsPlus = clsdSapCount > 0 ? '+' : '';
      wbsSapJobs.textContent = `(${sapJobsPlus}${clsdSapCount.toLocaleString('th-TH')} งาน)`;
    }

    // แถวส่วนที่เลือก (สีฟ้า ตามคำสั่งผู้ใช้งาน)
    if (selectedClosedRow) {
      if (selectedCheckboxCount > 0) {
        selectedClosedRow.style.display = 'flex';
        if (selectedClosedDetail) {
          const selPlus = selectedCheckboxAuc > 0 ? '+' : '';
          selectedClosedDetail.innerHTML = `+ ที่เลือก: <strong style="color:#00E5FF; font-weight:800; text-shadow:0 0 8px rgba(0,229,255,0.6);">${selPlus}${(selectedCheckboxAuc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ลบ.</strong>`;
        }
        if (selectedClosedJobs) {
          const selJobsPlus = selectedCheckboxCount > 0 ? '+' : '';
          selectedClosedJobs.textContent = `(${selJobsPlus}${selectedCheckboxCount.toLocaleString('th-TH')} งาน)`;
          selectedClosedJobs.style.color = '#00E5FF';
        }
      } else {
        selectedClosedRow.style.display = 'none';
      }
    }

    // แท่งกราฟย่อยในกล่องปิดงาน (เดิม, SAP, ส่วนที่เลือกสีฟ้า)
    if (closedSegBase && netClosedVal > 0) {
      const baseSharePct = (baseClosedVal / netClosedVal) * 100;
      const sapSharePct = (clsdSapAuc / netClosedVal) * 100;
      const selectedSharePct = (selectedCheckboxAuc / netClosedVal) * 100;

      closedSegBase.style.width = `${baseSharePct}%`;

      if (closedSegSap) {
        if (clsdSapAuc > 0) {
          closedSegSap.style.display = 'block';
          closedSegSap.style.width = `${sapSharePct}%`;
          closedSegSap.title = `ปิดใน SAP (${sapTargetStatus}): ${clsdSapCount.toLocaleString('th-TH')} งาน (${(clsdSapAuc / 1e6).toFixed(2)} ลบ.)`;
        } else {
          closedSegSap.style.display = 'none';
        }
      }

      if (closedSegSelected) {
        if (selectedCheckboxAuc > 0) {
          closedSegSelected.style.display = 'block';
          closedSegSelected.style.width = `${selectedSharePct}%`;
          closedSegSelected.title = `ส่วนที่เลือก: ${selectedCheckboxCount.toLocaleString('th-TH')} งาน (${(selectedCheckboxAuc / 1e6).toFixed(2)} ลบ.)`;
        } else {
          closedSegSelected.style.display = 'none';
        }
      }
    }

    // 6.3 ส่วน % ปิดงานมูลค่า และ % ปิดจำนวนงาน (แสดง ส่วนที่เลือก เป็นสีฟ้า ตามคำสั่งผู้ใช้งาน)
    const wbsPctVal = document.getElementById('wbsKpiPctVal');
    const wbsPctValSubText = document.getElementById('wbsKpiPctValSubText');
    const wbsBarMainComposite = document.getElementById('wbsBarMainComposite');
    const wbsBarMainBaseSeg = document.getElementById('wbsBarMainBaseSeg');
    const wbsBarMainIncSeg = document.getElementById('wbsBarMainIncSeg');
    const wbsBarMainSelectedSeg = document.getElementById('wbsBarMainSelectedSeg');

    if (wbsPctVal) {
      wbsPctVal.textContent = `${netPctVal.toFixed(2)}%`;
    }
    if (wbsPctValSubText) {
      let subHtml = `เดิม ${basePctVal.toFixed(2)}%`;
      if (clsdSapAuc > 0) {
        subHtml += ` | <span style="color:#00FF88;">+SAP ${sapIncPctVal.toFixed(2)}%</span>`;
      }
      if (selectedCheckboxAuc > 0) {
        subHtml += ` | <span style="color:#00E5FF; font-weight:800; text-shadow:0 0 8px rgba(0,229,255,0.7);">+ที่เลือก ${selectedIncPctVal.toFixed(2)}%</span>`;
      }
      if (exemptCount > 0) {
        subHtml += ` | <span style="color:#F87171; font-weight:800;">-ยกเว้น ${fmtMb(exemptAuc)} ลบ. (+${exemptBoostPctVal.toFixed(2)}%)</span>`;
      }
      wbsPctValSubText.innerHTML = subHtml;
      wbsPctValSubText.style.color = '#FFFFFF';
      wbsPctValSubText.style.fontWeight = '700';
    }

    if (wbsBarMainComposite) {
      wbsBarMainComposite.style.width = `${Math.min(100, Math.max(0, netPctVal))}%`;

      if (wbsBarMainBaseSeg) {
        const baseShare = netPctVal > 0 ? (basePctVal / netPctVal) * 100 : 100;
        wbsBarMainBaseSeg.style.width = `${baseShare}%`;
      }

      if (wbsBarMainIncSeg) {
        if (clsdSapAuc > 0) {
          const sapShare = netPctVal > 0 ? (sapIncPctVal / netPctVal) * 100 : 0;
          wbsBarMainIncSeg.style.display = 'block';
          wbsBarMainIncSeg.style.width = `${sapShare}%`;
          if (selectedCheckboxAuc > 0) {
            wbsBarMainIncSeg.classList.add('has-selected-after');
          } else {
            wbsBarMainIncSeg.classList.remove('has-selected-after');
          }
        } else {
          wbsBarMainIncSeg.style.display = 'none';
        }
      }

      if (wbsBarMainSelectedSeg) {
        if (selectedCheckboxAuc > 0) {
          const selShare = netPctVal > 0 ? (selectedIncPctVal / netPctVal) * 100 : 0;
          wbsBarMainSelectedSeg.style.display = 'block';
          wbsBarMainSelectedSeg.style.width = `${selShare}%`;
          wbsBarMainSelectedSeg.title = `ส่วนที่เลือก: +${selectedIncPctVal.toFixed(2)}% (${(selectedCheckboxAuc / 1e6).toFixed(2)} ลบ.)`;
        } else {
          wbsBarMainSelectedSeg.style.display = 'none';
        }
      }
    }

    const wbsJobPct = document.getElementById('wbsKpiJobPctClosed');
    const wbsJobPctSubText = document.getElementById('wbsKpiJobPctSubText');
    const wbsBarJobComposite = document.getElementById('wbsBarJobComposite');
    const wbsBarJobBaseSeg = document.getElementById('wbsBarJobBaseSeg');
    const wbsBarJobIncSeg = document.getElementById('wbsBarJobIncSeg');
    const wbsBarJobSelectedSeg = document.getElementById('wbsBarJobSelectedSeg');

    if (wbsJobPct) {
      wbsJobPct.textContent = `${netPctJobs.toFixed(2)}%`;
    }
    if (wbsJobPctSubText) {
      let subHtml = `เดิม ${basePctJobs.toFixed(2)}%`;
      if (clsdSapCount > 0) {
        subHtml += ` | <span style="color:#00FF88;">+SAP ${sapIncPctJobs.toFixed(2)}%</span>`;
      }
      if (selectedCheckboxCount > 0) {
        subHtml += ` | <span style="color:#00E5FF; font-weight:800; text-shadow:0 0 8px rgba(0,229,255,0.7);">+ที่เลือก ${selectedIncPctJobs.toFixed(2)}%</span>`;
      }
      if (exemptCount > 0) {
        subHtml += ` | <span style="color:#F87171; font-weight:800;">-ยกเว้น ${exemptCount.toLocaleString('th-TH')} งาน (+${exemptBoostPctJobs.toFixed(2)}%)</span>`;
      }
      wbsJobPctSubText.innerHTML = subHtml;
      wbsJobPctSubText.style.color = '#FFFFFF';
      wbsJobPctSubText.style.fontWeight = '700';
    }

    if (wbsBarJobComposite) {
      wbsBarJobComposite.style.width = `${Math.min(100, Math.max(0, netPctJobs))}%`;

      if (wbsBarJobBaseSeg) {
        const baseShare = netPctJobs > 0 ? (basePctJobs / netPctJobs) * 100 : 100;
        wbsBarJobBaseSeg.style.width = `${baseShare}%`;
      }

      if (wbsBarJobIncSeg) {
        if (clsdSapCount > 0) {
          const sapShare = netPctJobs > 0 ? (sapIncPctJobs / netPctJobs) * 100 : 0;
          wbsBarJobIncSeg.style.display = 'block';
          wbsBarJobIncSeg.style.width = `${sapShare}%`;
          if (selectedCheckboxCount > 0) {
            wbsBarJobIncSeg.classList.add('has-selected-after');
          } else {
            wbsBarJobIncSeg.classList.remove('has-selected-after');
          }
        } else {
          wbsBarJobIncSeg.style.display = 'none';
        }
      }

      if (wbsBarJobSelectedSeg) {
        if (selectedCheckboxCount > 0) {
          const selShare = netPctJobs > 0 ? (selectedIncPctJobs / netPctJobs) * 100 : 0;
          wbsBarJobSelectedSeg.style.display = 'block';
          wbsBarJobSelectedSeg.style.width = `${selShare}%`;
          wbsBarJobSelectedSeg.title = `ส่วนที่เลือก: +${selectedIncPctJobs.toFixed(2)}% (${selectedCheckboxCount.toLocaleString('th-TH')} งาน)`;
        } else {
          wbsBarJobSelectedSeg.style.display = 'none';
        }
      }
    }

    // 6.4 รถบริการเคลื่อนที่ กฟภ. (PEA EV Runner) วิ่งตามเกณฑ์ที่เลือก:
    // เกณฑ์วัดข้อ 1, 2, 5 หรือทั้งหมด (ALL) ประเมินจาก % ปิดงานมูลค่า AUC -> รถวิ่งแถบบน
    // เกณฑ์วัดข้อ 3 (3.1, 3.2, 3.3 TECO) หรือข้อ 4 (C02.2) ประเมินจาก % ปิดจำนวนงาน -> รถวิ่งแถบล่าง
    const isJobBasedCriteria = (crit) => {
      if (!crit || crit === 'ALL') return false;
      const c = String(crit).replace(/\s+/g, '');
      return c.includes('3.1') || c.includes('3.2') || c.includes('3.3') ||
        c.includes('TECO') || c.includes('ข้อ3') || c.includes('ข้อ4') ||
        c.includes('4') || c.includes('C02.2') || c.includes('C04');
    };

    const isJobCrit = isJobBasedCriteria(currentCrit);
    const runValBar = !isJobCrit;
    const runJobBar = isJobCrit;

    if (wbsBarMainComposite) {
      wbsBarMainComposite.classList.toggle('running', runValBar);
    }
    if (wbsBarJobComposite) {
      wbsBarJobComposite.classList.toggle('running', runJobBar);
    }

    const unitSrc = document.getElementById('kpiAvgUnit');
    const unitTgt = document.getElementById('wbsKpiAvgUnit');
    if (unitSrc && unitTgt) {
      unitTgt.style.display = unitSrc.style.display;
    }

    const targetBadgeSrc = document.getElementById('kpiTargetCircleBadge');
    const targetBadgeTgt = document.getElementById('wbsKpiTargetCircleBadge');
    if (targetBadgeSrc && targetBadgeTgt && targetBadgeSrc.title) {
      targetBadgeTgt.title = targetBadgeSrc.title;
    }

    if (typeof window.renderExecutiveDonutChart === 'function') {
      window.renderExecutiveDonutChart();
    }

    // 6.5 อัปเดตกล่องแสดงวิธีคำนวณ % ปิดงานมูลค่า AUC และ % ปิดจำนวนงาน (สูตร 3 รายการ: %เดิม, %+SAP, %ใหม่ เปิด-ปิดได้ด้วยปุ่ม #btnToggleWbsKpiFormula)
    const valFormulaBox = document.getElementById('wbsKpiValFormulaBox');
    const jobFormulaBox = document.getElementById('wbsKpiJobFormulaBox');
    const showFormulaNow = (() => {
      try { return localStorage.getItem('AUC_WBS_KPI_SHOW_FORMULA_V1') === '1'; } catch (_) { return false; }
    })();

    if (valFormulaBox) {
      const sapPlusAmt = clsdSapAuc > 0 ? `+${fmtMb(clsdSapAuc)}` : fmtMb(clsdSapAuc);
      const sapPlusPct = sapIncPctVal > 0 ? `+${sapIncPctVal.toFixed(2)}%` : `${sapIncPctVal.toFixed(2)}%`;
      const selPlusAmt = selectedCheckboxAuc > 0 ? `+${fmtMb(selectedCheckboxAuc)}` : fmtMb(selectedCheckboxAuc);
      const selPlusPct = selectedIncPctVal > 0 ? `+${selectedIncPctVal.toFixed(2)}%` : `${selectedIncPctVal.toFixed(2)}%`;
      const updValTag = exemptCount > 0 ? '(หักยกเว้น)' : (Math.abs(netTotalVal - baseTotalVal) >= 0.01 ? '(update)' : '(รวมเดิม)');

      const selRowHtml = selectedCheckboxCount > 0 ? `
        <div class="formula-grid-row is-sel" title="ส่วนที่เลือก (Checkbox): ${fmtBaht(selectedCheckboxAuc)} ÷ ${fmtBaht(netTotalVal)} บาท = ${selPlusPct}">
          <span class="formula-tag tag-sel">%+ที่เลือก</span>
          <span class="formula-expr">${selPlusAmt} ÷ ${fmtMb(netTotalVal)} ลบ. <span class="formula-denom-tag is-upd">${updValTag}</span></span>
          <span class="formula-res res-sel">= ${selPlusPct}</span>
        </div>` : '';

      const exemptValRowHtml = exemptCount > 0 ? `
        <div class="formula-grid-row is-exempt" title="หักยกเว้นเกณฑ์ ${fmtInt(exemptCount)} งาน (${fmtBaht(exemptAuc)} บาท) จาก ${fmtBaht(rawNetTotalVal)} บาท คงเหลือตัวหาร ${fmtBaht(netTotalVal)} บาท (ผลทำให้ % เพิ่มขึ้น +${exemptBoostPctVal.toFixed(2)}%)">
          <span class="formula-tag tag-exempt">ยกเว้นเกณฑ์</span>
          <span class="formula-expr">-${fmtMb(exemptAuc)} ÷ ${fmtMb(netTotalVal)} ลบ. <span class="formula-denom-tag is-upd">${updValTag}</span></span>
          <span class="formula-res res-exempt">= +${exemptBoostPctVal.toFixed(2)}%</span>
        </div>` : '';

      valFormulaBox.innerHTML = `
        <div class="formula-grid">
          <div class="formula-grid-row" title="ฐานเดิม: ${fmtBaht(baseClosedVal)} ÷ ${fmtBaht(baseTotalVal)} บาท = ${basePctVal.toFixed(2)}%">
            <span class="formula-tag tag-base">%เดิม</span>
            <span class="formula-expr">${fmtMb(baseClosedVal)} ÷ ${fmtMb(baseTotalVal)} ลบ. <span class="formula-denom-tag is-base">(เดิม)</span></span>
            <span class="formula-res">= ${basePctVal.toFixed(2)}%</span>
          </div>
          <div class="formula-grid-row is-sap" title="SAP (${sapTargetStatus}): ${fmtBaht(clsdSapAuc)} ÷ ${fmtBaht(netTotalVal)} บาท = ${sapPlusPct}">
            <span class="formula-tag tag-sap">%+SAP</span>
            <span class="formula-expr">${sapPlusAmt} ÷ ${fmtMb(netTotalVal)} ลบ. <span class="formula-denom-tag is-upd">${updValTag}</span></span>
            <span class="formula-res res-sap">= ${sapPlusPct}</span>
          </div>
          ${selRowHtml}
          ${exemptValRowHtml}
          <div class="formula-grid-row is-new" title="สุทธิใหม่: ${fmtBaht(netClosedVal)} ÷ ${fmtBaht(netTotalVal)} บาท = ${netPctVal.toFixed(2)}%">
            <span class="formula-tag tag-new">%ใหม่</span>
            <span class="formula-expr">${fmtMb(netClosedVal)} ÷ ${fmtMb(netTotalVal)} ลบ. <span class="formula-denom-tag is-upd">${updValTag}</span></span>
            <span class="formula-res res-new">= ${netPctVal.toFixed(2)}%</span>
          </div>
        </div>
      `;
      valFormulaBox.style.display = showFormulaNow ? 'block' : 'none';
    }

    if (jobFormulaBox) {
      const sapPlusJobs = clsdSapCount > 0 ? `+${fmtInt(clsdSapCount)}` : fmtInt(clsdSapCount);
      const sapPlusJobPct = sapIncPctJobs > 0 ? `+${sapIncPctJobs.toFixed(2)}%` : `${sapIncPctJobs.toFixed(2)}%`;
      const selPlusJobs = selectedCheckboxCount > 0 ? `+${fmtInt(selectedCheckboxCount)}` : fmtInt(selectedCheckboxCount);
      const selPlusJobPct = selectedIncPctJobs > 0 ? `+${selectedIncPctJobs.toFixed(2)}%` : `${selectedIncPctJobs.toFixed(2)}%`;
      const jobBaseCount = baseTotalJobs || rawNetTotalJobs;
      const updJobTag = exemptCount > 0 ? '(หักยกเว้น)' : (netTotalJobs !== jobBaseCount ? '(update)' : '(รวมเดิม)');
      const denomClass = (exemptCount > 0 || netTotalJobs !== jobBaseCount) ? 'is-upd' : 'is-base';

      const selJobRowHtml = selectedCheckboxCount > 0 ? `
        <div class="formula-grid-row is-sel">
          <span class="formula-tag tag-sel">%+ที่เลือก</span>
          <span class="formula-expr">${selPlusJobs} ÷ ${fmtInt(netTotalJobs)} งาน <span class="formula-denom-tag ${denomClass}">${updJobTag}</span></span>
          <span class="formula-res res-sel">= ${selPlusJobPct}</span>
        </div>` : '';

      const exemptJobRowHtml = exemptCount > 0 ? `
        <div class="formula-grid-row is-exempt" title="หักยกเว้นเกณฑ์ ${fmtInt(exemptCount)} งาน จาก ${fmtInt(rawNetTotalJobs)} งาน คงเหลือตัวหาร ${fmtInt(netTotalJobs)} งาน (ผลทำให้ % เพิ่มขึ้น +${exemptBoostPctJobs.toFixed(2)}%)">
          <span class="formula-tag tag-exempt">ยกเว้นเกณฑ์</span>
          <span class="formula-expr">-${fmtInt(exemptCount)} ÷ ${fmtInt(netTotalJobs)} งาน <span class="formula-denom-tag ${denomClass}">${updJobTag}</span></span>
          <span class="formula-res res-exempt">= +${exemptBoostPctJobs.toFixed(2)}%</span>
        </div>` : '';

      jobFormulaBox.innerHTML = `
        <div class="formula-grid">
          <div class="formula-grid-row">
            <span class="formula-tag tag-base">%เดิม</span>
            <span class="formula-expr">${fmtInt(baseClosedJobs)} ÷ ${fmtInt(jobBaseCount)} งาน <span class="formula-denom-tag is-base">(เดิม)</span></span>
            <span class="formula-res">= ${basePctJobs.toFixed(2)}%</span>
          </div>
          <div class="formula-grid-row is-sap">
            <span class="formula-tag tag-sap">%+SAP</span>
            <span class="formula-expr">${sapPlusJobs} ÷ ${fmtInt(netTotalJobs)} งาน <span class="formula-denom-tag ${denomClass}">${updJobTag}</span></span>
            <span class="formula-res res-sap">= ${sapPlusJobPct}</span>
          </div>
          ${selJobRowHtml}
          ${exemptJobRowHtml}
          <div class="formula-grid-row is-new">
            <span class="formula-tag tag-new">%ใหม่</span>
            <span class="formula-expr">${fmtInt(netClosedJobs)} ÷ ${fmtInt(netTotalJobs)} งาน <span class="formula-denom-tag ${denomClass}">${updJobTag}</span></span>
            <span class="formula-res res-new">= ${netPctJobs.toFixed(2)}%</span>
          </div>
        </div>
      `;
      jobFormulaBox.style.display = showFormulaNow ? 'block' : 'none';
    }
  };

  window.setWbsKpiTargetMonth = function (mNum, forceSelect) {
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    const sapFiltered = getFilteredWbsData(false, true, true, true);
    const { availableMonths } = resolveWbsTargetMonthsState(sapFiltered, currentCrit);
    const targetM = (availableMonths || []).find(m => m.monthNum === mNum);
    if (!forceSelect && targetM && targetM.isAchieved) return; // Month already achieved, cannot select from button unless forced

    wbsState.kpiTargetMonth = mNum;
    wbsState.kpiTargetMonthForced = Boolean(forceSelect && targetM && targetM.isAchieved);
    const excludedSap = getExcludedSapForCriteria(currentCrit);
    renderWbsTargetComparisonSection(sapFiltered, currentCrit, excludedSap);
    if (typeof updateWbsFloatingSelection === 'function') {
      updateWbsFloatingSelection();
    }
  };

  /**
   * Render 4 KPI Stat Cards
   */
  function renderWbsStatCards(filtered, totalRawCount) {
    // 1. Total Jobs
    const totalEl = document.getElementById('wbsStatTotalJobs');
    const totalSubEl = document.getElementById('wbsStatTotalJobsSub');
    if (totalEl) totalEl.textContent = filtered.length.toLocaleString('th-TH');
    if (totalSubEl) {
      const pct = totalRawCount > 0 ? ((filtered.length / totalRawCount) * 100).toFixed(1) : '0';
      totalSubEl.textContent = `คิดเป็น ${pct}% จากงานทั้งหมด ${totalRawCount.toLocaleString('th-TH')} รายการ`;
    }

    // 2. Distinct Impacted Offices
    const officesSet = new Set(filtered.map(i => i.office).filter(Boolean));
    const officesEl = document.getElementById('wbsStatTotalOffices');
    const officesSubEl = document.getElementById('wbsStatTotalOfficesSub');
    if (officesEl) officesEl.textContent = `${officesSet.size} หน่วยงาน`;
    if (officesSubEl) {
      officesSubEl.textContent = `กระจายอยู่ใน ${new Set(filtered.map(i => i.province).filter(Boolean)).size} จังหวัด/กอง`;
    }

    // 3. Responsible Engineers
    const engSet = new Set(filtered.map(i => i.engineer).filter(Boolean));
    const engEl = document.getElementById('wbsStatTotalEngineers');
    const engSubEl = document.getElementById('wbsStatTotalEngineersSub');
    if (engEl) engEl.textContent = `${engSet.size} คน`;
    if (engSubEl) {
      const deptSet = new Set(filtered.map(i => i.department).filter(Boolean));
      engSubEl.textContent = `สังกัด ${deptSet.size} แผนก/หมวด`;
    }

    // 4. Budget Breakdown
    const bRow = document.getElementById('wbsStatBudgetBreakdown');
    if (bRow) {
      let cCount = 0, iCount = 0, pCount = 0, c02Count = 0, otherCount = 0;
      filtered.forEach(item => {
        const b = (item.budget || '').toUpperCase();
        if (b.includes('C02')) c02Count++;
        else if (b.includes('C.1') || b.includes('C')) cCount++;
        else if (b.includes('I')) iCount++;
        else if (b.includes('P')) pCount++;
        else otherCount++;
      });

      bRow.innerHTML = `
        <span class="budget-pill pill-c" title="งบ C.1">C.1: <strong>${cCount.toLocaleString('th-TH')}</strong></span>
        <span class="budget-pill pill-i" title="งบ I">I: <strong>${iCount.toLocaleString('th-TH')}</strong></span>
        <span class="budget-pill pill-p" title="งบ P">P: <strong>${pCount.toLocaleString('th-TH')}</strong></span>
        ${c02Count > 0 ? `<span class="budget-pill pill-c02" title="งบ C02.2">C02: <strong>${c02Count.toLocaleString('th-TH')}</strong></span>` : ''}
      `;
    }
  }

  /**
   * Update กอง/กฟฟ. Dropdown Filter Options
   */
  function updateWbsOfficeDropdown(records) {
    const select = document.getElementById('wbsOfficeFilterSelect');
    if (!select) return;

    const currentVal = wbsState.office || 'ALL';
    const offCounts = {};
    (records || []).forEach(item => {
      const off = (item.office || '').trim();
      if (off) offCounts[off] = (offCounts[off] || 0) + 1;
    });

    const sortedOffs = Object.keys(offCounts).sort((a, b) => a.localeCompare(b, 'th'));

    let html = `<option value="ALL">ทุกหน่วยงาน (ทั้งหมด ${sortedOffs.length})</option>`;
    sortedOffs.forEach(off => {
      const selected = (off === currentVal) ? 'selected' : '';
      html += `<option value="${escapeHtml(off)}" ${selected}>${escapeHtml(off)} (${offCounts[off]})</option>`;
    });

    select.innerHTML = html;
  }

  /**
   * Update Responsible Engineer Dropdown Filter Options
   */
  function updateWbsEngineerDropdown(filtered) {
    const select = document.getElementById('wbsEngineerFilterSelect');
    if (!select) return;

    const currentVal = wbsState.engineer;
    const engCounts = {};
    filtered.forEach(item => {
      const eng = item.engineer;
      if (eng) engCounts[eng] = (engCounts[eng] || 0) + 1;
    });

    const sortedEngs = Object.keys(engCounts).sort((a, b) => a.localeCompare(b, 'th'));

    let html = `<option value="ALL">ทุกคน (ทั้งหมด ${sortedEngs.length})</option>`;
    sortedEngs.forEach(eng => {
      const selected = (eng === currentVal) ? 'selected' : '';
      html += `<option value="${escapeHtml(eng)}" ${selected}>${escapeHtml(eng)} (${engCounts[eng]})</option>`;
    });

    select.innerHTML = html;
  }

  /**
   * Update Plan Close Dropdown Filter Options (File 06 Google Sheet)
   */
  function updateWbsPlanCloseDropdown(filtered) {
    const select = document.getElementById('wbsPlanCloseFilterSelect');
    if (!select) return;

    const currentVal = wbsState.planClose || 'ALL';
    const planCounts = {};
    let emptyCount = 0;
    let notInSheetCount = 0;

    filtered.forEach(item => {
      if (item.notFoundInSheet) {
        notInSheetCount++;
      }
      const p = (item.planClose || '').trim();
      if (!p) {
        emptyCount++;
      } else {
        const parts = p.split(/,\s*/);
        parts.forEach(part => {
          const pt = part.trim();
          if (pt) planCounts[pt] = (planCounts[pt] || 0) + 1;
        });
      }
    });

    const sortedPlans = Object.keys(planCounts).sort((a, b) => a.localeCompare(b, 'th'));

    let html = `<option value="ALL">ทุกแผนปิดงาน (ทั้งหมด ${sortedPlans.length})</option>`;
    if (notInSheetCount > 0) {
      const selected = (currentVal === 'NOT_IN_SHEET') ? 'selected' : '';
      html += `<option value="NOT_IN_SHEET" ${selected} style="color:#EF4444; font-weight:700;">❌ ไม่พบใน Google Sheet (${notInSheetCount.toLocaleString('th-TH')})</option>`;
    }
    if (emptyCount > 0) {
      const selected = (currentVal === 'EMPTY') ? 'selected' : '';
      html += `<option value="EMPTY" ${selected}>ยังไม่มีแผนปิดงาน (${emptyCount.toLocaleString('th-TH')})</option>`;
    }
    sortedPlans.forEach(plan => {
      const selected = (plan === currentVal) ? 'selected' : '';
      html += `<option value="${escapeHtml(plan)}" ${selected}>${escapeHtml(plan)} (${planCounts[plan].toLocaleString('th-TH')})</option>`;
    });

    select.innerHTML = html;
  }

  /**
   * Render Column Visibility Dropdown Checkbox List (Grouped or Order View, Searchable, Reorderable)
   */
  function renderWbsColDropdownList(searchQuery) {
    const listEl = document.getElementById('wbsColCheckboxList');
    const badgeEl = document.getElementById('wbsColCountBadge');
    if (!listEl) return;

    const q = (searchQuery !== undefined ? searchQuery : (wbsState.colSearchQuery || '')).trim().toLowerCase();
    const orderedDefs = getOrderedColDefs();

    let totalActiveCount = 0;
    orderedDefs.forEach(col => {
      if (wbsState.visibleColumns[col.id]) totalActiveCount++;
    });
    if (badgeEl) {
      badgeEl.textContent = `${totalActiveCount}/${WBS_COL_DEFS.length}`;
    }

    let html = '';

    const matchCol = c => {
      if (!q) return true;
      const tag = c.group === 'custom' ? 'custom' : (c.group === '03' ? '03 wbs' : (c.group === '05_cn41' ? '05 cn41' : (c.group === '06_cn41' ? '06 cn41 auc' : (c.group === '06_sheet' ? 'g-sheet sheet' : '04 zbudr'))));
      return c.label.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        tag.includes(q);
    };

    if (wbsState.colViewMode === 'order') {
      // Mode: Display Order (1 to 41)
      const filteredCols = orderedDefs.filter(matchCol);

      html += `
        <div style="padding:0.25rem 0.5rem; font-size:0.75rem; color:var(--text-dim); display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.08); margin-bottom:0.35rem;">
          <span>ลำดับคอลัมน์ในตาราง (ซ้าย ➔ ขวา)</span>
          <span style="font-size:0.7rem; color:var(--sweet-pink, #FF79B8);">ลาก ⠿ หรือกด ▲ ▼ เพื่อเลื่อน</span>
        </div>
      `;

      filteredCols.forEach(col => {
        const isChecked = !!wbsState.visibleColumns[col.id];
        const is03 = col.group === '03';
        const is05 = col.group === '05_cn41';
        const is06 = col.group === '06_cn41';
        const isSheet = col.group === '06_sheet';
        const isCustom = col.group === 'custom';
        const tagClass = isCustom ? 'col-tag-custom' : (is03 ? 'col-tag-03' : (is05 ? 'col-tag-05' : (is06 ? 'col-tag-06-cn41' : (isSheet ? 'col-tag-sheet' : 'col-tag-04'))));
        const tagText = isCustom ? 'CUSTOM' : (is03 ? '03 WBS' : (is05 ? '05 CN41' : (is06 ? '06 CN41' : (isSheet ? 'G-SHEET' : '04 ZBUDR'))));

        const realOrderIdx = orderedDefs.findIndex(c => c.id === col.id);
        const isFirst = realOrderIdx === 0;
        const isLast = realOrderIdx === orderedDefs.length - 1;

        html += `
          <div class="col-check-item" 
               draggable="true"
               ondragstart="window.handleDropdownItemDragStart(event, '${col.id}')"
               ondragover="window.handleDropdownItemDragOver(event, '${col.id}')"
               ondragleave="window.handleDropdownItemDragLeave(event)"
               ondrop="window.handleDropdownItemDrop(event, '${col.id}')"
               ondragend="window.handleDropdownItemDragEnd(event)"
               title="${escapeHtml(col.label)} (${tagText}) - ลากหรือกดปุ่มเพื่อเลื่อนลำดับ">
            <div class="col-check-item-left">
              <span class="th-drag-handle" style="font-size:0.75rem;" title="คลิกค้างแล้วลากเพื่อสลับตำแหน่ง">⠿</span>
              <span class="col-order-num-badge">${realOrderIdx + 1}</span>
              <input type="checkbox" data-col-id="${col.id}" ${isChecked ? 'checked' : ''}
                onchange="window.toggleSingleWbsCol('${col.id}', this.checked)">
              <span style="${isChecked ? 'color:var(--text-main); font-weight:600;' : 'color:var(--text-dim);'}">
                ${escapeHtml(col.label)}
              </span>
            </div>
            <div class="col-check-item-right">
              <span class="col-source-tag ${tagClass}">${tagText}</span>
              <div class="col-reorder-btns" onclick="event.stopPropagation();">
                <button type="button" class="btn-col-shift-item" title="เลื่อนขึ้น (ไปทางซ้ายของตาราง)" onclick="window.moveWbsColumnOrder('${col.id}', -1, event)" ${isFirst ? 'disabled' : ''}>▲</button>
                <button type="button" class="btn-col-shift-item" title="เลื่อนลง (ไปทางขวาของตาราง)" onclick="window.moveWbsColumnOrder('${col.id}', 1, event)" ${isLast ? 'disabled' : ''}>▼</button>
              </div>
            </div>
          </div>
        `;
      });
    } else {
      // Mode: Grouped by category (with reorder buttons on each item)
      WBS_COL_GROUPS.forEach(grp => {
        const groupCols = orderedDefs.filter(c => c.group === grp.id);
        const filteredCols = groupCols.filter(matchCol);
        if (!filteredCols.length) return;

        const groupActiveCount = groupCols.filter(c => wbsState.visibleColumns[c.id]).length;
        const allInGroupChecked = groupActiveCount === groupCols.length;

        html += `
          <div class="col-group-header">
            <span>${grp.icon} ${grp.label} <span style="font-size:0.7rem; opacity:0.85; font-weight:normal;">(${groupActiveCount}/${groupCols.length})</span></span>
            <button type="button" class="btn-group-toggle" onclick="window.toggleWbsColGroup('${grp.id}', ${!allInGroupChecked})">
              ${allInGroupChecked ? 'ซ่อนกลุ่มนี้' : 'เลือกทั้งกลุ่ม'}
            </button>
          </div>
        `;

        filteredCols.forEach(col => {
          const isChecked = !!wbsState.visibleColumns[col.id];
          const is03 = col.group === '03';
          const is05 = col.group === '05_cn41';
          const is06 = col.group === '06_cn41';
          const isSheet = col.group === '06_sheet';
          const isCustom = col.group === 'custom';
          const tagClass = isCustom ? 'col-tag-custom' : (is03 ? 'col-tag-03' : (is05 ? 'col-tag-05' : (is06 ? 'col-tag-06-cn41' : (isSheet ? 'col-tag-sheet' : 'col-tag-04'))));
          const tagText = isCustom ? 'CUSTOM' : (is03 ? '03 WBS' : (is05 ? '05 CN41' : (is06 ? '06 CN41' : (isSheet ? 'G-SHEET' : '04 ZBUDR'))));

          const realOrderIdx = orderedDefs.findIndex(c => c.id === col.id);
          const isFirst = realOrderIdx === 0;
          const isLast = realOrderIdx === orderedDefs.length - 1;

          html += `
            <div class="col-check-item" 
                 draggable="true"
                 ondragstart="window.handleDropdownItemDragStart(event, '${col.id}')"
                 ondragover="window.handleDropdownItemDragOver(event, '${col.id}')"
                 ondragleave="window.handleDropdownItemDragLeave(event)"
                 ondrop="window.handleDropdownItemDrop(event, '${col.id}')"
                 ondragend="window.handleDropdownItemDragEnd(event)"
                 title="${escapeHtml(col.label)} (${tagText}) - ลากหรือกดปุ่มเพื่อเลื่อนลำดับ">
              <div class="col-check-item-left">
                <span class="th-drag-handle" style="font-size:0.75rem;" title="คลิกค้างแล้วลากเพื่อสลับตำแหน่ง">⠿</span>
                <span class="col-order-num-badge">${realOrderIdx + 1}</span>
                <input type="checkbox" data-col-id="${col.id}" ${isChecked ? 'checked' : ''}
                  onchange="window.toggleSingleWbsCol('${col.id}', this.checked)">
                <span style="${isChecked ? 'color:var(--text-main); font-weight:600;' : 'color:var(--text-dim);'}">
                  ${escapeHtml(col.label)}
                </span>
              </div>
              <div class="col-check-item-right">
                <span class="col-source-tag ${tagClass}">${tagText}</span>
                <div class="col-reorder-btns" onclick="event.stopPropagation();">
                  <button type="button" class="btn-col-shift-item" title="เลื่อนขึ้น" onclick="window.moveWbsColumnOrder('${col.id}', -1, event)" ${isFirst ? 'disabled' : ''}>▲</button>
                  <button type="button" class="btn-col-shift-item" title="เลื่อนลง" onclick="window.moveWbsColumnOrder('${col.id}', 1, event)" ${isLast ? 'disabled' : ''}>▼</button>
                </div>
              </div>
            </div>
          `;
        });
      });
    }

    listEl.innerHTML = html || '<div style="text-align:center; padding:1.5rem; color:var(--text-dim); font-size:0.8rem;">ไม่พบคอลัมน์ที่ตรงกับคำค้นหา</div>';
    if (badgeEl) {
      badgeEl.textContent = `${totalActiveCount}/${WBS_COL_DEFS.length}`;
    }
  }

  /**
   * Render Table Header (THEAD) dynamically based on visible columns (Drag & Drop + Shift Buttons)
   * ปรับตัวเลขผลรวม/ค่าเฉลี่ย ไปรวมกับเมนูด้านบน th เฉพาะ 5 คอลัมน์ที่ผู้ใช้ระบุในวงกลม:
   * 1. wbs: รวม {N} งาน
   * 2. office: 🏢 {N} กฟฟ.
   * 3. cn41ActualCost: รวม {val} บาท (ป้าย 'รวม' อยู่ด้านบน ตัวเลขอยู่ด้านล่าง สีทอง)
   * 4. pctMatWithdraw: เฉลี่ย {val}% (ป้าย 'เฉลี่ย' อยู่ด้านบน ตัวเลขอยู่ด้านล่าง สีทอง)
   * 5. pctExpenseWithdraw: เฉลี่ย {val}% (ป้าย 'เฉลี่ย' อยู่ด้านบน ตัวเลขอยู่ด้านล่าง สีทอง)
   */
  function renderWbsTableHead(data) {
    const thead = document.getElementById('wbsTableHead');
    if (!thead) return;

    const currentData = data || getFilteredWbsData(false);
    const totalFiltered = currentData.length;

    // 1. Calculate Accumulated Total AUC Value (ผลรวมสะสมมูลค่า AUC ไฟล์ 06, 05, และผลต่าง)
    let totalCn41Cost = 0;
    let totalCn41Cost05 = 0;
    let totalCn41CostInc = 0;

    // 2. Calculate Average % for Materials and Expenses (% เบิกพัสดุ, % เบิก คชจ.)
    let sumMat = 0, countMat = 0;
    let sumExpense = 0, countExpense = 0;

    // Summary counts for offices
    const officesSet = new Set();

    currentData.forEach(item => {
      // AUC Sum (ไฟล์ 06 ล่าสุด)
      const cost = Number(item.cn41ActualCost);
      if (!isNaN(cost)) {
        totalCn41Cost += cost;
      }

      // AUC Sum (ไฟล์ 05 วันเริ่มบัญชี)
      const cost05 = Number(item.cn41Cost05);
      if (!isNaN(cost05)) {
        totalCn41Cost05 += cost05;
      }

      // AUC Difference (06 - 05)
      const costInc = Number(item.cn41CostInc);
      if (!isNaN(costInc)) {
        totalCn41CostInc += costInc;
      }

      // % เบิกพัสดุ
      const rawMat = Number(item.pctMatWithdraw);
      if (!isNaN(rawMat) && item.pctMatWithdraw !== null && item.pctMatWithdraw !== undefined && item.pctMatWithdraw !== '') {
        const valMat = (Math.abs(rawMat) <= 1.0 && rawMat !== 0) ? rawMat * 100 : rawMat;
        sumMat += valMat;
        countMat++;
      }

      // % เบิก คชจ.
      const rawExp = Number(item.pctExpenseWithdraw);
      if (!isNaN(rawExp) && item.pctExpenseWithdraw !== null && item.pctExpenseWithdraw !== undefined && item.pctExpenseWithdraw !== '') {
        const valExp = (Math.abs(rawExp) <= 1.0 && rawExp !== 0) ? rawExp * 100 : rawExp;
        sumExpense += valExp;
        countExpense++;
      }

      if (item.office) officesSet.add(item.office);
    });

    const avgPctMat = countMat > 0 ? (sumMat / countMat) : 0;
    const avgPctExpense = countExpense > 0 ? (sumExpense / countExpense) : 0;

    const isWbsAuth = (typeof window.isWbsEditAuthenticated === 'function')
      ? window.isWbsEditAuthenticated()
      : false;

    const orderedDefs = getOrderedColDefs();
    const visibleOrdered = orderedDefs.filter(col => wbsState.visibleColumns[col.id]);

    let thHtml = '<tr class="wbs-header-row">';
    visibleOrdered.forEach((col) => {
      const isSorted = wbsState.sortCol === col.sortKey;
      const sortClass = isSorted ? (wbsState.sortAsc ? 'sort-active asc' : 'sort-active desc') : '';
      const sortArrow = isSorted ? (wbsState.sortAsc ? ' ▲' : ' ▼') : '';

      let styleStr = 'vertical-align: top; ';
      if (col.width) styleStr += `width:${col.width}; `;
      if (col.minWidth) styleStr += `min-width:${col.minWidth}; `;
      if (col.maxWidth) styleStr += `max-width:${col.maxWidth}; `;
      if (col.align) styleStr += `text-align:${col.align}; `;
      if (col.id === 'id') {
        styleStr += 'width: 38px !important; min-width: 35px !important; max-width: 42px !important; padding-left: 2px !important; padding-right: 2px !important; text-align: center !important; ';
      }

      let justifyStyle = 'align-items: flex-start; text-align: left; justify-content: flex-start;';
      let rowJustify = 'justify-content: flex-start;';
      if (col.align === 'center') {
        justifyStyle = 'align-items: center; text-align: center; justify-content: flex-start;';
        rowJustify = 'justify-content: center;';
      } else if (col.align === 'right') {
        justifyStyle = 'align-items: flex-end; text-align: right; justify-content: flex-start;';
        rowJustify = 'justify-content: flex-end;';
      }

      // Build Header Metric HTML เฉพาะคอลัมน์สำคัญ
      let headerMetricHtml = '';
      if (totalFiltered > 0) {
        switch (col.id) {
          case 'wbs':
            headerMetricHtml = `
              <div class="th-header-metric-badge">
                <span class="th-header-gold-pill" title="จำนวนงาน WBS ทั้งหมด: ${totalFiltered.toLocaleString('th-TH')} งาน">
                  รวม <strong>${totalFiltered.toLocaleString('th-TH')}</strong> งาน
                </span>
              </div>`;
            break;

          case 'office':
            headerMetricHtml = `
              <div class="th-header-metric-badge">
                <span class="th-header-gold-pill" title="จำนวนหน่วยงานทั้งหมด: ${officesSet.size.toLocaleString('th-TH')} กฟฟ.">
                  🏢 <strong>${officesSet.size.toLocaleString('th-TH')}</strong> กฟฟ.
                </span>
              </div>`;
            break;

          case 'cn41ActualCost':
            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-stacked">
                <span class="th-header-type-badge">รวม</span>
                <span class="th-header-gold-val" title="ผลรวมสะสมมูลค่า AUC ทั้งหมด (ไฟล์ 06): ${formatMoney(totalCn41Cost)} บาท">
                  ${formatMoney(totalCn41Cost)}
                </span>
              </div>`;
            break;

          case 'cn41CostInc': {
            const incSign = totalCn41CostInc > 0 ? '+' : '';
            const incColor = totalCn41CostInc > 0 ? '#10B981' : (totalCn41CostInc < 0 ? '#F59E0B' : 'var(--text-muted)');
            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-stacked">
                <span class="th-header-type-badge">รวมเพิ่ม/ลด</span>
                <span class="th-header-gold-val" style="color: ${incColor};" title="ผลรวมมูลค่า AUC ที่เพิ่มขึ้น (06 - 05): ${incSign}${formatMoney(totalCn41CostInc)} บาท">
                  ${incSign}${formatMoney(totalCn41CostInc)}
                </span>
              </div>`;
            break;
          }

          case 'cn41Cost05':
            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-stacked">
                <span class="th-header-type-badge">รวม (05)</span>
                <span class="th-header-cyan-val" style="color: #22D3EE; font-weight: 700;" title="ผลรวมสะสมต้นทุนจริง ไฟล์ 05 (14 ธ.ค. 69): ${formatMoney(totalCn41Cost05)} บาท">
                  ${formatMoney(totalCn41Cost05)}
                </span>
              </div>`;
            break;

          case 'pctMatWithdraw':
            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-stacked">
                <span class="th-header-type-badge">เฉลี่ย</span>
                <span class="th-header-gold-pct" title="ค่าเฉลี่ย % เบิกพัสดุ: ${avgPctMat.toFixed(2)}%">
                  ${avgPctMat.toFixed(2)}%
                </span>
              </div>`;
            break;

          case 'pctExpenseWithdraw':
            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-stacked">
                <span class="th-header-type-badge">เฉลี่ย</span>
                <span class="th-header-gold-pct" title="ค่าเฉลี่ย % เบิก คชจ.: ${avgPctExpense.toFixed(2)}%">
                  ${avgPctExpense.toFixed(2)}%
                </span>
              </div>`;
            break;

          case 'statusSap': {
            const activeSapList = wbsState.tableSapStatuses ? Array.from(wbsState.tableSapStatuses) : [];
            let labelText = 'ทุกสถานะ';
            let btnClass = 'th-sap-dropdown-btn';
            const hasActiveFilter = activeSapList.length > 0;
            if (activeSapList.length === 1) {
              labelText = activeSapList[0];
              btnClass += ' active';
            } else if (activeSapList.length > 1) {
              labelText = `เลือก ${activeSapList.length} สถานะ`;
              btnClass += ' active';
            }

            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-sap-dropdown" onclick="event.stopPropagation()">
                <button type="button" class="${btnClass}" id="btnWbsSapThDropdown" 
                  onclick="window.toggleWbsSapThDropdown(event)" 
                  title="คลิกเพื่อเลือกกรองสถานะ SAP เฉพาะในตารางนี้ (เลือกได้หลายสถานะพร้อมกัน)">
                  <span class="th-sap-btn-text">${escapeHtml(labelText)}</span>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" class="th-sap-btn-arrow">
                    <polygon points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <button type="button" class="btn-th-sap-eraser ${hasActiveFilter ? 'is-active' : ''}" id="btnWbsSapThEraser"
                  onclick="window.clearWbsTableSapFilter(event)"
                  title="ยางลบ ล้างตัวกรองสถานะ SAP ในตาราง (คืนค่าแสดงทุกสถานะ)">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"></path>
                    <path d="M22 21H7"></path>
                    <path d="m5 11 9 9"></path>
                  </svg>
                </button>
              </div>`;
            break;
          }

          case 'planClose': {
            const activePlanList = wbsState.tablePlanCloseStatuses ? Array.from(wbsState.tablePlanCloseStatuses) : [];
            let labelText = 'ทุกงวดบัญชี';
            let btnClass = 'th-sap-dropdown-btn';
            const hasActiveFilter = activePlanList.length > 0;
            if (activePlanList.length === 1) {
              const singleVal = activePlanList[0];
              labelText = singleVal === 'EMPTY' ? 'ยังไม่มีแผน' : singleVal;
              btnClass += ' active';
            } else if (activePlanList.length > 1) {
              labelText = `เลือก ${activePlanList.length} งวด`;
              btnClass += ' active';
            }

            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-sap-dropdown" onclick="event.stopPropagation()">
                <button type="button" class="${btnClass}" id="btnWbsPlanCloseThDropdown" 
                  onclick="window.toggleWbsPlanCloseThDropdown(event)" 
                  title="คลิกเพื่อเลือกกรองงวดบัญชี เฉพาะในตารางนี้ (เลือกได้หลายงวดพร้อมกัน)">
                  <span class="th-sap-btn-text">${escapeHtml(labelText)}</span>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" class="th-sap-btn-arrow">
                    <polygon points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <button type="button" class="btn-th-sap-eraser ${hasActiveFilter ? 'is-active' : ''}" id="btnWbsPlanCloseThEraser"
                  onclick="window.clearWbsTablePlanCloseFilter(event)"
                  title="ยางลบ ล้างตัวกรองงวดบัญชีในตาราง (คืนค่าแสดงทุกงวดบัญชี)">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"></path>
                    <path d="M22 21H7"></path>
                    <path d="m5 11 9 9"></path>
                  </svg>
                </button>
              </div>`;
            break;
          }

          case 'note': {
            headerMetricHtml = `
              <div class="th-header-metric-badge th-header-lock-badge" onclick="event.stopPropagation()">
                <button type="button" class="btn-th-wbs-lock ${isWbsAuth ? 'admin-unlocked' : ''}" id="btnThWbsNoteLock"
                  onclick="window.handleWbsEditLockToggle(event)"
                  title="${isWbsAuth ? 'สิทธิ์ Admin ปลดล็อกแล้ว: สามารถแก้ไขได้ทุกแถว (คลิกเพื่อล็อกกลับ)' : 'ล็อกการแก้ไขแผนงานและหมายเหตุ: คลิกเพื่อกรอก Admin PIN ปลดล็อกทุกแถว'}">
                  <span class="lock-icon">${isWbsAuth ? '🔓' : '🔒'}</span>
                  <span class="lock-text">${isWbsAuth ? 'ปลดล็อกแล้ว (คลิกเพื่อล็อก)' : 'ปลดล็อกแก้ไข'}</span>
                </button>
              </div>`;
            break;
          }

          default:
            headerMetricHtml = '';
            break;
        }
      }

      thHtml += `
        <th style="${styleStr}" class="${sortClass} th-draggable" 
            data-col-id="${col.id}"
            draggable="true"
            ondragstart="window.handleThDragStart(event, '${col.id}')"
            ondragover="window.handleThDragOver(event, '${col.id}')"
            ondragleave="window.handleThDragLeave(event)"
            ondrop="window.handleThDrop(event, '${col.id}')"
            ondragend="window.handleThDragEnd(event)"
            title="ลากเพื่อย้ายตำแหน่งคอลัมน์ หรือคลิกเพื่อเรียงลำดับ (${escapeHtml(col.label)})">
          <div class="th-content-wrapper" style="${justifyStyle}">
            <div class="th-top-row" style="${rowJustify}">
              <div class="th-label-group" onclick="window.sortWbsTable('${col.sortKey}')">
                <span class="th-drag-handle" title="คลิกค้างแล้วลากเพื่อย้ายลำดับคอลัมน์">⠿</span>
                <span class="th-label-text">${escapeHtml(col.label)}</span>
                ${col.id === 'statusSap' ? `<input type="checkbox" id="wbsMasterHeaderCb" class="wbs-sap-row-cb" style="margin-left: 6px; width: 15px; height: 15px; accent-color: #0284C7 !important;" title="เลือก / ปลด ทั้งหมดในชุดข้อมูลที่กรองได้" onclick="event.stopPropagation()" onchange="window.toggleMasterHeaderCheckbox(this.checked)">` : ''}
                <span class="sort-indicator" style="font-size:0.75rem; margin-left:2px; color:var(--pea-gold-400);">${sortArrow}</span>
              </div>
            </div>
            ${col.id === 'statusSap' ? `<div class="th-sub-date-text" style="font-size: 0.70rem; color: #CBD5E1; font-weight: 500; line-height: 1.2; margin: 1px 0 3px 0; text-align: center; white-space: nowrap;" title="วันที่แก้ไขล่าสุดของไฟล์ 04 ZBUDR064: 24 ธ.ค. 2569 เวลา 09:46 น.">แก้ไขล่าสุด: 24 ธ.ค. 69</div>` : ''}
            ${col.id === 'cn41Cost05' ? `<div class="th-sub-date-text" style="font-size: 0.70rem; color: #CBD5E1; font-weight: 500; line-height: 1.2; margin: 1px 0 3px 0; text-align: center; white-space: nowrap;" title="วันที่แก้ไขล่าสุดของไฟล์ 05 CN41: 14 ธ.ค. 2569 เวลา 08:23 น.">แก้ไขล่าสุด: 14 ธ.ค. 69</div>` : ''}
            ${col.id === 'cn41ActualCost' ? `<div class="th-sub-date-text" style="font-size: 0.70rem; color: #CBD5E1; font-weight: 500; line-height: 1.2; margin: 1px 0 3px 0; text-align: center; white-space: nowrap;" title="วันที่แก้ไขล่าสุดของไฟล์ 06 CN41: 24 ธ.ค. 2569 เวลา 11:25 น.">แก้ไขล่าสุด: 24 ธ.ค. 69</div>` : ''}
            ${(col.id === 'planClose' || col.id === 'note') ? `<div class="th-sub-date-text wbs-th-sync-time" style="font-size: 0.70rem; color: #CBD5E1; font-weight: 500; line-height: 1.2; margin: 1px 0 3px 0; text-align: center; white-space: nowrap;" title="เวลาซิงค์ข้อมูลล่าสุดจาก Google Sheet: ${getGoogleSheetFullSyncTimeText()}">${getGoogleSheetSyncTimeText()}</div>` : ''}
            ${headerMetricHtml}
          </div>
        </th>
      `;
    });
    thHtml += '</tr>';

    thead.innerHTML = thHtml;

    // Synchronize Master Header Checkbox state
    const masterCb = document.getElementById('wbsMasterHeaderCb');
    if (masterCb && currentData && currentData.length > 0) {
      const globalState = window.state || {};
      const globalFilters = globalState.filters || {};
      const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
      const excludedSap = getExcludedSapForCriteria(currentCrit);

      const checkable = currentData.filter(i => {
        const sap = i.statusSap || formatSapStatusShort(i.status);
        return !isWbsItemExcludedFromCheckbox(sap, currentCrit) && !(wbsState.exemptWbs && wbsState.exemptWbs.has(i.wbs));
      });
      masterCb.checked = checkable.length > 0 && checkable.every(i => wbsState.selectedWbs.has(i.wbs));
    }
  }

  /**
   * Helper: Build Summary Row Cells (รวม / ค่าเฉลี่ย)
   * 1. รวม/เฉลี่ย ให้แสดงด้านบน ตัวเลข (ป้าย 'รวม' / 'เฉลี่ย' อยู่ด้านบนตัวเลขเด่นชัด)
   * 2. ค่าแถวบนสุด ให้แสดงตลอด ไม่ขึ้นกับปุ่มสไลด์ (Sticky ใต้ Header ใน thead)
   * 3. อักษรสีทอง เด่นชัด (Gold Theme)
   */
  function buildWbsSummaryRowCellsHtml(sortedData, activeCols, position = 'top') {
    const totalFiltered = sortedData.length;
    if (totalFiltered === 0) return '';

    // 1. Calculate Accumulated Total AUC Value (ผลรวมสะสมมูลค่า AUC ไฟล์ 06, 05, และผลต่าง)
    let totalCn41Cost = 0;
    let totalCn41Cost05 = 0;
    let totalCn41CostInc = 0;

    // 2. Calculate Average % for Materials and Expenses (% เบิกพัสดุ, % เบิก คชจ.)
    let sumMat = 0, countMat = 0;
    let sumExpense = 0, countExpense = 0;

    // Summary counts for offices and engineers
    const officesSet = new Set();
    const engSet = new Set();

    sortedData.forEach(item => {
      // AUC Sum (ไฟล์ 06 ล่าสุด)
      const cost = Number(item.cn41ActualCost);
      if (!isNaN(cost)) {
        totalCn41Cost += cost;
      }

      // AUC Sum (ไฟล์ 05 วันเริ่มบัญชี)
      const cost05 = Number(item.cn41Cost05);
      if (!isNaN(cost05)) {
        totalCn41Cost05 += cost05;
      }

      // AUC Difference (06 - 05)
      const costInc = Number(item.cn41CostInc);
      if (!isNaN(costInc)) {
        totalCn41CostInc += costInc;
      }

      // % เบิกพัสดุ
      const rawMat = Number(item.pctMatWithdraw);
      if (!isNaN(rawMat) && item.pctMatWithdraw !== null && item.pctMatWithdraw !== undefined && item.pctMatWithdraw !== '') {
        const valMat = (Math.abs(rawMat) <= 1.0 && rawMat !== 0) ? rawMat * 100 : rawMat;
        sumMat += valMat;
        countMat++;
      }

      // % เบิก คชจ.
      const rawExp = Number(item.pctExpenseWithdraw);
      if (!isNaN(rawExp) && item.pctExpenseWithdraw !== null && item.pctExpenseWithdraw !== undefined && item.pctExpenseWithdraw !== '') {
        const valExp = (Math.abs(rawExp) <= 1.0 && rawExp !== 0) ? rawExp * 100 : rawExp;
        sumExpense += valExp;
        countExpense++;
      }

      if (item.office) officesSet.add(item.office);
      if (item.engineer) engSet.add(item.engineer);
    });

    const avgPctMat = countMat > 0 ? (sumMat / countMat) : 0;
    const avgPctExpense = countExpense > 0 ? (sumExpense / countExpense) : 0;

    const posIcon = position === 'top' ? '▲' : '▼';
    const posBadgeTitle = position === 'top' ? 'แถวสรุปผลรวมและค่าเฉลี่ย (แถวบนสุด)' : 'แถวสรุปผลรวมและค่าเฉลี่ย (แถวล่างสุด)';

    let cellsHtml = '';

    activeCols.forEach(col => {
      switch (col.id) {
        case 'id':
          cellsHtml += `
            <td style="text-align: center; vertical-align: middle; width: 38px !important; min-width: 35px !important; max-width: 42px !important; padding-left: 2px !important; padding-right: 2px !important;">
              <span class="wbs-summary-badge-compact" title="${posBadgeTitle}" style="font-size:0.75rem; color:var(--pea-gold-400); font-weight:700;">
                ${posIcon}
              </span>
            </td>`;
          break;

        case 'wbs':
          cellsHtml += `
            <td style="vertical-align: middle;">
              <div class="wbs-summary-gold-label" title="จำนวนงาน WBS ทั้งหมดที่กรองได้">
                รวม <strong>${totalFiltered.toLocaleString('th-TH')}</strong> งาน
              </div>
            </td>`;
          break;

        case 'office':
          cellsHtml += `
            <td style="vertical-align: middle;">
              <span class="wbs-summary-gold-sub" title="จำนวนหน่วยงานที่เกี่ยวข้อง">
                🏢 <strong>${officesSet.size.toLocaleString('th-TH')}</strong> กฟฟ.
              </span>
            </td>`;
          break;

        case 'engineer':
          cellsHtml += `
            <td style="vertical-align: middle;">
              <span class="wbs-summary-gold-sub" title="จำนวนช่างคุมงานที่เกี่ยวข้อง">
                👷 <strong>${engSet.size.toLocaleString('th-TH')}</strong> คน
              </span>
            </td>`;
          break;

        case 'description':
          cellsHtml += `
            <td style="vertical-align: middle;">
              <div class="wbs-summary-desc" title="สรุปภาพรวมทั้งหมด ${totalFiltered.toLocaleString('th-TH')} รายการ">
                รวมมูลค่า AUC และ % เบิกเฉลี่ย (${totalFiltered.toLocaleString('th-TH')} รายการ)
              </div>
            </td>`;
          break;

        case 'cn41ActualCost':
          // Requirement: ป้าย 'รวม' อยู่ด้านบน ตัวเลขสะสมมูลค่า AUC อยู่ด้านล่าง อักษรสีทองเด่นชัด
          cellsHtml += `
            <td style="text-align: right; vertical-align: middle;">
              <div class="wbs-summary-cell-stacked">
                <span class="wbs-summary-cell-type">รวม</span>
                <span class="wbs-summary-gold-val" title="ผลรวมสะสมมูลค่า AUC ทั้งหมด ไฟล์ 06 (${totalFiltered.toLocaleString('th-TH')} รายการ): ${formatMoney(totalCn41Cost)} บาท">
                  ${formatMoney(totalCn41Cost)}
                </span>
              </div>
            </td>`;
          break;

        case 'cn41CostInc': {
          const incSign = totalCn41CostInc > 0 ? '+' : '';
          const incColor = totalCn41CostInc > 0 ? '#10B981' : (totalCn41CostInc < 0 ? '#F59E0B' : 'var(--text-muted)');
          cellsHtml += `
            <td style="text-align: right; vertical-align: middle;">
              <div class="wbs-summary-cell-stacked">
                <span class="wbs-summary-cell-type">รวมเพิ่ม/ลด</span>
                <span class="wbs-summary-gold-val" style="color: ${incColor};" title="ผลรวมมูลค่า AUC ที่เพิ่มขึ้น (06 - 05) (${totalFiltered.toLocaleString('th-TH')} รายการ): ${incSign}${formatMoney(totalCn41CostInc)} บาท">
                  ${incSign}${formatMoney(totalCn41CostInc)}
                </span>
              </div>
            </td>`;
          break;
        }

        case 'cn41Cost05':
          cellsHtml += `
            <td style="text-align: right; vertical-align: middle;">
              <div class="wbs-summary-cell-stacked">
                <span class="wbs-summary-cell-type">รวม (05)</span>
                <span class="wbs-summary-cyan-val" style="color: #22D3EE; font-weight: 700;" title="ผลรวมสะสมต้นทุนจริง ไฟล์ 05 (${totalFiltered.toLocaleString('th-TH')} รายการ): ${formatMoney(totalCn41Cost05)} บาท">
                  ${formatMoney(totalCn41Cost05)}
                </span>
              </div>
            </td>`;
          break;

        case 'pctMatWithdraw':
          // Requirement: ป้าย 'เฉลี่ย' อยู่ด้านบน ตัวเลขค่าเฉลี่ย % เบิกพัสดุ อยู่ด้านล่าง อักษรสีทองเด่นชัด
          cellsHtml += `
            <td style="text-align: right; vertical-align: middle;">
              <div class="wbs-summary-cell-stacked">
                <span class="wbs-summary-cell-type">เฉลี่ย</span>
                <span class="wbs-summary-gold-pct" title="ค่าเฉลี่ย % เบิกพัสดุ ทั้งหมด (${totalFiltered.toLocaleString('th-TH')} รายการ): ${avgPctMat.toFixed(2)}%">
                  ${avgPctMat.toFixed(2)}%
                </span>
              </div>
            </td>`;
          break;

        case 'pctExpenseWithdraw':
          // Requirement: ป้าย 'เฉลี่ย' อยู่ด้านบน ตัวเลขค่าเฉลี่ย % เบิก คชจ. อยู่ด้านล่าง อักษรสีทองเด่นชัด
          cellsHtml += `
            <td style="text-align: right; vertical-align: middle;">
              <div class="wbs-summary-cell-stacked">
                <span class="wbs-summary-cell-type">เฉลี่ย</span>
                <span class="wbs-summary-gold-pct" title="ค่าเฉลี่ย % เบิก คชจ. ทั้งหมด (${totalFiltered.toLocaleString('th-TH')} รายการ): ${avgPctExpense.toFixed(2)}%">
                  ${avgPctExpense.toFixed(2)}%
                </span>
              </div>
            </td>`;
          break;

        default:
          if (col.isMoney) {
            let colSum = 0;
            sortedData.forEach(it => {
              const v = Number(it[col.id]);
              if (!isNaN(v)) colSum += v;
            });
            cellsHtml += `
              <td style="text-align: right; vertical-align: middle;">
                <div class="wbs-summary-cell-stacked">
                  <span class="wbs-summary-cell-type">รวม</span>
                  <span class="wbs-summary-gold-val" style="font-size: 0.88rem;" title="ผลรวมสะสม ${escapeHtml(col.label)}: ${formatMoney(colSum)} บาท">
                    ${formatMoney(colSum)}
                  </span>
                </div>
              </td>`;
          } else if (col.isPercent) {
            let pSum = 0, pCount = 0;
            sortedData.forEach(it => {
              const raw = Number(it[col.id]);
              if (!isNaN(raw) && it[col.id] !== null && it[col.id] !== undefined && it[col.id] !== '') {
                const val = (Math.abs(raw) <= 1.0 && raw !== 0) ? raw * 100 : raw;
                pSum += val;
                pCount++;
              }
            });
            const pAvg = pCount > 0 ? (pSum / pCount) : 0;
            cellsHtml += `
              <td style="text-align: right; vertical-align: middle;">
                <div class="wbs-summary-cell-stacked">
                  <span class="wbs-summary-cell-type">เฉลี่ย</span>
                  <span class="wbs-summary-gold-pct" style="font-size: 0.88rem;" title="ค่าเฉลี่ย ${escapeHtml(col.label)}: ${pAvg.toFixed(2)}%">
                    ${pAvg.toFixed(2)}%
                  </span>
                </div>
              </td>`;
          } else {
            cellsHtml += `<td style="text-align: center; vertical-align: middle; color: var(--pea-gold-400); opacity: 0.5; font-size: 0.85rem;">-</td>`;
          }
          break;
      }
    });

    return cellsHtml;
  }

  /**
   * Render Master WBS Table (incorporating merged File 03, File 04, and File 05 columns)
   */
  function renderWbsTable(sortedData, totalFiltered) {
    const tbody = document.getElementById('wbsTableBody');
    const rangeEl = document.getElementById('wbsPageRange');
    const filteredCountEl = document.getElementById('wbsFilteredCount');

    if (filteredCountEl) filteredCountEl.textContent = totalFiltered.toLocaleString('th-TH');

    const orderedDefs = getOrderedColDefs();
    const activeCols = orderedDefs.filter(c => wbsState.visibleColumns[c.id]);
    const activeColsCount = activeCols.length || 1;

    if (!totalFiltered) {
      if (tbody) {
        tbody.innerHTML = `
          <tr>
            <td colspan="${activeColsCount}" style="text-align:center; padding: 3rem 1rem; color: var(--text-dim);">
              <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🔍</div>
              <div style="font-size: 1rem; font-weight: 600; color: var(--text-main);">ไม่พบข้อมูลงาน WBS ที่ตรงกับเงื่อนไขตัวกรอง</div>
              <div style="font-size: 0.825rem; margin-top: 0.25rem;">ลองปรับเปลี่ยนตัวกรอง หรือกดปุ่ม "รีเซ็ตตัวกรอง" เพื่อแสดงข้อมูลทั้งหมด</div>
            </td>
          </tr>
        `;
      }
      const topSummaryEl = document.getElementById('wbsTopSummaryRow');
      if (topSummaryEl) topSummaryEl.remove();
      const tfoot = document.getElementById('wbsTableFoot');
      if (tfoot) {
        tfoot.innerHTML = '';
        tfoot.style.display = 'none';
      }
      if (rangeEl) rangeEl.textContent = '0 - 0';
      renderPaginationControls(0, 0, 0);
      return;
    }

    // แสดงรายการทั้งหมดตลอดตามคำสั่งผู้ใช้งาน (ไม่จำกัดจำนวนแถวต่อหน้า)
    wbsState.page = 1;
    const totalPages = 1;
    const startIdx = 0;
    const endIdx = totalFiltered;
    const pageItems = sortedData;

    if (rangeEl) {
      rangeEl.textContent = `1 - ${endIdx.toLocaleString('th-TH')}`;
    }

    // ลบแถวสรุปบนสุดออก (เอาออก 2 แถว ตามที่ผู้ใช้สั่ง โดยย้ายตัวเลขไปรวมกับเมนูหัวตารางด้านบนแล้ว)
    const existingTopSummary = document.getElementById('wbsTopSummaryRow');
    if (existingTopSummary) {
      existingTopSummary.remove();
    }

    // 2. Render Data Rows in tbody (เฉพาะรายการข้อมูลงาน ไม่มีแถวสรุปปะปนใน tbody)
    if (tbody) {
      const globalState = window.state || {};
      const globalFilters = globalState.filters || {};
      const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
      const isWbsAuth = (typeof window.isWbsEditAuthenticated === 'function')
        ? window.isWbsEditAuthenticated()
        : false;
      const editBtnIcon = isWbsAuth ? '<span class="pencil-icon">✏️</span>' : '<span class="lock-icon">🔒</span>';
      const editBtnClass = isWbsAuth ? 'btn-wbs-inline-edit' : 'btn-wbs-inline-edit is-locked';
      const editBtnTitle = isWbsAuth
        ? 'คลิกเพื่อแก้ไขแผนปิดงาน / หมายเหตุ (Google Sheet)'
        : 'เฉพาะผู้ดูแลระบบ: คลิกเพื่อกรอกรหัส Admin PIN ปลดล็อกการแก้ไขทุกแถว';

      // Cancel any in-flight progressive table batch render
      if (_wbsTableRafId) {
        cancelAnimationFrame(_wbsTableRafId);
        _wbsTableRafId = 0;
      }
      const myRenderToken = ++_wbsTableRenderToken;

      const buildWbsRowsChunkHtml = (fromIdx, toIdx) => {
        let rowsHtml = '';
        for (let index = fromIdx; index < toIdx; index++) {
          const item = pageItems[index];
          const rowNo = startIdx + index + 1;
          const wbsCode = escapeHtml(item.wbs);
          const safeWbsAttr = wbsCode.replace(/'/g, "\\'");

          // Budget badge style
          let budgetClass = 'pill-c';
          const b = (item.budget || '').toUpperCase();
          if (b.includes('C02')) budgetClass = 'pill-c02';
          else if (b.includes('I')) budgetClass = 'pill-i';
          else if (b.includes('P')) budgetClass = 'pill-p';

          // Avatar initial
          const engName = item.engineer || '-';
          const engInitial = engName.replace(/^(นาย|นางสาว|นาง|ว่าที่\s*ร\.ต\.|ดร\.)\s*/, '').charAt(0) || 'ช';

          const isExemptRow = wbsState.exemptWbs && wbsState.exemptWbs.has(item.wbs);
          const isRowChecked = !isExemptRow && wbsState.selectedWbs && wbsState.selectedWbs.has(item.wbs);
          let rowHtml = `<tr class="${isRowChecked ? 'wbs-row-checked' : ''}${isExemptRow ? ' wbs-row-exempt' : ''}" data-wbs="${safeWbsAttr}">`;
        activeCols.forEach(col => {
          switch (col.id) {
            case 'id':
              rowHtml += `<td style="text-align: center; color: var(--text-dim); font-size: 0.85rem; width: 38px !important; min-width: 35px !important; max-width: 42px !important; padding-left: 2px !important; padding-right: 2px !important;">${rowNo}</td>`;
              break;
            case 'wbs':
              rowHtml += `<td><span class="wbs-code-val" onclick="window.copyWbsCode('${safeWbsAttr}')" title="กดเพื่อคัดลอกรหัส WBS" style="cursor:pointer;">${wbsCode}</span></td>`;
              break;
            case 'criteria':
              rowHtml += `<td><span class="badge-criteria-pill" title="${escapeHtml(item.criteria)}">${escapeHtml(item.criteria)}</span></td>`;
              break;
            case 'province':
              rowHtml += `<td><span class="badge-province-pill">${escapeHtml(item.province)}</span></td>`;
              break;
            case 'office':
              rowHtml += `<td><span class="badge-office-pill">🏢 <span>${escapeHtml(item.office)}</span></span></td>`;
              break;
            case 'budget':
              rowHtml += `<td style="text-align: center;"><span class="budget-pill ${budgetClass}">${escapeHtml(item.budget)}</span></td>`;
              break;
            case 'engineer':
              rowHtml += `<td><div class="wbs-engineer-text" title="${escapeHtml(item.engineer)}"><span>${escapeHtml(item.engineer || '-')}</span></div></td>`;
              break;
            case 'department':
              rowHtml += `<td><span style="font-size: 0.825rem; color: var(--text-muted);">${escapeHtml(item.department || '-')}</span></td>`;
              break;
            case 'type':
              rowHtml += `<td style="text-align: center;"><span style="font-size: 0.8rem; color: var(--pea-purple-300);">${escapeHtml(item.type || '-')}</span></td>`;
              break;
            case 'description':
              rowHtml += `<td><div style="font-size: 0.85rem; color: var(--text-main); font-weight: 500; min-width: 140px; max-width: 220px; line-height: 1.35; word-break: break-word;" title="${escapeHtml(item.description)}">${escapeHtml(item.description || '-')}</div></td>`;
              break;
            case 'statusSap': {
              const sapVal = item.statusSap || formatSapStatusShort(item.status);
              const badgeClass = getSapBadgeClass(sapVal);
              const isExcluded = isWbsItemExcludedFromCheckbox(sapVal, currentCrit);
              const isExempt = !isExcluded && wbsState.exemptWbs && wbsState.exemptWbs.has(item.wbs);
              const isChecked = !isExcluded && !isExempt && wbsState.selectedWbs && wbsState.selectedWbs.has(item.wbs);
              rowHtml += `<td style="text-align: center;">
                <div class="wbs-sap-cell-wrap">
                  <span class="badge-sap-short ${badgeClass}" title="สถานะ SAP เต็ม: ${escapeHtml(item.status || sapVal)}${isExcluded ? ` (ยกเว้นสถานะ ${escapeHtml(sapVal)} - ไม่แสดง Checkbox)` : ''}">${escapeHtml(sapVal || '-')}</span>
                  ${!isExcluded ? `
                    <span class="wbs-cb-slot${isExempt ? ' is-exempt' : ''}" data-wbs="${escapeHtml(item.wbs)}" ondblclick="event.stopPropagation(); window.toggleWbsRowExempt('${safeWbsAttr}')">
                      ${buildWbsCbSlotInnerHtml(item.wbs, isExempt, isChecked)}
                    </span>
                  ` : ''}
                </div>
              </td>`;
              break;
            }
            case 'status': {
              const fullStatus = item.status || '';
              const badgeClass = getSapBadgeClass(fullStatus);
              rowHtml += `<td><span class="badge-sap-status ${badgeClass}" title="${escapeHtml(fullStatus)}">${escapeHtml(fullStatus || '-')}</span></td>`;
              break;
            }
            case 'level':
              rowHtml += `<td style="text-align: center; font-size: 0.825rem; color: var(--text-dim);">${item.level !== undefined && item.level !== null && item.level !== '' ? item.level : '-'}</td>`;
              break;
            case 'budgetCurrent':
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; font-weight: 600; color: #FDE047;">${formatMoney(item.budgetCurrent)}</td>`;
              break;
            case 'budgetRemain': {
              const remVal = Number(item.budgetRemain);
              const color = remVal > 0 ? '#10B981' : (remVal < 0 ? '#F43F5E' : 'var(--text-muted)');
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; font-weight: 600; color: ${color};">${formatMoney(item.budgetRemain)}</td>`;
              break;
            }
            case 'actTotalCtrl':
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; font-weight: 600; color: #FF79B8;">${formatMoney(item.actTotalCtrl)}</td>`;
              break;
            case 'actMatNoCheck': {
              const nVal = Number(item.actMatNoCheck);
              const color = nVal < 0 ? '#F43F5E' : 'var(--text-muted)';
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; color: ${color};">${formatMoney(item.actMatNoCheck)}</td>`;
              break;
            }
            case 'pctMatWithdraw': {
              const raw = Number(item.pctMatWithdraw);
              const val = isNaN(raw) ? 0 : (Math.abs(raw) <= 1.0 && raw !== 0 ? raw * 100 : raw);
              let color = '#EF4444';
              let bg = 'rgba(239, 68, 68, 0.14)';
              let border = 'rgba(239, 68, 68, 0.35)';

              if (val < 0) {
                // ขาว ติดลบ
                color = '#FFFFFF';
                bg = 'rgba(255, 255, 255, 0.14)';
                border = 'rgba(255, 255, 255, 0.35)';
              } else if (val >= 80) {
                // เขียว >= 80%
                color = '#10B981';
                bg = 'rgba(16, 185, 129, 0.14)';
                border = 'rgba(16, 185, 129, 0.35)';
              } else {
                // แดง < 80%
                color = '#EF4444';
                bg = 'rgba(239, 68, 68, 0.14)';
                border = 'rgba(239, 68, 68, 0.35)';
              }

              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem;">
                <span style="display: inline-block; padding: 2px 8px; border-radius: 6px; font-weight: 600; color: ${color}; background: ${bg}; border: 1px solid ${border}; min-width: 65px; text-align: right;" title="% เบิกพัสดุ: ${val.toFixed(2)}%">
                  ${val.toFixed(2)}%
                </span>
              </td>`;
              break;
            }
            case 'pctExpenseWithdraw': {
              const raw = Number(item.pctExpenseWithdraw);
              const val = isNaN(raw) ? 0 : (Math.abs(raw) <= 1.0 && raw !== 0 ? raw * 100 : raw);
              let color = '#EF4444';
              let bg = 'rgba(239, 68, 68, 0.14)';
              let border = 'rgba(239, 68, 68, 0.35)';

              if (val < 0) {
                // ขาว ติดลบ
                color = '#FFFFFF';
                bg = 'rgba(255, 255, 255, 0.14)';
                border = 'rgba(255, 255, 255, 0.35)';
              } else if (val >= 50) {
                // เขียว >= 50%
                color = '#10B981';
                bg = 'rgba(16, 185, 129, 0.14)';
                border = 'rgba(16, 185, 129, 0.35)';
              } else {
                // แดง < 50%
                color = '#EF4444';
                bg = 'rgba(239, 68, 68, 0.14)';
                border = 'rgba(239, 68, 68, 0.35)';
              }

              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem;">
                <span style="display: inline-block; padding: 2px 8px; border-radius: 6px; font-weight: 600; color: ${color}; background: ${bg}; border: 1px solid ${border}; min-width: 65px; text-align: right;" title="% เบิก คชจ.: ${val.toFixed(2)}%">
                  ${val.toFixed(2)}%
                </span>
              </td>`;
              break;
            }
            // File 06 Columns (CN41 มูลค่า AUC ล่าสุด 27 ต.ค. 69)
            case 'cn41ActualCost':
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; font-weight: 700; color: #38BDF8;" title="มูลค่า AUC ล่าสุด (ไฟล์ 06): ${formatMoney(item.cn41ActualCost)} บาท">${formatMoney(item.cn41ActualCost)}</td>`;
              break;
            // คอลัมน์ใหม่ตามคำสั่งผู้ใช้งาน: มูลค่าAUCที่เพิ่มขึ้น (ไฟล์ 06 ล่าสุด - ไฟล์ 05 วันเริ่มบัญชี)
            case 'cn41CostInc': {
              const incVal = Number(item.cn41CostInc);
              let incColor = 'var(--text-dim)';
              let incSign = '';
              if (!isNaN(incVal)) {
                if (incVal > 0) {
                  incColor = '#10B981'; // เขียว มูลค่าเพิ่มขึ้น
                  incSign = '+';
                } else if (incVal < 0) {
                  incColor = '#F59E0B'; // ส้มอำพัน มูลค่าลดลง
                  incSign = '';
                }
              }
              const displayVal = (!isNaN(incVal) && incVal !== 0) ? (incSign + formatMoney(incVal)) : (incVal === 0 ? '-' : '-');
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; font-weight: 700; color: ${incColor};" title="มูลค่า AUC ที่เพิ่มขึ้น (ไฟล์ 06 - ไฟล์ 05): ${formatMoney(item.cn41CostInc)} บาท">${displayVal}</td>`;
              break;
            }
            // File 05 Columns (CN41 มูลค่า AUC วันเริ่มบัญชี 14 ธ.ค. 69)
            case 'cn41Cost05':
              rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; font-weight: 600; color: #22D3EE;" title="ต้นทุนจริง วันเริ่มบัญชี 14 ธ.ค. 69 (ไฟล์ 05): ${formatMoney(item.cn41Cost05)} บาท">${formatMoney(item.cn41Cost05)}</td>`;
              break;
            case 'cn41ObjDesc':
              rowHtml += `<td><div style="font-size: 0.85rem; color: var(--text-main); font-weight: 500; min-width: 220px; line-height: 1.35;" title="${escapeHtml(item.cn41ObjDesc)}">${escapeHtml(item.cn41ObjDesc || '-')}</div></td>`;
              break;
            case 'cn41Level':
              rowHtml += `<td style="text-align: center; font-size: 0.825rem; color: var(--text-dim);">${escapeHtml(item.cn41Level || '-')}</td>`;
              break;
            case 'cn41Currency':
              rowHtml += `<td style="text-align: center; font-size: 0.8rem; color: var(--text-muted); font-weight: 600;">${escapeHtml(item.cn41Currency || '-')}</td>`;
              break;
            case 'cn41Row':
              rowHtml += `<td style="text-align: center; font-size: 0.825rem; color: var(--text-dim);">${escapeHtml(item.cn41Row || '-')}</td>`;
              break;
            // File 06 Columns (Google Sheet แผนงานแล้วเสร็จ)
            case 'planClose': {
              const isNotFound = item.notFoundInSheet === true;
              const pVal = item.planClose ? item.planClose.trim() : '';
              if (isNotFound) {
                rowHtml += `<td style="text-align: center; background: rgba(220, 38, 38, 0.28) !important; border-top: 1px solid rgba(239, 68, 68, 0.4); border-bottom: 1px solid rgba(239, 68, 68, 0.4); border-left: 2px solid #EF4444;">
                  <div class="wbs-cell-edit-wrap is-center">
                    <span class="badge-plan-not-found" style="background: #DC2626; color: #FFFFFF; font-weight: 700; font-size: 0.72rem; padding: 2px 7px; border-radius: 4px; box-shadow: 0 0 8px rgba(220, 38, 38, 0.45); white-space: nowrap;" title="ไม่พบเลขที่ WBS นี้ใน Google Sheet (ยึดตาม Google Sheet เท่านั้น)">❌ ไม่พบใน Google Sheet</span>
                  </div>
                </td>`;
              } else {
                rowHtml += `<td style="text-align: center;">
                  <div class="wbs-cell-edit-wrap is-center">
                    ${pVal ? `<span class="badge-plan-close" title="${escapeHtml(pVal)}" style="cursor: pointer;" onclick="window.openWbsEditNoteModal('${safeWbsAttr}')">📅 ${escapeHtml(pVal)}</span>` : `<span style="color: var(--text-dim); font-size: 0.8rem;">-</span>`}
                  </div>
                </td>`;
              }
              break;
            }
            case 'note': {
              const isNotFound = item.notFoundInSheet === true;
              const nVal = item.note ? item.note.trim() : '';
              if (isNotFound) {
                rowHtml += `<td style="background: rgba(220, 38, 38, 0.28) !important; border-top: 1px solid rgba(239, 68, 68, 0.4); border-bottom: 1px solid rgba(239, 68, 68, 0.4); border-right: 2px solid #EF4444; text-align: left !important;">
                  <div class="wbs-cell-edit-wrap is-between" style="text-align: left; justify-content: space-between;">
                    <div class="wbs-note-cell" style="flex:1; text-align: left !important; color: #FCA5A5; font-size: 0.78rem; font-weight: 600;" title="ไม่พบเลขที่ WBS นี้ใน Google Sheet (ยึดตาม Google Sheet เท่านั้น)">❌ ไม่พบใน Google Sheet</div>
                    <button type="button" class="${editBtnClass}" onclick="window.openWbsEditNoteModal('${safeWbsAttr}')" title="${editBtnTitle}">
                      ${editBtnIcon}
                    </button>
                  </div>
                </td>`;
              } else {
                rowHtml += `<td style="text-align: left !important;">
                  <div class="wbs-cell-edit-wrap is-between" style="text-align: left; justify-content: space-between;">
                    <div class="wbs-note-cell" style="flex:1; text-align: left !important;" title="${escapeHtml(nVal)}">${escapeHtml(nVal || '-')}</div>
                    <button type="button" class="${editBtnClass}" onclick="window.openWbsEditNoteModal('${safeWbsAttr}')" title="${editBtnTitle}">
                      ${editBtnIcon}
                    </button>
                  </div>
                </td>`;
              }
              break;
            }
            default:
              if (col.isMoney) {
                rowHtml += `<td style="text-align: right; font-family: var(--font-mono, monospace); font-size: 0.85rem; color: var(--text-muted);">${formatMoney(item[col.id])}</td>`;
              } else {
                rowHtml += `<td style="text-align: ${col.align || 'left'}; font-size: 0.85rem;">${escapeHtml(item[col.id] || '-')}</td>`;
              }
              break;
          }
        });
        rowHtml += '</tr>';
        rowsHtml += rowHtml;
        }
        return rowsHtml;
      };

      const FIRST_BATCH_SIZE = 80;
      const NEXT_BATCH_SIZE = 280;
      const totalItemsCount = pageItems.length;

      if (totalItemsCount <= FIRST_BATCH_SIZE) {
        tbody.innerHTML = buildWbsRowsChunkHtml(0, totalItemsCount);
      } else {
        tbody.innerHTML = buildWbsRowsChunkHtml(0, FIRST_BATCH_SIZE);
        let cursor = FIRST_BATCH_SIZE;
        const appendNextChunk = () => {
          _wbsTableRafId = 0;
          if (_wbsTableRenderToken !== myRenderToken) return;
          const pane = document.getElementById('tab-wbs');
          if (pane && !pane.classList.contains('active')) {
            wbsState._dirtyRender = true;
            return;
          }
          const nextEnd = Math.min(cursor + NEXT_BATCH_SIZE, totalItemsCount);
          const tpl = document.createElement('template');
          tpl.innerHTML = buildWbsRowsChunkHtml(cursor, nextEnd);
          tbody.appendChild(tpl.content);
          cursor = nextEnd;
          if (cursor < totalItemsCount) {
            _wbsTableRafId = requestAnimationFrame(appendNextChunk);
          } else {
            if (window.updateWbsLeftScrollbar) window.updateWbsLeftScrollbar();
            if (window.updateWbsEditLockUI) window.updateWbsEditLockUI();
          }
        };
        _wbsTableRafId = requestAnimationFrame(appendNextChunk);
      }
    }

    // 3. ลบแถวสรุปล่างสุดออก (เอาออก 2 แถว ตามที่ผู้ใช้สั่ง)
    const tfoot = document.getElementById('wbsTableFoot');
    if (tfoot) {
      tfoot.innerHTML = '';
      tfoot.style.display = 'none';
    }

    renderPaginationControls(totalPages, wbsState.page, totalFiltered);

    // Refresh left scrollbar position & floating selection badge
    setTimeout(() => {
      if (window.updateWbsLeftScrollbar) window.updateWbsLeftScrollbar();
      if (window.updateWbsEditLockUI) window.updateWbsEditLockUI();
      if (window.updateWbsFloatingSelection) window.updateWbsFloatingSelection();
    }, 40);
  }

  /**
   * Render Pagination Buttons
   */
  function renderPaginationControls(totalPages, currentPage, totalCount) {
    const controls = document.getElementById('wbsPaginationControls');
    const infoText = document.getElementById('wbsPaginationInfoText');

    if (infoText) {
      if (typeof totalCount === 'number') {
        infoText.textContent = totalCount > 0 ? `แสดงทั้งหมด ${totalCount.toLocaleString('th-TH')} รายการ` : 'ไม่พบรายการ';
      } else {
        infoText.textContent = totalPages > 0 ? `หน้า ${currentPage} จากทั้งหมด ${totalPages} หน้า` : 'ไม่มีหน้า';
      }
    }

    if (!controls) return;
    if (totalPages <= 1) {
      controls.innerHTML = '';
      return;
    }

    let html = '';

    // Previous Button
    html += `<button type="button" class="wbs-page-btn" onclick="window.changeWbsPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>&laquo; ก่อนหน้า</button>`;

    // Page number window
    const maxBtns = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxBtns / 2));
    let endPage = Math.min(totalPages, startPage + maxBtns - 1);
    if (endPage - startPage + 1 < maxBtns) {
      startPage = Math.max(1, endPage - maxBtns + 1);
    }

    if (startPage > 1) {
      html += `<button type="button" class="wbs-page-btn" onclick="window.changeWbsPage(1)">1</button>`;
      if (startPage > 2) html += `<span style="color:var(--text-dim); padding:0 3px;">...</span>`;
    }

    for (let p = startPage; p <= endPage; p++) {
      html += `<button type="button" class="wbs-page-btn ${p === currentPage ? 'active' : ''}" onclick="window.changeWbsPage(${p})">${p}</button>`;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) html += `<span style="color:var(--text-dim); padding:0 3px;">...</span>`;
      html += `<button type="button" class="wbs-page-btn" onclick="window.changeWbsPage(${totalPages})">${totalPages}</button>`;
    }

    // Next Button
    html += `<button type="button" class="wbs-page-btn" onclick="window.changeWbsPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>ถัดไป &raquo;</button>`;

    controls.innerHTML = html;
  }

  /**
   * Render WBS Visual Analytics Charts
   */
  function renderWbsCharts(filtered) {
    renderTopOfficesChart(filtered || []);
  }

  /**
   * Helper: Classify item status into SAP Category (CLSD, TECO, REL)
   */
  function getItemSapCategory(item) {
    const sap = String(item.statusSap || item.status || '').toUpperCase().trim();
    if (sap.startsWith('CLSD') || sap.includes('CLSD')) return 'CLSD';
    if (sap.startsWith('TECO') || sap.includes('TECO')) return 'TECO';
    if (sap.startsWith('REL') || sap.includes('REL')) return 'REL';
    return 'REL';
  }

  let cachedWbsStripePattern = null;
  function getWbsStripePattern(ctx) {
    if (!cachedWbsStripePattern) {
      const patCanvas = document.createElement('canvas');
      patCanvas.width = 10;
      patCanvas.height = 10;
      const pctx = patCanvas.getContext('2d');
      pctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
      pctx.lineWidth = 2.0;
      pctx.beginPath();
      pctx.moveTo(0, 10);
      pctx.lineTo(10, 0);
      pctx.moveTo(-5, 5);
      pctx.lineTo(5, -5);
      pctx.moveTo(5, 15);
      pctx.lineTo(15, 5);
      pctx.stroke();
      cachedWbsStripePattern = ctx.createPattern(patCanvas, 'repeat');
    }
    return cachedWbsStripePattern;
  }

  /**
   * Helper: Draw rounded rectangle segment on canvas (ใช้ Path2D และ Stripe Pattern ให้ลายอยู่ในแท่ง 100% ไม่ล้นเกินออกนอกกราฟ)
   */
  function drawCanvasBarSegment(ctx, x, y, w, h, fillStyle, strokeStyle, roundTop, roundBottom, hasPattern = false, strokeWidth = 1) {
    if (w <= 0 || h <= 0) return;
    const r = Math.min(4, w / 2, h / 2);
    const rT = roundTop ? r : 0;
    const rB = roundBottom ? r : 0;

    const p = new Path2D();
    if (p.roundRect) {
      p.roundRect(x, y, w, h, [rT, rT, rB, rB]);
    } else {
      p.moveTo(x + rT, y);
      p.lineTo(x + w - rT, y);
      if (rT > 0) p.quadraticCurveTo(x + w, y, x + w, y + rT);
      else p.lineTo(x + w, y);

      p.lineTo(x + w, y + h - rB);
      if (rB > 0) p.quadraticCurveTo(x + w, y + h, x + w - rB, y + h);
      else p.lineTo(x + w, y + h);

      p.lineTo(x + rB, y + h);
      if (rB > 0) p.quadraticCurveTo(x, y + h, x, y + h - rB);
      else p.lineTo(x, y + h);

      p.lineTo(x + rT);
      if (rT > 0) p.quadraticCurveTo(x, y, x + rT, y);
      else p.lineTo(x, y);
      p.closePath();
    }

    // 1. ระบายสีพื้นหลัก (Base Gradient)
    ctx.fillStyle = fillStyle;
    ctx.fill(p);

    // 2. ระบายลายทางเฉียง 45 องศาลงบน Path ของแท่งโดยตรง (รับประกันลายอยู่ในแท่ง 100% ไม่ล้นเกินออกนอกกราฟ)
    if (hasPattern) {
      const pat = getWbsStripePattern(ctx);
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fill(p);
      }
    }

    // 3. วาดเส้นขอบมนรอบแท่ง
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = strokeWidth || 1;
      ctx.stroke(p);
    }
  }

  // Active chart cached state for hover & resize
  let activeWbsTopOffices = [];
  let wbsChartHoverIdx = -1;
  let wbsChartEventsBound = false;

  /**
   * Set Chart Mode for WBS Offices ('stacked' or 'grouped')
   */
  window.setWbsChartMode = function (mode) {
    wbsState.chartMode = mode || 'stacked';
    const btnStacked = document.getElementById('btnChartModeStacked');
    const btnGrouped = document.getElementById('btnChartModeGrouped');
    if (btnStacked) btnStacked.classList.toggle('active', wbsState.chartMode === 'stacked');
    if (btnGrouped) btnGrouped.classList.toggle('active', wbsState.chartMode === 'grouped');
    const hasSapFilter = (wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.size > 0) || (wbsState.sapStatus && wbsState.sapStatus !== 'ALL');
    const chartFiltered = hasSapFilter ? getFilteredWbsData(true, false) : getFilteredWbsData(true, true);
    renderTopOfficesChart(chartFiltered);
  };

  /**
   * Toggle Total AUC Line Overlay on Offices Combo Chart (Right Y-Axis: ล้านบาท)
   * Protected by Admin PIN (225588) until unlocked in current session
   */
  window.toggleWbsAucLine = function (forceVal, silent) {
    if (forceVal !== false && typeof window.isWbsAucLinesAuthenticated === 'function' && !window.isWbsAucLinesAuthenticated()) {
      if (typeof window.openAdminPinModal === 'function') {
        window.openAdminPinModal('wbs_auc_lines', 'auc');
      }
      return;
    }

    wbsState.showAucLine = (typeof forceVal === 'boolean') ? forceVal : !wbsState.showAucLine;

    const btn = document.getElementById('wbsOfficeChartAucLineBtn');
    if (btn) {
      btn.classList.toggle('active', wbsState.showAucLine);
      btn.setAttribute('aria-pressed', wbsState.showAucLine ? 'true' : 'false');
    }

    const canvas = document.getElementById('wbsOfficesBarChart');
    if (canvas && activeWbsTopOffices.length) {
      drawTopOfficesCanvas(canvas, activeWbsTopOffices, wbsState.chartMode || 'stacked', wbsChartHoverIdx, null);
    } else {
      const hasSapFilter = (wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.size > 0) || (wbsState.sapStatus && wbsState.sapStatus !== 'ALL');
      const chartFiltered = hasSapFilter ? getFilteredWbsData(true, false) : getFilteredWbsData(true, true);
      renderTopOfficesChart(chartFiltered);
    }

    if (!silent && window.showToast) {
      window.showToast(
        wbsState.showAucLine ? 'แสดงเส้นกราฟมูลค่า AUC รวม (แกนขวา: ล้านบาท)' : 'ซ่อนเส้นกราฟมูลค่า AUC รวม',
        'info'
      );
    }
  };

  /**
   * Toggle Average AUC per Job Line Overlay on Offices Combo Chart (หน่วย: ล้านบาท/งาน)
   * Protected by Admin PIN (225588) until unlocked in current session
   */
  window.toggleWbsAvgAucLine = function (forceVal, silent) {
    if (forceVal !== false && typeof window.isWbsAucLinesAuthenticated === 'function' && !window.isWbsAucLinesAuthenticated()) {
      if (typeof window.openAdminPinModal === 'function') {
        window.openAdminPinModal('wbs_auc_lines', 'avg');
      }
      return;
    }

    wbsState.showAvgAucLine = (typeof forceVal === 'boolean') ? forceVal : !wbsState.showAvgAucLine;

    const btn = document.getElementById('wbsOfficeChartAvgAucLineBtn');
    if (btn) {
      btn.classList.toggle('active', wbsState.showAvgAucLine);
      btn.setAttribute('aria-pressed', wbsState.showAvgAucLine ? 'true' : 'false');
    }

    const canvas = document.getElementById('wbsOfficesBarChart');
    if (canvas && activeWbsTopOffices.length) {
      drawTopOfficesCanvas(canvas, activeWbsTopOffices, wbsState.chartMode || 'stacked', wbsChartHoverIdx, null);
    } else {
      const hasSapFilter = (wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.size > 0) || (wbsState.sapStatus && wbsState.sapStatus !== 'ALL');
      const chartFiltered = hasSapFilter ? getFilteredWbsData(true, false) : getFilteredWbsData(true, true);
      renderTopOfficesChart(chartFiltered);
    }

    if (!silent && window.showToast) {
      window.showToast(
        wbsState.showAvgAucLine ? 'แสดงเส้นค่าเฉลี่ย มูลค่า/งาน (ล้านบาท/งาน)' : 'ซ่อนเส้นค่าเฉลี่ย มูลค่า/งาน',
        'info'
      );
    }
  };

  /**
   * Set Chart Scope for WBS Offices ('all' or 'top10')
   */
  window.setWbsChartScope = function (scope) {
    wbsState.chartScope = scope || 'all';
    const btnAll = document.getElementById('btnChartScopeAll');
    const btnTop10 = document.getElementById('btnChartScopeTop10');
    if (btnAll) btnAll.classList.toggle('active', wbsState.chartScope === 'all');
    if (btnTop10) btnTop10.classList.toggle('active', wbsState.chartScope === 'top10');
    const hasSapFilter = (wbsState.selectedSapStatuses && wbsState.selectedSapStatuses.size > 0) || (wbsState.sapStatus && wbsState.sapStatus !== 'ALL');
    const chartFiltered = hasSapFilter ? getFilteredWbsData(true, false) : getFilteredWbsData(true, true);
    renderTopOfficesChart(chartFiltered);
  };

  /**
   * Helper: Determine exact visual styling, gradient, and glow for SAP Statuses in Bar Chart
   * 1. CLSD: สีเขียว ไล่ระดับสี โดย CLSD F4 เขียวเรืองแสง (เกณฑ์วัด 1, 2, 3, 5 และข้อ 4 หรือตามเป้าหมาย)
   *    และไล่ระดับความเข้มสีตามลำดับอักษรและตัวเลข (F -> E -> D ...)
   * 2. TECO: สีเหลืองเข้ม ตามลำดับอักษร F และตัวเลข ไปจนถึงอ่อน B
   * 3. REL: สีแดง ไล่ระดับตามอักษร และตัวเลข (F, D เข้มจัด/เข้ม -> C กลาง/สด -> B อ่อน)
   */
  function getSapSegmentStyle(sap, currentCrit) {
    const s = String(sap || '').toUpperCase().trim();
    const m = s.match(/^([A-Z]{3,4})\s*([A-Z])?(\d+)?/);
    const cat = m ? m[1] : (s.startsWith('CLSD') ? 'CLSD' : (s.startsWith('TECO') ? 'TECO' : 'REL'));
    const letter = m && m[2] ? m[2] : (s.match(/([A-Z])\s*0*\d*\s*$/) || [])[1] || '';
    const numMatch = s.match(/(\d+)\s*$/);
    const num = numMatch ? parseInt(numMatch[1], 10) : 0;

    const cStr = String(currentCrit || '').trim();
    const isCrit4 = (cStr.includes('ข้อ 4') || cStr.includes('ข้อ4') || cStr.includes('C02.2'));

    // 1. CLSD Group (สีเขียว: CLSD F4/F2 เป็นสีเขียวมีลายทางเฉียง คมชัด สวยงาม ไม่เรืองแสงแปลกตา)
    if (cat === 'CLSD') {
      const isTargetF4 = (s === 'CLSD F4' || s.includes('F4'));
      const isTargetF2 = isCrit4 && (s === 'CLSD F2' || s.includes('F2'));
      if (isTargetF4 || isTargetF2) {
        return {
          bgTop: '#CBFCE6',       // เขียวมิ้นท์พาสเทลสว่าง (ตามรูป 4)
          bgMiddle: '#48D0A2',    // เขียวมิ้นท์สดใส (ตามรูป 4)
          bgBottom: '#10B981',    // เขียวมรกต (ตามรูป 4)
          stroke: '#A1FCDB',      // เส้นขอบสีมิ้นท์สว่างมนสวย (ตามรูป 4)
          strokeWidth: 1.5,
          textColor: '#022C22',  // สีเข้มคมชัด ตัดกับพื้นมิ้นท์ลายเฉียง ชัดเจน 100%
          glow: false,
          hasPattern: true,       // สีเขียวมีลายทางเฉียงตามรูป 4
          label: s,
          cat: 'CLSD'
        };
      }
      if (letter >= 'F') {
        return {
          bgTop: '#059669',       // เขียวหยกสดใส
          bgBottom: '#047857',
          stroke: 'rgba(5, 150, 105, 0.8)',
          textColor: '#FFFFFF',
          glow: false,
          hasPattern: false,
          label: s,
          cat: 'CLSD'
        };
      }
      if (letter === 'E') {
        return {
          bgTop: '#047857',       // เขียวหยกเข้ม
          bgBottom: '#064E3B',
          stroke: 'rgba(4, 120, 87, 0.8)',
          textColor: '#FFFFFF',
          glow: false,
          hasPattern: false,
          label: s,
          cat: 'CLSD'
        };
      }
      return {
        bgTop: '#047857',         // เขียวเข้มจัด
        bgBottom: '#064E3B',
        stroke: 'rgba(4, 120, 87, 0.8)',
        textColor: '#FFFFFF',
        glow: false,
        hasPattern: false,
        label: s,
        cat: 'CLSD'
      };
    }

    // 2. TECO Group (สีเหลืองเข้ม F ไปจนถึงอ่อน B)
    if (cat === 'TECO') {
      if (letter >= 'F') {
        // F4, F2, F0: สีเหลืองเข้มจัด / อำพันทองเข้ม (Dark Golden Amber)
        return {
          bgTop: '#D97706',
          bgBottom: '#B45309',
          stroke: 'rgba(180, 83, 9, 0.85)',
          textColor: '#FFFFFF',
          glow: false,
          label: s,
          cat: 'TECO'
        };
      }
      if (letter === 'E') {
        return {
          bgTop: '#EAB308',
          bgBottom: '#D97706',
          stroke: 'rgba(217, 119, 6, 0.85)',
          textColor: '#FFFFFF',
          glow: false,
          label: s,
          cat: 'TECO'
        };
      }
      if (letter === 'D') {
        // D9, D3, D2: สีเหลืองทองอุ่น (Medium Golden Amber) - TECO D2 มีลายเส้นเหมือน CLSD F4 แต่สีคงเดิม
        const isD2 = (num === 2 || s.includes('D2'));
        const topCol = num >= 5 ? '#F59E0B' : '#FBBF24';
        const botCol = num >= 5 ? '#D97706' : '#F59E0B';
        return {
          bgTop: topCol,
          bgBottom: botCol,
          stroke: isD2 ? '#FDE047' : 'rgba(245, 158, 11, 0.85)',
          strokeWidth: isD2 ? 1.5 : 1,
          textColor: '#451A03',   // สีน้ำตาลเข้ม คอนทราสต์สูงบนเหลือง
          glow: false,
          hasPattern: isD2,       // เพิ่มลายเส้นเฉียงเหมือน CLSD F4 แต่สีเหลืองทองคงเดิม
          label: s,
          cat: 'TECO'
        };
      }
      if (letter === 'C') {
        return {
          bgTop: '#FDE047',
          bgBottom: '#FACC15',
          stroke: 'rgba(234, 179, 8, 0.85)',
          textColor: '#713F12',
          glow: false,
          label: s,
          cat: 'TECO'
        };
      }
      // B หรือต่ำกว่า: สีเหลืองอ่อน (Pale Soft Yellow)
      return {
        bgTop: '#FEF08A',
        bgBottom: '#FDE047',
        stroke: 'rgba(250, 204, 21, 0.85)',
        textColor: '#713F12',
        glow: false,
        label: s,
        cat: 'TECO'
      };
    }

    // 3. REL Group (สีแดง ไล่ระดับตามอักษร และตัวเลข)
    // F (เข้มจัด) -> D (เข้ม) -> C (กลาง/สด) -> B (อ่อน)
    if (letter >= 'F') {
      return {
        bgTop: '#991B1B',         // แดงเข้มจัด / แดงทับทิม
        bgBottom: '#7F1D1D',
        stroke: 'rgba(153, 27, 27, 0.85)',
        textColor: '#FFFFFF',
        glow: false,
        label: s,
        cat: 'REL'
      };
    }
    if (letter === 'D') {
      // D2, D1: แดงเข้ม
      const topCol = num >= 2 ? '#B91C1C' : '#DC2626';
      const botCol = num >= 2 ? '#991B1B' : '#B91C1C';
      return {
        bgTop: topCol,
        bgBottom: botCol,
        stroke: 'rgba(220, 38, 38, 0.85)',
        textColor: '#FFFFFF',
        glow: false,
        label: s,
        cat: 'REL'
      };
    }
    if (letter === 'C') {
      // C9, C6, C5, C4: แดงปานกลาง
      // C3, C2, C1: แดงสดสว่าง (Coral Red) - REL C3 มีลายเส้นเหมือน CLSD F4 แต่สีคงเดิม
      if (num >= 4) {
        return {
          bgTop: '#EF4444',
          bgBottom: '#DC2626',
          stroke: 'rgba(239, 68, 68, 0.85)',
          textColor: '#FFFFFF',
          glow: false,
          label: s,
          cat: 'REL'
        };
      } else {
        const isC3 = (num === 3 || s.includes('C3'));
        return {
          bgTop: '#F87171',
          bgBottom: '#EF4444',
          stroke: isC3 ? '#FCA5A5' : 'rgba(248, 113, 113, 0.85)',
          strokeWidth: isC3 ? 1.5 : 1,
          textColor: '#FFFFFF',
          glow: false,
          hasPattern: isC3,       // เพิ่มลายเส้นเฉียงเหมือน CLSD F4 แต่สีแดงคอรัลคงเดิม
          label: s,
          cat: 'REL'
        };
      }
    }
    // B หรือต่ำกว่า: แดงอ่อน / แดงพาสเทล (Soft Rose Coral)
    return {
      bgTop: '#FCA5A5',
      bgBottom: '#F87171',
      stroke: 'rgba(252, 165, 165, 0.85)',
      textColor: '#7F1D1D',       // สีแดงเข้ม คอนทราสต์สูงมากบนพื้นแดงอ่อน
      glow: false,
      label: s,
      cat: 'REL'
    };
  }

  /**
   * Helper: Rank for stacking order from bottom to top:
   * Bottom: REL (B -> C -> D -> F)
   * Middle: TECO (B -> C -> D -> F)
   * Top: CLSD (E -> F2 -> F4)
   */
  function getSapSegmentOrderRank(sap) {
    const s = String(sap || '').toUpperCase().trim();
    const cat = s.startsWith('CLSD') ? 2 : (s.startsWith('TECO') ? 1 : 0);
    const m = s.match(/\b([A-Z])\s*0*(\d+)\s*$/);
    const letterCode = m ? m[1].charCodeAt(0) : 65; // A=65
    const num = m ? parseInt(m[2], 10) : 0;
    return cat * 10000 + letterCode * 100 + num;
  }

  /**
   * Helper: ดึงรหัสสถานะ SAP เฉพาะประโยคท้าย (เช่น F4, F2, C1, D1, D2, D3, B1 ฯลฯ)
   * ตามคำสั่งผู้ใช้งาน สำหรับแสดงในเซกเมนต์ของกราฟแท่ง
   */
  function getSapSuffix(sap) {
    if (!sap || typeof sap !== 'string') return '';
    const s = sap.trim();
    if (!s) return '';
    // 1. ตรวจหารหัสลงท้ายมาตรฐานตัวอักษร 1 ตัว + ตัวเลข (เช่น C1, F4, F2, D1, D2, E2, B1)
    const m = s.match(/(?:^|\s|\/)+([A-Za-z]\d+)\b/);
    if (m) return m[1].toUpperCase();
    // 2. ตรวจหาตัวอักษร 2 ตัวท้ายที่ไม่ใช่ชื่อกลุ่มหลัก (เช่น F4, C1)
    const mEnd = s.match(/([A-Za-z0-9]{2})\s*$/);
    if (mEnd && !['EL', 'CO', 'SD'].includes(mEnd[1].toUpperCase())) {
      return mEnd[1].toUpperCase();
    }
    // 3. หากมีหลายคำให้เลือกคำสุดท้าย
    const parts = s.split(/\s+/);
    if (parts.length > 1) {
      const last = parts[parts.length - 1].toUpperCase();
      if (!['EL', 'CO', 'SD'].includes(last)) return last;
    }
    return s.toUpperCase();
  }

  /**
   * Helper: จัดสรรความสูงของแต่ละเซกเมนต์สถานะ SAP ในแท่งด้วยอัลกอริทึม Water-filling
   * ให้สัดส่วนความสูงแท่งตรงตามจำนวนงานจริงอย่างแม่นยำ (ดูสัดส่วนให้เห็นชัด)
   * และมีพื้นที่ขั้นต่ำ (minSegH) เพียงพอสำหรับแสดงรหัสสถานะ SAP ประโยคท้ายและตัวเลขจำนวนงาน
   */
  function allocateSegmentHeights(segments, totalBarH, minSegH = 13.5) {
    const k = segments.length;
    if (k === 0) return;
    if (k === 1) {
      segments[0].h = totalBarH;
      return;
    }
    const effMinH = Math.min(minSegH, (totalBarH * 0.94) / k);
    const totalCount = segments.reduce((acc, s) => acc + s.count, 0) || 1;

    let remainingH = totalBarH;
    let remainingCount = totalCount;
    const isClamped = new Array(k).fill(false);

    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < k; i++) {
        if (!isClamped[i]) {
          const rawH = (segments[i].count / remainingCount) * remainingH;
          if (rawH < effMinH) {
            segments[i].h = effMinH;
            remainingH -= effMinH;
            remainingCount -= segments[i].count;
            isClamped[i] = true;
            changed = true;
          }
        }
      }
    }

    for (let i = 0; i < k; i++) {
      if (!isClamped[i]) {
        segments[i].h = Math.max((segments[i].count / remainingCount) * remainingH, effMinH);
      }
    }
  }

  /**
   * Chart: Offices with Remaining WBS Bar Chart (CLSD Green, TECO Yellow, REL Red, Height ~296px)
   */
  function renderTopOfficesChart(filtered) {
    const canvas = document.getElementById('wbsOfficesBarChart');
    if (!canvas) return;

    // Get current criteria for glow rule: ข้อ 1,2,3,5 -> CLSD F4 glow, ข้อ 4 -> CLSD F2/F4 glow
    const globalState = window.state || {};
    const globalFilters = globalState.filters || {};
    const currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');

    // Aggregate by Office with detailed SAP statuses breakdown & AUC cost
    const officeMap = {};
    (filtered || []).forEach(item => {
      const off = (item.office || 'ไม่ระบุ').trim();
      const auc = Number(item.cn41ActualCost) || 0;
      if (!officeMap[off]) {
        officeMap[off] = { office: off, total: 0, auc: 0, clsd: 0, teco: 0, rel: 0, sapDetails: {} };
      }
      officeMap[off].total++;
      officeMap[off].auc += auc;
      const cat = getItemSapCategory(item);
      if (cat === 'CLSD') officeMap[off].clsd++;
      else if (cat === 'TECO') officeMap[off].teco++;
      else officeMap[off].rel++;

      const sapShort = item.statusSap || formatSapStatusShort(item.status) || 'ไม่ระบุ';
      officeMap[off].sapDetails[sapShort] = (officeMap[off].sapDetails[sapShort] || 0) + 1;
    });

    // Sort all offices with remaining jobs descending
    const sortedOffices = Object.values(officeMap)
      .filter(o => o.total > 0)
      .sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        if (b.rel !== a.rel) return b.rel - a.rel;
        if (b.teco !== a.teco) return b.teco - a.teco;
        return a.office.localeCompare(b.office, 'th');
      });

    const isTop10 = wbsState.chartScope === 'top10';
    const displayOffices = isTop10 ? sortedOffices.slice(0, 10) : sortedOffices;

    activeWbsTopOffices = displayOffices;

    if (!displayOffices.length) {
      wbsChartHoverIdx = -1;
      const tooltipEl = document.getElementById('wbsChartTooltip');
      if (tooltipEl) tooltipEl.style.display = 'none';
    }

    // Update Title & Badge: แสดงชื่อสถานะ SAP และมูลค่ารวมเมื่อมีการเลือกสถานะตามคำสั่งผู้ใช้งาน
    const titleEl = document.getElementById('wbsOfficesChartTitle');
    const badgeEl = document.getElementById('wbsOfficesChartCountBadge');
    const aucBadgeEl = document.getElementById('wbsOfficesChartAucBadge');
    const activeSapList = wbsState.selectedSapStatuses ? Array.from(wbsState.selectedSapStatuses) : [];

    if (titleEl) {
      if (activeSapList.length > 0) {
        const sapLabel = activeSapList.length >= 9 ? 'ทุกสถานะ' : activeSapList.join(', ');
        titleEl.textContent = isTop10 ? `10 หน่วยงานที่มีงานสถานะ: ${sapLabel}` : `กอง/กฟฟ. ที่มีงานสถานะ: ${sapLabel}`;
      } else {
        titleEl.textContent = isTop10 ? '10 หน่วยงานที่มีงาน WBS คงเหลือสูงสุด' : 'กอง/กฟฟ. ที่มีงาน WBS คงเหลือ';
      }
    }

    const displayTotalJobs = displayOffices.reduce((acc, cur) => acc + cur.total, 0);
    const displayTotalAuc = displayOffices.reduce((acc, cur) => acc + (cur.auc || 0), 0);

    if (badgeEl) {
      badgeEl.textContent = `${displayOffices.length} หน่วยงาน (คงเหลือ ${displayTotalJobs.toLocaleString('th-TH')} งาน)`;
    }

    if (aucBadgeEl) {
      aucBadgeEl.textContent = `มูลค่ารวม: ฿${formatMoney(displayTotalAuc)}`;
      aucBadgeEl.title = `มูลค่าต้นทุนจริง AUC (จากไฟล์ 06 CN41) รวมของงานที่แสดง: ฿${formatMoney(displayTotalAuc)} บาท (${(displayTotalAuc / 1e6).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ล้านบาท)`;
    }

    // Update Legend Counts: แสดงจำนวนงานคงเหลือแยกตามสถานะ CLSD, TECO, REL
    const sumClsd = displayOffices.reduce((acc, cur) => acc + (cur.clsd || 0), 0);
    const sumTeco = displayOffices.reduce((acc, cur) => acc + (cur.teco || 0), 0);
    const sumRel = displayOffices.reduce((acc, cur) => acc + (cur.rel || 0), 0);

    const elClsdCount = document.getElementById('wbsLegendClsdCount');
    const elTecoCount = document.getElementById('wbsLegendTecoCount');
    const elRelCount = document.getElementById('wbsLegendRelCount');

    if (elClsdCount) elClsdCount.textContent = sumClsd.toLocaleString('th-TH');
    if (elTecoCount) elTecoCount.textContent = sumTeco.toLocaleString('th-TH');
    if (elRelCount) elRelCount.textContent = sumRel.toLocaleString('th-TH');

    // Sync AUC Line & Avg AUC/Job Line toggle buttons visual + Admin PIN lock state
    const isAucLinesUnlocked = (typeof window.isWbsAucLinesAuthenticated === 'function')
      ? window.isWbsAucLinesAuthenticated()
      : false;
    if (!isAucLinesUnlocked) {
      wbsState.showAucLine = false;
      wbsState.showAvgAucLine = false;
    }
    const aucLineBtn = document.getElementById('wbsOfficeChartAucLineBtn');
    if (aucLineBtn) {
      const isAucLineOn = isAucLinesUnlocked && wbsState.showAucLine === true;
      aucLineBtn.classList.toggle('active', isAucLineOn);
      aucLineBtn.setAttribute('aria-pressed', isAucLineOn ? 'true' : 'false');
    }
    const avgAucLineBtn = document.getElementById('wbsOfficeChartAvgAucLineBtn');
    if (avgAucLineBtn) {
      const isAvgLineOn = isAucLinesUnlocked && wbsState.showAvgAucLine === true;
      avgAucLineBtn.classList.toggle('active', isAvgLineOn);
      avgAucLineBtn.setAttribute('aria-pressed', isAvgLineOn ? 'true' : 'false');
    }
    if (typeof window.updateWbsAucLinesLockUI === 'function') {
      window.updateWbsAucLinesLockUI();
    }

    // Bind canvas hover, click & resize events once (เอาตัวเมาเลื่อนแล้วแสดง Popup ออกไปตามคำสั่งผู้ใช้งาน)
    if (!wbsChartEventsBound) {
      wbsChartEventsBound = true;

      canvas.style.cursor = 'pointer';

      canvas.addEventListener('mousemove', function (e) {
        if (!activeWbsTopOffices.length) return;
        const rect = canvas.getBoundingClientRect();
        const padLeft = canvas._wbsPadLeft || 46;
        const padRight = canvas._wbsPadRight || 18;
        const plotW = rect.width - padLeft - padRight;
        const slotW = plotW / activeWbsTopOffices.length;
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const idx = Math.floor((mouseX - padLeft) / slotW);
        if (idx >= 0 && idx < activeWbsTopOffices.length && mouseY >= 8 && mouseY <= (canvas._wbsPlotBottom || (rect.height - 35))) {
          if (wbsChartHoverIdx !== idx) {
            wbsChartHoverIdx = idx;
            drawTopOfficesCanvas(canvas, activeWbsTopOffices, wbsState.chartMode || 'stacked', wbsChartHoverIdx, null);
          }
        } else {
          if (wbsChartHoverIdx !== -1) {
            wbsChartHoverIdx = -1;
            drawTopOfficesCanvas(canvas, activeWbsTopOffices, wbsState.chartMode || 'stacked', -1, null);
          }
        }
      });

      canvas.addEventListener('click', function (e) {
        if (!activeWbsTopOffices.length) return;
        const rect = canvas.getBoundingClientRect();
        const padLeft = canvas._wbsPadLeft || 46;
        const padRight = canvas._wbsPadRight || 18;
        const plotW = rect.width - padLeft - padRight;
        const slotW = plotW / activeWbsTopOffices.length;
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const idx = Math.floor((mouseX - padLeft) / slotW);
        if (idx >= 0 && idx < activeWbsTopOffices.length && mouseY >= 8 && mouseY <= (canvas._wbsPlotBottom || (rect.height - 35))) {
          const off = activeWbsTopOffices[idx];
          if (wbsState.office === off.office) {
            wbsState.office = 'ALL';
            if (window.showToast) window.showToast('แสดงข้อมูลทุกหน่วยงาน', 'info');
          } else {
            wbsState.office = off.office;
            if (window.showToast) window.showToast(`กรองเฉพาะ ${off.office} (${off.total} งาน)`, 'success');
          }
          const oSelect = document.getElementById('wbsOfficeFilterSelect');
          if (oSelect) oSelect.value = wbsState.office;
          wbsState.page = 1;
          renderWbsTab();
        }
      });

      canvas.addEventListener('mouseleave', function () {
        wbsChartHoverIdx = -1;
        drawTopOfficesCanvas(canvas, activeWbsTopOffices, wbsState.chartMode || 'stacked', -1, null);
      });

      window.addEventListener('resize', function () {
        if (activeWbsTopOffices.length) {
          drawTopOfficesCanvas(canvas, activeWbsTopOffices, wbsState.chartMode || 'stacked', wbsChartHoverIdx, null);
        }
      });
    }

    drawTopOfficesCanvas(canvas, displayOffices, wbsState.chartMode || 'stacked', wbsChartHoverIdx, currentCrit);
  }

  /**
   * Helper: Format AUC value in short Million Baht label (e.g. "111.6M", "52.7M", "0.45M")
   */
  function formatWbsAucShortM(aucBaht, highPrecision = false) {
    const m = Math.max(0, Number(aucBaht) || 0) / 1e6;
    if (m <= 0) return '0';
    if (highPrecision || m < 1) return `${m.toFixed(2)}M`;
    return `${m.toFixed(1)}M`;
  }

  /**
   * Helper: Format Right Y-Axis tick label in Million Baht (e.g. "0", "20M", "60M", "120M")
   */
  function formatWbsAucTickM(valM) {
    if (valM <= 0) return '0';
    if (valM < 1) return `${Number(valM.toFixed(2))}M`;
    return `${Number.isInteger(valM) ? valM.toLocaleString('th-TH') : valM.toFixed(1)}M`;
  }

  /**
   * Helper: Draw compact rounded pill box on canvas
   */
  function drawCanvasRoundedBox(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }
  }

  /**
   * Helper: Format Average AUC per Job in short Million Baht label (e.g. "2.28M", "0.38M", "12.5M")
   */
  function formatWbsAvgAucShortM(avgBaht, highPrecision = false) {
    const m = Math.max(0, Number(avgBaht) || 0) / 1e6;
    if (m <= 0) return '0';
    if (highPrecision || m < 10) return `${m.toFixed(2)}M`;
    return `${m.toFixed(1)}M`;
  }

  /**
   * Helper: Draw diamond node marker on canvas
   */
  function drawCanvasDiamond(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
  }

  /**
   * Helper: Build adaptive strictly-monotonic scale & nice ticks for Million Baht series
   */
  function buildWbsMoneyAxisScale(valuesM, count) {
    const maxM = Math.max(...valuesM, 0);
    let niceMaxM;
    if (maxM <= 0) {
      niceMaxM = 1;
    } else {
      const rawMax = maxM * 1.08;
      const step = rawMax <= 0.25 ? 0.05
        : (rawMax <= 0.6 ? 0.1
        : (rawMax <= 1.5 ? 0.25
        : (rawMax <= 3.5 ? 0.5
        : (rawMax <= 8 ? 1
        : (rawMax <= 18 ? 2
        : (rawMax <= 40 ? 5
        : (rawMax <= 85 ? 10
        : (rawMax <= 180 ? 20
        : (rawMax <= 400 ? 50 : 100)))))))));
      niceMaxM = Number((Math.ceil(rawMax / step) * step || step).toFixed(4));
    }

    const posSorted = valuesM.filter(v => v > 0).sort((a, b) => a - b);
    const medianM = posSorted.length ? posSorted[Math.floor(posSorted.length / 2)] : 0;
    const skewRatio = (medianM > 0 && maxM > 0) ? (maxM / medianM) : 1;
    const gamma = (count > 4 && maxM > 0)
      ? (skewRatio > 3.5 ? 0.62 : (skewRatio > 2.2 ? 0.76 : 1.0))
      : 1.0;

    const toRatio = (vM) => {
      if (vM <= 0 || niceMaxM <= 0) return 0;
      return Math.pow(Math.min(vM, niceMaxM) / niceMaxM, gamma);
    };

    let ticks;
    if (gamma < 0.99 && niceMaxM >= 0.4) {
      const tStep = niceMaxM <= 1 ? 0.2
        : (niceMaxM <= 3.5 ? 0.5
        : (niceMaxM <= 10 ? 1
        : (niceMaxM <= 30 ? 2
        : (niceMaxM <= 80 ? 5
        : (niceMaxM <= 200 ? 10 : 25)))));
      const a1 = Number(Math.max(tStep, Math.round((niceMaxM * Math.pow(0.32, 1 / gamma)) / tStep) * tStep).toFixed(4));
      const a2 = Number(Math.max(a1 + tStep, Math.round((niceMaxM * Math.pow(0.66, 1 / gamma)) / tStep) * tStep).toFixed(4));
      const c2 = Number(Math.min(a2, niceMaxM - tStep).toFixed(4));
      ticks = [0, a1, c2, niceMaxM].filter((v, idx, arr) => v >= 0 && v <= niceMaxM && arr.indexOf(v) === idx);
    } else {
      ticks = [0, Number((niceMaxM * 0.5).toFixed(2)), niceMaxM]
        .filter((v, idx, arr) => arr.indexOf(v) === idx);
    }

    return { maxM, niceMaxM, gamma, toRatio, ticks };
  }

  /**
   * Core Canvas Drawing for Offices Bar Chart + Total AUC & Avg AUC/Job Combo Line Overlays
   * กราฟสมส่วน ความสูงพอเหมาะ มองเห็นตัวเลขชัดเจน ไล่ระดับสีตามสถานะ SAP พร้อมเส้นมูลค่า AUC รวม และเส้นค่าเฉลี่ย มูลค่า/งาน
   */
  function drawTopOfficesCanvas(canvas, data, mode, hoveredIdx, currentCrit) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!currentCrit) {
      const globalState = window.state || {};
      const globalFilters = globalState.filters || {};
      currentCrit = globalFilters.criteria || (document.getElementById('filterCriteria') ? document.getElementById('filterCriteria').value : 'ALL');
    }

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const isAucUnlocked = (typeof window.isWbsAucLinesAuthenticated === 'function')
      ? window.isWbsAucLinesAuthenticated()
      : false;
    const showAucLine = isAucUnlocked && wbsState.showAucLine === true;
    const showAvgAucLine = isAucUnlocked && wbsState.showAvgAucLine === true;
    const anyOverlayLine = showAucLine || showAvgAucLine;
    const bothOverlayLines = showAucLine && showAvgAucLine;
    const dpr = window.devicePixelRatio || 1;
    const container = canvas.parentElement;
    const containerW = container ? container.getBoundingClientRect().width : 800;
    const height0 = bothOverlayLines ? 390 : (anyOverlayLine ? 364 : 330);

    const count = (data || []).length;
    const fitOnePage = mode !== 'grouped';
    const minSlotW = mode === 'grouped' ? 60 : 48;
    const pad = {
      top: anyOverlayLine ? 48 : 28,
      right: bothOverlayLines ? 108 : (anyOverlayLine ? 58 : 18),
      bottom: 58,
      left: 46
    };
    const slotEst = (containerW - pad.left - pad.right) / Math.max(count, 1);
    const dense = fitOnePage && (slotEst < 56 || count > 18);
    const labelAngleDeg = dense ? -52 : -28;
    const labelFontPx = dense ? 10.2 : 10.8;

    if (count > 0) {
      // คำนวณพื้นที่ด้านล่างและด้านซ้ายให้พอดีกับชื่อหน่วยงานที่ยาวที่สุดโดยไม่ถูกตัดขอบ
      ctx.font = `600 ${labelFontPx + 0.3}px Prompt, sans-serif`;
      const rad = Math.abs(labelAngleDeg) * Math.PI / 180;
      const maxLabelW = Math.max(...data.map(o => ctx.measureText(o.office || '').width), 0);
      pad.bottom = Math.min(118, Math.max(56, Math.ceil(maxLabelW * Math.sin(rad)) + 22));
      const firstLabelW = ctx.measureText(data[0].office || '').width;
      const firstLeftReach = Math.ceil(firstLabelW * Math.cos(rad)) - Math.floor(slotEst * 0.45);
      if (firstLeftReach > pad.left - 8) {
        pad.left = Math.min(72, Math.max(46, firstLeftReach + 10));
      }
    }
    const plotHBase = bothOverlayLines ? 286 : (anyOverlayLine ? 260 : 242);
    const height = dense ? pad.top + plotHBase + pad.bottom : Math.max(height0, pad.top + plotHBase + pad.bottom);

    const minRequiredW = pad.left + pad.right + Math.max(count, 1) * minSlotW;
    const width = fitOnePage ? containerW : Math.max(containerW, minRequiredW);

    canvas._wbsPadLeft = pad.left;
    canvas._wbsPadRight = pad.right;
    canvas._wbsPlotBottom = height - pad.bottom + 12;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    if (!data || !data.length) {
      ctx.fillStyle = isLight ? '#6B7280' : '#A692BA';
      ctx.font = '12px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ไม่พบข้อมูลหน่วยงานสำหรับเงื่อนไขตัวกรองนี้', width / 2, height / 2);
      return;
    }

    const plotW = Math.max(10, width - pad.left - pad.right);
    const plotH = Math.max(10, height - pad.top - pad.bottom);
    const slotW = plotW / count;

    // Calculate scale
    let maxVal;
    if (mode === 'grouped') {
      maxVal = Math.max(...data.map(o => Math.max(o.clsd, o.teco, o.rel)), 1);
    } else {
      maxVal = Math.max(...data.map(o => o.total), 1);
    }

    const sortedTotals = data.map(o => o.total).sort((a, b) => a - b);
    const minTotal = sortedTotals.length ? Math.max(sortedTotals[0], 1) : 1;
    const maxTotal = sortedTotals.length ? Math.max(sortedTotals[sortedTotals.length - 1], 1) : 1;
    const medianTotal = sortedTotals.length ? Math.max(sortedTotals[Math.floor(sortedTotals.length / 2)], 1) : 1;

    const stepBase = maxVal <= 20 ? 5 : (maxVal <= 60 ? 10 : (maxVal <= 150 ? 25 : (maxVal <= 450 ? 50 : 100)));
    const niceMax = Math.ceil((maxVal * 1.06) / stepBase) * stepBase || stepBase;

    // Adaptive Strictly-Monotonic Scale: ปรับสมดุลสัดส่วนเมื่อมีแท่งสูงสุดโดดกว่าค่ากลางมาก (เช่น 365 เทียบกับค่ากลาง 42)
    // โดยรักษาความสูงลดหลั่นตามจำนวนงานจริงแบบ 100% Strictly Monotonic และตรงกับเส้นแกน Y ทุกจุด
    const skewRatio = maxTotal / medianTotal;
    const scaleGamma = (mode === 'stacked' && count > 4)
      ? (skewRatio > 3.5 ? 0.58 : (skewRatio > 2.2 ? 0.72 : 0.88))
      : 1.0;

    const valToPlotRatio = (v) => {
      if (v <= 0) return 0;
      return Math.pow(Math.min(v, niceMax) / niceMax, scaleGamma);
    };

    // 1. Draw Grid Lines & Left Y-Axis Scale (จำนวนงาน)
    ctx.save();
    ctx.strokeStyle = isLight ? 'rgba(104, 44, 145, 0.14)' : 'rgba(168, 85, 247, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.font = '600 10.5px Prompt, sans-serif';
    ctx.fillStyle = isLight ? '#6B7280' : '#B8A5CC';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    let yTicks;
    if (scaleGamma < 0.99 && niceMax >= 40) {
      const roundStep = niceMax <= 100 ? 10 : (niceMax <= 250 ? 25 : 50);
      const t1 = Math.max(roundStep, Math.round((niceMax * Math.pow(0.32, 1 / scaleGamma)) / roundStep) * roundStep);
      const t2 = Math.max(t1 + roundStep, Math.round((niceMax * Math.pow(0.66, 1 / scaleGamma)) / roundStep) * roundStep);
      yTicks = [0, t1, Math.min(t2, niceMax - roundStep), niceMax].filter((v, idx, arr) => v >= 0 && v <= niceMax && arr.indexOf(v) === idx);
    } else {
      yTicks = [0, Math.round(niceMax * 0.5), niceMax].filter((v, idx, arr) => arr.indexOf(v) === idx);
    }

    yTicks.forEach(val => {
      const y = pad.top + plotH - valToPlotRatio(val) * plotH;

      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();

      ctx.fillText(val.toLocaleString('th-TH'), pad.left - 6, y);
    });

    if (anyOverlayLine) {
      ctx.setLineDash([]);
      ctx.font = '700 9.5px Prompt, sans-serif';
      ctx.fillStyle = isLight ? '#6B7280' : '#C4B5D9';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('งาน', pad.left - 6, pad.top - 12);
    }
    ctx.restore();

    const barTopYs = new Array(count).fill(pad.top + plotH);
    const stackedTotalLabels = [];

    // 2. Draw Office Bars
    data.forEach((off, i) => {
      const centerX = pad.left + (i + 0.5) * slotW;
      const isHovered = hoveredIdx === i;
      const isSelected = (wbsState.office && wbsState.office !== 'ALL' && wbsState.office === off.office);

      if (mode === 'stacked') {
        // --- STACKED BAR MODE ---
        // ปรับความกว้างแท่งกราฟให้สมส่วน มีพื้นที่เพียงพอสำหรับแสดงรหัสสถานะ SAP ประโยคท้าย และตัวเลขจำนวนงานในบรรทัดเดียว
        const barW = Math.min(Math.max(14, Math.floor(slotW - 5)), Math.max(24, Math.min(46, Math.round(slotW * 0.76))));
        const barX = centerX - barW / 2;

        // 1. Gather all active SAP status segments for this office
        const segments = Object.entries(off.sapDetails || {})
          .filter(([_, cnt]) => cnt > 0)
          .map(([sap, cnt]) => ({
            sap,
            suffix: getSapSuffix(sap),
            count: cnt,
            style: getSapSegmentStyle(sap, currentCrit),
            orderRank: getSapSegmentOrderRank(sap),
            h: 0
          }))
          .sort((a, b) => a.orderRank - b.orderRank);

        // Fallback if sapDetails wasn't populated
        if (!segments.length && off.total > 0) {
          if (off.rel > 0) segments.push({ sap: 'REL', suffix: 'REL', count: off.rel, style: getSapSegmentStyle('REL C1', currentCrit), orderRank: 1000, h: 0 });
          if (off.teco > 0) segments.push({ sap: 'TECO', suffix: 'TECO', count: off.teco, style: getSapSegmentStyle('TECO D2', currentCrit), orderRank: 15000, h: 0 });
          if (off.clsd > 0) segments.push({ sap: 'CLSD', suffix: 'CLSD', count: off.clsd, style: getSapSegmentStyle('CLSD F4', currentCrit), orderRank: 27000, h: 0 });
        }

        // Highlight selection border if active
        if (isSelected) {
          ctx.save();
          ctx.strokeStyle = '#FFD25A';
          ctx.lineWidth = 2.5;
          ctx.shadowColor = 'rgba(255, 210, 90, 0.9)';
          ctx.shadowBlur = 8;
          ctx.strokeRect(barX - 3, pad.top + 5, barW + 6, plotH - 5);
          ctx.restore();
        }

        // 6. ไล่ความสูงกราฟแท่งตามสัดส่วนจำนวนงานจริงอย่างแม่นยำ (Strict Monotonic & Balanced Proportions)
        const minBarH = 20;
        const minRawH = valToPlotRatio(minTotal) * plotH;
        const maxRawH = Math.min(plotH - 6, valToPlotRatio(maxTotal) * plotH);
        const curRawH = Math.min(plotH - 6, valToPlotRatio(off.total) * plotH);
        let totalBarH = curRawH;
        if (maxTotal > minTotal && minRawH < minBarH) {
          totalBarH = minBarH + ((curRawH - minRawH) / Math.max(1e-6, maxRawH - minRawH)) * Math.max(0, maxRawH - minBarH);
        } else if (maxTotal === minTotal) {
          totalBarH = Math.max(minBarH, curRawH);
        }

        // จัดสรรความสูงของแต่ละเซกเมนต์สถานะ SAP ในแท่งด้วยอัลกอริทึม Water-filling:
        // ให้เซกเมนต์ขนาดใหญ่มีสัดส่วนตรงตามจำนวนงานจริง และทุกเซกเมนต์มีพื้นที่พอแสดงรหัสสถานะ SAP
        if (off.total > 0 && segments.length > 0) {
          allocateSegmentHeights(segments, totalBarH, 14);
        }

        let curBaseY = pad.top + plotH;

        // วาดแต่ละเซกเมนต์สถานะ SAP เรียงจากล่างขึ้นบน
        segments.forEach((seg, sIdx) => {
          if (seg.h <= 0) return;
          const segY = curBaseY - seg.h;
          const isBottom = (sIdx === 0);
          const isTop = (sIdx === segments.length - 1);

          const grad = ctx.createLinearGradient(0, segY, 0, curBaseY);
          grad.addColorStop(0, seg.style.bgTop);
          if (seg.style.bgMiddle) {
            grad.addColorStop(0.5, seg.style.bgMiddle);
          }
          grad.addColorStop(1, seg.style.bgBottom);

          // วาดเซกเมนต์ (มีลายทางเฉียง 45 องศาสำหรับ CLSD F4/F2, TECO D2, REL C3)
          drawCanvasBarSegment(ctx, barX, segY, barW, seg.h, grad, seg.style.stroke, isTop, isBottom, seg.style.hasPattern, seg.style.strokeWidth || 1);

          // แสดงรหัสสถานะ SAP ประโยคท้ายและจำนวนงานในบรรทัดเดียวกัน เช่น "F4 : 4" ตามคำสั่งผู้ใช้งาน
          if (seg.count > 0 && seg.h >= 9) {
            ctx.save();
            const textCol = seg.style.textColor || '#FFFFFF';
            ctx.fillStyle = textCol;
            const isDark = (textCol !== '#FFFFFF');
            if (isDark) {
              ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
              ctx.shadowBlur = 2.5;
            } else {
              ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
              ctx.shadowBlur = 3;
            }
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const suffix = seg.suffix || getSapSuffix(seg.sap);
            const countStr = seg.count.toLocaleString('th-TH');

            // รูปแบบบรรทัดเดียวตามคำสั่งผู้ใช้งาน เช่น "F4 : 4" หรือ "C1 : 35"
            const labelStandard = `${suffix} : ${countStr}`;
            const labelCompact = `${suffix}:${countStr}`;

            let fSize = seg.h >= 22 ? 10 : (seg.h >= 14 ? 9.2 : 8.2);
            ctx.font = `bold ${fSize}px Prompt, sans-serif`;

            let textToDraw = labelStandard;
            if (ctx.measureText(textToDraw).width > barW - 3) {
              ctx.font = `bold ${fSize - 0.8}px Prompt, sans-serif`;
              if (ctx.measureText(textToDraw).width > barW - 3) {
                textToDraw = labelCompact;
                if (ctx.measureText(textToDraw).width > barW - 2) {
                  ctx.font = 'bold 8px Prompt, sans-serif';
                }
              }
            }

            if (ctx.measureText(textToDraw).width > barW) {
              textToDraw = suffix;
              ctx.font = 'bold 8.5px Prompt, sans-serif';
            }

            ctx.fillText(textToDraw, centerX, segY + seg.h / 2);
            ctx.restore();
          }

          curBaseY = segY;
        });

        barTopYs[i] = curBaseY;

        // Defer Total Job Count label so it renders cleanly ABOVE the AUC line (and below AUC value pills)
        stackedTotalLabels.push({
          text: off.total.toLocaleString('th-TH'),
          x: centerX,
          y: curBaseY - 3,
          isHighlight: isHovered || isSelected
        });

      } else {
        // --- GROUPED BARS MODE ---
        const subBarW = Math.max(9, Math.min(16, Math.floor((slotW * 0.76 - 6) / 3)));
        const gap = 2;
        const groupW = 3 * subBarW + 2 * gap;
        const startX = centerX - groupW / 2;

        if (isSelected) {
          ctx.save();
          ctx.strokeStyle = '#FFD25A';
          ctx.lineWidth = 2.5;
          ctx.shadowColor = 'rgba(255, 210, 90, 0.9)';
          ctx.shadowBlur = 8;
          ctx.strokeRect(startX - 3, pad.top + 5, groupW + 6, plotH - 5);
          ctx.restore();
        }

        const series = [
          { val: off.clsd, col1: '#10B981', col2: '#059669', stroke: 'rgba(16, 185, 129, 0.8)', textCol: '#34D399' },
          { val: off.teco, col1: '#F59E0B', col2: '#D97706', stroke: 'rgba(245, 158, 11, 0.8)', textCol: '#FFD25A' },
          { val: off.rel, col1: '#EF4444', col2: '#DC2626', stroke: 'rgba(239, 68, 68, 0.8)', textCol: '#F87171' }
        ];

        let minGroupedTopY = pad.top + plotH;
        series.forEach((s, sIdx) => {
          const bx = startX + sIdx * (subBarW + gap);
          const bh = s.val > 0 ? Math.max(3, (s.val / niceMax) * plotH) : 2;
          const by = pad.top + plotH - bh;
          if (by < minGroupedTopY) minGroupedTopY = by;

          const g = ctx.createLinearGradient(0, by, 0, by + bh);
          g.addColorStop(0, s.col1);
          g.addColorStop(1, s.col2);

          drawCanvasBarSegment(ctx, bx, by, subBarW, bh, g, s.stroke, true, false);

          // Display number for EVERY color
          ctx.save();
          ctx.fillStyle = s.val > 0 ? s.textCol : (isLight ? '#9CA3AF' : 'rgba(255, 255, 255, 0.38)');
          ctx.font = s.val > 0 ? 'bold 10px Prompt, sans-serif' : '500 9px Prompt, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.shadowColor = isLight ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.85)';
          ctx.shadowBlur = 2;
          ctx.fillText(s.val.toLocaleString('th-TH'), bx + subBarW / 2, by - 2);
          ctx.restore();
        });
        barTopYs[i] = minGroupedTopY;
      }

      // X-Axis Office Name
      ctx.save();
      ctx.translate(centerX, pad.top + plotH + 8);
      ctx.rotate(labelAngleDeg * Math.PI / 180);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const lblBold = dense ? 10.5 : 11;
      ctx.font = isSelected ? `700 ${lblBold}px Prompt, sans-serif` : (isHovered ? `600 ${lblBold}px Prompt, sans-serif` : `500 ${labelFontPx}px Prompt, sans-serif`);
      ctx.fillStyle = isSelected ? '#FFD25A' : (isHovered ? (isLight ? '#682C91' : '#FFFFFF') : (isLight ? '#4B5563' : '#A692BA'));
      if (isSelected || isHovered) {
        ctx.shadowColor = isSelected ? 'rgba(255, 210, 90, 0.7)' : (isLight ? 'rgba(104, 44, 145, 0.3)' : 'rgba(255, 255, 255, 0.4)');
        ctx.shadowBlur = 4;
      }
      ctx.fillText(off.office, 0, 0);
      ctx.restore();
    });

    // Helper: Draw Stacked Bar Gold Total Job Counts (above overlay lines so numbers like 112, 50, 49 are never obscured)
    const drawStackedTotalJobCounts = () => {
      if (!stackedTotalLabels.length) return;
      ctx.save();
      ctx.font = 'bold 12px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      stackedTotalLabels.forEach(item => {
        if (anyOverlayLine) {
          ctx.shadowBlur = 0;
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 6, 28, 0.92)';
          ctx.strokeText(item.text, item.x, item.y);
        }
        ctx.fillStyle = item.isHighlight ? (isLight ? '#682C91' : '#FFFFFF') : (isLight ? '#92400E' : '#FFD25A');
        ctx.shadowColor = isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 1;
        ctx.fillText(item.text, item.x, item.y);
      });
      ctx.restore();
    };

    if (!anyOverlayLine) {
      drawStackedTotalJobCounts();
    }

    // 3. Draw Overlay Lines: Total AUC (Cyan, Solid ●) & Avg AUC/Job (Pink-Magenta, Dashed ◆) + Independent Right Y-Axes
    if (anyOverlayLine && count > 0) {
      const rightAxisX = width - pad.right;
      const lineHalo = isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(14, 6, 28, 0.86)';

      const aucColors = {
        main: isLight ? '#0284C7' : '#38BDF8',
        bright: isLight ? '#0369A1' : '#7DD3FC',
        axisStroke: isLight ? 'rgba(2, 132, 199, 0.38)' : 'rgba(56, 189, 248, 0.36)',
        glow: isLight ? 'rgba(2, 132, 199, 0.25)' : 'rgba(56, 189, 248, 0.65)',
        hlRing: isLight ? 'rgba(2, 132, 199, 0.20)' : 'rgba(56, 189, 248, 0.26)',
        hlStroke: isLight ? '#0369A1' : '#7DD3FC',
        hlFill: isLight ? '#0284C7' : '#0EA5E9',
        hlBorder: '#E0F2FE',
        pillBg: isLight ? 'rgba(255, 255, 255, 0.93)' : 'rgba(11, 17, 36, 0.88)',
        pillBorder: isLight ? 'rgba(2, 132, 199, 0.50)' : 'rgba(56, 189, 248, 0.58)',
        pillText: isLight ? '#0369A1' : '#BAE6FD',
        leader: isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.48)'
      };

      const avgColors = {
        main: isLight ? '#DB2777' : '#F472B6',
        bright: isLight ? '#BE185D' : '#F9A8D4',
        axisStroke: isLight ? 'rgba(219, 39, 119, 0.38)' : 'rgba(244, 114, 182, 0.40)',
        glow: isLight ? 'rgba(219, 39, 119, 0.24)' : 'rgba(244, 114, 182, 0.65)',
        hlRing: isLight ? 'rgba(219, 39, 119, 0.20)' : 'rgba(244, 114, 182, 0.28)',
        hlStroke: isLight ? '#BE185D' : '#FBCFE8',
        hlFill: isLight ? '#DB2777' : '#EC4899',
        hlBorder: '#FCE7F3',
        pillBg: isLight ? 'rgba(255, 247, 251, 0.94)' : 'rgba(34, 10, 38, 0.88)',
        pillBorder: isLight ? 'rgba(219, 39, 119, 0.52)' : 'rgba(244, 114, 182, 0.62)',
        pillText: isLight ? '#BE185D' : '#FBCFE8',
        leader: isLight ? 'rgba(219, 39, 119, 0.48)' : 'rgba(244, 114, 182, 0.52)'
      };

      const drawRightMoneyAxis = (axisX, scaleObj, colors, unitLabel) => {
        ctx.save();
        ctx.strokeStyle = colors.axisStroke;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(axisX, pad.top);
        ctx.lineTo(axisX, pad.top + plotH);
        ctx.stroke();

        ctx.font = '600 9.8px Prompt, sans-serif';
        ctx.fillStyle = colors.main;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        scaleObj.ticks.forEach(tVal => {
          const ty = pad.top + plotH - scaleObj.toRatio(tVal) * plotH;
          ctx.beginPath();
          ctx.moveTo(axisX, ty);
          ctx.lineTo(axisX + 4, ty);
          ctx.stroke();
          ctx.fillText(formatWbsAucTickM(tVal), axisX + 6, ty);
        });

        ctx.font = '700 9.2px Prompt, sans-serif';
        ctx.fillStyle = colors.bright;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(unitLabel, axisX + 2, pad.top - 12);
        ctx.restore();
      };

      // Build series data & independent scales
      let aucPoints = [];
      let avgPoints = [];

      if (showAucLine) {
        const aucValuesM = data.map(o => Math.max(0, Number(o.auc) || 0) / 1e6);
        const aucScale = buildWbsMoneyAxisScale(aucValuesM, count);
        drawRightMoneyAxis(rightAxisX, aucScale, aucColors, 'ล้านบาท');
        aucPoints = data.map((off, i) => ({
          idx: i,
          x: pad.left + (i + 0.5) * slotW,
          y: pad.top + plotH - aucScale.toRatio(aucValuesM[i]) * plotH,
          vM: aucValuesM[i],
          rawBaht: Number(off.auc) || 0,
          total: off.total,
          office: off.office,
          barTopY: barTopYs[i],
          seriesKey: 'auc'
        }));
      }

      if (showAvgAucLine) {
        const avgValuesM = data.map(o => (o.total > 0 ? Math.max(0, Number(o.auc) || 0) / o.total : 0) / 1e6);
        const avgScale = buildWbsMoneyAxisScale(avgValuesM, count);
        const avgAxisX = showAucLine ? (rightAxisX + 52) : rightAxisX;
        drawRightMoneyAxis(avgAxisX, avgScale, avgColors, 'ลบ./งาน');
        avgPoints = data.map((off, i) => ({
          idx: i,
          x: pad.left + (i + 0.5) * slotW,
          y: pad.top + plotH - avgScale.toRatio(avgValuesM[i]) * plotH,
          vM: avgValuesM[i],
          rawBaht: off.total > 0 ? (Number(off.auc) || 0) / off.total : 0,
          total: off.total,
          office: off.office,
          barTopY: barTopYs[i],
          seriesKey: 'avg'
        }));
      }

      // 3.1 Draw Compact Inline Legend at Top-Right Headroom
      ctx.save();
      const legY = 12;
      let legCursorRight = width - 10;
      ctx.font = '600 10px Prompt, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      if (showAvgAucLine) {
        const avgLegText = 'เฉลี่ย มูลค่า/งาน (ลบ./งาน)';
        const avgW = ctx.measureText(avgLegText).width;
        ctx.fillStyle = avgColors.bright;
        ctx.fillText(avgLegText, legCursorRight, legY);

        const lEnd = legCursorRight - avgW - 6;
        const lStart = lEnd - 20;
        ctx.save();
        ctx.strokeStyle = avgColors.main;
        ctx.lineWidth = 2.1;
        ctx.setLineDash([4.5, 2.5]);
        ctx.beginPath();
        ctx.moveTo(lStart, legY);
        ctx.lineTo(lEnd, legY);
        ctx.stroke();
        ctx.setLineDash([]);
        drawCanvasDiamond(ctx, (lStart + lEnd) / 2, legY, 3.6);
        ctx.fillStyle = isLight ? '#FFFFFF' : '#220A26';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();

        legCursorRight = lStart - 16;
      }

      if (showAucLine) {
        const aucLegText = 'มูลค่า AUC รวม (ล้านบาท)';
        const aucW = ctx.measureText(aucLegText).width;
        ctx.fillStyle = aucColors.bright;
        ctx.fillText(aucLegText, legCursorRight, legY);

        const lEnd = legCursorRight - aucW - 6;
        const lStart = lEnd - 18;
        ctx.save();
        ctx.strokeStyle = aucColors.main;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(lStart, legY);
        ctx.lineTo(lEnd, legY);
        ctx.stroke();
        ctx.fillStyle = isLight ? '#FFFFFF' : '#0F172A';
        ctx.beginPath();
        ctx.arc((lStart + lEnd) / 2, legY, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 3.2 Draw Polyline & Nodes for Line 1 (Total AUC — Cyan Solid ●)
      if (showAucLine && aucPoints.length) {
        if (aucPoints.length > 1) {
          ctx.save();
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          aucPoints.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = lineHalo;
          ctx.lineWidth = 4.6;
          ctx.stroke();

          ctx.strokeStyle = aucColors.main;
          ctx.lineWidth = 2.3;
          ctx.shadowColor = aucColors.glow;
          ctx.shadowBlur = isLight ? 3 : 6;
          ctx.stroke();
          ctx.restore();
        }

        aucPoints.forEach(pt => {
          const isHighlight = (hoveredIdx === pt.idx) || (wbsState.office && wbsState.office !== 'ALL' && wbsState.office === pt.office);
          ctx.save();
          if (isHighlight) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 9.5, 0, Math.PI * 2);
            ctx.fillStyle = aucColors.hlRing;
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isHighlight ? 5.2 : 3.6, 0, Math.PI * 2);
          ctx.fillStyle = isHighlight ? '#FFFFFF' : (isLight ? '#FFFFFF' : '#0B1120');
          ctx.fill();
          ctx.lineWidth = isHighlight ? 2.6 : 2.1;
          ctx.strokeStyle = isHighlight ? aucColors.hlStroke : aucColors.main;
          ctx.shadowColor = aucColors.glow;
          ctx.shadowBlur = isHighlight ? 8 : 4;
          ctx.stroke();
          ctx.restore();
        });
      }

      // 3.3 Draw Polyline & Diamond Nodes for Line 2 (Avg AUC/Job — Pink-Magenta Dashed ◆)
      if (showAvgAucLine && avgPoints.length) {
        if (avgPoints.length > 1) {
          ctx.save();
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          avgPoints.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = lineHalo;
          ctx.lineWidth = 4.2;
          ctx.stroke();

          ctx.strokeStyle = avgColors.main;
          ctx.lineWidth = 2.15;
          ctx.setLineDash([6, 3.5]);
          ctx.shadowColor = avgColors.glow;
          ctx.shadowBlur = isLight ? 3 : 6;
          ctx.stroke();
          ctx.restore();
        }

        avgPoints.forEach(pt => {
          const isHighlight = (hoveredIdx === pt.idx) || (wbsState.office && wbsState.office !== 'ALL' && wbsState.office === pt.office);
          ctx.save();
          if (isHighlight) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 9.5, 0, Math.PI * 2);
            ctx.fillStyle = avgColors.hlRing;
            ctx.fill();
          }
          drawCanvasDiamond(ctx, pt.x, pt.y, isHighlight ? 6.0 : 4.2);
          ctx.fillStyle = isHighlight ? '#FFFFFF' : (isLight ? '#FFFFFF' : '#220A26');
          ctx.fill();
          ctx.lineWidth = isHighlight ? 2.5 : 2.0;
          ctx.strokeStyle = isHighlight ? avgColors.hlStroke : avgColors.main;
          ctx.shadowColor = avgColors.glow;
          ctx.shadowBlur = isHighlight ? 8 : 4;
          ctx.stroke();
          ctx.restore();
        });
      }

      // Draw Stacked Bar Gold Total Job Counts above both lines & nodes so job counts stay 100% legible
      drawStackedTotalJobCounts();

      // 3.4 Shared Collision-Aware Value Badges Layer (Total AUC pills + Avg AUC/Job pills)
      const labelFontPxOverlay = dense ? (bothOverlayLines ? 8.3 : 8.8) : 9.4;
      const pillH = dense ? (bothOverlayLines ? 12.8 : 13.5) : 14.5;
      const minCenterY = 25;
      const maxCenterY = pad.top + plotH - 9;

      const jobBoxes = data.map((_, i) => {
        const cx = pad.left + (i + 0.5) * slotW;
        return { x1: cx - 15, x2: cx + 15, y1: barTopYs[i] - 18, y2: barTopYs[i] - 1 };
      });

      const placedBoxes = [];
      const badgeDrawList = [];

      const boxesOverlap = (a, b, padX = 1.5, padY = 1.5) => !(
        (a.x2 + padX) < b.x1 ||
        (a.x1 - padX) > b.x2 ||
        (a.y2 + padY) < b.y1 ||
        (a.y1 - padY) > b.y2
      );

      const scheduleSeriesBadges = (points, colors, formatter, preferBelowFirst = false) => {
        points.forEach((pt, i) => {
          const isHighlight = (hoveredIdx === i) || (wbsState.office && wbsState.office !== 'ALL' && wbsState.office === pt.office);
          const lbl = formatter(pt.rawBaht, isHighlight);
          const fontPx = isHighlight ? (labelFontPxOverlay + 0.9) : labelFontPxOverlay;

          ctx.font = `700 ${fontPx}px Prompt, sans-serif`;
          const textW = ctx.measureText(lbl).width;
          const pillW = Math.ceil(textW) + (isHighlight ? 9 : 5.5);
          const curPillH = isHighlight ? (pillH + 2) : pillH;

          const minCx = pad.left + pillW / 2 + 1;
          const maxCx = rightAxisX - pillW / 2 - 1;
          const pillCx = Math.max(minCx, Math.min(maxCx, pt.x));

          const candidates = preferBelowFirst
            ? [pt.y + 13, pt.y - 12, pt.y + 26, pt.y - 25, pt.y - 38, pt.y + 39, pt.y - 51]
            : [pt.y - 12, pt.y - 25, pt.y + 13, pt.y - 38, pt.y + 26, pt.y - 51, pt.y + 39];

          let bestCy = Math.max(minCenterY, Math.min(maxCenterY, candidates[0]));
          let bestScore = Infinity;

          candidates.forEach((candY, cIdx) => {
            let score = cIdx * 3.5;
            let testY = candY;
            if (testY < minCenterY || testY > maxCenterY) {
              score += 900;
              testY = Math.max(minCenterY, Math.min(maxCenterY, testY));
            }
            const box = {
              x1: pillCx - pillW / 2,
              x2: pillCx + pillW / 2,
              y1: testY - curPillH / 2,
              y2: testY + curPillH / 2
            };
            for (let k = 0; k < placedBoxes.length; k++) {
              if (boxesOverlap(box, placedBoxes[k], 1.5, 1.5)) {
                score += 260;
              }
            }
            for (let j = Math.max(0, i - 1); j <= Math.min(count - 1, i + 1); j++) {
              if (boxesOverlap(box, jobBoxes[j], 1, 1)) {
                score += 80;
              }
            }
            if (score < bestScore) {
              bestScore = score;
              bestCy = testY;
            }
          });

          placedBoxes.push({
            x1: pillCx - pillW / 2,
            x2: pillCx + pillW / 2,
            y1: bestCy - curPillH / 2,
            y2: bestCy + curPillH / 2
          });

          badgeDrawList.push({
            pt,
            lbl,
            colors,
            pillCx,
            pillCy: bestCy,
            pillW,
            pillH: curPillH,
            isHighlight,
            fontPx
          });
        });
      };

      ctx.save();
      if (showAucLine) {
        scheduleSeriesBadges(aucPoints, aucColors, formatWbsAucShortM, false);
      }
      if (showAvgAucLine) {
        // When both lines are ON, allow avg badges to naturally tuck below or above without fighting total AUC pills
        scheduleSeriesBadges(avgPoints, avgColors, formatWbsAvgAucShortM, false);
      }

      const drawSingleOverlayBadge = (b) => {
        const px = b.pillCx - b.pillW / 2;
        const py = b.pillCy - b.pillH / 2;
        const dy = b.pillCy - b.pt.y;

        if (Math.abs(dy) > 15) {
          ctx.save();
          ctx.strokeStyle = b.colors.leader;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(b.pt.x, b.pt.y + (dy < 0 ? -4 : 4));
          ctx.lineTo(b.pillCx, dy < 0 ? (py + b.pillH) : py);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        drawCanvasRoundedBox(ctx, px, py, b.pillW, b.pillH, 4);
        if (b.isHighlight) {
          ctx.fillStyle = b.colors.hlFill;
          ctx.shadowColor = b.colors.glow;
          ctx.shadowBlur = 7;
          ctx.fill();
          ctx.strokeStyle = b.colors.hlBorder;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = b.colors.pillBg;
          ctx.fill();
          ctx.strokeStyle = b.colors.pillBorder;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }

        ctx.shadowBlur = 0;
        ctx.font = `700 ${b.fontPx}px Prompt, sans-serif`;
        ctx.fillStyle = b.isHighlight ? '#FFFFFF' : b.colors.pillText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.lbl, b.pillCx, b.pillCy + 0.4);
        ctx.restore();
      };

      badgeDrawList.filter(b => !b.isHighlight).forEach(drawSingleOverlayBadge);
      badgeDrawList.filter(b => b.isHighlight).forEach(drawSingleOverlayBadge);
      ctx.restore();
    }
  }

  /**
   * Sort column click handler (re-sorts & renders table directly without rebuilding charts/dropdowns)
   */
  window.sortWbsTable = function (col) {
    if (wbsState.sortCol === col) {
      wbsState.sortAsc = !wbsState.sortAsc;
    } else {
      wbsState.sortCol = col;
      wbsState.sortAsc = true;
    }

    const tableFiltered = getFilteredWbsData(false, false, false, false);
    const sorted = sortWbsData(tableFiltered);
    renderWbsTableHead(sorted);
    renderWbsTable(sorted, tableFiltered.length);
  };

  /**
   * Toggle Column Selector Dropdown Menu
   */
  window.toggleWbsColDropdown = function (evt) {
    if (evt) evt.stopPropagation();
    const panel = document.getElementById('wbsColDropdownPanel');
    if (!panel) return;
    const isShowing = panel.style.display !== 'none';
    panel.style.display = isShowing ? 'none' : 'block';
    if (!isShowing) {
      const searchInput = document.getElementById('wbsColSearchInput');
      if (searchInput) {
        setTimeout(() => searchInput.focus(), 80);
      }
    }
  };

  /**
   * Filter Column checkboxes in real time
   */
  window.filterWbsColCheckboxes = function (query) {
    wbsState.colSearchQuery = query;
    renderWbsColDropdownList(query);
  };

  /**
   * Toggle single column visibility
   */
  window.toggleSingleWbsCol = function (colId, isChecked) {
    const willHaveActive = Object.keys(wbsState.visibleColumns).some(k => k === colId ? isChecked : wbsState.visibleColumns[k]);
    if (!willHaveActive && !isChecked) {
      if (window.showToast) window.showToast('ต้องมีอย่างน้อย 1 คอลัมน์ที่แสดงผล', 'warning');
      renderWbsColDropdownList(wbsState.colSearchQuery);
      return;
    }

    wbsState.visibleColumns[colId] = isChecked;
    saveVisibleColumns();
    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
  };

  /**
   * Toggle an entire group of columns on/off
   */
  window.toggleWbsColGroup = function (groupId, checkAll) {
    WBS_COL_DEFS.forEach(c => {
      if (c.group === groupId) {
        wbsState.visibleColumns[c.id] = checkAll;
      }
    });

    const hasActive = Object.values(wbsState.visibleColumns).some(Boolean);
    if (!hasActive) {
      wbsState.visibleColumns.id = true;
      wbsState.visibleColumns.wbs = true;
    }

    saveVisibleColumns();
    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
  };

  /**
   * Apply presets for column visibility
   */
  window.setWbsColsPreset = function (presetName) {
    if (presetName === 'all') {
      WBS_COL_DEFS.forEach(c => { wbsState.visibleColumns[c.id] = true; });
    } else if (presetName === 'core') {
      const coreIds = new Set([
        'id', 'wbs', 'description', 'statusSap', 'province', 'office', 'budget',
        'engineer', 'department', 'type', 'budgetCurrent', 'actTotalCtrl', 'budgetRemain',
        'pctMatWithdraw', 'pctExpenseWithdraw', 'cn41ActualCost', 'cn41CostInc', 'cn41Cost05'
      ]);
      WBS_COL_DEFS.forEach(c => { wbsState.visibleColumns[c.id] = coreIds.has(c.id); });
    } else if (presetName === 'budget') {
      const budgetIds = new Set([
        'id', 'wbs', 'description', 'budget', 'office', 'budgetOrigin', 'budgetCurrent',
        'budgetAlloc', 'budgetDist', 'budgetRemain', 'actTotalCtrl', 'actMatCheck', 'actOtherSite',
        'planMat', 'pctMatWithdraw', 'planSite', 'pctExpenseWithdraw', 'cn41ActualCost', 'cn41CostInc', 'cn41Cost05'
      ]);
      WBS_COL_DEFS.forEach(c => { wbsState.visibleColumns[c.id] = budgetIds.has(c.id); });
    } else if (presetName === 'cn41') {
      const cn41Ids = new Set([
        'id', 'wbs', 'province', 'office', 'budget', 'engineer',
        'cn41ActualCost', 'cn41CostInc', 'cn41Cost05', 'cn41ObjDesc', 'cn41Level', 'cn41Currency', 'budgetRemain'
      ]);
      WBS_COL_DEFS.forEach(c => { wbsState.visibleColumns[c.id] = cn41Ids.has(c.id); });
    } else if (presetName === 'file03') {
      WBS_COL_DEFS.forEach(c => { wbsState.visibleColumns[c.id] = (c.group === '03' && c.id !== 'criteria'); });
    } else if (presetName === 'plan06') {
      const plan06Ids = new Set([
        'id', 'wbs', 'description', 'statusSap', 'office', 'engineer',
        'planClose', 'note', 'budgetRemain', 'cn41ActualCost', 'cn41CostInc'
      ]);
      WBS_COL_DEFS.forEach(c => { wbsState.visibleColumns[c.id] = plan06Ids.has(c.id); });
    }

    saveVisibleColumns();
    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);

    const presetNamesTh = {
      all: `ทั้งหมด (${WBS_COL_DEFS.length} คอลัมน์)`,
      core: 'คอลัมน์หลัก',
      budget: 'เน้นงบประมาณ & AUC',
      cn41: 'เฉพาะ CN41',
      file03: 'ไฟล์ 03 เดิม',
      plan06: 'แผนงานไฟล์ 06'
    };
    if (window.showToast) window.showToast(`ปรับมุมมองคอลัมน์เป็น "${presetNamesTh[presetName] || presetName}" เรียบร้อยแล้ว`, 'info');
  };

  /**
   * Set all columns visible or hidden
   */
  window.setAllWbsCols = function (selectAll) {
    WBS_COL_DEFS.forEach(c => {
      wbsState.visibleColumns[c.id] = selectAll;
    });
    if (!selectAll) {
      wbsState.visibleColumns.id = true;
      wbsState.visibleColumns.wbs = true;
    }
    saveVisibleColumns();
    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
    if (window.showToast) {
      window.showToast(selectAll ? 'เปิดแสดงคอลัมน์ทั้งหมดแล้ว' : 'ปิดคอลัมน์ทั้งหมดแล้ว (คงเหลือ ลำดับ และ WBS)', 'info');
    }
  };

  /**
   * Set columns visibility and order to Default view (10 columns)
   */
  window.setWbsColsDefaultPreset = function () {
    const defaultSet = new Set(DEFAULT_WBS_COL_ORDER);
    WBS_COL_DEFS.forEach(c => {
      wbsState.visibleColumns[c.id] = defaultSet.has(c.id);
    });
    wbsState.columnOrder = getDefaultColumnOrder();
    saveVisibleColumns();
    saveColumnOrder();

    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);

    if (window.showToast) {
      window.showToast('ตั้งค่าคอลัมน์และลำดับเป็นค่า Default (10 คอลัมน์) เรียบร้อยแล้ว', 'info');
    }
  };

  /**
   * Reset columns to default visibility
   */
  window.resetWbsColsDefault = function () {
    window.setWbsColsDefaultPreset();
  };

  /**
   * Set View Mode for Column Dropdown ('group' or 'order')
   */
  window.setWbsColViewMode = function (mode) {
    wbsState.colViewMode = mode;
    const btnGroup = document.getElementById('btnModeGroup');
    const btnOrder = document.getElementById('btnModeOrder');
    if (btnGroup) btnGroup.classList.toggle('active', mode === 'group');
    if (btnOrder) btnOrder.classList.toggle('active', mode === 'order');
    renderWbsColDropdownList(wbsState.colSearchQuery);
  };

  /**
   * Reset Column Order back to default schema
   */
  window.resetWbsColumnOrder = function () {
    wbsState.columnOrder = getDefaultColumnOrder();
    saveColumnOrder();

    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
    if (window.showToast) {
      window.showToast('รีเซ็ตลำดับการแสดงคอลัมน์กลับสู่ค่ามาตรฐานเรียบร้อยแล้ว', 'info');
    }
  };

  /**
   * Move Column Order in Dropdown panel (▲ -1 / ▼ +1)
   */
  window.moveWbsColumnOrder = function (colId, direction, e) {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    const order = [...wbsState.columnOrder];
    const idx = order.indexOf(colId);
    if (idx === -1) return;

    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= order.length) return;

    const tmp = order[idx];
    order[idx] = order[newIdx];
    order[newIdx] = tmp;

    wbsState.columnOrder = order;
    saveColumnOrder();

    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
  };

  /**
   * Shift Visible Column on Table Header (◀ Left -1 / ▶ Right +1)
   */
  window.shiftVisibleWbsCol = function (colId, direction, e) {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }

    const orderedDefs = getOrderedColDefs();
    const visibleOrdered = orderedDefs.filter(c => wbsState.visibleColumns[c.id]);
    const curIdx = visibleOrdered.findIndex(c => c.id === colId);
    if (curIdx === -1) return;

    const newIdx = curIdx + direction;
    if (newIdx < 0 || newIdx >= visibleOrdered.length) return;

    const otherColId = visibleOrdered[newIdx].id;

    // Shift in columnOrder array
    const order = [...wbsState.columnOrder];
    const srcIdx = order.indexOf(colId);
    if (srcIdx === -1) return;
    order.splice(srcIdx, 1);

    const tgtIdx = order.indexOf(otherColId);
    if (tgtIdx === -1) return;

    if (direction < 0) {
      order.splice(tgtIdx, 0, colId); // insert before
    } else {
      order.splice(tgtIdx + 1, 0, colId); // insert after
    }

    wbsState.columnOrder = order;
    saveColumnOrder();

    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
    renderWbsColDropdownList(wbsState.colSearchQuery);
  };

  // --- Table Header Drag & Drop Handlers ---
  let draggedThColId = null;

  window.handleThDragStart = function (e, colId) {
    draggedThColId = colId;
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', colId);
      e.dataTransfer.effectAllowed = 'move';
    }
    const th = e.currentTarget;
    setTimeout(() => {
      if (th) th.classList.add('th-dragging');
    }, 10);
  };

  window.handleThDragOver = function (e, targetColId) {
    if (!draggedThColId || draggedThColId === targetColId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';

    const th = e.currentTarget;
    const rect = th.getBoundingClientRect();
    const midpoint = rect.left + rect.width / 2;
    const isLeft = e.clientX < midpoint;

    if (isLeft) {
      th.classList.add('th-drag-over-left');
      th.classList.remove('th-drag-over-right');
    } else {
      th.classList.add('th-drag-over-right');
      th.classList.remove('th-drag-over-left');
    }
  };

  window.handleThDragLeave = function (e) {
    const th = e.currentTarget;
    th.classList.remove('th-drag-over-left', 'th-drag-over-right');
  };

  window.handleThDrop = function (e, targetColId) {
    e.preventDefault();
    e.stopPropagation();

    const th = e.currentTarget;
    const isLeft = th.classList.contains('th-drag-over-left') || (!th.classList.contains('th-drag-over-right') && e.clientX < (th.getBoundingClientRect().left + th.getBoundingClientRect().width / 2));

    document.querySelectorAll('#wbsDataTable th').forEach(el => {
      el.classList.remove('th-dragging', 'th-drag-over-left', 'th-drag-over-right');
    });

    const sourceColId = draggedThColId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : null);
    draggedThColId = null;

    if (!sourceColId || sourceColId === targetColId) return;

    const order = [...wbsState.columnOrder];
    const srcIdx = order.indexOf(sourceColId);
    if (srcIdx === -1) return;
    order.splice(srcIdx, 1);

    const tgtIdx = order.indexOf(targetColId);
    if (tgtIdx === -1) return;

    if (isLeft) {
      order.splice(tgtIdx, 0, sourceColId);
    } else {
      order.splice(tgtIdx + 1, 0, sourceColId);
    }

    wbsState.columnOrder = order;
    saveColumnOrder();

    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
    renderWbsColDropdownList(wbsState.colSearchQuery);

    const srcCol = WBS_COL_DEFS.find(c => c.id === sourceColId);
    if (window.showToast && srcCol) {
      window.showToast(`ย้ายคอลัมน์ "${srcCol.label}" เรียบร้อยแล้ว`, 'info');
    }
  };

  window.handleThDragEnd = function (e) {
    draggedThColId = null;
    document.querySelectorAll('#wbsDataTable th').forEach(el => {
      el.classList.remove('th-dragging', 'th-drag-over-left', 'th-drag-over-right');
    });
  };

  // --- Dropdown Panel Item Drag & Drop Handlers ---
  let draggedDropdownItemColId = null;

  window.handleDropdownItemDragStart = function (e, colId) {
    draggedDropdownItemColId = colId;
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', colId);
      e.dataTransfer.effectAllowed = 'move';
    }
    const el = e.currentTarget;
    setTimeout(() => {
      if (el) el.classList.add('item-dragging');
    }, 10);
  };

  window.handleDropdownItemDragOver = function (e, targetColId) {
    if (!draggedDropdownItemColId || draggedDropdownItemColId === targetColId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';

    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const isTop = e.clientY < (rect.top + rect.height / 2);

    if (isTop) {
      el.classList.add('item-drag-over-top');
      el.classList.remove('item-drag-over-bottom');
    } else {
      el.classList.add('item-drag-over-bottom');
      el.classList.remove('item-drag-over-top');
    }
  };

  window.handleDropdownItemDragLeave = function (e) {
    const el = e.currentTarget;
    el.classList.remove('item-drag-over-top', 'item-drag-over-bottom');
  };

  window.handleDropdownItemDrop = function (e, targetColId) {
    e.preventDefault();
    e.stopPropagation();

    const el = e.currentTarget;
    const isTop = el.classList.contains('item-drag-over-top') || (!el.classList.contains('item-drag-over-bottom') && e.clientY < (el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2));

    document.querySelectorAll('.col-check-item').forEach(item => {
      item.classList.remove('item-dragging', 'item-drag-over-top', 'item-drag-over-bottom');
    });

    const sourceColId = draggedDropdownItemColId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : null);
    draggedDropdownItemColId = null;

    if (!sourceColId || sourceColId === targetColId) return;

    const order = [...wbsState.columnOrder];
    const srcIdx = order.indexOf(sourceColId);
    if (srcIdx === -1) return;
    order.splice(srcIdx, 1);

    const tgtIdx = order.indexOf(targetColId);
    if (tgtIdx === -1) return;

    if (isTop) {
      order.splice(tgtIdx, 0, sourceColId);
    } else {
      order.splice(tgtIdx + 1, 0, sourceColId);
    }

    wbsState.columnOrder = order;
    saveColumnOrder();

    renderWbsColDropdownList(wbsState.colSearchQuery);
    renderWbsTableHead();
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);
  };

  window.handleDropdownItemDragEnd = function (e) {
    draggedDropdownItemColId = null;
    document.querySelectorAll('.col-check-item').forEach(item => {
      item.classList.remove('item-dragging', 'item-drag-over-top', 'item-drag-over-bottom');
    });
  };

  // Close column dropdown & SAP status dropdown on click outside
  document.addEventListener('click', function (e) {
    const wrap = document.getElementById('wbsColDropdownWrap');
    const panel = document.getElementById('wbsColDropdownPanel');
    if (panel && panel.style.display !== 'none') {
      if (wrap && !wrap.contains(e.target)) {
        panel.style.display = 'none';
      }
    }

    const sapPanel = document.getElementById('wbsSapThDropdownPanel');
    const sapBtn = document.getElementById('btnWbsSapThDropdown');
    if (sapPanel && sapPanel.style.display !== 'none') {
      if (!sapPanel.contains(e.target) && (!sapBtn || !sapBtn.contains(e.target))) {
        window.closeWbsSapThDropdown();
      }
    }

    const planPanel = document.getElementById('wbsPlanCloseThDropdownPanel');
    const planBtn = document.getElementById('btnWbsPlanCloseThDropdown');
    if (planPanel && planPanel.style.display !== 'none') {
      if (!planPanel.contains(e.target) && (!planBtn || !planBtn.contains(e.target))) {
        window.closeWbsPlanCloseThDropdown();
      }
    }
  });

  /**
   * Toggle fullscreen mode for Data Table
   */
  window.toggleTableFullscreen = function (btn) {
    const card = btn ? (btn.closest('.table-card') || btn.closest('.content-card')) : document.getElementById('wbsTableCard');
    if (!card) return;

    const isFull = card.classList.toggle('is-fullscreen');
    document.body.classList.toggle('has-fullscreen-table', isFull);

    const allBtns = card.querySelectorAll('.btn-wbs-fullscreen, .btn-fullscreen');
    allBtns.forEach(b => {
      if (isFull) {
        b.setAttribute('title', 'กดคืนหน้าจอปกติ (ESC)');
      } else {
        b.setAttribute('title', 'ขยายตารางเต็มหน้าจอ');
        b.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
          </svg>
          <span>ขยายเต็มจอ</span>
        `;
      }
    });

    if (window.showToast) {
      window.showToast(isFull ? 'ขยายตารางเต็มหน้าจอแล้ว (กด คืนหน้าจอปกติ หรือ ESC เพื่อย่อ)' : 'ย่อตารางเป็นขนาดปกติแล้ว', 'info');
    }

    setTimeout(() => {
      if (window.updateWbsLeftScrollbar) window.updateWbsLeftScrollbar();
    }, 100);
  };

  // Listen for Escape key to exit table fullscreen or close dropdowns
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      const pinModal = document.getElementById('adminPinModal');
      if (pinModal && pinModal.style.display !== 'none') {
        if (typeof window.closeAdminPinModal === 'function') window.closeAdminPinModal();
        return;
      }
      const editModal = document.getElementById('wbsEditNoteModal');
      if (editModal && editModal.style.display !== 'none') {
        if (typeof window.closeWbsEditNoteModal === 'function') window.closeWbsEditNoteModal();
        return;
      }
      const sapPanel = document.getElementById('wbsSapThDropdownPanel');
      if (sapPanel && sapPanel.style.display !== 'none') {
        window.closeWbsSapThDropdown();
        return;
      }
      const planPanel = document.getElementById('wbsPlanCloseThDropdownPanel');
      if (planPanel && planPanel.style.display !== 'none') {
        window.closeWbsPlanCloseThDropdown();
        return;
      }
      const panel = document.getElementById('wbsColDropdownPanel');
      if (panel && panel.style.display !== 'none') {
        panel.style.display = 'none';
        return;
      }
      const fullTable = document.querySelector('.table-card.is-fullscreen');
      if (fullTable) {
        if (typeof window.returnToNormalScreen === 'function') {
          window.returnToNormalScreen();
        } else {
          const btn = fullTable.querySelector('.btn-wbs-fullscreen, .btn-fullscreen');
          if (btn && window.toggleTableFullscreen) {
            window.toggleTableFullscreen(btn);
          }
        }
        return;
      }
    }
  });

  /**
   * Pagination change page handler
   */
  window.changeWbsPage = function (page) {
    wbsState.page = page;
    const filtered = getFilteredWbsData();
    const sorted = sortWbsData(filtered);
    renderWbsTable(sorted, filtered.length);

    const tableCard = document.querySelector('#tab-wbs .table-card');
    if (tableCard) {
      tableCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  /**
   * Reset in-table sub-filters
   */
  window.resetWbsSubFilters = function () {
    wbsState.search = '';
    wbsState.budget = 'ALL';
    wbsState.office = 'ALL';
    wbsState.engineer = 'ALL';
    wbsState.planClose = 'ALL';
    wbsState.sapStatus = 'ALL';
    if (wbsState.selectedSapStatuses) wbsState.selectedSapStatuses.clear();
    if (wbsState.tableSapStatuses) wbsState.tableSapStatuses.clear();
    if (wbsState.tablePlanCloseStatuses) wbsState.tablePlanCloseStatuses.clear();
    window.closeWbsSapThDropdown();
    window.closeWbsPlanCloseThDropdown();
    wbsState.page = 1;

    const sInput = document.getElementById('wbsTableSearchInput');
    if (sInput) sInput.value = '';

    const bSelect = document.getElementById('wbsBudgetFilterSelect');
    if (bSelect) bSelect.value = 'ALL';

    const oSelect = document.getElementById('wbsOfficeFilterSelect');
    if (oSelect) oSelect.value = 'ALL';

    const eSelect = document.getElementById('wbsEngineerFilterSelect');
    if (eSelect) eSelect.value = 'ALL';

    const pcSelect = document.getElementById('wbsPlanCloseFilterSelect');
    if (pcSelect) pcSelect.value = 'ALL';

    renderWbsTab();
    if (window.showToast) window.showToast('รีเซ็ตตัวกรองในตาราง WBS เรียบร้อยแล้ว', 'info');
  };

  /**
   * Copy single WBS Code
   */
  window.copyWbsCode = function (code) {
    copyTextToClipboard(code, `คัดลอกรหัส WBS: ${code} เรียบร้อยแล้ว`);
  };

  /**
   * Copy All Filtered WBS Codes (Newline Separated)
   */
  window.copyFilteredWbsCodes = function () {
    const filtered = getFilteredWbsData();
    if (!filtered.length) {
      if (window.showToast) window.showToast('ไม่พบรายการ WBS ที่กรองไว้', 'warning');
      return;
    }

    const codes = filtered.map(i => i.wbs).filter(Boolean);
    const text = codes.join('\n');
    copyTextToClipboard(text, `คัดลอกรหัส WBS ทั้งหมด ${codes.length.toLocaleString('th-TH')} รายการ เรียบร้อยแล้ว`);
  };

  /**
   * Export Filtered WBS Records to CSV (with UTF-8 BOM for Thai support in Excel)
   */
  window.exportWbsToCsv = function () {
    const filtered = getFilteredWbsData();
    if (!filtered.length) {
      if (window.showToast) window.showToast('ไม่มีข้อมูลสำหรับส่งออก', 'warning');
      return;
    }

    const orderedDefs = getOrderedColDefs();
    const exportCols = orderedDefs.filter(c => wbsState.visibleColumns[c.id]);
    const headers = exportCols.map(c => `"${c.label.replace(/"/g, '""')}"`);

    const rows = filtered.map((item, idx) => {
      return exportCols.map(c => {
        if (c.id === 'id') return idx + 1;
        const val = item[c.id];
        if (val === null || val === undefined) return '""';
        if (c.isPercent || c.id === 'pctMatWithdraw' || c.id === 'pctExpenseWithdraw') {
          const raw = Number(val);
          const p = isNaN(raw) ? 0 : (raw <= 1 && raw > 0 ? raw * 100 : raw);
          return `"${p.toFixed(2)}%"`;
        }
        if (c.isMoney) {
          const num = Number(val);
          return isNaN(num) ? `"${String(val).replace(/"/g, '""')}"` : num.toFixed(2);
        }
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    link.setAttribute('download', `PEA_AUC_WBS_Remaining_Merged_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (window.showToast) {
      window.showToast(`ส่งออกข้อมูล WBS สำเร็จ ${filtered.length.toLocaleString('th-TH')} รายการ (${exportCols.length} คอลัมน์)`, 'success');
    }
  };

  /**
   * Helper: Parse File 04 rows into a Map keyed by WBS code
   */
  function parseFile04RowsToMap(rows, headerRow, wbsIdx) {
    const toNum = (v) => {
      if (v === null || v === undefined || v === '') return 0;
      const n = Number(String(v).replace(/,/g, ''));
      return isNaN(n) ? 0 : Math.round(n * 100) / 100;
    };

    const descIdx = headerRow.findIndex(h => h.includes('คำอธิบาย') || h.includes('ภาษาไทย') || h.includes('ชื่อ'));
    const statusIdx = headerRow.findIndex(h => h.toUpperCase().includes('STATUS') || h.includes('สถานะ'));
    const lvIdx = headerRow.findIndex(h => h.toUpperCase() === 'LV' || h.includes('ระดับ'));
    const origBudgetIdx = headerRow.findIndex(h => h.includes('ต้นแบบ'));
    const currBudgetIdx = headerRow.findIndex(h => h.includes('ปัจจุบัน'));
    const allocIdx = headerRow.findIndex(h => h.includes('จัดสรร'));
    const distIdx = headerRow.findIndex(h => h.includes('กระจายได้'));
    const prPoIdx = headerRow.findIndex(h => h.toUpperCase().includes('PR/PO') || h.toUpperCase().includes('PR'));
    const act121Idx = headerRow.findIndex(h => h.includes('121'));
    const actCheckIdx = headerRow.findIndex(h => h.includes('เช็คงบ') && !h.includes('ไม่'));
    const actPostIdx = headerRow.findIndex(h => h.includes('Post') || h.includes('2016'));
    const actNoCheckIdx = headerRow.findIndex(h => h.includes('ไม่เช็คงบ'));
    const actSiteIdx = headerRow.findIndex(h => h.includes('วัสดุเข้างาน'));
    const actLaborIdx = headerRow.findIndex(h => h.includes('จ้างเหมา'));
    const actCoordIdx = headerRow.findIndex(h => h.includes('ประสานงาน'));
    const actOtherSiteIdx = headerRow.findIndex(h => h.includes('หน้างานอื่นๆ'));
    const actTotalIdx = headerRow.findIndex(h => h.includes('รวม Act') || h.includes('ทั้งหมดที่ควบคุม'));
    const remainIdx = headerRow.findIndex(h => h.includes('งบประมาณคงเหลือ'));
    const planMatIdx = headerRow.findIndex(h => h.includes('Plan') && h.includes('วัสดุ') && !h.includes('เข้างาน'));
    const pctMatIdx = headerRow.findIndex(h => h.includes('เบิกพัสดุ') || h.includes('% พัสดุ') || h.includes('%พัสดุ'));
    const planMatSiteIdx = headerRow.findIndex(h => h.includes('Plan') && h.includes('เข้างาน'));
    const planSiteIdx = headerRow.findIndex(h => h.includes('Plan') && h.includes('หน้างาน'));
    const pctExpenseIdx = headerRow.findIndex(h => h.includes('เบิก คชจ') || h.includes('เบิกคชจ') || h.includes('% คชจ') || h.includes('%คชจ'));
    const apprSiteIdx = headerRow.findIndex(h => h.includes('อนุมัติ'));

    const map = new Map();
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const w = row[wbsIdx] ? String(row[wbsIdx]).trim() : '';
      if (!w) continue;

      const actNoCheck = actNoCheckIdx !== -1 ? toNum(row[actNoCheckIdx]) : 0;
      const planMat = planMatIdx !== -1 ? toNum(row[planMatIdx]) : 0;
      let pctMatWithdraw = 0;
      if (pctMatIdx !== -1 && row[pctMatIdx] !== null && row[pctMatIdx] !== undefined && row[pctMatIdx] !== '') {
        const rawPct = toNum(row[pctMatIdx]);
        pctMatWithdraw = rawPct <= 1.0 && rawPct > 0 ? Number((rawPct * 100).toFixed(2)) : Number(rawPct.toFixed(2));
      } else if (planMat > 0) {
        pctMatWithdraw = Number(((actNoCheck / planMat) * 100).toFixed(2));
      }

      const planSite = planSiteIdx !== -1 ? toNum(row[planSiteIdx]) : 0;
      const actTotalCtrl = actTotalIdx !== -1 ? toNum(row[actTotalIdx]) : 0;
      let pctExpenseWithdraw = 0;
      if (pctExpenseIdx !== -1 && row[pctExpenseIdx] !== null && row[pctExpenseIdx] !== undefined && row[pctExpenseIdx] !== '') {
        const rawPctE = toNum(row[pctExpenseIdx]);
        pctExpenseWithdraw = rawPctE <= 1.0 && rawPctE > 0 ? Number((rawPctE * 100).toFixed(2)) : Number(rawPctE.toFixed(2));
      } else if (planSite > 0) {
        pctExpenseWithdraw = Number(((actTotalCtrl / planSite) * 100).toFixed(2));
      }

      const rawStatus = statusIdx !== -1 && row[statusIdx] ? String(row[statusIdx]).trim() : '';
      map.set(w, {
        description: descIdx !== -1 && row[descIdx] ? String(row[descIdx]).trim() : '',
        statusSap: formatSapStatusShort(rawStatus),
        status: rawStatus,
        level: lvIdx !== -1 ? toNum(row[lvIdx]) : 3,
        budgetOrigin: origBudgetIdx !== -1 ? toNum(row[origBudgetIdx]) : 0,
        budgetCurrent: currBudgetIdx !== -1 ? toNum(row[currBudgetIdx]) : 0,
        budgetAlloc: allocIdx !== -1 ? toNum(row[allocIdx]) : 0,
        budgetDist: distIdx !== -1 ? toNum(row[distIdx]) : 0,
        prPo: prPoIdx !== -1 ? toNum(row[prPoIdx]) : 0,
        actMat121: act121Idx !== -1 ? toNum(row[act121Idx]) : 0,
        actMatCheck: actCheckIdx !== -1 ? toNum(row[actCheckIdx]) : 0,
        actMatPost: actPostIdx !== -1 ? toNum(row[actPostIdx]) : 0,
        actMatNoCheck: actNoCheck,
        actMatSite: actSiteIdx !== -1 ? toNum(row[actSiteIdx]) : 0,
        actLabor: actLaborIdx !== -1 ? toNum(row[actLaborIdx]) : 0,
        actCoord: actCoordIdx !== -1 ? toNum(row[actCoordIdx]) : 0,
        actOtherSite: actOtherSiteIdx !== -1 ? toNum(row[actOtherSiteIdx]) : 0,
        actTotalCtrl: actTotalCtrl,
        budgetRemain: remainIdx !== -1 ? toNum(row[remainIdx]) : 0,
        planMat: planMat,
        pctMatWithdraw: pctMatWithdraw,
        planMatSite: planMatSiteIdx !== -1 ? toNum(row[planMatSiteIdx]) : 0,
        planSite: planSite,
        pctExpenseWithdraw: pctExpenseWithdraw,
        apprSite: apprSiteIdx !== -1 ? toNum(row[apprSiteIdx]) : 0
      });
    }
    return map;
  }

  /**
   * Helper: Parse File 05 rows into a Map keyed by WBS code
   */
  function parseFile05RowsToMap(rows, headerRow, wbsIdx) {
    const toNum = (v) => {
      if (v === null || v === undefined || v === '') return 0;
      const n = Number(String(v).replace(/,/g, ''));
      return isNaN(n) ? 0 : Math.round(n * 100) / 100;
    };

    const rowIdx = headerRow.findIndex(h => h === '.' || h.includes('ลำดับ'));
    const lvIdx = headerRow.findIndex(h => h.includes('ระดับ'));
    const objDescIdx = headerRow.findIndex(h => h.includes('ออบเจค'));

    let costIdx = -1;
    let currIdx = -1;
    for (let c = 0; c < headerRow.length; c++) {
      const h = headerRow[c];
      if (h.includes('ต้นทุนจริง') || h.includes('มูลค่า') || h.includes('AUC')) {
        if (costIdx === -1) {
          costIdx = c;
        } else if (currIdx === -1) {
          currIdx = c;
        }
      }
    }
    if (currIdx === -1) {
      currIdx = headerRow.findIndex(h => h.includes('สกุล') || h.toUpperCase().includes('CURRENCY') || h === 'THB');
    }

    const map = new Map();
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const w = row[wbsIdx] ? String(row[wbsIdx]).trim() : '';
      if (!w) continue;

      map.set(w, {
        cn41Row: rowIdx !== -1 && row[rowIdx] ? String(row[rowIdx]).trim() : '',
        cn41Level: lvIdx !== -1 && row[lvIdx] ? String(row[lvIdx]).trim() : '',
        cn41ObjDesc: objDescIdx !== -1 && row[objDescIdx] ? String(row[objDescIdx]).trim() : '',
        cn41ActualCost: costIdx !== -1 ? toNum(row[costIdx]) : 0,
        cn41Currency: currIdx !== -1 && row[currIdx] ? String(row[currIdx]).trim() : 'THB'
      });
    }
    return map;
  }

  /**
   * Helper: Parse File 06 rows into a Map keyed by WBS code (Google Sheet แผนงานแล้วเสร็จ)
   */
  function parseFile06RowsToMap(rows, headerRow, wbsIdx) {
    const planIdx = headerRow.findIndex(h => h.includes('แผนปิดงาน') || h.includes('แผนงานแล้วเสร็จ') || h.includes('แผนปิด'));
    const noteIdx = headerRow.findIndex(h => h.includes('หมายเหตุ') || h.includes('Remark') || h.includes('Note'));

    const map = new Map();
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const w = row[wbsIdx] ? String(row[wbsIdx]).trim() : '';
      if (!w) continue;

      const p = planIdx !== -1 && row[planIdx] ? String(row[planIdx]).trim() : '';
      const n = noteIdx !== -1 && row[noteIdx] ? String(row[noteIdx]).trim() : '';

      if (map.has(w)) {
        const ex = map.get(w);
        if (p && !ex.planClose.includes(p)) {
          ex.planClose = ex.planClose ? `${ex.planClose}, ${p}` : p;
        }
        if (n && !ex.note.includes(n)) {
          ex.note = ex.note ? `${ex.note}, ${n}` : n;
        }
      } else {
        map.set(w, {
          planClose: p,
          note: n
        });
      }
    }
    return map;
  }

  /**
   * Live Parse Uploaded WBS Excel File (Supports File 03, File 04 ZBUDR064, File 05 CN41, and File 06 Google Sheet)
   */
  window.handleWbsExcelBuffer = function (buffer, fileName) {
    if (!window.XLSX) {
      console.error('SheetJS (XLSX) library not found');
      return false;
    }

    try {
      const wb = window.XLSX.read(buffer, { type: 'array' });
      const firstSheetName = wb.SheetNames[0];
      const ws = wb.Sheets[firstSheetName];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

      if (!rows || rows.length < 2) {
        if (window.showToast) window.showToast('ไฟล์ Excel ไม่มีข้อมูลในแถว', 'warning');
        return false;
      }

      // Detect header row
      const headerRow = rows[0].map(h => String(h).trim());
      const wbsIdx = headerRow.findIndex(h => h.toUpperCase().includes('WBS') || h.includes('โครงการ'));
      if (wbsIdx === -1) {
        return false; // Not a WBS file
      }

      const lowerFile = (fileName || '').toLowerCase();

      // Case A: File 05 (CN41)
      const is05 = headerRow.some(h => h.includes('ออบเจคโครงการ') || h.includes('ต้นทุนจริง')) || lowerFile.includes('05') || lowerFile.includes('cn41');
      if (is05 && !headerRow.some(h => h.includes('งบประมาณต้นแบบ') || h.includes('121*'))) {
        const map05 = parseFile05RowsToMap(rows, headerRow, wbsIdx);
        window.AUC_WBS_05_MAP = map05;

        if (window.AUC_WBS_REMAINING_DATA && Array.isArray(window.AUC_WBS_REMAINING_DATA)) {
          let matched = 0;
          window.AUC_WBS_REMAINING_DATA.forEach(item => {
            const w = (item.wbs || '').trim();
            if (map05.has(w)) {
              Object.assign(item, map05.get(w));
              matched++;
            }
          });
          renderWbsTab();
          if (window.showToast) {
            window.showToast(`🎉 ผสานข้อมูลไฟล์ 05 WBS CN41 (${map05.size.toLocaleString()} รายการ) เข้ากับไฟล์ 03 WBS สำเร็จ (ตรงกัน ${matched.toLocaleString()} รายการ)`, 'success');
          }
          return true;
        }
      }

      // Case B: File 04 (ZBUDR064)
      const is04 = headerRow.some(h =>
        h.includes('Status') || h.includes('สถานะ') || h.includes('งบประมาณต้นแบบ') ||
        h.includes('121*') || h.includes('ZBUDR')
      ) || lowerFile.includes('04');

      if (is04) {
        const map04 = parseFile04RowsToMap(rows, headerRow, wbsIdx);
        window.AUC_WBS_04_MAP = map04;

        if (window.AUC_WBS_REMAINING_DATA && Array.isArray(window.AUC_WBS_REMAINING_DATA)) {
          let matched = 0;
          window.AUC_WBS_REMAINING_DATA.forEach(item => {
            const w = (item.wbs || '').trim();
            if (map04.has(w)) {
              Object.assign(item, map04.get(w));
              matched++;
            }
          });
          renderWbsTab();
          if (window.showToast) {
            window.showToast(`🎉 ผสานข้อมูลไฟล์ 04 WBS ZBUDR064 (${map04.size.toLocaleString()} รายการ) เข้ากับไฟล์ 03 WBS สำเร็จ (ตรงกัน ${matched.toLocaleString()} รายการ)`, 'success');
          }
          return true;
        }
      }

      // Case D: File 06 (Google Sheet แผนงานแล้วเสร็จ)
      const is06 = headerRow.some(h => h.includes('แผนปิดงาน') || h.includes('แผนงานแล้วเสร็จ')) || lowerFile.includes('06') || lowerFile.includes('google sheet') || lowerFile.includes('แผนงานแล้วเสร็จ');
      if (is06 && !headerRow.some(h => h.includes('งบประมาณต้นแบบ') || h.includes('ต้นทุนจริง'))) {
        const map06 = parseFile06RowsToMap(rows, headerRow, wbsIdx);
        window.AUC_WBS_06_MAP = map06;

        if (window.AUC_WBS_REMAINING_DATA && Array.isArray(window.AUC_WBS_REMAINING_DATA)) {
          let matched = 0;
          window.AUC_WBS_REMAINING_DATA.forEach(item => {
            const w = (item.wbs || '').trim();
            if (map06.has(w)) {
              Object.assign(item, map06.get(w));
              matched++;
            }
          });
          renderWbsTab();
          if (window.showToast) {
            window.showToast(`🎉 ผสานข้อมูลไฟล์ 06 แผนงานแล้วเสร็จ (${map06.size.toLocaleString()} รายการ) เข้ากับไฟล์ 03 WBS สำเร็จ (ตรงกัน ${matched.toLocaleString()} รายการ)`, 'success');
          }
          return true;
        }
      }

      // Case C: File 03 (Base Master Table)
      const critIdx = headerRow.findIndex(h => h.includes('เกณฑ์'));
      const provIdx = headerRow.findIndex(h => h.includes('พื้นที่'));
      const offIdx = headerRow.findIndex(h => h.includes('กอง') || h.includes('กฟฟ'));
      const budgetIdx = headerRow.findIndex(h => h === 'งบ' || h.includes('งบประมาณ'));
      const engIdx = headerRow.findIndex(h => h.includes('ช่าง'));
      const deptIdx = headerRow.findIndex(h => h.includes('สังกัด'));
      const typeIdx = headerRow.findIndex(h => h === 'ประเภท');

      const records = [];
      const map04 = window.AUC_WBS_04_MAP;
      const map05 = window.AUC_WBS_05_MAP;
      const map06 = window.AUC_WBS_06_MAP;

      for (let r = 1; r < rows.length; r++) {
        const row = rows[r];
        const wbs = row[wbsIdx] ? String(row[wbsIdx]).trim() : '';
        if (!wbs) continue;

        const baseItem = {
          id: records.length + 1,
          criteria: critIdx !== -1 && row[critIdx] ? String(row[critIdx]).trim() : '',
          province: provIdx !== -1 && row[provIdx] ? String(row[provIdx]).trim() : '',
          office: offIdx !== -1 && row[offIdx] ? String(row[offIdx]).trim() : '',
          budget: budgetIdx !== -1 && row[budgetIdx] ? String(row[budgetIdx]).trim() : '',
          wbs: wbs,
          engineer: engIdx !== -1 && row[engIdx] ? String(row[engIdx]).trim() : '',
          department: deptIdx !== -1 && row[deptIdx] ? String(row[deptIdx]).trim() : '',
          type: typeIdx !== -1 && row[typeIdx] ? String(row[typeIdx]).trim() : ''
        };

        // Left Join File 04 if present
        if (map04 && map04.has(wbs)) {
          Object.assign(baseItem, map04.get(wbs));
        }

        // Left Join File 05 if present
        if (map05 && map05.has(wbs)) {
          Object.assign(baseItem, map05.get(wbs));
        }

        // Left Join File 06 if present
        if (map06 && map06.has(wbs)) {
          Object.assign(baseItem, map06.get(wbs));
        }

        records.push(baseItem);
      }

      if (records.length > 0) {
        window.AUC_WBS_REMAINING_DATA = records;
        applyCachedGoogleSheetData();
        renderWbsTab();
        if (window.showToast) {
          window.showToast(`🎉 โหลดไฟล์ 03 WBS สำเร็จ ${records.length.toLocaleString('th-TH')} รายการ จาก ${fileName}`, 'success');
        }
        return true;
      }
    } catch (err) {
      console.error('Error parsing WBS Excel buffer:', err);
    }
    return false;
  };

  /**
   * Setup Event Listeners
   */
  function setupWbsListeners() {
    // 1. In-table Search Input
    const sInput = document.getElementById('wbsTableSearchInput');
    if (sInput) {
      let debounceTimer = null;
      sInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          wbsState.search = e.target.value;
          wbsState.page = 1;
          renderWbsTab();
        }, 180);
      });
    }

    // 2. In-table Budget Dropdown
    const bSelect = document.getElementById('wbsBudgetFilterSelect');
    if (bSelect) {
      bSelect.addEventListener('change', (e) => {
        wbsState.budget = e.target.value;
        wbsState.page = 1;
        renderWbsTab();
      });
    }

    // 2.1 In-table Office Dropdown (กอง / กฟฟ.)
    const oSelect = document.getElementById('wbsOfficeFilterSelect');
    if (oSelect) {
      oSelect.addEventListener('change', (e) => {
        wbsState.office = e.target.value;
        wbsState.page = 1;
        renderWbsTab();
      });
    }

    // 3. In-table Engineer Dropdown
    const eSelect = document.getElementById('wbsEngineerFilterSelect');
    if (eSelect) {
      eSelect.addEventListener('change', (e) => {
        wbsState.engineer = e.target.value;
        wbsState.page = 1;
        renderWbsTab();
      });
    }

    // 3.1. In-table Plan Close Dropdown (File 06)
    const pcSelect = document.getElementById('wbsPlanCloseFilterSelect');
    if (pcSelect) {
      pcSelect.addEventListener('change', (e) => {
        wbsState.planClose = e.target.value;
        wbsState.page = 1;
        renderWbsTab();
      });
    }

    // 4. บังคับแสดงทั้งหมดตลอด (นำตัวเลือกแถวต่อหน้าออกตามคำสั่งผู้ใช้งาน)
    wbsState.pageSize = 999999;

    // 5. Connect to Top Global Filter Controls (debounced & deduplicated against app.js renderAll)
    let globalSyncTimer = null;
    const scheduleWbsGlobalSync = (delayMs = 16) => {
      clearTimeout(globalSyncTimer);
      globalSyncTimer = setTimeout(() => {
        const currentFullSig = getWbsFilterSignature(true);
        const currentSelectionSig = getWbsFilterSignature(false);
        const pane = document.getElementById('tab-wbs');
        const isWbsActive = !!(pane && pane.classList.contains('active'));
        if (isWbsActive && _lastRenderedWbsSig === currentFullSig && _lastRenderedWbsVersion === _wbsDataVersion && !wbsState._dirtyRender) {
          return;
        }
        if (!isWbsActive && wbsState.lastFilterSignature === currentSelectionSig && _lastRenderedWbsVersion === _wbsDataVersion && wbsState._dirtyRender) {
          return;
        }
        wbsState.page = 1;
        renderWbsTab();
      }, delayMs);
    };

    const topCrit = document.getElementById('filterCriteria');
    if (topCrit) {
      topCrit.addEventListener('change', () => scheduleWbsGlobalSync(16));
    }

    const topProv = document.getElementById('filterProvince');
    if (topProv) {
      topProv.addEventListener('change', () => scheduleWbsGlobalSync(16));
    }

    const topOff = document.getElementById('filterOffice');
    if (topOff) {
      topOff.addEventListener('change', () => scheduleWbsGlobalSync(16));
    }

    const topSearch = document.getElementById('searchInput');
    if (topSearch) {
      topSearch.addEventListener('input', () => scheduleWbsGlobalSync(210));
    }

    const topMonth = document.getElementById('filterMonth');
    if (topMonth) {
      topMonth.addEventListener('change', () => scheduleWbsGlobalSync(16));
    }

    window.resetWbsAllFilters = function () {
      wbsState.search = '';
      wbsState.budget = 'ALL';
      wbsState.office = 'ALL';
      wbsState.engineer = 'ALL';
      wbsState.planClose = 'ALL';
      wbsState.sapStatus = 'ALL';
      if (wbsState.selectedSapStatuses) wbsState.selectedSapStatuses.clear();
      if (wbsState.tableSapStatuses) wbsState.tableSapStatuses.clear();
      if (wbsState.tablePlanCloseStatuses) wbsState.tablePlanCloseStatuses.clear();
      if (wbsState.selectedWbs) wbsState.selectedWbs.clear();
      if (wbsState.exemptWbs) wbsState.exemptWbs.clear();
      wbsState.selectionCriteriaKey = '';
      wbsState.lastFilterSignature = '';
      wbsState.page = 1;
      const sInput = document.getElementById('wbsTableSearchInput');
      if (sInput) sInput.value = '';
      const bSelect = document.getElementById('wbsBudgetFilterSelect');
      if (bSelect) bSelect.value = 'ALL';
      const oSelect = document.getElementById('wbsOfficeFilterSelect');
      if (oSelect) oSelect.value = 'ALL';
      const eSelect = document.getElementById('wbsEngineerFilterSelect');
      if (eSelect) eSelect.value = 'ALL';
      setTimeout(() => {
        if (typeof renderWbsTab === 'function') renderWbsTab();
      }, 50);
    };

    const btnResetTop = document.getElementById('btnResetFilters');
    if (btnResetTop) {
      btnResetTop.addEventListener('click', () => {
        if (typeof window.resetWbsAllFilters === 'function') {
          window.resetWbsAllFilters();
        }
      });
    }

    // Initialize Left-side Table Scrollbar
    initWbsLeftScrollbar();
  }

  /* ==========================================================================
   * 1. LEFT-SIDE TABLE SCROLLBAR (แถบสไลด์ฝั่งซ้ายของตาราง WBS)
   * ========================================================================== */
  function initWbsLeftScrollbar() {
    const wrapper = document.getElementById('wbsTableScrollWrapper');
    const scrollbar = document.getElementById('wbsLeftScrollbar');
    const track = document.getElementById('wbsLeftScrollbarTrack');
    const thumb = document.getElementById('wbsLeftScrollbarThumb');
    const btnToTop = document.getElementById('btnWbsLeftScrollToTop');
    const btnToBottomTop = document.getElementById('btnWbsLeftScrollToBottomTopGroup');
    const btnUp = document.getElementById('btnWbsLeftScrollUp');
    const btnDown = document.getElementById('btnWbsLeftScrollDown');
    const btnToTopBottom = document.getElementById('btnWbsLeftScrollToTopBottomGroup');
    const btnToBottom = document.getElementById('btnWbsLeftScrollToBottom');
    const tableEl = document.getElementById('wbsTableResponsive');

    if (!scrollbar || !track || !thumb || !tableEl) return;

    window.scrollWbsTableToTop = function () {
      const table = document.getElementById('wbsTableResponsive');
      if (table) table.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.scrollWbsTableToBottom = function () {
      const table = document.getElementById('wbsTableResponsive');
      if (table) table.scrollTo({ top: table.scrollHeight, behavior: 'smooth' });
    };

    window.scrollWbsTableStepUp = function () {
      const table = document.getElementById('wbsTableResponsive');
      if (table) table.scrollBy({ top: -160, behavior: 'smooth' });
    };

    window.scrollWbsTableStepDown = function () {
      const table = document.getElementById('wbsTableResponsive');
      if (table) table.scrollBy({ top: 160, behavior: 'smooth' });
    };

    let isDragging = false;
    let startY = 0;
    let startScrollTop = 0;

    function updateScrollbar() {
      const clientH = tableEl.clientHeight;
      const scrollH = tableEl.scrollHeight;
      const trackH = track.clientHeight;

      if (scrollH <= clientH || trackH <= 0) {
        scrollbar.classList.add('is-disabled');
        thumb.style.display = 'none';
        return;
      }

      scrollbar.classList.remove('is-disabled');
      thumb.style.display = 'flex';

      const thumbH = Math.max(26, Math.round((clientH / scrollH) * trackH));
      const maxScroll = scrollH - clientH;
      const maxTrack = Math.max(1, trackH - thumbH);
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, tableEl.scrollTop / maxScroll)) : 0;

      thumb.style.height = `${thumbH}px`;
      thumb.style.top = `${ratio * maxTrack}px`;
    }

    window.updateWbsLeftScrollbar = updateScrollbar;

    // Listen to table scroll
    tableEl.addEventListener('scroll', () => {
      if (!isDragging) updateScrollbar();
    }, { passive: true });

    // Thumb dragging using Pointer Events (Mouse + Touch)
    thumb.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      startY = e.clientY;
      startScrollTop = tableEl.scrollTop;
      thumb.classList.add('is-dragging');
      try { thumb.setPointerCapture(e.pointerId); } catch (_) { }
    });

    thumb.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
      const deltaY = e.clientY - startY;
      const clientH = tableEl.clientHeight;
      const scrollH = tableEl.scrollHeight;
      const trackH = track.clientHeight;
      const thumbH = thumb.offsetHeight;
      const maxScroll = scrollH - clientH;
      const maxTrack = trackH - thumbH;

      if (maxTrack > 0 && maxScroll > 0) {
        const scrollDelta = (deltaY / maxTrack) * maxScroll;
        tableEl.scrollTop = Math.min(maxScroll, Math.max(0, startScrollTop + scrollDelta));
        updateScrollbar();
      }
    });

    const stopDrag = (e) => {
      if (isDragging) {
        isDragging = false;
        thumb.classList.remove('is-dragging');
        try { thumb.releasePointerCapture(e.pointerId); } catch (_) { }
      }
    };
    thumb.addEventListener('pointerup', stopDrag);
    thumb.addEventListener('pointercancel', stopDrag);

    // Clicking track outside thumb jumps
    track.addEventListener('pointerdown', (e) => {
      if (e.target === thumb || thumb.contains(e.target)) return;
      e.preventDefault();
      const trackRect = track.getBoundingClientRect();
      const clickY = e.clientY - trackRect.top;
      const thumbH = thumb.offsetHeight;
      const trackH = trackRect.height;
      const maxTrack = trackH - thumbH;
      const targetRatio = Math.min(1, Math.max(0, (clickY - thumbH / 2) / maxTrack));
      const maxScroll = tableEl.scrollHeight - tableEl.clientHeight;
      tableEl.scrollTo({
        top: targetRatio * maxScroll,
        behavior: 'smooth'
      });
    });

    // 1. ปุ่มไปบนสุด (Top group)
    if (btnToTop) {
      btnToTop.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollWbsTableToTop();
      });
    }

    // 2. ปุ่มไปล่างสุด (Top group)
    if (btnToBottomTop) {
      btnToBottomTop.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollWbsTableToBottom();
      });
    }

    // 3. Step up button
    if (btnUp) {
      btnUp.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollWbsTableStepUp();
      });
    }

    // 4. Step down button
    if (btnDown) {
      btnDown.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollWbsTableStepDown();
      });
    }

    // 5. ปุ่มไปบนสุด (Bottom group)
    if (btnToTopBottom) {
      btnToTopBottom.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollWbsTableToTop();
      });
    }

    // 6. ปุ่มไปล่างสุด (Bottom group)
    if (btnToBottom) {
      btnToBottom.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollWbsTableToBottom();
      });
    }

    // Wheel event on scrollbar itself
    scrollbar.addEventListener('wheel', (e) => {
      e.preventDefault();
      tableEl.scrollTop += e.deltaY;
    }, { passive: false });

    // Initial update
    setTimeout(updateScrollbar, 60);

    // ResizeObserver on table and wrapper
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => updateScrollbar());
      ro.observe(tableEl);
      if (wrapper) ro.observe(wrapper);
    }
  }

  /* ==========================================================================
   * LIVE EDIT WBS NOTE & PLAN (GOOGLE SHEET MULTI-TAB LIVE SYNC)
   * ========================================================================== */
  const GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbx4HDlMYeUK8vwogY7zt3ir-pQPHEeVwanXpaLvhGoobUDA9NnSW55yKJDwyBxdlARbaw/exec';
  let currentEditingWbsItem = null;
  let latestGoogleSheetPlanOptions = [];

  /**
   * Strictly 3 Google Sheet choices for wbsEditModalPlan dropdown (Q4 2569)
   * ป้องกันการสแกนข้อมูลเก่าที่ติด ไตรมาส 4 หรือ งวดบัญชี สค มาปน
   */
  function refreshWbsPlanCloseDropdownOptions(currentSelectedVal = undefined) {
    const elPlan = document.getElementById('wbsEditModalPlan');
    if (!elPlan) return;

    // กำหนด 3 ตัวเลือกตรงตาม Google Sheet เท่านั้น
    const exactOptions = [
      'งวดบัญชี ต.ค. 69',
      'งวดบัญชี พ.ย. 69',
      'งวดบัญชี ธ.ค. 69'
    ];

    const activeVal = (currentSelectedVal !== undefined ? currentSelectedVal : (elPlan.value || '')).trim();

    let html = `<option value="">-- ไม่ระบุแผนปิดงาน (เว้นว่าง) --</option>`;
    exactOptions.forEach(opt => {
      const isSelected = (opt === activeVal) ? 'selected' : '';
      html += `<option value="${escapeHtml(opt)}" ${isSelected}>${escapeHtml(opt)}</option>`;
    });

    elPlan.innerHTML = html;

    // ถ้าค่าเดิมตรงกับ 1 ใน 3 ตัวเลือก ให้เลือกค่านั้น หากไม่ตรงให้เป็นค่าว่างเพื่อเลือกใหม่
    if (exactOptions.includes(activeVal)) {
      elPlan.value = activeVal;
    } else {
      elPlan.value = '';
    }
  }

  window.openWbsEditNoteModal = function (wbsCode) {
    if (!wbsCode) return;
    const isWbsAuth = (typeof window.isWbsEditAuthenticated === 'function')
      ? window.isWbsEditAuthenticated()
      : false;

    if (!isWbsAuth) {
      window.pendingWbsEditWbs = wbsCode;
      if (typeof window.openAdminPinModal === 'function') {
        window.openAdminPinModal('wbs');
        const pinModal = document.getElementById('adminPinModal');
        if (pinModal) {
          if (pinModal.parentNode !== document.body) document.body.appendChild(pinModal);
          pinModal.style.position = 'fixed';
          pinModal.style.inset = '0';
          pinModal.style.zIndex = '200010';
        }
      }
      return;
    }

    const allData = window.AUC_WBS_REMAINING_DATA || [];
    const item = allData.find(x => x.wbs === wbsCode);
    if (!item) {
      if (window.showToast) window.showToast('ไม่พบข้อมูลงาน WBS นี้', 'error');
      return;
    }

    currentEditingWbsItem = item;

    const modal = document.getElementById('wbsEditNoteModal');
    const elWbs = document.getElementById('wbsEditModalWbs');
    const elOffice = document.getElementById('wbsEditModalOffice');
    const elTab = document.getElementById('wbsEditModalTab');
    const elDesc = document.getElementById('wbsEditModalDesc');
    const elPlan = document.getElementById('wbsEditModalPlan');
    const elNote = document.getElementById('wbsEditModalNote');

    if (elWbs) elWbs.textContent = item.wbs || '-';
    if (elOffice) elOffice.textContent = `${item.office || '-'} (${item.engineer || '-'})`;
    if (elTab) elTab.textContent = item.criteria || 'เกณฑ์วัด';
    if (elDesc) elDesc.textContent = item.description || '-';
    if (elNote) elNote.value = item.note || '';

    if (elPlan) {
      const currentPlan = (item.planClose || '').trim();
      refreshWbsPlanCloseDropdownOptions(currentPlan);
    }

    if (modal) {
      if (modal.parentNode !== document.body) {
        document.body.appendChild(modal);
      }
      modal.style.position = 'fixed';
      modal.style.inset = '0';
      modal.style.zIndex = '200000';
      modal.style.display = 'flex';
      setTimeout(() => {
        if (elNote) elNote.focus();
      }, 50);
    }
  };

  window.closeWbsEditNoteModal = function () {
    const modal = document.getElementById('wbsEditNoteModal');
    if (modal) modal.style.display = 'none';
    currentEditingWbsItem = null;
  };

  window.handleWbsEditLockToggle = function (evt) {
    if (evt) {
      evt.preventDefault();
      evt.stopPropagation();
    }
    const isWbsAuth = (typeof window.isWbsEditAuthenticated === 'function')
      ? window.isWbsEditAuthenticated()
      : false;

    if (!isWbsAuth) {
      window.pendingWbsEditWbs = null;
      if (typeof window.openAdminPinModal === 'function') {
        window.openAdminPinModal('wbs');
        const pinModal = document.getElementById('adminPinModal');
        if (pinModal) {
          if (pinModal.parentNode !== document.body) document.body.appendChild(pinModal);
          pinModal.style.position = 'fixed';
          pinModal.style.inset = '0';
          pinModal.style.zIndex = '200010';
        }
      }
    } else {
      if (typeof window.logoutWbsEdit === 'function') {
        window.logoutWbsEdit();
      } else {
        if (typeof window.setWbsEditAuthenticated === 'function') {
          window.setWbsEditAuthenticated(false);
        } else {
          sessionStorage.removeItem('auc_wbs_edit_authenticated');
          window.updateWbsEditLockUI();
        }
      }
    }
  };

  window.updateWbsEditLockUI = function () {
    const isWbsAuth = (typeof window.isWbsEditAuthenticated === 'function')
      ? window.isWbsEditAuthenticated()
      : false;

    // 1. Update header lock buttons in table header (under planClose and note)
    const headerLockBtns = document.querySelectorAll('.btn-th-wbs-lock');
    headerLockBtns.forEach(btn => {
      if (isWbsAuth) {
        btn.classList.add('admin-unlocked');
        btn.innerHTML = `
          <span class="lock-icon">🔓</span>
          <span class="lock-text">ปลดล็อกแล้ว</span>
        `;
        btn.title = 'สิทธิ์ Admin ปลดล็อกแล้ว: สามารถแก้ไขได้ทุกแถว (คลิกเพื่อล็อกกลับ)';
      } else {
        btn.classList.remove('admin-unlocked');
        btn.innerHTML = `
          <span class="lock-icon">🔒</span>
          <span class="lock-text">ปลดล็อกแก้ไข</span>
        `;
        btn.title = 'ล็อกการแก้ไขแผนงานและหมายเหตุ: คลิกเพื่อกรอก Admin PIN ปลดล็อกทุกแถว';
      }
    });

    // Toolbar lock button on top-right (ไว้บนขวา และเหลืออันเดียว)
    const btnLock = document.getElementById('btnToggleWbsEditLock');
    if (btnLock) {
      if (isWbsAuth) {
        btnLock.classList.add('admin-unlocked');
        btnLock.innerHTML = `
          <span class="lock-icon" style="font-size:0.88rem;">🔓</span>
          <span class="lock-text">ปลดล็อคแล้ว (Admin)</span>
        `;
        btnLock.title = 'สิทธิ์ Admin ปลดล็อกแล้ว: สามารถแก้ไขได้ทุกแถว (คลิกเพื่อล็อกกลับ)';
      } else {
        btnLock.classList.remove('admin-unlocked');
        btnLock.innerHTML = `
          <span class="lock-icon" style="font-size:0.88rem;">🔒</span>
          <span class="lock-text">ล็อคเอกสารปิดงาน</span>
        `;
        btnLock.title = 'ล็อกการแก้ไขแผนงานและหมายเหตุ: คลิกเพื่อกรอก Admin PIN ปลดล็อกทุกแถว';
      }
    }

    // 2. Update inline edit buttons in the table
    const editBtns = document.querySelectorAll('.btn-wbs-inline-edit');
    editBtns.forEach(btn => {
      if (isWbsAuth) {
        btn.classList.remove('is-locked');
        btn.innerHTML = '<span class="pencil-icon">✏️</span>';
        btn.title = 'คลิกเพื่อแก้ไขแผนปิดงาน / หมายเหตุ (Google Sheet)';
      } else {
        btn.classList.add('is-locked');
        btn.innerHTML = '<span class="lock-icon">🔒</span>';
        btn.title = 'เฉพาะผู้ดูแลระบบ: คลิกเพื่อกรอกรหัส Admin PIN ปลดล็อกการแก้ไขทุกแถว';
      }
    });
  };

  window.submitWbsEditNoteModal = async function () {
    if (!currentEditingWbsItem) {
      window.closeWbsEditNoteModal();
      return;
    }

    const item = currentEditingWbsItem;
    const elPlan = document.getElementById('wbsEditModalPlan');
    const elNote = document.getElementById('wbsEditModalNote');
    const btnSave = document.getElementById('btnSaveWbsNoteModal');

    const newPlan = elPlan ? elPlan.value.trim() : '';
    const newNote = elNote ? elNote.value.trim() : '';

    const origBtnHtml = btnSave ? btnSave.innerHTML : '<span>💾 บันทึกลง Google Sheet</span>';
    if (btnSave) {
      btnSave.disabled = true;
      btnSave.innerHTML = '<span>⏳ กำลังบันทึก...</span>';
    }

    // 1. Optimistic Update in Local Memory
    item.planClose = newPlan;
    item.note = newNote;
    item.notFoundInSheet = false;

    // บันทึกแถวที่แก้ไขลง LocalStorage แคชทันที
    updateSingleWbsInCache(item.wbs, item.description, newPlan, newNote);

    // 2. Call Google Apps Script API in background
    try {
      const encWbs = encodeURIComponent(item.wbs || '');
      const encDesc = encodeURIComponent(item.description || '');
      const encNote = encodeURIComponent(newNote);
      const encPlan = encodeURIComponent(newPlan);
      const apiUrl = `${GAS_WEBAPP_URL}?action=update&wbs=${encWbs}&desc=${encDesc}&description=${encDesc}&note=${encNote}&plan=${encPlan}&planClose=${encPlan}`;

      // In browser, GAS redirects via 302. Using mode: 'no-cors' allows sending update smoothly
      fetch(apiUrl, { method: 'GET', mode: 'no-cors' }).catch(e => {
        console.warn('GAS fetch notice:', e);
      });

      if (window.showToast) {
        window.showToast(`✅ บันทึกข้อมูลงาน ${item.wbs} สำเร็จ (ส่งข้อมูลเข้า Google Sheet เรียบร้อย)`, 'success');
      }

      invalidateWbsFilterCache();
      window.closeWbsEditNoteModal();
      renderWbsTab();
    } catch (err) {
      console.error('Error submitting edit note:', err);
      if (window.showToast) {
        window.showToast(`⚠️ เกิดข้อผิดพลาดในการส่งข้อมูล: ${err.message}`, 'error');
      }
    } finally {
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.innerHTML = origBtnHtml;
      }
    }
  };

  /**
   * Save full Google Sheet sync data into localStorage
   */
  function saveGoogleSheetDataToCache(data, dataByDesc, planOptions) {
    try {
      const payload = {
        data: data || {},
        dataByDesc: dataByDesc || {}
      };
      localStorage.setItem(WBS_SHEET_CACHE_KEY, JSON.stringify(payload));
      localStorage.setItem(WBS_SHEET_TIME_KEY, String(Date.now()));
      if (Array.isArray(planOptions)) {
        localStorage.setItem(WBS_SHEET_OPTIONS_KEY, JSON.stringify(planOptions));
      }
    } catch (e) {
      console.warn('Could not save Google Sheet data to localStorage:', e);
    }
  }

  /**
   * Update single row edit into localStorage cache
   */
  function updateSingleWbsInCache(wbs, desc, newPlan, newNote) {
    try {
      const savedStr = localStorage.getItem(WBS_SHEET_CACHE_KEY);
      const cache = savedStr ? JSON.parse(savedStr) : { data: {}, dataByDesc: {} };
      if (!cache.data) cache.data = {};
      if (!cache.dataByDesc) cache.dataByDesc = {};

      const cleanWbs = (wbs || '').trim().toUpperCase();
      const cleanDesc = (desc || '').trim().toLowerCase().replace(/\s+/g, '');

      const record = {
        wbs: wbs,
        description: desc,
        planClose: newPlan,
        note: newNote,
        inSheet: true
      };

      if (cleanWbs) cache.data[cleanWbs] = record;
      if (cleanDesc) cache.dataByDesc[cleanDesc] = record;

      localStorage.setItem(WBS_SHEET_CACHE_KEY, JSON.stringify(cache));
      localStorage.setItem(WBS_SHEET_TIME_KEY, String(Date.now()));
      updateSyncButtonStatusUI();
    } catch (e) {
      console.warn('Error updating single WBS in cache:', e);
    }
  }

  /**
   * Apply cached Google Sheet data from localStorage onto window.AUC_WBS_REMAINING_DATA
   */
  function applyCachedGoogleSheetData() {
    invalidateWbsFilterCache();
    try {
      const savedStr = localStorage.getItem(WBS_SHEET_CACHE_KEY);
      if (!savedStr) {
        updateSyncButtonStatusUI();
        return false;
      }
      const cache = JSON.parse(savedStr);
      if (!cache || !cache.data) {
        updateSyncButtonStatusUI();
        return false;
      }

      const sheetMap = cache.data || {};
      const descMap = cache.dataByDesc || {};
      const normalizedSheetMap = {};
      const normalizedDescMap = {};

      Object.keys(sheetMap).forEach(k => {
        normalizedSheetMap[k.trim().toUpperCase()] = sheetMap[k];
      });

      Object.keys(descMap).forEach(k => {
        normalizedDescMap[k.trim().toLowerCase().replace(/\s+/g, '')] = descMap[k];
      });

      const allData = window.AUC_WBS_REMAINING_DATA || [];
      let matchedCount = 0;

      allData.forEach(item => {
        const wKey = (item.wbs || '').trim().toUpperCase();
        const dKey = (item.description || '').trim().toLowerCase().replace(/\s+/g, '');

        let row = normalizedSheetMap[wKey];
        if (!row && dKey && normalizedDescMap[dKey]) {
          row = normalizedDescMap[dKey];
        }
        if (!row && dKey && dKey.length >= 8) {
          const foundDescKey = Object.keys(normalizedDescMap).find(k => k && (k.includes(dKey) || dKey.includes(k)));
          if (foundDescKey) {
            row = normalizedDescMap[foundDescKey];
          }
        }

        if (row) {
          item.planClose = (row.planClose !== undefined && row.planClose !== null) ? String(row.planClose).trim() : '';
          item.note = (row.note !== undefined && row.note !== null) ? String(row.note).trim() : '';
          item.notFoundInSheet = false;
          matchedCount++;
        } else {
          item.planClose = '';
          item.note = '';
          item.notFoundInSheet = true;
        }
      });

      window.AUC_WBS_SYNCED_SHEET = true;

      const savedOpts = localStorage.getItem(WBS_SHEET_OPTIONS_KEY);
      if (savedOpts) {
        try {
          const opts = JSON.parse(savedOpts);
          if (Array.isArray(opts) && opts.length > 0) {
            latestGoogleSheetPlanOptions = opts;
          }
        } catch (e) { }
      }

      updateSyncButtonStatusUI();
      return matchedCount > 0;
    } catch (e) {
      console.warn('Error applying cached Google Sheet data:', e);
      return false;
    }
  }

  /**
   * Update sync button tooltip & dot status
   */
  function updateSyncButtonStatusUI() {
    const btn = document.getElementById('btnSyncGoogleSheet');
    const dot = document.getElementById('wbsSyncStatusDot');
    const hdrText = document.getElementById('wbsHdrSheetSyncTime');
    const syncTimeText = getGoogleSheetSyncTimeText(true);
    const fullTimeText = getGoogleSheetFullSyncTimeText();
    const savedTime = localStorage.getItem(WBS_SHEET_TIME_KEY);

    if (savedTime) {
      if (btn) {
        btn.title = `ซิงค์ Google Sheet ล่าสุดเมื่อ: ${fullTimeText} (คลิกเพื่อดึงข้อมูลอัปเดตใหม่)`;
      }
      if (dot) {
        dot.style.background = '#10B981';
        dot.style.boxShadow = '0 0 6px #10B981';
      }
    } else {
      if (btn) {
        btn.title = 'กดเพื่อซิงค์แผนงานและหมายเหตุล่าสุดจาก Google Sheet ทั้ง 9 แท็บ';
      }
      if (dot) {
        dot.style.background = '#94A3B8';
        dot.style.boxShadow = 'none';
      }
    }

    if (hdrText) {
      hdrText.textContent = syncTimeText;
    }

    // Update any .wbs-th-sync-time in table headers
    document.querySelectorAll('.wbs-th-sync-time').forEach(el => {
      el.textContent = syncTimeText;
      el.title = `เวลาซิงค์ข้อมูลล่าสุดจาก Google Sheet: ${fullTimeText}`;
    });
  }

  let isGoogleSheetSyncInProgress = false;
  let lastSyncTimestamp = 0;

  /**
   * Sync Live Notes and Plan Close from Google Sheet (getAll)
   * รองรับการดึงข้อมูลทิศทาง Google Sheet ➡️ Web Dashboard
   */
  window.syncLiveNotesFromGoogleSheet = async function (isManual = false) {
    const now = Date.now();
    // ป้องกันการเรียกซ้ำซ้อนขณะกำลังซิงค์ หรือหากเพิ่งซิงค์เสร็จไปไม่เกิน 5 วินาที (กรณี Auto-sync)
    if (isGoogleSheetSyncInProgress) return;
    if (!isManual && (now - lastSyncTimestamp < 5000)) return;

    isGoogleSheetSyncInProgress = true;
    const btn = document.getElementById('btnSyncGoogleSheet');
    const dot = document.getElementById('wbsSyncStatusDot');
    if (btn) btn.classList.add('is-syncing');
    if (dot) dot.style.background = '#F59E0B';

    try {
      const resp = await fetch(`${GAS_WEBAPP_URL}?action=getAll`);
      const json = await resp.json();
      if (json && json.status === 'success' && json.data) {
        lastSyncTimestamp = Date.now();
        if (Array.isArray(json.planOptions)) {
          latestGoogleSheetPlanOptions = json.planOptions;
        }

        const sheetMap = json.data || {};
        const descMap = json.dataByDesc || {};
        const normalizedSheetMap = {};
        const normalizedDescMap = {};

        // 1. แม็พด้วยรหัส WBS
        if (sheetMap && typeof sheetMap === 'object') {
          Object.keys(sheetMap).forEach(k => {
            const cleanKey = k.trim().toUpperCase();
            normalizedSheetMap[cleanKey] = sheetMap[k];
          });
        }

        // 2. แม็พด้วย "ชื่องาน" (Job Description) สำหรับแถวที่ WBS ว่างหรือหา WBS ไม่ตรง
        if (descMap && typeof descMap === 'object') {
          Object.keys(descMap).forEach(k => {
            const cleanDescKey = k.trim().toLowerCase().replace(/\s+/g, '');
            normalizedDescMap[cleanDescKey] = descMap[k];
          });
        }

        const allData = window.AUC_WBS_REMAINING_DATA || [];
        let foundInSheetCount = 0;
        let notFoundInSheetCount = 0;

        allData.forEach(item => {
          const wKey = (item.wbs || '').trim().toUpperCase();
          const dKey = (item.description || '').trim().toLowerCase().replace(/\s+/g, '');

          // 1. ตรวจสอบจับคู่ด้วยรหัส WBS ก่อน
          let row = normalizedSheetMap[wKey];

          // 2. หากไม่พบจาก WBS ให้ค้นหาจาก "ชื่องาน" (Job Description) ใน Google Sheet
          if (!row && dKey && normalizedDescMap[dKey]) {
            row = normalizedDescMap[dKey];
          }

          // 3. หากยังไม่พบ ให้ตรวจจับการมีอยู่ของคำ (Substring Match) หากชื่องานมีความยาวตั้งแต่ 8 ตัวอักษรขึ้นไป
          if (!row && dKey && dKey.length >= 8) {
            const foundDescKey = Object.keys(normalizedDescMap).find(k => k && (k.includes(dKey) || dKey.includes(k)));
            if (foundDescKey) {
              row = normalizedDescMap[foundDescKey];
            }
          }

          if (row) {
            // พบใน Google Sheet! (ดึงเฉพาะ แผนปิดงาน และหมายเหตุเท่านั้น)
            item.planClose = (row.planClose !== undefined && row.planClose !== null) ? String(row.planClose).trim() : '';
            item.note = (row.note !== undefined && row.note !== null) ? String(row.note).trim() : '';
            item.notFoundInSheet = false;
            foundInSheetCount++;
          } else {
            // หากหา WBS และ ชื่องาน ใน Google Sheet ไม่เจอเลย:
            // ห้ามนำข้อมูลเก่ามาแสดง ให้ยึดจาก google sheet เท่านั้น
            item.planClose = '';
            item.note = '';
            item.notFoundInSheet = true;
            notFoundInSheetCount++;
          }
        });

        window.AUC_WBS_SYNCED_SHEET = true;

        // บันทึกผลการซิงค์ลง LocalStorage แคช เพื่อให้จำค่าล่าสุดได้ตลอดไปแม้รีเฟรชหน้าจอ
        saveGoogleSheetDataToCache(json.data, json.dataByDesc, json.planOptions);
        updateSyncButtonStatusUI();

        // 🌟 Auto-refresh modal dropdown options with any newly added/modified choices from Google Sheet
        refreshWbsPlanCloseDropdownOptions();

        invalidateWbsFilterCache();
        renderWbsTab();
        if (dot) dot.style.background = '#10B981';
        if (isManual && window.showToast) {
          window.showToast(`🎉 ซิงค์ Google Sheet สำเร็จ: พบใน Sheet ${foundInSheetCount.toLocaleString('th-TH')} งาน (ไม่พบ ${notFoundInSheetCount.toLocaleString('th-TH')} งาน)`, 'success');
        } else if (!isManual && window.showToast) {
          window.showToast(`🔄 Auto-Sync Google Sheet เรียบร้อย (พบ ${foundInSheetCount.toLocaleString('th-TH')} งาน, ไม่พบ ${notFoundInSheetCount.toLocaleString('th-TH')} งาน)`, 'info');
        }
      }
    } catch (err) {
      console.warn('Sync live notes error:', err);
      if (dot) dot.style.background = '#EF4444';
      if (isManual && window.showToast) {
        window.showToast(`ไม่สามารถซิงค์ Google Sheet ได้: ${err.message}`, 'error');
      }
    } finally {
      isGoogleSheetSyncInProgress = false;
      if (btn) btn.classList.remove('is-syncing');
    }
  };

  // Close modal when pressing Escape or clicking backdrop
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('wbsEditNoteModal');
      if (modal && modal.style.display !== 'none') {
        window.closeWbsEditNoteModal();
      }
    }
  });

  const editModalEl = document.getElementById('wbsEditNoteModal');
  if (editModalEl) {
    editModalEl.addEventListener('click', (e) => {
      if (e.target === editModalEl) {
        window.closeWbsEditNoteModal();
      }
    });
  }

  // Expose global functions
  window.renderWbsTab = renderWbsTab;
  window.refreshWbsPlanCloseDropdownOptions = refreshWbsPlanCloseDropdownOptions;
  window.applyCachedGoogleSheetData = applyCachedGoogleSheetData;
  window.updateSyncButtonStatusUI = updateSyncButtonStatusUI;

  // Initialize when DOM is ready (ซิงค์ Google Sheet เฉพาะเมื่อกดปุ่ม #btnSyncGoogleSheet เท่านั้น)
  function initWbsApp() {
    // Default: แสดงปุ่มล็อค (🔒) เสมอ จนกว่าจะปลดล็อกด้วย Admin PIN
    if (typeof window.setWbsEditAuthenticated === 'function') {
      window.setWbsEditAuthenticated(false);
    }
    setupWbsListeners();
    applyCachedGoogleSheetData();
    renderWbsTab();
    refreshWbsPlanCloseDropdownOptions();
    updateSyncButtonStatusUI();
    if (typeof window.updateWbsEditLockUI === 'function') {
      window.updateWbsEditLockUI();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWbsApp);
  } else {
    initWbsApp();
  }

})();
