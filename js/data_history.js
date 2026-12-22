/**
 * PEA AUC Dashboard - Data Import & Modification History Module (Audit Log & Model View)
 * ระบบแสดงประวัติวันที่การนำเข้าข้อมูล บันทึกการแก้ไขข้อมูล และผัง Model View การจัดเก็บข้อมูล
 */

(function () {
  'use strict';

  // Storage key for persistent user-added or dynamic logs
  const STORAGE_CUSTOM_LOGS_KEY = 'AUC_DATA_HISTORY_CUSTOM_LOGS_V1';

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
   * Helper: Copy text to clipboard
   */
  window.copyTextToClipboard = window.copyTextToClipboard || function (text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (window.showToast) window.showToast(msg || 'คัดลอกเรียบร้อยแล้ว', 'success');
      }).catch(() => fallbackCopy(text, msg));
    } else {
      fallbackCopy(text, msg);
    }
  };

  function copyTextToClipboard(text, msg) {
    if (window.copyTextToClipboard) window.copyTextToClipboard(text, msg);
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
   * Catalog of all Data Source Files and their mapped System Storage Files
   */
  const DATA_SOURCE_CATALOG = [
    {
      id: 'src_03',
      groupNo: '03',
      name: '03 WBSงานคงเหลือเดือนล่าสุด.xlsx',
      category: 'WBS Base Database',
      importDate: '2026-12-22 10:30:00',
      importDateTh: '22 ธ.ค. 2569, 10:30 น.',
      lastModifiedTh: '22 ธ.ค. 2569, 10:26 น. (ฐาน พ.ย. 69)',
      sizeText: '68.8 KB',
      recordCount: 1205,
      status: 'active',
      statusText: 'ใช้งานอยู่ (หลัก)',
      storageFile: 'js/data_wbs.js',
      storageVar: 'window.AUC_WBS_REMAINING_DATA',
      icon: '📋',
      badgeColor: '#EC4899',
      description: 'ฐานข้อมูลงานก่อสร้าง WBS คงเหลือทั้งหมดของ กฟก.3 ผสานร่วมกับ ZBUDR064 และ CN41 เพื่อใช้ติดตามงาน AUC คงเหลือรายโครงการ',
      columns: [
        'id (ลำดับ)', 'wbs (เลขที่งาน WBS)', 'criteria (ประเภทเกณฑ์วัด)', 'province (พื้นที่/จังหวัด)',
        'office (กอง / กฟฟ.)', 'budget (ประเภทงบ)', 'engineer (ช่างคุมงาน)', 'department (สังกัด)', 'type (ประเภทงาน)'
      ],
      sampleProvider: () => (window.AUC_WBS_REMAINING_DATA || []).slice(0, 5).map(r => ({
        'WBS': r.wbs || '-',
        'กฟฟ.': r.office || '-',
        'ชื่องาน': r.description || '-',
        'สถานะ SAP': r.statusSap || '-',
        'มูลค่า AUC': (Number(r.cn41ActualCost) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        'ช่างคุมงาน': r.engineer || '-'
      }))
    },
    {
      id: 'src_04',
      groupNo: '04',
      name: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx',
      category: 'SAP ZBUDR064 & Costs',
      importDate: '2026-12-22 11:05:00',
      importDateTh: '22 ธ.ค. 2569, 11:05 น.',
      lastModifiedTh: '22 ธ.ค. 2569, 10:45 น. (ไฟล์ล่าสุด)',
      sizeText: '202.4 KB',
      recordCount: 1205,
      status: 'active',
      statusText: 'ผสานข้อมูลสำเร็จ',
      storageFile: 'js/data_wbs.js',
      storageVar: 'window.AUC_WBS_REMAINING_DATA (Joined)',
      icon: '⚡',
      badgeColor: '#8B5CF6',
      description: 'ข้อมูลรายงาน SAP ZBUDR064 ประกอบด้วย งบประมาณต้นแบบ/ปัจจุบัน, ค่าใช้จ่ายจริง Actual (ค่าพัสดุ 121, ค่าจ้างเหมา, ค่าประสานงาน), แผนงาน Plan และสถานะ SAP เต็ม (REL, TECO, CLSD)',
      columns: [
        'description (ชื่องาน)', 'statusSap (สถานะ SAP ย่อ)', 'status (สถานะเต็ม SAP)', 'level (ระดับ)',
        'budgetOrigin', 'budgetCurrent', 'budgetAlloc', 'actTotalCtrl', 'actMat121', 'pctMatWithdraw', 'pctExpenseWithdraw'
      ],
      sampleProvider: () => (window.AUC_WBS_REMAINING_DATA || []).slice(0, 5).map(r => ({
        'WBS': r.wbs,
        'สถานะเต็ม': r.status || '-',
        'สถานะย่อ': r.statusSap || '-',
        '% เบิกพัสดุ': (r.pctMatWithdraw || 0).toFixed(2) + '%',
        '% เบิก คชจ.': (r.pctExpenseWithdraw || 0).toFixed(2) + '%',
        'งบปัจจุบัน': (r.budgetCurrent || 0).toLocaleString('th-TH')
      }))
    },
    {
      id: 'src_05',
      groupNo: '05',
      name: '05 WBS CN41 มูลค่า AUC วันเริ่มบัญชีรอบใหม่ 14 ธค  69.xlsx',
      category: 'SAP CN41 AUC Values (Baseline)',
      importDate: '2026-12-22 15:15:00',
      importDateTh: '22 ธ.ค. 2569, 15:15 น.',
      lastModifiedTh: '14 ธ.ค. 2569, 08:23 น. (วันเริ่มบัญชีรอบใหม่)',
      sizeText: '126.7 KB',
      recordCount: 1205,
      status: 'active',
      statusText: 'ผสานข้อมูลสำเร็จ (ผูก WBS 03 + ใช้ค่า 06 แทน 5 งานใหม่)',
      storageFile: 'js/data_wbs.js',
      storageVar: 'window.AUC_WBS_REMAINING_DATA.cn41Cost05',
      icon: '📁',
      badgeColor: '#06B6D4',
      description: 'รายงาน SAP CN41 มูลค่าต้นทุนจริง AUC ณ วันเริ่มบัญชีรอบใหม่ 14 ธ.ค. 2569 ยอดรวม 462,465,917.54 บาท (1,205 รายการตามไฟล์ 03 โดย 5 งานใหม่ที่ขาดจากไฟล์ 05 ใช้ค่าเริ่มต้นจากไฟล์ 06)',
      columns: [
        'cn41Cost05 (ต้นทุนจริง วันเริ่มบัญชี 14 ธ.ค. 69)',
        'cn41CostInc (มูลค่าAUCที่เพิ่มขึ้น = ไฟล์ 06 - ไฟล์ 05)',
        'cn41ActualCost (ต้นทุนจริง ไฟล์ 06 ล่าสุด 22 ธ.ค. 69)'
      ],
      sampleProvider: () => (window.AUC_WBS_REMAINING_DATA || []).slice(0, 5).map(r => ({
        'WBS': r.wbs,
        'AUC ไฟล์ 06 ล่าสุด (บาท)': (Number(r.cn41ActualCost) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        'AUC ไฟล์ 05 เริ่มต้น (บาท)': (Number(r.cn41Cost05) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        'มูลค่าAUCที่เพิ่มขึ้น (บาท)': (Number(r.cn41CostInc) || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        'กฟฟ.': r.office || '-'
      }))
    },
    {
      id: 'src_06',
      groupNo: '06',
      name: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx',
      category: 'SAP CN41 AUC Values (Latest)',
      importDate: '2026-12-22 15:15:00',
      importDateTh: '22 ธ.ค. 2569, 15:15 น.',
      lastModifiedTh: '22 ธ.ค. 2569, 15:01 น. (ไฟล์ล่าสุด)',
      sizeText: '97.3 KB',
      recordCount: 1205,
      status: 'active',
      statusText: 'ผสานข้อมูลสำเร็จ',
      storageFile: 'js/data_wbs.js',
      storageVar: 'window.AUC_WBS_REMAINING_DATA.cn41ActualCost',
      icon: '📑',
      badgeColor: '#F59E0B',
      description: 'รายงาน SAP CN41 ระบุต้นทุนจริงและมูลค่า AUC สะสม (บาท) ของแต่ละโครงการ ล่าสุด 22 ธ.ค. 69 ยอดรวม 462,491,224.01 บาท (เพิ่มขึ้น +25,306.47 บาทจากฐาน 14 ธ.ค. 69)',
      columns: [
        'cn41ActualCost (มูลค่า AUC บาท)', 'cn41ObjDesc (ออบเจคโครงการ)', 'cn41Level (ระดับ)',
        'cn41Currency (สกุลเงิน THB)', 'cn41Row (ลำดับแถว)'
      ],
      sampleProvider: () => (window.AUC_WBS_REMAINING_DATA || []).slice(0, 5).map(r => ({
        'WBS': r.wbs,
        'มูลค่า AUC (บาท)': (r.cn41ActualCost || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        'ออบเจค CN41': r.cn41ObjDesc || '-',
        'สกุลเงิน': r.cn41Currency || 'THB'
      }))
    },
    {
      id: 'src_07',
      groupNo: '07',
      name: '07 พัสดุค้างเบิก CN52N.xlsx',
      category: 'SAP CN52N Pending Materials',
      importDate: '2026-12-22 15:27:00',
      importDateTh: '22 ธ.ค. 2569, 15:27 น.',
      lastModifiedTh: '22 ธ.ค. 2569, 15:22 น. (ไฟล์ล่าสุด)',
      sizeText: '3.57 MB',
      recordCount: 41724,
      status: 'active',
      statusText: 'เชื่อม WBS ไฟล์ 03 & 04 สำเร็จ 100%',
      storageFile: 'js/data_materials_07.js',
      storageVar: 'window.AUC_MAT07_COMPACT',
      icon: '📦',
      badgeColor: '#0EA5E9',
      description: 'รายงานพัสดุค้างเบิก SAP CN52N ทั้งหมด (ชีท Sheet1) เฉพาะ Mvt 281 ทั้งหมด 41,724 รายการ (919 งาน WBS, 482 รหัสวัสดุ / หมวด 1* 458 รหัส, แสดงหมวด 1* 39,936 รายการ, ค้างเบิก > 0 จำนวน 4,229 รายการ) เชื่อมกับไฟล์ 03 ผ่านคอลัมน์ องค์ประกอบ WBS และเชื่อมไฟล์ 04 ผ่านคอลัมน์ ข้อกำหนดโครงการ /WBS แสดงในเมนู รายการพัสดุ',
      rulesHtml: `<div style="background:rgba(15,23,42,0.85); border:1px solid rgba(14,165,233,0.35); border-radius:8px; padding:0.65rem 0.85rem; font-size:0.8rem; line-height:1.5;">
  <div style="font-weight:700; color:#38BDF8; margin-bottom:0.45rem; display:flex; align-items:center; gap:0.35rem;">
    <span>📋 เงื่อนไขสรุปการประมวลผล (แสดง / ไม่แสดง ข้อมูลในระบบ):</span>
  </div>
  <div style="display:flex; flex-direction:column; gap:0.45rem;">
    <div style="display:flex; align-items:flex-start; gap:0.45rem; background:rgba(16,185,129,0.12); padding:0.45rem 0.65rem; border-radius:6px; border-left:3px solid #10B981;">
      <span style="color:#10B981; font-weight:800; font-size:0.85rem; flex-shrink:0;">✅ แสดง:</span>
      <div style="color:#E2E8F0;">
        <span style="color:#6EE7B7; font-weight:700;">• รหัสพัสดุเฉพาะหมวด 1*</span> (อุปกรณ์หลักระบบจำหน่าย/สายส่ง/หม้อแปลง 458 รหัส)<br>
        <span style="color:#6EE7B7; font-weight:700;">• เฉพาะ Movement Type 281</span> (เบิกจ่ายพัสดุเข้าโครงการ WBS ก่อสร้าง)<br>
        <span style="color:#6EE7B7; font-weight:700;">• เชื่อมโยง WBS คงเหลือไฟล์ 03</span> (และผูกงบประมาณโครงการไฟล์ 04 ZBUDR064)<br>
        <span style="color:#6EE7B7; font-weight:700;">• ปริมาณค้างเบิก:</span> คำนวณจาก (ต้องการ − เบิกจ่าย − คลัง) หากติดลบคิดเป็น 0
      </div>
    </div>
    <div style="display:flex; align-items:flex-start; gap:0.45rem; background:rgba(239,68,68,0.12); padding:0.45rem 0.65rem; border-radius:6px; border-left:3px solid #EF4444;">
      <span style="color:#EF4444; font-weight:800; font-size:0.85rem; flex-shrink:0;">❌ ไม่แสดง:</span>
      <div style="color:#E2E8F0;">
        <span style="color:#FCA5A5; font-weight:700;">• ไม่แสดงรหัสหมวดอื่นที่ไม่ใช่ 1*</span> (ตัดรหัสหมวด 2*, 9* ออก)<br>
        <span style="color:#FCA5A5; font-weight:700;">• ไม่แสดง Movement Type อื่น</span> (เช่น Mvt 581 คืนพัสดุเข้าโครงการ หรือ Mvt อื่น)<br>
        <span style="color:#FCA5A5; font-weight:700;">• ไม่แสดงพัสดุของงาน WBS ที่ปิดงานแล้ว</span> หรือไม่อยู่ใน 1,205 โครงการคงเหลือของไฟล์ 03
      </div>
    </div>
  </div>
</div>`,
      columns: [
        'วัสดุ (รหัสพัสดุ)', 'องค์ประกอบ WBS', 'โครงข่าย', 'ข้อความวัสดุ', 'โรงงาน', 'จุดขนส/คลง',
        'Mvt.type', 'การสำรอง', 'สถานะ', 'UnE', 'ปริมาณที่ต้องการ', 'ปริมาณการเบิกจ่าย', 'วันต้องการ', 'ราคา/สกุลเงินในปท.'
      ],
      sampleProvider: () => {
        const c = window.AUC_MAT07_COMPACT;
        if (!c || !c.d || !c.r) return [];
        return c.r.slice(0, 5).map(t => ({
          'องค์ประกอบ WBS': c.d.w[t[0]],
          'วัสดุ': c.d.m[t[1]],
          'ข้อความวัสดุ': c.d.md[t[2]],
          'ต้องการ': t[10],
          'เบิกจ่าย': t[11],
          'ราคา (บาท)': Number(t[13] || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })
        }));
      }
    },
    {
      id: 'src_08',
      groupNo: '08',
      name: '08 พัสดุคงเหลือ MB52.xlsx',
      category: 'SAP MB52 Warehouse Stock',
      importDate: '2026-12-22 15:27:00',
      importDateTh: '22 ธ.ค. 2569, 15:27 น.',
      lastModifiedTh: '22 ธ.ค. 2569, 15:24 น. (ไฟล์ล่าสุด)',
      sizeText: '211.2 KB',
      recordCount: 4028,
      status: 'active',
      statusText: 'เชื่อมพัสดุไฟล์ 07 (รหัสพัสดุ & โรงงาน) สำเร็จ 100%',
      storageFile: 'js/data_materials_08.js',
      storageVar: 'window.AUC_MAT08_STOCK',
      icon: '🏬',
      badgeColor: '#10B981',
      description: 'รายงานปริมาณพัสดุคงเหลือในคลังจาก SAP MB52 รวม 4,028 รายการ (418 รหัสพัสดุ, ครบ 7 โรงงาน/Plant I010-I070, 2,459 คู่พัสดุ-โรงงาน) ครบทั้งคลัง SLoc 0021 (งบ C: 1,664 แถว, รวม 711,884.919) และ SLoc 0022 (งบ I,P: 2,364 แถว, รวม 2,425,225.886) นำมาเชื่อมโยงกับไฟล์ 07 ด้วยรหัสพัสดุและโรงงาน เพื่อแสดงเปรียบเทียบในกราฟแท่งแนวนอนของเมนูรายการพัสดุ',
      rulesHtml: `<div style="background:rgba(15,23,42,0.85); border:1px solid rgba(16,185,129,0.35); border-radius:8px; padding:0.65rem 0.85rem; font-size:0.8rem; line-height:1.5;">
  <div style="font-weight:700; color:#34D399; margin-bottom:0.45rem; display:flex; align-items:center; gap:0.35rem;">
    <span>📋 กฎการเชื่อมโยงและการแสดงผลไฟล์ 08 ในกราฟ:</span>
  </div>
  <div style="display:flex; flex-direction:column; gap:0.45rem;">
    <div style="display:flex; align-items:flex-start; gap:0.45rem; background:rgba(21,128,61,0.15); padding:0.45rem 0.65rem; border-radius:6px; border-left:3px solid #15803D;">
      <span style="color:#4ADE80; font-weight:800; font-size:0.85rem; flex-shrink:0;">🌲 SLoc 0022:</span>
      <div style="color:#E2E8F0;">
        <span style="color:#86EFAC; font-weight:700;">• ปริมาณคงเหลือคงคลัง งบ I, P</span> แทนด้วย <strong>สีกราฟเขียวเข้ม</strong> ในกราฟแนวนอน
      </div>
    </div>
    <div style="display:flex; align-items:flex-start; gap:0.45rem; background:rgba(74,222,128,0.12); padding:0.45rem 0.65rem; border-radius:6px; border-left:3px solid #4ADE80;">
      <span style="color:#86EFAC; font-weight:800; font-size:0.85rem; flex-shrink:0;">🌱 SLoc 0021:</span>
      <div style="color:#E2E8F0;">
        <span style="color:#BBF7D0; font-weight:700;">• ปริมาณคงเหลือคงคลัง งบ C</span> แทนด้วย <strong>สีกราฟเขียวอ่อน</strong> ในกราฟแนวนอน
      </div>
    </div>
    <div style="display:flex; align-items:flex-start; gap:0.45rem; background:rgba(14,165,233,0.12); padding:0.45rem 0.65rem; border-radius:6px; border-left:3px solid #0EA5E9;">
      <span style="color:#38BDF8; font-weight:800; font-size:0.85rem; flex-shrink:0;">🔗 การผูกข้อมูล & ตัวกรอง:</span>
      <div style="color:#E2E8F0;">
        • ผูกกับไฟล์ 07 ด้วย <strong>รหัสพัสดุ (Material)</strong> และ <strong>โรงงาน (Plant)</strong><br>
        • เมื่อมีการเลือกตัวกรอง ปริมาณคงเหลือคงคลังจะแสดงเฉพาะโรงงาน/Plant เดียวกันกับปริมาณคงค้างที่ถูกกรอง ไม่แสดงทุกโรงงาน
      </div>
    </div>
  </div>
</div>`,
      columns: [
        'วัสดุ (รหัสพัสดุ)', 'คำอธิบายวัสดุ', 'Plnt (โรงงาน)', 'SLoc (คลัง)', 'SL', 'แบทช์', 'BUn (หน่วย)', 'ที่ใช้ได้ (ปริมาณ)', 'การส่ง/การโอน', 'ในการตรวจสอบคุณภาพ', 'การใช้ที่จำกัด', 'ระงับ', 'ส่งคืน'
      ],
      sampleProvider: () => {
        const s = window.AUC_MAT08_STOCK;
        if (!s || !Array.isArray(s.entries)) return [];
        return s.entries.slice(0, 6).map(e => ({
          'วัสดุ': e[0],
          'คำอธิบายวัสดุ': e[1],
          'โรงงาน': e[2],
          'หน่วย': e[3],
          'คงคลัง งบ C (0021)': Number(e[4] || 0).toLocaleString('th-TH'),
          'คงคลัง งบ I,P (0022)': Number(e[5] || 0).toLocaleString('th-TH')
        }));
      }
    },
    {
      id: 'src_sheet',
      groupNo: 'G-Sheet',
      name: 'Google Sheet แผนงานแล้วเสร็จ (Online Live API)',
      category: 'Google Sheet Field Plans',
      importDate: '2026-10-22 17:23:00',
      importDateTh: '22 ต.ค. 2569, 17:23 น.',
      lastModifiedTh: '22 ต.ค. 2569, 17:23 น.',
      sizeText: 'Live Online Sync',
      recordCount: 1143,
      status: 'active',
      statusText: 'ซิงค์จาก Google Sheet สำเร็จ',
      storageFile: 'js/data_wbs.js',
      storageVar: 'window.AUC_WBS_REMAINING_DATA (planClose & note)',
      icon: '📅',
      badgeColor: '#10B981',
      description: 'ข้อมูลแผนปิดงานและหมายเหตุความคืบหน้าหน้างานจาก Google Sheet แผนงานแล้วเสร็จของช่างคุมงานแต่ละ กฟฟ.',
      columns: [
        'planClose (แผนปิดงาน เช่น งวดบัญชี สค, กย, ตค)',
        'note (หมายเหตุข้อเท็จจริงหน้างาน/การส่งมอบพื้นที่/เบิกพัสดุ)'
      ],
      sampleProvider: () => (window.AUC_WBS_REMAINING_DATA || []).filter(r => r.planClose || r.note).slice(0, 5).map(r => ({
        'WBS': r.wbs,
        'แผนปิดงาน': r.planClose || 'ไม่ระบุ',
        'หมายเหตุหน้างาน': r.note || '-'
      }))
    },
    {
      id: 'src_02',
      groupNo: '02',
      name: '02 KPI.xlsx',
      category: 'KPI Targets & Matrix',
      importDate: '2026-10-03 09:30:00',
      importDateTh: '3 ต.ค. 2569, 09:30 น.',
      lastModifiedTh: '15 ต.ค. 2569, 17:52 น.',
      sizeText: '17.4 KB',
      recordCount: 8,
      status: 'active',
      statusText: 'เกณฑ์วัด 2569',
      storageFile: 'js/kpi_matrix.js',
      storageVar: 'window.KPI_MATRIX & localStorage (AUC_SAVED_KPI_MATRIX)',
      icon: '🎯',
      badgeColor: '#3B82F6',
      description: 'ตารางเกณฑ์วัด KPI ประจำปี 2569 ทั้ง 3 หมวด (ข้อ 1.1 - 1.3 งานก่อนปี 69, ข้อ 2.1 งานปี 69, ข้อ 3.1 - 3.3 งานปิด TECO)',
      columns: [
        'id', 'criteria (ชื่อเกณฑ์วัด)', 'targetPercentage (เป้าหมาย %)', 'weight (น้ำหนักคะแนน)',
        'monthlyTargets (เป้าสะสมรายเดือน ม.ค. - ธ.ค.)'
      ],
      sampleProvider: () => (window.KPI_MATRIX || []).slice(0, 5).map(k => ({
        'รหัส': k.id || '-',
        'เกณฑ์วัด': k.criteria || k.name || '-',
        'เป้าหมาย': (k.target || k.targetPercentage || 100) + '%',
        'น้ำหนัก': (k.weight || '-') + '%'
      }))
    },
    {
      id: 'src_01_nov',
      groupNo: '01',
      name: '01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx',
      category: 'Monthly AUC Executive Report',
      importDate: '2026-12-22 10:30:00',
      importDateTh: '22 ธ.ค. 2569, 10:30 น.',
      lastModifiedTh: '22 ธ.ค. 2569, 09:41 น.',
      sizeText: '43.8 KB',
      recordCount: 368,
      status: 'active',
      statusText: 'ข้อมูลเดือนล่าสุด (พ.ย.)',
      storageFile: 'js/data_nov.js',
      storageVar: 'window.AUC_DATA_NOV (Active Month: พ.ย. 2569)',
      icon: '📊',
      badgeColor: '#EC4899',
      description: 'รายงานผลการติดตามงานก่อสร้างและขึ้นทะเบียนทรัพย์สิน AUC ประจำเดือน พ.ย. 2569 สรุปราย กฟฟ. และกองทั้งหมด (รวม 8 เกณฑ์วัด, 368 แถวข้อมูล, คงเหลือ 1,205 งาน)',
      columns: [
        'criteria (เกณฑ์วัด)', 'province (พื้นที่)', 'office (กฟฟ.)', 'totalValue (ยอดรวม)',
        'closedValue (ปิดงานแล้ว)', 'remainingValue (คงเหลือ)', 'latestPercent (% ปิดงาน)', 'kpiScore (คะแนน KPI)'
      ],
      sampleProvider: () => (window.AUC_DATA_NOV || []).slice(0, 5).map(r => ({
        'กฟฟ.': r.office,
        'เกณฑ์วัด': r.criteria,
        'คงเหลือ (บาท)': (r.remainingValue || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        '% ปิดงาน': ((r.latestPercent || 0) * 100).toFixed(2) + '%',
        'คะแนน KPI': (r.kpiScore || r.score || 0).toFixed(2)
      }))
    },
    {
      id: 'src_01_oct',
      groupNo: '01',
      name: '01 รายงาน AUC เดือน 10ต.ค. (3.3teco).xlsx',
      category: 'Monthly AUC Executive Report',
      importDate: '2026-11-25 08:38:00',
      importDateTh: '25 พ.ย. 2569, 08:38 น.',
      lastModifiedTh: '25 พ.ย. 2569, 08:19 น.',
      sizeText: '44.3 KB',
      recordCount: 368,
      status: 'ready',
      statusText: 'ประวัติเดือน ต.ค.',
      storageFile: 'js/data_oct.js',
      storageVar: 'window.AUC_DATA_OCT (เดือน ต.ค. 2569)',
      icon: '📊',
      badgeColor: '#EC4899',
      description: 'รายงานผลการติดตามงานก่อสร้างและขึ้นทะเบียนทรัพย์สิน AUC ประจำเดือน ต.ค. 2569 สรุปราย กฟฟ. และกองทั้งหมด (รวม 8 เกณฑ์วัด, 368 แถวข้อมูล)',
      columns: [
        'criteria (เกณฑ์วัด)', 'province (พื้นที่)', 'office (กฟฟ.)', 'totalValue (ยอดรวม)',
        'closedValue (ปิดงานแล้ว)', 'remainingValue (คงเหลือ)', 'latestPercent (% ปิดงาน)', 'kpiScore (คะแนน KPI)'
      ],
      sampleProvider: () => (window.AUC_DATA_OCT || []).slice(0, 5).map(r => ({
        'กฟฟ.': r.office,
        'เกณฑ์วัด': r.criteria,
        'คงเหลือ (บาท)': (r.remainingValue || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        '% ปิดงาน': ((r.latestPercent || 0) * 100).toFixed(2) + '%',
        'คะแนน KPI': (r.kpiScore || r.score || 0).toFixed(2)
      }))
    },
    {
      id: 'src_01_sep',
      groupNo: '01',
      name: '01 รายงาน AUC เดือน 9ก.ย.  (3.3teco).xlsx',
      category: 'Monthly AUC Executive Report',
      importDate: '2026-10-22 23:18:00',
      importDateTh: '22 ต.ค. 2569, 23:18 น.',
      lastModifiedTh: '22 ต.ค. 2569, 21:03 น.',
      sizeText: '46.0 KB',
      recordCount: 368,
      status: 'ready',
      statusText: 'ประวัติเดือน ก.ย.',
      storageFile: 'js/data_sep.js',
      storageVar: 'window.AUC_DATA_SEP (เดือน ก.ย. 2569)',
      icon: '📊',
      badgeColor: '#8B5CF6',
      description: 'รายงานผลการติดตามงานก่อสร้างและขึ้นทะเบียนทรัพย์สิน AUC ประจำเดือน ก.ย. 2569 สรุปราย กฟฟ. ทั้งหมด',
      columns: [
        'criteria (เกณฑ์วัด)', 'province (พื้นที่)', 'office (กฟฟ.)', 'totalValue (ยอดรวม)',
        'closedValue (ปิดงานแล้ว)', 'remainingValue (คงเหลือ)', 'latestPercent (% ปิดงาน)', 'kpiScore (คะแนน KPI)'
      ],
      sampleProvider: () => (window.AUC_DATA_SEP || []).slice(0, 5).map(r => ({
        'กฟฟ.': r.office,
        'เกณฑ์วัด': r.criteria,
        'คงเหลือ (บาท)': (r.remainingValue || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        '% ปิดงาน': ((r.latestPercent || 0) * 100).toFixed(2) + '%',
        'คะแนน KPI': (r.kpiScore || r.score || 0).toFixed(2)
      }))
    },
    {
      id: 'src_01_aug',
      groupNo: '01',
      name: '01 รายงาน AUC เดือน 8ส.ค.  (3.2&3.3teco).xlsx',
      category: 'Monthly AUC Executive Report',
      importDate: '2026-09-29 16:55:00',
      importDateTh: '29 ก.ย. 2569, 16:55 น.',
      lastModifiedTh: '29 ก.ย. 2569, 16:55 น.',
      sizeText: '50.2 KB',
      recordCount: 368,
      status: 'ready',
      statusText: 'ประวัติเดือน ส.ค.',
      storageFile: 'js/data_aug.js',
      storageVar: 'window.AUC_DATA_AUG (เดือน ส.ค. 2569)',
      icon: '📊',
      badgeColor: '#6366F1',
      description: 'รายงานผลการติดตามงานก่อสร้างและขึ้นทะเบียนทรัพย์สิน AUC ประจำเดือน ส.ค. 2569 สรุปราย กฟฟ. ทั้ง 20 แห่ง',
      columns: [
        'criteria (เกณฑ์วัด)', 'province (พื้นที่)', 'office (กฟฟ.)', 'totalValue (ยอดรวม)',
        'closedValue (ปิดงานแล้ว)', 'remainingValue (คงเหลือ)', 'latestPercent (% ปิดงาน)', 'score (คะแนน KPI)'
      ],
      sampleProvider: () => (window.AUC_DATA_AUG || window.AUC_INITIAL_DATA || []).slice(0, 5).map(r => ({
        'กฟฟ.': r.office,
        'เกณฑ์วัด': r.criteria,
        'คงเหลือ (บาท)': (r.remainingValue || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        '% ปิดงาน': ((r.latestPercent || 0) * 100).toFixed(2) + '%',
        'คะแนน KPI': (r.score || 0).toFixed(2)
      }))
    },
    {
      id: 'src_01_jul',
      groupNo: '01',
      name: '01 รายงาน AUC เดือน 7ก.ค.  (3.2teco).xlsx',
      category: 'Monthly AUC Executive Report',
      importDate: '2026-09-25 17:32:00',
      importDateTh: '25 ก.ย. 2569, 17:32 น.',
      lastModifiedTh: '25 ก.ย. 2569, 17:32 น.',
      sizeText: '632.5 KB',
      recordCount: 368,
      status: 'ready',
      statusText: 'ประวัติเดือน ก.ค.',
      storageFile: 'js/data.js',
      storageVar: 'window.AUC_INITIAL_DATA (เดือน ก.ค.)',
      icon: '📈',
      badgeColor: '#06B6D4',
      description: 'รายงานสรุปผลงาน AUC ประจำเดือน ก.ค. 2569 สำหรับเปรียบเทียบแนวโน้มผลงานกับเดือน ส.ค.',
      columns: ['criteria', 'province', 'office', 'totalValue', 'closedValue', 'remainingValue', 'latestPercent'],
      sampleProvider: () => (window.AUC_INITIAL_DATA || []).slice(0, 5).map(r => ({
        'กฟฟ.': r.office,
        'เกณฑ์วัด': r.criteria,
        'คงเหลือ (บาท)': (r.remainingValue || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 }),
        '% ปิดงาน': ((r.latestPercent || 0) * 100).toFixed(2) + '%'
      }))
    },
    {
      id: 'src_01_prev',
      groupNo: '01',
      name: '01 รายงาน AUC เดือน 1ม.ค. - 6มิ.ย. 2569 (รวม 6 ไฟล์)',
      category: 'Monthly Historical Reports',
      importDate: '2026-09-25 17:32:00',
      importDateTh: '25 ก.ย. 2569, 17:32 น.',
      lastModifiedTh: '25 ก.ย. 2569, 17:32 น.',
      sizeText: '~270 KB รวม',
      recordCount: 2208,
      status: 'ready',
      statusText: 'ประวัติ ม.ค. - มิ.ย.',
      storageFile: 'js/data_jan.js ถึง js/data_jun.js',
      storageVar: 'window.AUC_DATA_JAN .. JUN',
      icon: '📁',
      badgeColor: '#14B8A6',
      description: 'ชุดไฟล์รายงานผลงาน AUC ย้อนหลังตั้งแต่เดือน ม.ค. - มิ.ย. 2569 ใช้ในการวิเคราะห์ Timeline และ Scenario Comparison',
      columns: ['criteria', 'province', 'office', 'totalValue', 'closedValue', 'remainingValue', 'latestPercent'],
      sampleProvider: () => (window.AUC_DATA_JAN || []).slice(0, 5).map(r => ({
        'กฟฟ.': r.office,
        'เกณฑ์วัด': r.criteria,
        'คงเหลือ (บาท)': (r.remainingValue || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })
      }))
    }
  ];

  /**
   * System Storage File Definitions (Physical JS Files & LocalStorage)
   */
  const SYSTEM_STORAGE_FILES = [
    {
      path: 'js/data_wbs.js',
      title: 'ฐานข้อมูลรวมงาน WBS คงเหลือ (Merged WBS Database)',
      role: 'จัดเก็บข้อมูลหลักงาน WBS (ไฟล์ 03 ฐาน พ.ย. 69 + 04 + 05 + 06 + Google Sheet)',
      recordsCount: '1,205 รายการ (41 คอลัมน์)',
      fileSize: '1.41 MB',
      updatedAt: '22 ธ.ค. 2569, 15:15 น.',
      status: '100% ฐานข้อมูลอัปเดตล่าสุด',
      variable: 'window.AUC_WBS_REMAINING_DATA'
    },
    {
      path: 'js/wbs.js',
      title: 'โมดูลจัดการหน้าตาราง WBS & ตัวกรอง',
      role: 'ตรรกะคำนวณตัวกรอง, ค้นหาสถานะ SAP, กราฟ Combo แท่ง+เส้นมูลค่า AUC รวม+เส้นค่าเฉลี่ย มูลค่า/งาน (ล็อคด้วย Admin PIN), ดับเบิลคลิกป้าย ❌ ยกเว้นเกณฑ์ และจัดกลุ่มสรุปผล',
      recordsCount: '8,808 บรรทัดคำสั่ง',
      fileSize: '424.9 KB',
      updatedAt: '18 ธ.ค. 2569, 11:02 น.',
      status: 'อัปเดตล่าสุดวันนี้',
      variable: 'window.renderWbsTab, window.toggleWbsRowExempt, window.toggleWbsAucLine'
    },
    {
      path: 'js/data_materials_07.js',
      title: 'ฐานข้อมูลรายการพัสดุค้างเบิก CN52N (ไฟล์ 07)',
      role: 'จัดเก็บข้อมูลพัสดุค้างเบิกแบบบีบอัด Dictionary (เฉพาะ Mvt 281, รหัสพัสดุ 1*, เชื่อม WBS ไฟล์ 03 และ 04)',
      recordsCount: '41,724 รายการ (เฉพาะ Mvt 281, แสดงหมวด 1* 39,936 รายการ)',
      fileSize: '1.87 MB',
      updatedAt: '22 ธ.ค. 2569, 15:27 น.',
      status: '100% ฐานข้อมูลอัปเดตล่าสุด',
      variable: 'window.AUC_MAT07_COMPACT'
    },
    {
      path: 'js/data_materials_08.js',
      title: 'ฐานข้อมูลพัสดุคงเหลือในคลัง MB52 (ไฟล์ 08)',
      role: 'จัดเก็บข้อมูลสต็อกคงเหลือในคลัง แยกตามรหัสพัสดุและโรงงาน (SLoc 0021 งบ C, SLoc 0022 งบ I,P)',
      recordsCount: '2,459 รายการจับคู่พัสดุ-โรงงาน (4,028 แถวต้นฉบับ MB52)',
      fileSize: '198.0 KB',
      updatedAt: '22 ธ.ค. 2569, 15:27 น.',
      status: '100% ฐานข้อมูลอัปเดตล่าสุด',
      variable: 'window.AUC_MAT08_STOCK'
    },
    {
      path: 'js/materials.js',
      title: 'โมดูลจัดการเมนู "รายการพัสดุ" & เมนูเลือกคอลัมน์ (03 / 04 / 07)',
      role: 'เชื่อม WBS ไฟล์ 03 -> 07 (องค์ประกอบ WBS) & 04 (ข้อกำหนดโครงการ /WBS), ตัวกรอง, เลือกคอลัมน์ 49 คอลัมน์, ส่งออก CSV',
      recordsCount: '49 คอลัมน์เลือกแสดงได้',
      fileSize: '195.4 KB',
      updatedAt: '18 ธ.ค. 2569, 10:38 น.',
      status: 'อัปเดตล่าสุดวันนี้',
      variable: 'window.renderMaterialsTab'
    },
    {
      path: 'js/data_nov.js',
      title: 'ข้อมูลผลงาน AUC เดือน พ.ย. 2569 (ล่าสุด)',
      role: 'ฐานข้อมูลสรุปผลงานระดับผู้บริหารเดือน พ.ย. 2569 (8 เกณฑ์วัด, 3.3 TECO D2 = 100%, คงเหลือ 1,205 งาน)',
      recordsCount: '368 รายการ',
      fileSize: '193.1 KB',
      updatedAt: '22 ธ.ค. 2569, 15:15 น.',
      status: 'Active Month',
      variable: 'window.AUC_DATA_NOV'
    },
    {
      path: 'js/data_oct.js',
      title: 'ข้อมูลผลงาน AUC เดือน ต.ค. 2569',
      role: 'ฐานข้อมูลสรุปผลงานระดับผู้บริหารเดือน ต.ค. 2569 (8 เกณฑ์วัด, 3.3 TECO D2)',
      recordsCount: '368 รายการ',
      fileSize: '193.4 KB',
      updatedAt: '25 พ.ย. 2569, 08:38 น.',
      status: 'Historical Baseline',
      variable: 'window.AUC_DATA_OCT'
    },
    {
      path: 'js/data_sep.js',
      title: 'ข้อมูลผลงาน AUC เดือน ก.ย. 2569',
      role: 'ฐานข้อมูลสรุปผลงานระดับผู้บริหารเดือน ก.ย. 2569',
      recordsCount: '368 รายการ',
      fileSize: '198 KB',
      updatedAt: '22 ต.ค. 2569, 23:18 น.',
      status: 'Historical Baseline',
      variable: 'window.AUC_DATA_SEP'
    },
    {
      path: 'js/data_aug.js',
      title: 'ข้อมูลผลงาน AUC เดือน ส.ค. 2569',
      role: 'ฐานข้อมูลสรุปผลงานสะสมเดือน ส.ค. 2569',
      recordsCount: '368 รายการ',
      fileSize: '224 KB',
      updatedAt: '29 ก.ย. 2569, 16:55 น.',
      status: 'Historical Baseline',
      variable: 'window.AUC_DATA_AUG'
    },
    {
      path: 'js/data.js',
      title: 'ข้อมูลผลงาน AUC เดือน ก.ค. 2569',
      role: 'ฐานข้อมูลสรุปผลงานสะสมเดือน ก.ค. 2569',
      recordsCount: '368 รายการ',
      fileSize: '370 KB',
      updatedAt: '25 ก.ย. 2569, 17:32 น.',
      status: 'Historical Baseline',
      variable: 'window.AUC_INITIAL_DATA'
    },
    {
      path: 'js/kpi_matrix.js',
      title: 'เกณฑ์ชี้วัด KPI และสูตรการคำนวณคะแนน',
      role: 'เกณฑ์ชี้วัดปี 2569 และเป้าหมายสะสมรายเดือน',
      recordsCount: '8 เกณฑ์วัด',
      fileSize: '12.5 KB',
      updatedAt: '15 ต.ค. 2569, 17:52 น.',
      status: 'KPI 2569 Active',
      variable: 'window.KPI_MATRIX'
    },
    {
      path: 'js/data_jan.js - data_jun.js',
      title: 'ข้อมูลผลงาน AUC ย้อนหลัง ม.ค. - มิ.ย. 2569',
      role: 'ฐานข้อมูลสะสม 6 เดือนแรกของปี 2569',
      recordsCount: '2,208 รายการรวม',
      fileSize: '~2.2 MB รวม',
      updatedAt: '25 ก.ย. 2569, 17:32 น.',
      status: 'Historical Baseline',
      variable: 'window.AUC_DATA_JAN ... JUN'
    },
    {
      path: 'localStorage (Browser Cache)',
      title: 'หน่วยความจำเบราว์เซอร์เครื่องผู้ใช้งาน',
      role: 'บันทึกการปรับแต่งสี, รายการคอลัมน์ที่เลือก, แผนจำลอง Scenario',
      recordsCount: '5 ตัวแปรคอนฟิก',
      fileSize: '~150 KB',
      updatedAt: 'เรียลไทม์ (บันทึกอัตโนมัติ)',
      status: 'Local Storage Ready',
      variable: 'auc_wbs_visible_cols, AUC_SIMULATION_SCENARIO'
    }
  ];

  /**
   * System Pre-defined Audit & Modification Log Entries
   */
  const BASE_AUDIT_LOGS = [
    {
      id: 'log_000_restore_data_history_tail_dec22',
      timestamp: '2026-12-22 15:40:00',
      timestampTh: '22 ธ.ค. 2569, 15:40 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนหน้าประวัติการนำเข้า & แก้ไขข้อมูล',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไข SyntaxError ท้ายไฟล์ js/data_history.js (กู้คืนโค้ดเรนเดอร์ตั้งแต่บรรทัด 3342-5011) ให้หน้าประวัติแสดงผลครบ 100%',
      targetSubject: 'เมนูประวัติการนำเข้า & แก้ไขข้อมูล (js/data_history.js)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'ตรวจพบว่าส่วนท้ายของ js/data_history.js (ฟังก์ชันเรนเดอร์ตาราง, แค็ตตาล็อก, Model View และไทม์ไลน์) ถูกตัดขาดตั้งแต่รอบก่อนหน้าจนเกิด Uncaught SyntaxError ทำให้หน้าประวัติไม่มีข้อมูลแสดง จึงกู้คืนส่วนท้ายที่สมบูรณ์จาก commit 2b2ad6e ต่อเข้ากับรายการอัปเดตล่าสุดทั้งหมดครบ 100%',
      details: '• สำรองไฟล์ที่เสียหายไว้ที่ scratch/data_history.bak_broken_truncated.js\n• ต่อส่วนท้ายที่สมบูรณ์ของ js/data_history.js (5,258 บรรทัด) พร้อมคงข้อมูลอัปเดตไฟล์ 01/03/04/05/06/07/08 และ LINE View ล่าสุดครบทุกตัว\n• อัปเดต Cache Buster js/data_history.js ใน index.html เป็น ?v=20261222_1540',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขหน้าประวัติการนำเข้า ไม่มีข้อมูลมาแสดงเลย)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต'
    },
    {
      id: 'log_000_line_view_move_all_region_last_default_npt',
      timestamp: '2026-12-22 15:35:00',
      timestampTh: '22 ธ.ค. 2569, 15:35 น.',
      type: 'EDIT',
      typeBadge: 'จัดตำแหน่งปุ่ม กฟก.3 & ตั้งค่าเริ่มต้น นครปฐม',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายปุ่ม "กฟก.3 (ทั้งหมด)" ไปท้ายสุดของแถบเลือกพื้นที่ และเปลี่ยนค่าเริ่มต้นเป็น "นครปฐม"',
      targetSubject: 'หน้าเว็บ LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับลำดับปุ่มพื้นที่ใน line_view.html เป็น [นครปฐม, สุพรรณบุรี, กาญจนบุรี, สมุทรสาคร, กอง/กฟก.3, กฟก.3 (ทั้งหมด)] และตั้งค่าเริ่มต้นเป็น นครปฐม -> กฟจ.นครปฐม',
      details: '• line_view.html: ย้าย ALL_REGION_KEY ไปต่อท้ายใน provs และตั้ง default resolveInitialSelection() / renderView() เป็น นครปฐม (กฟจ.นครปฐม)\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261222_1535',
      sourceFile: 'คำสั่งผู้ใช้งาน (ย้ายปุ่ม กฟก.3 (ทั้งหมด) ไว้ด้านหลังสุด และเปลี่ยน default เป็น นครปฐม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f07_f08_dec22_1527',
      timestamp: '2026-12-22 15:27:00',
      timestampTh: '22 ธ.ค. 2569, 15:27 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 07 CN52N + 08 MB52 (พัสดุ)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตฐานข้อมูลพัสดุค้างเบิก (ไฟล์ 07: 15:22 น.) และพัสดุคงคลัง (ไฟล์ 08: 15:24 น.) วันที่ 22 ธ.ค. 69',
      targetSubject: 'ฐานข้อมูลพัสดุ js/data_materials_07.js และ js/data_materials_08.js (เมนูรายการพัสดุ)',
      storageFile: 'js/data_materials_07.js, js/data_materials_08.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: '• ไฟล์ 07 CN52N (22 ธ.ค. 69 15:22 น., 3.57 MB): ประมวลผล 55,911 แถว -> Mvt 281 จำนวน 41,724 รายการ (919/1,205 WBS, หมวด 1* 39,936 รายการ, ค้างเบิก > 0 จำนวน 4,229 รายการ) บีบอัดลง js/data_materials_07.js (1.87 MB)\n• ไฟล์ 08 MB52 (22 ธ.ค. 69 15:24 น., 211.2 KB): ประมวลผล 4,028 แถว -> 2,459 คู่พัสดุ-โรงงาน (418 รหัส, SLoc 0021 รวม 711,884.919 / SLoc 0022 รวม 2,425,225.886) ลง js/data_materials_08.js (198.0 KB)\n• อัปเดตป้าย #materialsTabTotalBadge = 39,936, วันที่ไฟล์ 07/08 และ Cache Buster ?v=20261222_1527',
      details: '• สำรองไฟล์เดิมที่ scratch/data_materials_07.bak_before_dec22.js และ scratch/data_materials_08.bak_before_dec22.js\n• ไฟล์ 07: EXCEL_ROWS=55,911 | MVT281=41,724 | SKIPPED_NON281=14,187 | UNIQUE_WBS=919/1,205 | UNIQUE_MAT=482 (CAT1=458) | CAT1_ROWS=39,936 | PENDING=4,229\n• ไฟล์ 08: DATA_ROWS=4,028 | PAIRS=2,459 | UNIQUE_MAT=418 | PLANTS=7 (I010-I070) | SLoc 0021=1,664 แถว (711,884.919) | SLoc 0022=2,364 แถว (2,425,225.886)',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (22 ธ.ค. 69 15:22 น.) + 08 พัสดุคงเหลือ MB52.xlsx (22 ธ.ค. 69 15:24 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f05_f06_dec22_1515',
      timestamp: '2026-12-22 15:15:00',
      timestampTh: '22 ธ.ค. 2569, 15:15 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 05 + 06 (CN41 มูลค่า AUC)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตมูลค่า AUC จากไฟล์ 05 (14 ธ.ค. 69) และไฟล์ 06 ล่าสุด (22 ธ.ค. 69, 15:01 น.) ครบ 1,205 งาน',
      targetSubject: 'ฐานข้อมูลงาน WBS (js/data_wbs.js) และป้ายวันที่ไฟล์ 05/06 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 05 วันเริ่มบัญชีรอบใหม่ 14 ธ.ค. 69 (จับคู่ตรง 1,200/1,205 งาน + อีก 5 งานใหม่ใช้ค่าไฟล์ 06 แทน) และไฟล์ 06 ล่าสุด 22 ธ.ค. 69 15:01 น. (จับคู่ครบ 1,205/1,205 งาน เปลี่ยนมูลค่า 19 งาน) รวมมูลค่า AUC 462,491,224.01 บ. (+25,306.47 บ. จาก 14 ธ.ค.) และปรับป้ายวันที่ไฟล์ 05/06 ครบทุกจุด',
      details: '• สำรองข้อมูลเดิมที่ scratch/data_wbs.bak_before_f05_f06_dec22.js\n• ไฟล์ 05 (14 ธ.ค. 69 08:23 น., 126.7 KB): จับคู่ตรง 1,200 งาน + ใช้ค่า 06 แทน 5 งานที่ขาด (C-68-I-KPNSR.0220.01.1=10,307.44, C-68-I-KPNSR.0323.01.1=24,532.24, P-TDD02.3-I-SMNSF.0051=299,630.27, I-67-I-UTO68.HB.1308=257,203.66, C-69-I-SMNSR.0201.03.1=35,116.98) รวม 462,465,917.54 บ.\n• ไฟล์ 06 (22 ธ.ค. 69 15:01 น., 97.3 KB): จับคู่ครบ 1,205/1,205 งาน มูลค่าเปลี่ยน 19 งาน รวม 462,491,224.01 บ.\n• มูลค่า AUC ที่เพิ่มขึ้น (06 - 05): +25,306.47 บ.\n• ยอด CLSD F4 (43 งาน): 12,207,698.11 -> 12,486,175.25 บ. (+278,477.14 บ.) | CLSD F2 (11 งาน): 2,309,632.43 -> 2,313,665.42 บ. (+4,032.99 บ.)\n• อัปเดตวันที่ไฟล์ 05 (14 ธ.ค. 69) & 06 (22 ธ.ค. 69 / 15:01 น.) และ Cache Buster ?v=20261222_1515',
      sourceFile: '05 WBS CN41 (14 ธ.ค. 69) + 06 WBS CN41 (22 ธ.ค. 69 15:01 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec22_1045',
      timestamp: '2026-12-22 11:05:00',
      timestampTh: '22 ธ.ค. 2569, 11:05 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 ZBUDR064 (SAP ล่าสุด)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลสถานะ SAP & % เบิกจ่ายจากไฟล์ 04 WBS ZBUDR064 ล่าสุด (22 ธ.ค. 69, 10:45 น.)',
      targetSubject: 'ฐานข้อมูลงาน WBS (js/data_wbs.js) และป้ายวันที่ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'ผสานข้อมูลไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 22 ธ.ค. 2569 10:45 น., 202.4 KB, 1,205 รายการ จับคู่ตรง 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 65 งาน (CLSD F4: 29 -> 43 งาน +4.61 ลบ., CLSD F2: 9 -> 11 งาน +0.84 ลบ.) และอัปเดตวันที่ไฟล์ 04 ครบทุกจุดใน UI',
      details: '• สำรองข้อมูลเดิมที่ scratch/data_wbs.bak_before_f4_dec22.js\n• จับคู่ WBS 1,205/1,205 (Unmatched=0), สถานะย่อเปลี่ยน 65 งาน (สถานะเต็ม 75 งาน), %เบิกพัสดุเปลี่ยน 72 งาน, %เบิก คชจ. เปลี่ยน 22 งาน\n• เปลี่ยนสถานะหลัก: TECO D2->TECO D3 (16), REL D1->TECO D2 (12), TECO D2->CLSD F4 (10), REL C1->TECO D2 (5), งานใหม่->TECO D9 (4), TECO D2->CLSD F2 (2), REL D2->CLSD F4 (2)\n• รวม CLSD F4: 43 งาน (12,207,698.11 บ.) | CLSD F2: 11 งาน (2,309,632.43 บ.)\n• อัปเดตวันที่เป็น 22 ธ.ค. 69 / 10:45 น. ใน index.html, js/wbs.js, js/materials.js, js/data_history.js และ Cache Buster ?v=20261222_1105',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (22 ธ.ค. 2569 10:45 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_view_default_all_region',
      timestamp: '2026-12-22 10:45:00',
      timestampTh: '22 ธ.ค. 2569, 10:45 น.',
      type: 'EDIT',
      typeBadge: 'ตั้งค่าเริ่มต้น LINE View เป็น กฟก.3 (ทั้งหมด)',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่มและค่าเริ่มต้นพื้นที่ "กฟก.3 (ทั้งหมด)" ใน LINE View พร้อมซิงก์ยอดรวมทั้งเขต',
      targetSubject: 'หน้าเว็บ LINE View (line_view.html) และตัวสร้างข้อมูลซิงก์ (js/line_sync.js)',
      storageFile: 'line_view.html, js/line_sync.js, index.html, js/data_history.js',
      changeSummary: '1) js/line_sync.js: เพิ่มสรุปภาพรวมทั้งเขต offices["กฟก.3 (ทั้งหมด)"] รวมทุกเกณฑ์วัด (คำนวณยอดปิดสะสม % และยอดปิดเพิ่มตามเป้าตรงกับ Dashboard)\n2) line_view.html: เพิ่มปุ่ม "กฟก.3 (ทั้งหมด)" เป็นปุ่มแรกและค่าเริ่มต้น, ซ่อนแถวเลือก กฟฟ. ย่อยขณะดูภาพรวมทั้งเขต, และรองรับปุ่ม "📋 ดูงาน" แสดง WBS ทั้ง กฟก.3 พร้อมป้ายชื่อ กฟฟ. ในแต่ละงาน',
      details: '• js/line_sync.js: เพิ่ม allRegionItems ลง offices["กฟก.3 (ทั้งหมด)"]\n• line_view.html: ตั้ง ALL_REGION_KEY = "กฟก.3 (ทั้งหมด)" เป็น Default, ปรับ resolveInitialSelection(), getCurrentOfficeData(), renderView(), __openWbsModal()\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261222_1045',
      sourceFile: 'คำสั่งผู้ใช้งาน (ให้ default แสดงพื้นที่ กฟก.3 (ทั้งหมด))',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_import_nov_f01_f03',
      timestamp: '2026-12-22 10:30:00',
      timestampTh: '22 ธ.ค. 2569, 10:30 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตฐานข้อมูลเดือน พ.ย. 69 (ไฟล์ 01 + 03)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าไฟล์ 01 รายงาน AUC เดือน 11 พ.ย. 69 และอัปเดตฐานไฟล์ 03 WBS คงเหลือเป็นชุดข้อมูล พ.ย. (1,205 งาน)',
      targetSubject: 'ฐานข้อมูลผลงานประจำเดือน พ.ย. 2569 (js/data_nov.js) และฐานงาน WBS คงเหลือ (js/data_wbs.js)',
      storageFile: 'js/data_nov.js, js/data_wbs.js, js/app.js, js/wbs.js, line_view.html, index.html, js/data_history.js',
      changeSummary: '1) สร้าง js/data_nov.js (368 แถว / ปิดงาน 8,996 จาก 10,201 งาน คงเหลือ 1,205 งาน มูลค่า 461.94 ลบ.) จากไฟล์ 01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx\n2) อัปเดต js/data_wbs.js (1,614 -> 1,205 รายการ, สำรองที่ scratch/data_wbs.bak_before_f03_dec22.js) จากไฟล์ 03 ล่าสุด โดยคงข้อมูล SAP/CN41/แผนปิด/หมายเหตุเดิม (1,200 รายการ) + เติมข้อมูลจากไฟล์ 05 (2 รายการ) + รายการใหม่ (3 รายการ)\n3) ปรับเดือนเริ่มต้นเป็น พ.ย. 2569 ใน index.html & js/app.js และอัปเดตป้ายวันที่ไฟล์ 03, ป้าย 1,205 งาน, dataHistoryBadge และ Cache Busters เป็น ?v=20261222_1030',
      details: '• 01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx (43.8 KB, แก้ไข 22 ธ.ค. 2569 09:41 น.) -> js/data_nov.js (193.1 KB)\n• 03 WBSงานคงเหลือเดือนล่าสุด.xlsx (68.8 KB, แก้ไข 22 ธ.ค. 2569 10:26 น.) -> js/data_wbs.js (1.41 MB, 1,205 รายการ: ข้อ 1.1=56, 1.2=4, 1.3=170, 2.1=541, 2.2=408, 3.3=0, 4=21, 5=5)\n• มูลค่า AUC รวม: 461,873,966.63 บ. | CLSD F4 (ธ.ค.): 29 งาน (7.60 ลบ.) | CLSD F2 (ธ.ค.): 9 งาน (1.47 ลบ.)',
      sourceFile: '01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx + 03 WBSงานคงเหลือเดือนล่าสุด.xlsx',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_view_next_month_pct_mobile_fit',
      timestamp: '2026-12-22 09:20:00',
      timestampTh: '22 ธ.ค. 2569, 09:20 น.',
      type: 'EDIT',
      typeBadge: 'ปรับ LINE View เป้าเดือนถัดไป + % ปิด + พอดีจอมือถือ',
      badgeClass: 'badge-type-edit',
      title: 'แสดง %เป้าหมายและยอดเป้าหมายเดือนถัดไปของเดือนล่าสุด คู่กับ % ปิดสะสม และจัดรูปแบบพอดีจอมือถือไม่เลื่อนซ้ายขวา',
      targetSubject: 'ข้อมูลส่งเข้า LINE (js/line_sync.js) และหน้าเว็บ LINE View (line_view.html)',
      storageFile: 'js/line_sync.js, line_view.html, index.html, js/data_history.js',
      changeSummary: '1) js/line_sync.js: อ้างอิงเป้าหมายเดือนถัดไปของเดือนล่าสุดอัตโนมัติ (เช่น ต.ค. -> พ.ย.) พร้อมคำนวณ % ปิดสะสม (% ปิดงานมูลค่า AUC สำหรับข้อ 1.1-2.2, 5 และ % ปิดจำนวนงาน สำหรับข้อ 3.3, 4)\n2) line_view.html: แสดง %เป้าหมายคู่กับยอดเป้าหมาย และ %ปิดสะสมคู่กับยอด SAP ปิดแล้ว ปรับขนาดตาราง table-layout: fixed + Responsive มือถือให้ครบ 5 คอลัมน์โดยไม่ต้องเลื่อนซ้ายขวา',
      details: '• js/line_sync.js: เพิ่ม getLatestReportInfo(), getMonthTargetRatio(), คำนวณ aPct (% ปิดงานมูลค่า AUC / % ปิดจำนวนงาน) และส่ง bm, tm\n• line_view.html: ปรับหัวตารางและแถวแสดง 2 บรรทัด (% + ยอด) พร้อม CSS สำหรับหน้าจอมือถือ <=480px\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261222_0920',
      sourceFile: 'คำสั่งผู้ใช้งาน (เพิ่ม % เป้าหมายเดือนถัดไป + % ปิดงาน + จัดหน้าจอมือถือไม่เลื่อนซ้ายขวา)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_view_wbs_drilldown',
      timestamp: '2026-12-21 12:05:00',
      timestampTh: '21 ธ.ค. 2569, 12:05 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มปุ่มดูงาน WBS คงเหลือใน LINE View',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มคอลัมน์ปุ่ม "📋 ดูงาน" ใน line_view.html เพื่อดูรายการ WBS คงเหลือรายหน่วยงาน/รายเกณฑ์',
      targetSubject: 'หน้าเว็บ LINE Web View (line_view.html) เฉพาะแถวที่ยังมีคงเหลือจากเป้า',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มคอลัมน์ปุ่ม "📋 ดูงาน" ท้ายตารางเฉพาะแถวที่มีคงเหลือจากเป้า กดเพื่อโหลด window.AUC_WBS_REMAINING_DATA จาก js/data_wbs.js กรองตาม กฟฟ./เกณฑ์ และสถานะ SAP (เกณฑ์ข้อ 4 เฉพาะ != CLSD F2 ส่วนเกณฑ์อื่น != CLSD F4) เรียงลำดับมูลค่า AUC (cn41ActualCost) มากสุดอยู่บนสุด พร้อมแสดง WBS / คำอธิบาย / สถานะ SAP / มูลค่า AUC',
      details: '• line_view.html: เพิ่มคอลัมน์ ดูงาน, Lazy-load js/data_wbs.js, หน้าต่าง #wbsDetailModal กรอง != CLSD F4 (ข้อ 4 != CLSD F2) และเรียงลำดับมูลค่ามากสุดบนสุด\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261221_1205',
      sourceFile: 'คำสั่งผู้ใช้งาน (เพิ่มปุ่มกดดูงานคงเหลือใน LINE View)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_modal_remove_test_conn_btn',
      timestamp: '2026-12-21 11:48:00',
      timestampTh: '21 ธ.ค. 2569, 11:48 น.',
      type: 'EDIT',
      typeBadge: 'นำปุ่มทดสอบการเชื่อมต่อ LINE Bot ออก',
      badgeClass: 'badge-type-edit',
      title: 'ลบปุ่ม "🔍 ทดสอบการเชื่อมต่อ" ออกจากส่วนล่างของหน้าต่าง LINE Bot',
      targetSubject: 'หน้าต่าง #lineBotSyncModal (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ลบปุ่ม "🔍 ทดสอบการเชื่อมต่อ" และฟังก์ชัน window.testLineBotGasConnection() ออกจาก js/line_sync.js ตามคำสั่งผู้ใช้งาน จัดวางส่วนล่างให้เหลือปุ่ม "💾 บันทึก URL" และ "🚀 ส่งข้อมูลล่าสุดเข้า LINE Bot" ชิดขวา',
      details: '• js/line_sync.js: ลบปุ่มทดสอบการเชื่อมต่อและ testLineBotGasConnection()\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261221_1148',
      sourceFile: 'คำสั่งผู้ใช้งาน (เอาปุ่ม 🔍 ทดสอบการเชื่อมต่อ ออก)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_modal_shrink_pencil_buttons',
      timestamp: '2026-12-21 11:45:00',
      timestampTh: '21 ธ.ค. 2569, 11:45 น.',
      type: 'EDIT',
      typeBadge: 'ลดขนาดปุ่มดินสอหน้าต่าง LINE Bot',
      badgeClass: 'badge-type-edit',
      title: 'ปรับลดขนาดปุ่มดินสอ (✏️) หลังช่อง URL เว็บแอป และช่องรหัสซิงก์ ให้เล็กลงกะทัดรัด',
      targetSubject: 'ปุ่ม #btnEditLineGasUrl และ #btnEditLineSyncKey ใน js/line_sync.js',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ปรับขนาด #btnEditLineGasUrl จาก 36px เป็น 26×26px (0.72rem) และ #btnEditLineSyncKey จาก 26px เป็น 21×21px (0.65rem)',
      details: '• js/line_sync.js: ลด width/height/font-size ของ #btnEditLineGasUrl และ #btnEditLineSyncKey\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261221_1145',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขปุ่มดินสอ ให้เล็กลงกว่านี้)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_modal_subtitle_cleanup',
      timestamp: '2026-12-21 11:42:00',
      timestampTh: '21 ธ.ค. 2569, 11:42 น.',
      type: 'EDIT',
      typeBadge: 'ปรับข้อความคำอธิบายหัวหน้าต่าง LINE Bot',
      badgeClass: 'badge-type-edit',
      title: 'ตัดข้อความ "+ ตั้งค่า +5% ปัจจุบัน เข้าบอท LINE ทันที" ออกจากคำอธิบายหัวหน้าต่าง LINE Bot ให้เหลือ "ส่งยอดเป้าหมาย ธ.ค. + SAP ล่าสุด"',
      targetSubject: 'คำอธิบายหัวหน้าต่าง #lineBotSyncModal (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ปรับข้อความคำอธิบายใต้หัวข้อ "เชื่อมต่อ & ซิงก์ข้อมูลเข้า LINE Bot (กฟก.3)" จาก "ส่งยอดเป้าหมาย ธ.ค. + SAP ล่าสุด + ตั้งค่า +5% ปัจจุบัน เข้าบอท LINE ทันที" เป็น "ส่งยอดเป้าหมาย ธ.ค. + SAP ล่าสุด" ตามคำสั่งผู้ใช้งาน',
      details: '• js/line_sync.js: แก้ไข subtitle ใน #lineBotSyncModal\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261221_1142',
      sourceFile: 'คำสั่งผู้ใช้งาน (กรอบแดง ให้แก้ไขตามจริง เอาออก)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_modal_readonly_inputs_with_pencil',
      timestamp: '2026-12-21 11:40:00',
      timestampTh: '21 ธ.ค. 2569, 11:40 น.',
      type: 'EDIT',
      typeBadge: 'ล็อคช่อง URL & รหัสซิงก์ + ปุ่มดินสอแก้ไข',
      badgeClass: 'badge-type-edit',
      title: 'กำหนดให้ช่อง Google Apps Script Web App URL และช่องรหัสซิงก์แสดงอย่างเดียว (ReadOnly) พร้อมปุ่มดินสอ (✏️) ด้านหลังสำหรับปลดล็อกแก้ไข',
      targetSubject: 'หน้าต่าง #lineBotSyncModal (#lineBotGasUrlInput, #lineBotSyncKeyInput ใน js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม readonly เริ่มต้นให้ช่อง URL เว็บแอป (#lineBotGasUrlInput) และช่องรหัสซิงก์ (#lineBotSyncKeyInput) เพื่อป้องกันการเผลอพิมพ์แก้ไข พร้อมปุ่มดินสอ #btnEditLineGasUrl และ #btnEditLineSyncKey ด้านหลังสำหรับกดปลดล็อกแก้ไขเมื่อต้องการ (และล็อคกลับอัตโนมัติเมื่อบันทึกหรือเปิดหน้าต่างใหม่)',
      details: '• js/line_sync.js: เพิ่ม setLineFieldEditable() และ window.toggleLineFieldEdit() รองรับสลับสถานะแก้ไข/ล็อค (✏️ <-> 🔒) สำหรับทั้งช่อง URL และช่องรหัสซิงก์\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261221_1140',
      sourceFile: 'คำสั่งผู้ใช้งาน (กรอบแดง 1.ให้แสดงแต่แก้ไขไม่ได้ 2.ให้เพิ่มปุ่มดินสอ ด้านหลังสุด หากต้องการแก้ไขข้อมูล)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_add_line_rich_menu_banner_png',
      timestamp: '2026-12-21 11:36:00',
      timestampTh: '21 ธ.ค. 2569, 11:36 น.',
      type: 'CONFIG',
      typeBadge: 'สร้างภาพแบนเนอร์ริชเมนู LINE OA (2500×843)',
      badgeClass: 'badge-type-config',
      title: 'สร้างไฟล์ภาพแบนเนอร์สำหรับปุ่มริชเมนู (Rich Menu) ใน LINE Official Account Manager',
      targetSubject: 'ไฟล์ภาพแบนเนอร์ปุ่มลิงก์ Rich Menu (assets/line_rich_menu_auc.png)',
      storageFile: 'assets/line_rich_menu_auc.png, index.html, js/data_history.js',
      changeSummary: 'สร้างภาพแบนเนอร์ขนาดมาตรฐาน LINE Rich Menu แบบ Compact (2500×843 พิกเซล, ขนาด 185.1 KB) ข้อความ "รายงานติดตามงาน AUC (กฟก.3) - แตะที่นี่เพื่อเปิดดูครบทุกพื้นที่ • กฟฟ. • 8 เกณฑ์วัด ในหน้าเดียว" เพื่อใช้อัปโหลดเป็นปุ่มเมนู 1 คลิกด้านล่างแชท LINE OA',
      details: '• assets/line_rich_menu_auc.png: ขนาด 2500×843 px (PNG 185.1 KB) สีม่วง-ทอง กฟภ. พร้อมปุ่มสีเขียวมรกตคมชัด\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261221_1136',
      sourceFile: 'คำสั่งผู้ใช้งาน (แนะนำวิธีตั้งค่า Rich Menu แบบละเอียด)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_bot_btn_readonly_on_github',
      timestamp: '2026-12-21 11:20:00',
      timestampTh: '21 ธ.ค. 2569, 11:20 น.',
      type: 'CONFIG',
      typeBadge: 'ล็อคปุ่ม LINE Bot หน้าเว็บสาธารณะเป็นแสดงอย่างเดียว',
      badgeClass: 'badge-type-config',
      title: 'ตั้งค่าปุ่ม 💬 LINE Bot บน GitHub Pages เป็นโหมดแสดงสถานะอย่างเดียว (กดได้เฉพาะเครื่องผู้ดูแลระบบเบื้องหลัง)',
      targetSubject: 'ปุ่ม #btnLineBotSync บน https://suphasekc3-ops.github.io/C3-auc-dashboard/ (js/line_sync.js และ css/styles.css)',
      storageFile: 'js/line_sync.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มฟังก์ชัน isGitHubPagesReadonlyHost() และ applyLineBotReadonlyLock() ใน js/line_sync.js (มาตรฐานเดียวกับ #btnUpdateGithubDesktop) เมื่อเปิดผ่าน github.io จะถอด onclick, ตั้ง data-readonly="true", aria-disabled="true" และบล็อกการเปิดหน้าต่างตั้งค่า/ซิงก์ทั้งหมด ส่วนเครื่องเบื้องหลัง (localhost / file://) ยังกดใช้งานได้ตามปกติ',
      details: '• js/line_sync.js: เพิ่ม isGitHubPagesReadonlyHost(), applyLineBotReadonlyLock() และตรวจสิทธิ์ก่อนรัน openLineBotSyncModal(), syncDataToLineBot(), testLineBotGasConnection(), copyLineBotGasCode(), saveLineBotSettingsOnly(), saveAndSyncLineBotNow() พร้อมปรับข้อความสาธารณะเป็น "พร้อมใช้งาน (แสดงอย่างเดียว)" หากไม่มีแคช localStorage\n• css/styles.css: เพิ่ม #btnLineBotSync[data-readonly="true"] (cursor: default, ปิด hover lift/shadow)\n• index.html: อัปเดต Cache Buster css/styles.css, js/data_history.js และ js/line_sync.js เป็น ?v=20261221_1120',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขหน้า dashboard วงแดง line bot ให้แสดงอย่างเดียว กดอะไรไม่ได้ ให้กดได้เฉพาะเบื้องหลังเท่านั้น)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_trigger_word_report',
      timestamp: '2026-12-21 09:46:00',
      timestampTh: '21 ธ.ค. 2569, 09:46 น.',
      type: 'CONFIG',
      typeBadge: 'เปลี่ยนคำสั่งบอท LINE จาก ดูงาน เป็น รายงาน',
      badgeClass: 'badge-type-config',
      title: 'เปลี่ยนคำสั่งเรียกเปิดเมนู LINE Bot จาก "ดูงาน" เป็น "รายงาน"',
      targetSubject: 'คำสั่ง triggers ใน scratch/line_bot_Code.gs และเทมเพลตใน js/line_sync.js',
      storageFile: 'scratch/line_bot_Code.gs, js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนคำสั่งหลักใน triggers จาก "ดูงาน" เป็น "รายงาน" (พร้อมปรับข้อความ altText เป็น "เปิดรายงาน AUC กฟก.3...") ในทั้ง scratch/line_bot_Code.gs และ js/line_sync.js',
      details: '• scratch/line_bot_Code.gs & js/line_sync.js: แก้ไข triggers เป็น ["รายงาน", "กฟฟ", "auc", "สรุป", "เมนู", "menu", "จังหวัด", "เช็คยอด", "เป้า", "หน้าเดียว"]\n• index.html: อัปเดต Cache Buster js/data_history.js และ js/line_sync.js เป็น ?v=20261221_0946',
      sourceFile: 'คำสั่งผู้ใช้งาน (เปลี่ยนจาก ดูงาน เป็น รายงาน ได้ไหม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_push_from_dashboard_button',
      timestamp: '2026-12-21 09:20:00',
      timestampTh: '21 ธ.ค. 2569, 09:20 น.',
      type: 'CONFIG',
      typeBadge: 'กดปุ่มส่งข้อมูลจาก Dashboard -> แจ้งการ์ดเข้า LINE ทันที',
      badgeClass: 'badge-type-config',
      title: 'เพิ่มระบบส่งการ์ด "เปิดดูทุก กฟฟ. ในหน้าเดียว" เข้า LINE ทันทีเมื่อกดปุ่มส่งข้อมูลบน Dashboard (ไม่ต้องพิมพ์ ดูงาน)',
      targetSubject: 'โมดูล js/line_sync.js และ Google Apps Script scratch/line_bot_Code.gs',
      storageFile: 'js/line_sync.js, scratch/line_bot_Code.gs, index.html, js/data_history.js',
      changeSummary: 'เพิ่มตัวเลือก #lineBotNotifyChk และ #lineBotNotifyModeSelect ในหน้าต่าง LINE Bot เพื่อให้กด "🚀 ส่งข้อมูลล่าสุดเข้า LINE Bot" แล้วส่งการ์ดเปิดดูหน้าเดียวเข้าแชทเพื่อนบอท (Broadcast) และกลุ่มที่เชิญบอท (Push) ทันที พร้อมบันทึก Group ID อัตโนมัติและแสดงโควตาข้อความ LINE รายเดือน',
      details: '• scratch/line_bot_Code.gs & js/line_sync.js: เพิ่ม broadcastLine_(), pushLine_(), saveJoinedGroup_()/loadJoinedGroups_(), getLineQuotaInfo_() และรองรับ body.notifyLine / body.notifyMode ใน doPost(e)\n• js/line_sync.js: เพิ่ม Checkbox #lineBotNotifyChk ("📢 ส่งการ์ดเข้า LINE ทันทีเมื่อกดปุ่มส่งข้อมูล") และ Dropdown เลือกผู้รับ (เพื่อนบอท+กลุ่ม / เฉพาะกลุ่ม / เฉพาะเพื่อน)\n• index.html: อัปเดต Cache Buster js/data_history.js และ js/line_sync.js เป็น ?v=20261221_0920',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขจากการพิมพ์ ดูงาน เป็นกดปุ่มส่ง LINE ใน Dashboard แล้วไปแสดงแทน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_include_line_view_in_github_sync',
      timestamp: '2026-12-21 09:00:00',
      timestampTh: '21 ธ.ค. 2569, 09:00 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไข 404 หน้า line_view.html บน GitHub Pages',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่ม line_view.html เข้าในสคริปต์คัดลอกไฟล์ Update to Github (sync_to_github.ps1) เพื่อแก้ปัญหา 404 File not found',
      targetSubject: 'scratch/compile_github_sync.ps1 และ scratch/sync_to_github.ps1',
      storageFile: 'scratch/compile_github_sync.ps1, scratch/sync_to_github.ps1, index.html, js/data_history.js',
      changeSummary: 'สาเหตุที่เปิด line_view.html บน github.io แล้วขึ้น 404 เกิดจากสคริปต์ robocopy ใน sync_to_github.ps1 คัดลอกเฉพาะ index.html และ .gitignore ไม่ได้คัดลอก line_view.html จึงเพิ่ม line_view.html เข้ารายการคัดลอกและคอมไพล์สคริปต์ใหม่พร้อมสั่ง Auto Push ขึ้น GitHub Pages ทันที',
      details: '• scratch/compile_github_sync.ps1: เพิ่ม "line_view.html" ในคำสั่ง robocopy และตัวจำแนกแท็ก [UI]\n• scratch/sync_to_github.ps1: คอมไพล์ใหม่จาก compile_github_sync.ps1\n• index.html: อัปเดต Cache Buster js/data_history.js?v=20261221_0900',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขอาการ 404 File not found เมื่อเปิด line_view.html บน GitHub Pages)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_single_page_viewer_mode1',
      timestamp: '2026-12-21 08:45:00',
      timestampTh: '21 ธ.ค. 2569, 08:45 น.',
      type: 'CONFIG',
      typeBadge: 'LINE Bot แบบหน้าเดียว (ไม่รกแชท)',
      badgeClass: 'badge-type-config',
      title: 'สร้างหน้าดูข้อมูลใน LINE แบบหน้าเดียว (line_view.html) พร้อมปรับ LINE Bot ให้ตอบกลับเป็นปุ่มเดียวเปิดดูทุก กฟฟ.',
      targetSubject: 'line_view.html, js/line_sync.js และ scratch/line_bot_Code.gs',
      storageFile: 'line_view.html, js/line_sync.js, scratch/line_bot_Code.gs, index.html, js/data_history.js',
      changeSummary: 'พัฒนาหน้าเว็บสำหรับเปิดภายในแอป LINE (line_view.html) เพื่อกดสลับดูครบทุกพื้นที่ / 41 กฟฟ. / 8 เกณฑ์วัดในหน้าจอเดียวโดยไม่สร้างฟองแชทซ้ำ พร้อมเพิ่ม endpoint ?action=get_data และ buildSinglePageLauncherFlex_() ใน Code.gs และส่ง gasUrl ร่วมกับข้อมูลซิงก์ใน js/line_sync.js',
      details: '• line_view.html: หน้าดูยอด AUC แบบ Mobile-first (ปุ่มเลือก 5 พื้นที่ / 41 กฟฟ. + ตาราง 4 คอลัมน์มีเส้นตาราง + ป้าย มูลค่า/งาน + แสดงครบทุกเกณฑ์รวม ไม่มีงาน + ปุ่มรีเฟรชข้อมูล) ดึง JSON ล่าสุดจาก Google Apps Script (?action=get_data)\n• scratch/line_bot_Code.gs & js/line_sync.js: ปรับ doGet(e) ให้รองรับ ?action=get_data, ปรับ handleLineEvent_() ให้ส่งการ์ดเดียว (buildSinglePageLauncherFlex_) พร้อมปุ่มเปิด line_view.html และแนบ gasUrl ตอนซิงก์ข้อมูล\n• index.html: อัปเดต Cache Buster ของ js/line_sync.js และ js/data_history.js เป็น ?v=20261221_0845',
      sourceFile: 'คำสั่งผู้ใช้งาน (ขอแบบที่ 1 คับ: ดูทุก กฟฟ. ในหน้าเดียวใน LINE ไม่รกแชท)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_line_sync_key_c3',
      timestamp: '2026-12-20 15:28:00',
      timestampTh: '20 ธ.ค. 2569, 15:28 น.',
      type: 'CONFIG',
      typeBadge: 'เปลี่ยนรหัสซิงก์ LINE Bot เป็น PEA_C3_AUC_2569',
      badgeClass: 'badge-type-config',
      title: 'เปลี่ยนรหัสซิงก์ LINE Bot เริ่มต้นจาก PEA_R3_AUC_2569 เป็น PEA_C3_AUC_2569 ทั้งใน Dashboard และเทมเพลต Code.gs',
      targetSubject: 'รหัสซิงก์ #lineBotSyncKeyInput ใน js/line_sync.js และ SYNC_SECRET_KEY ใน scratch/line_bot_Code.gs',
      storageFile: 'js/line_sync.js, scratch/line_bot_Code.gs, index.html, js/data_history.js',
      changeSummary: 'ปรับค่า DEFAULT_SYNC_SECRET และ SYNC_SECRET_KEY เป็น PEA_C3_AUC_2569 พร้อมปรับ getSavedSyncKey() ให้อัปเดตจากค่าเริ่มต้นเดิม (PEA_R3_AUC_2569) เป็น PEA_C3_AUC_2569 อัตโนมัติ',
      details: '• js/line_sync.js: แก้ DEFAULT_SYNC_SECRET และเทมเพลต Code.gs เป็น PEA_C3_AUC_2569 พร้อมปรับ getSavedSyncKey()\n• scratch/line_bot_Code.gs: แก้ SYNC_SECRET_KEY เป็น PEA_C3_AUC_2569\n• index.html: อัปเดต Cache Buster ของ js/line_sync.js และ js/data_history.js เป็น ?v=20261220_1528',
      sourceFile: 'คำสั่งผู้ใช้งาน (รหัสซิงเป็น PEA_C3_AUC_2569 ได้ไหม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_remove_line_autosync_fivepct_checkbox',
      timestamp: '2026-12-20 15:25:00',
      timestampTh: '20 ธ.ค. 2569, 15:25 น.',
      type: 'EDIT',
      typeBadge: 'นำช่องซิงก์ LINE Bot อัตโนมัติ (+5%) ออก',
      badgeClass: 'badge-type-edit',
      title: 'นำช่อง "ซิงก์เข้า LINE Bot อัตโนมัติทุกครั้งที่กดบันทึกตั้งค่า +5%" และ Auto-Sync Hook ออกจากหน้าต่าง LINE Bot',
      targetSubject: 'หน้าต่างตั้งค่า #lineBotSyncModal (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ลบ Checkbox #lineBotAutoSyncChk ("ซิงก์เข้า LINE Bot อัตโนมัติทุกครั้งที่กดบันทึกตั้งค่า +5%") และฟังก์ชัน attachAutoSyncHook() ออกจาก js/line_sync.js ตามคำสั่งผู้ใช้งาน เพื่อให้การส่งข้อมูลเข้า LINE Bot ทำเฉพาะเมื่อกดปุ่ม "🚀 ส่งข้อมูลล่าสุดเข้า LINE Bot" เท่านั้น',
      details: '• js/line_sync.js: ลบ STORAGE_LINE_AUTO_SYNC_KEY, isAutoSyncEnabled(), attachAutoSyncHook() และป้าย checkbox #lineBotAutoSyncChk โดยจัดแถว #lineBotModalSyncMeta ร่วมกับช่องรหัสซิงก์ให้สะอาดตา\n• index.html: อัปเดต Cache Buster ของ js/line_sync.js และ js/data_history.js เป็น ?v=20261220_1525',
      sourceFile: 'คำสั่งผู้ใช้งาน (เอากรอบแดงออกเลย เพราะไม่ได้ใช้งาน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_line_bot_post_cors_fallback',
      timestamp: '2026-12-18 17:50:00',
      timestampTh: '18 ธ.ค. 2569, 17:50 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขปัญหา Failed to fetch ซิงก์ LINE Bot',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขการส่งข้อมูล POST เข้า Google Apps Script Web App ให้รองรับ 302 Redirect (no-cors + GET Verify)',
      targetSubject: 'ฟังก์ชัน syncDataToLineBot() ใน js/line_sync.js',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไขอาการ "Failed to fetch" เวลากดปุ่ม "ส่งข้อมูลล่าสุดเข้า LINE Bot" ซึ่งเกิดจากเบราว์เซอร์บล็อก CORS ของ 302 Redirect หลัง POST ไปยัง script.google.com โดยเพิ่ม Fallback ส่งด้วย mode: no-cors แล้วตรวจยืนยันสถานะกลับผ่าน GET อัตโนมัติ',
      details: '• js/line_sync.js: ปรับ syncDataToLineBot() ให้จับ Error จาก POST แรกแล้วส่งซ้ำด้วย mode: "no-cors" จากนั้นตรวจผลผ่าน GET พร้อมแจ้งเตือนกรณีลืมใส่ Channel Access Token ใน Code.gs\n• index.html: อัปเดต Cache Buster ของ js/line_sync.js และ js/data_history.js เป็น ?v=20261218_1750',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขอาการ "ไม่ได้ / Failed to fetch" ขณะกดส่งข้อมูลเข้า LINE Bot)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_add_line_bot_sync_and_gas',
      timestamp: '2026-12-18 16:25:00',
      timestampTh: '18 ธ.ค. 2569, 16:25 น.',
      type: 'CONFIG',
      typeBadge: 'ระบบแจ้งเตือน LINE Bot (Flex Message)',
      badgeClass: 'badge-type-config',
      title: 'เพิ่มระบบเชื่อมต่อและซิงก์ข้อมูลเข้า LINE Official Account Bot (Google Apps Script + Flex Message)',
      targetSubject: 'ปุ่ม 💬 LINE Bot บน Header (index.html), โมดูล js/line_sync.js และโค้ด Google Apps Script (scratch/line_bot_Code.gs)',
      storageFile: 'js/line_sync.js, scratch/line_bot_Code.gs, index.html, js/data_history.js',
      changeSummary: 'เพิ่มปุ่มและหน้าต่างตั้งค่า "💬 LINE Bot" บน Dashboard สำหรับคัดลอกโค้ด Google Apps Script (Code.gs) ทดสอบการเชื่อมต่อ Webhook และส่งข้อมูลสรุปรายพื้นที่/กฟฟ./เกณฑ์วัด (อ้างอิงสูตรเป้าหมาย ธ.ค. + การตั้งค่า +5% ล่าสุด + ยอดปิด SAP CLSD F4/F2 จากไฟล์ 04/06) เข้า LINE Bot โดยรองรับการซิงก์อัตโนมัติเมื่อกดบันทึกตั้งค่า +5%',
      details: '• js/line_sync.js:\n  - เพิ่ม window.buildLineBotSyncPayload() คำนวณข้อมูลครบทุกจังหวัด/กฟฟ. และเกณฑ์วัดทั้ง 8 ข้อ ตามสูตรเป้าหมาย ธ.ค. ล่าสุดและการตั้งค่า +5%/+0% ของผู้ใช้งาน\n  - เพิ่มปุ่มและ Modal #lineBotSyncModal (คัดลอก Code.gs, ทดสอบ GET, บันทึก URL ลง localStorage, ส่งข้อมูล POST action=sync_auc_data และเชื่อมต่ออัตโนมัติกับ saveTargetFivePctConfigFromUI)\n• scratch/line_bot_Code.gs:\n  - รองรับทั้ง doPost sync จาก Dashboard (เก็บลง ScriptProperties แบบแบ่ง Chunk เกิน 9KB ได้) และ LINE Messaging API Webhook (ตอบกลับด้วย Reply API ฟรีไม่เสียโควตา)\n  - ปุ่มกด Postback แบบเงียบ (เลือกพื้นที่/จังหวัด -> กอง/กฟฟ. -> ตาราง Flex Message 4 คอลัมน์มีเส้นตาราง + ป้าย มูลค่า/งาน + แสดงครบทุกเกณฑ์รวม ไม่มีงาน)\n• index.html: เพิ่มปุ่ม #btnLineBotSync บนแถบหัวเว็บ, โหลด js/line_sync.js?v=20261218_1625 และอัปเดต Cache Buster js/data_history.js?v=20261218_1625',
      sourceFile: 'คำสั่งผู้ใช้งาน (ขั้นตอน 2 Google Apps Script Code.gs + ปุ่มซิงก์ LINE Bot บน Dashboard)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_fix_sap_achieved_month_badge',
      timestamp: '2026-12-18 11:02:00',
      timestampTh: '18 ธ.ค. 2569, 11:02 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขป้าย ✓ บรรลุเป้า แถบเลือกเดือน KPI',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขแถบปุ่มเลือกเดือนเป้าหมาย KPI ให้แสดง "✓ บรรลุเป้า" อัตโนมัติเมื่อยอด SAP CLSD ล่าสุดเกินเป้าแล้ว',
      targetSubject: 'แถบปุ่มเลือกเดือนเป้าหมาย (#wbsTargetComparisonSection) และ Dropdown เดือนบนการ์ดลอย (js/wbs.js)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไขสาเหตุที่เดือนที่มียอดปิดงาน SAP CLSD F4/F2 ทะลุเป้าแล้ว (เช่น ข้อ 2.2 งบ I,P ปี 69 เดือน พ.ย. เป้า 16.06 ลบ. แต่มียอด SAP CLSD F4 แล้ว 31.75 ลบ.) ยังแสดงเป็น "● กำลังเลือก" แทน "✓ บรรลุเป้า" โดยคำนวณสถานะบรรลุเป้าเทียบยอด SAP CLSD ล่าสุดร่วมกับฐานเดิม พร้อมข้ามไปเลือกเดือนถัดไปที่ยังไม่บรรลุ (ธ.ค.) ให้อัตโนมัติ',
      details: '• js/wbs.js:\n  - เพิ่มฟังก์ชันช่วย computeWbsSapClosedStats() และ resolveWbsTargetMonthsState() เพื่อเช็กทั้ง m.isAchieved (ฐานเดิม) และยอดปิดจริงล่าสุดจาก SAP CLSD F4/F2 (sapClosedForMonth >= targetAmt)\n  - ปรับ getWbsSelectedTargetMonthInfo(), renderWbsTargetComparisonSection() และ setWbsKpiTargetMonth() ให้ใช้สถานะบรรลุเป้าที่คำนวณรวม SAP แล้ว ป้องกันไม่ให้เลือกเดือนที่บรรลุแล้วเป็นค่าเริ่มต้น (สลับไปเลือกเดือนถัดไปอัตโนมัติ) และแสดงป้าย "✓ บรรลุเป้า" (.is-achieved disabled) บนแถบเดือน\n• index.html: อัปเดต Cache Buster ของ js/wbs.js และ js/data_history.js เป็น ?v=20261218_1102',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไข กรอบแดง งานบรรลุเป้า แต่ทำไมไม่แสดง บรรลุเป้า)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'กลาง'
    },
    {
      id: 'log_000_update_f08_dec18',
      timestamp: '2026-12-18 10:38:00',
      timestampTh: '18 ธ.ค. 2569, 10:38 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 08 พัสดุคงเหลือ MB52 (18 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลพัสดุคงเหลือในคลังจากไฟล์ 08 พัสดุคงเหลือ MB52.xlsx ล่าสุด วันที่ 18 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลพัสดุคงเหลือในคลัง (js/data_materials_08.js) และป้ายวันที่ในเมนูรายการพัสดุ',
      storageFile: 'js/data_materials_08.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตไฟล์ 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด 18 ธ.ค. 2569, 10:36 น., ขนาด 210.9 KB, 4,028 แถว): รวมได้ 2,459 คู่พัสดุ-โรงงาน (418 รหัสพัสดุ, ครบ 7 โรงงาน I010-I070) | คงเหลือ SLoc 0021 (งบ C) = 701,486.149 หน่วย (1,664 แถว) | SLoc 0022 (งบ I,P) = 2,494,070.906 หน่วย (2,364 แถว)',
      details: '==========================================================================\n🏬 สรุปการอัปเดตไฟล์ 08 พัสดุคงเหลือ MB52 | ประมวลผลเมื่อ 18 ธ.ค. 2569, 10:38 น.\n==========================================================================\n• ไฟล์ต้นทาง : 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด: 18 ธ.ค. 2569, 10:36 น., ขนาด 210.9 KB, ชีท 1 จำนวน 4,029 แถว x 13 คอลัมน์ / ข้อมูล 4,028 แถว)\n• ฐานข้อมูลปลายทาง : js/data_materials_08.js (ขนาด 198.0 KB, สำรองเดิมที่ scratch/data_materials_08.bak_before_dec18.js)\n• สรุปข้อมูลใหม่ (เทียบกับรอบ 30 พ.ย. 69 11:23 น.):\n  - คู่พัสดุ-โรงงาน (Entries) : 2,467 -> 2,459 รายการ (-8 คู่)\n  - รหัสพัสดุไม่ซ้ำ : 419 -> 418 รหัส (-1)\n  - โรงงาน (Plant) : 7 แห่ง (I010, I020, I030, I040, I050, I060, I070)\n  - SLoc 0021 (งบ C) : 1,673 แถว (693,253.349) -> 1,664 แถว (701,486.149 หน่วย)\n  - SLoc 0022 (งบ I,P) : 2,368 แถว (2,489,359.716) -> 2,364 แถว (2,494,070.906 หน่วย)\n• อัปเดตวันที่ไฟล์ 08 เป็น "18 ธ.ค. 69 / 10:36 น." ใน window.AUC_MAT08_STOCK.meta, js/materials.js (#matChartFile08Date), DATA_SOURCE_CATALOG (src_08), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261218_1038)',
      sourceFile: '08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด 18 ธ.ค. 2569, 10:36 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_exempt_formula_ratio_display',
      timestamp: '2026-12-18 10:18:00',
      timestampTh: '18 ธ.ค. 2569, 10:18 น.',
      type: 'EDIT',
      typeBadge: 'ปรับการแสดงผลสูตรยกเว้นเกณฑ์เป็น ตัวตั้ง ÷ ตัวหาร',
      badgeClass: 'badge-type-edit',
      title: 'ปรับรูปแบบแถว "ยกเว้นเกณฑ์" ในกล่องสูตรคำนวณ (การ์ดที่ 3-4) ให้แสดงแบบ ตัวตั้ง ÷ ตัวหาร เหมือนแถว %+SAP',
      targetSubject: 'กล่องสูตรคำนวณ % ปิดงานมูลค่า AUC (#wbsKpiValFormulaBox) และ % ปิดจำนวนงาน (#wbsKpiJobFormulaBox)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนข้อความกลางในแถว "ยกเว้นเกณฑ์" จาก "(-ยอด (เหลือ ตัวหาร))" เป็น "-ยอด ÷ ตัวหาร (หักยกเว้น)" (เช่น -1.16 ÷ 2,341.30 ลบ. และ -3 ÷ 10,184 งาน) โดยคงค่าผลต่าง % ที่เพิ่มขึ้นทางขวา (= +0.04% / +0.03%) ตามที่ผู้ใช้งานเลือก',
      details: '• js/wbs.js: ปรับ exemptValRowHtml และ exemptJobRowHtml ให้แสดงในรูปแบบ "-ยอดยกเว้น ÷ ตัวหารสุทธิ ลบ./งาน (หักยกเว้น)" จัดคอลัมน์ตรงกับ %เดิม / %+SAP / %ใหม่\n• index.html: อัปเดต Cache Buster ของ js/wbs.js และ js/data_history.js เป็น ?v=20261218_1018',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขแสดง ตัวตั้ง/ตัวหาร แทน ได้ไหม -> เลือกรูปแบบ -ยอดยกเว้น ÷ ตัวหาร คงค่า % ที่เพิ่มขึ้น)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f04_dec18_1002',
      timestamp: '2026-12-18 10:02:00',
      timestampTh: '18 ธ.ค. 2569, 10:02 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (18 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 18 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (18 ธ.ค. 2569, 09:43 น., 265.8 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP เปลี่ยน 38 งาน | CLSD F4 เพิ่มก้าวกระโดดจาก 379 แถว (122.915 ลบ.) -> 403 แถว (128.453 ลบ., +24 งาน / +5,538,478.30 บาท) | CLSD F2 เปลี่ยนจาก 52 แถว (5.695 ลบ.) -> 49 แถว (6.821 ลบ., -3 งาน / +1,125,889.60 บาท)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 18 ธ.ค. 2569, 10:02 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 18 ธ.ค. 2569, 09:43 น., ขนาด 265.8 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.89 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_dec18_1000.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 17 ธ.ค. 69 11:50 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP เปลี่ยน : 38 งาน | % เบิกพัสดุเปลี่ยน 8 งาน | % เบิก คชจ. เปลี่ยน 10 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 10 งาน\n  - CLSD F4 : เดิม 379 แถว (122,914,966.50 บาท) -> ใหม่ 403 แถว (128,453,444.80 บาท) | เพิ่ม +24 งาน (+5,538,478.30 บาท)\n  - CLSD F2 : เดิม 52 แถว (5,695,088.29 บาท) -> ใหม่ 49 แถว (6,820,977.89 บาท) | ลด -3 งาน (+1,125,889.60 บาท)\n  - การเปลี่ยนสถานะทั้งหมด : CLSD F2->CLSD F4 (11), TECO D2->CLSD F2 (5), TECO D2->CLSD F4 (5), TECO D3->CLSD F4 (4), TECO F1->CLSD F4 (4), TECO F1->CLSD F2 (3), REL D1->TECO D2 (2), REL C1->REL D1 (2), TECO D2->REL C1 (1), REL C3->TECO D2 (1)\n• อัปเดตวันที่ไฟล์ 04 เป็น "18 ธ.ค. 69 / 09:43 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge (18 ธ.ค.), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261218_1002)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 18 ธ.ค. 2569, 09:43 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_exempt_kpi_calc_card1_formula',
      timestamp: '2026-12-18 09:45:00',
      timestampTh: '18 ธ.ค. 2569, 09:45 น.',
      type: 'EDIT',
      typeBadge: 'คำนวณ ❌ ยกเว้นเกณฑ์ + แถบสรุปสีแดงการ์ด 1-4',
      badgeClass: 'badge-type-edit',
      title: 'คำนวณหักยอด ❌ ยกเว้นเกณฑ์ ออกจากฐาน KPI พร้อมแถบสรุป "- ยกเว้นเกณฑ์" สีแดงในการ์ดที่ 1 และกล่องสูตรคำนวณการ์ดที่ 3-4',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC (js/wbs.js และ css/styles.css)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'อัปเดตให้รายการที่ดับเบิลคลิก ❌ ยกเว้นเกณฑ์ (wbsState.exemptWbs) หักมูลค่า AUC และจำนวนงานออกจากฐานตัวหาร (การ์ดที่ 1) แบบเรียลไทม์ พร้อมแสดงแถบสรุป "✕ - ยกเว้นเกณฑ์" สีแดงในการ์ดที่ 1 (รวมถึงแถบกราฟสีแดงและป้ายหักจำนวนงาน/ล้านบาท) และเพิ่มแถว "ยกเว้นเกณฑ์" สีแดงในกล่องสูตรคำนวณของทั้ง "% ปิดงานมูลค่า AUC" (การ์ด 3) และ "% ปิดจำนวนงาน" (การ์ด 4)',
      details: '• js/wbs.js:\n  - syncWbsSideKpiCard(): คำนวณ exemptCount และ exemptAuc จาก wbsState.exemptWbs (และไม่นับรวมใน +SAP หากงานนั้นเป็น CLSD F4/F2 เพื่อไม่ให้ตัวตั้งเกินตัวหาร) นำไปหักออกจาก netTotalVal และ netTotalJobs ทำให้ค่า % ปิดงานมูลค่าและ % ปิดจำนวนงานคำนวณตามฐานใหม่ทันที\n  - การ์ดที่ 1 (.box-total): เพิ่มแถบกราฟ #wbsTotalSegExempt, ป้าย (-N) / (-X.XX) สีแดงบนหัวการ์ด และแถบสรุปสีแดง #wbsKpiTotalExemptRow ("✕ - ยกเว้นเกณฑ์: -X.XX ลบ. | (-N งาน)")\n  - การ์ดที่ 3-4 (#wbsKpiValFormulaBox, #wbsKpiJobFormulaBox และ .wbs-pct-breakdown-tag): เพิ่มแถว "ยกเว้นเกณฑ์" สีแดงแสดงยอดที่หักออก ยอดตัวหารคงเหลือ และ % ที่เพิ่มขึ้น\n  - toggleWbsRowExempt(wbs): เรียก window.syncWbsSideKpiCard() ทันทีเมื่อดับเบิลคลิกทุกครั้ง\n• css/styles.css: เพิ่มสไตล์ .wbs-seg-exempt-total, .wbs-box-sub-row.row-exempt-summary, .formula-grid-row.is-exempt, .tag-exempt, .res-exempt และขยายความกว้างคอลัมน์ป้ายสูตรคำนวณ (74px / 64px มือถือ) รองรับทั้งธีมมืดและสว่าง\n• index.html: อัปเดต Cache Buster ของ css/styles.css, js/wbs.js และ js/data_history.js เป็น ?v=20261218_0945',
      sourceFile: 'คำสั่งผู้ใช้งาน (1.แสดงแถบสรุป - ยกเว้นเกณฑ์ สีแดง ในการ์ดที่ 1  2.กล่องสูตรคำนวณ การ์ดที่ 3-4 แสดง ยกเว้นเกณฑ์ สีแดง)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_plain_checkmark_wbs_badges',
      timestamp: '2026-12-18 09:16:00',
      timestampTh: '18 ธ.ค. 2569, 09:16 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสัญลักษณ์ติ๊กถูกไม่มีกรอบสี่เหลี่ยม',
      badgeClass: 'badge-type-edit',
      title: 'ถอดกรอบสี่เหลี่ยมรอบสัญลักษณ์ติ๊กถูก (☑ -> ✓) บนป้ายตัวเลขปุ่ม "🎯 การ์ดเป้าหมาย" และปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้"',
      targetSubject: 'ป้ายนับจำนวนบนแถบเครื่องมือตาราง WBS (#wbsFloatingMiniCount และ #wbsClearTableSelCount .is-cb)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนไอคอนหน้าตัวเลขจาก ☑ (มีกรอบสี่เหลี่ยม) เป็น ✓ (ติ๊กถูกอย่างเดียวไม่มีกรอบสี่เหลี่ยม) ทั้งบนปุ่ม "🎯 การ์ดเป้าหมาย" และปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้"',
      details: '• js/wbs.js: แก้ไข #wbsFloatingMiniCount และ .wbs-clear-sel-count-badge.is-cb จาก "☑ <จำนวน>" เป็น "✓ <จำนวน>"\n• index.html: อัปเดต Cache Buster ของ js/wbs.js และ js/data_history.js เป็น ?v=20261218_0916',
      sourceFile: 'คำสั่งผู้ใช้งาน (กรอบแดง ปุ่มติ๊กถูก เอากรอบสี่เหลี่ยมออก คงเหลือเฉพาะติ๊กถูกอย่างเดียว)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f04_dec18',
      timestamp: '2026-12-18 09:13:00',
      timestampTh: '18 ธ.ค. 2569, 09:13 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (17 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด (ไฟล์วันที่ 17 ธ.ค. 2569)',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (แก้ไขล่าสุด: 17 ธ.ค. 2569, 11:50 น., 266.0 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP ย่อเปลี่ยน 40 งาน (สถานะเต็ม 46) | CLSD F4 เพิ่มจาก 366 แถว (120.010 ลบ.) -> 379 แถว (122.915 ลบ., +13 งาน / +2,904,536.69 บาท) | CLSD F2 เปลี่ยนจาก 54 แถว (6.251 ลบ.) -> 52 แถว (5.695 ลบ., -2 งาน เป็น CLSD F4)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 18 ธ.ค. 2569, 09:13 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 17 ธ.ค. 2569, 11:50 น., ขนาด 266.0 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.89 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_dec18.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 15 ธ.ค. 69 08:37 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP ย่อเปลี่ยน : 40 งาน (สถานะเต็ม 46 งาน) | % เบิกพัสดุเปลี่ยน 7 งาน | % เบิก คชจ. เปลี่ยน 18 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 16 งาน\n  - CLSD F4 : เดิม 366 แถว (120,010,429.81 บาท) -> ใหม่ 379 แถว (122,914,966.50 บาท) | เพิ่ม +13 งาน (+2,904,536.69 บาท)\n  - CLSD F2 : เดิม 54 แถว (6,251,038.45 บาท) -> ใหม่ 52 แถว (5,695,088.29 บาท) | ลด -2 งาน (-555,950.16 บาท เนื่องจากเลื่อนเป็น CLSD F4)\n  - การเปลี่ยนสถานะหลัก : REL D1->TECO D2 (7), TECO D2->CLSD F4 (7), REL C1->TECO D2 (5), TECO D2->TECO D3 (4), TECO D2->TECO F1 (3), TECO F2->CLSD F4 (2), CLSD F2->CLSD F4 (2), REL C1->TECO D3 (2), REL C1->REL D1 (2), TECO D3->TECO F1 (2)\n• อัปเดตวันที่ไฟล์ 04 เป็น "17 ธ.ค. 69 / 11:50 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge (18 ธ.ค.), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261218_0913)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 17 ธ.ค. 2569, 11:50 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_add_checkmark_floating_mini_count',
      timestamp: '2026-12-18 09:07:00',
      timestampTh: '18 ธ.ค. 2569, 09:07 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มสัญลักษณ์ติ๊กถูกบนปุ่มการ์ดเป้าหมาย',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มสัญลักษณ์ติ๊กถูก (☑) หน้าตัวเลขจำนวนงานที่เลือกบนปุ่ม "🎯 การ์ดเป้าหมาย"',
      targetSubject: 'ปุ่มย่อ/แสดงการ์ดเป้าหมายบนแถบเครื่องมือตาราง WBS (#wbsFloatingMiniCount)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มสัญลักษณ์ ☑ ด้านหน้าตัวเลขจำนวนงานที่ติ๊ก Checkbox บนป้ายสีแดงของปุ่ม "🎯 การ์ดเป้าหมาย" ให้สอดคล้องกับรูปแบบ ☑ บนปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้"',
      details: '• js/wbs.js: ปรับการแสดงผล #wbsFloatingMiniCount เป็น "☑ <จำนวน>" และใช้ inline-flex เพื่อจัดกึ่งกลางแนวตั้ง\n• css/styles.css: เพิ่ม display: inline-flex; align-items: center; gap: 4px; line-height: 1.15; ให้ .wbs-floating-mini-pill .mini-badge\n• index.html: อัปเดต Cache Buster ของ css/styles.css, js/wbs.js และ js/data_history.js เป็น ?v=20261218_0907',
      sourceFile: 'คำสั่งผู้ใช้งาน (ให้เพิ่มปุ่มติ๊กถูกหน้าตัวเลขที่กรอบแดง)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_sync_wbs_exempt_clear_rules',
      timestamp: '2026-12-18 09:05:00',
      timestampTh: '18 ธ.ค. 2569, 09:05 น.',
      type: 'EDIT',
      typeBadge: 'ปรับเงื่อนไขล้าง ❌ ยกเว้นเกณฑ์ ให้ตรงกับ Checkbox',
      badgeClass: 'badge-type-edit',
      title: 'กำหนดให้ปุ่มดับเบิลคลิก ❌ ยกเว้นเกณฑ์ ใช้เงื่อนไขการล้างข้อมูลเหมือน Checkbox ปกติทุกประการ',
      targetSubject: 'ฟังก์ชันล้างสถานะ Checkbox & ป้าย ❌ ยกเว้นเกณฑ์ ในหน้า WBS คงเหลือ (js/wbs.js)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตให้ wbsState.exemptWbs (ดับเบิลคลิก ❌ ยกเว้นเกณฑ์) ถูกล้างข้อมูลตามเงื่อนไขเดียวกับ Checkbox ปกติครบทั้ง 5 กรณี: เปลี่ยนตัวกรองหลักด้านบน/การ์ด/แถบกราฟ (ยกเว้น 2 ตัวกรองหัวตารางและเรียงลำดับ), ปุ่ม "ล้าง" บนการ์ดลอย, ปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้", ปุ่ม "รีเซ็ตตัวกรอง" ด้านบน และปุ่ม "ล้างตัวกรองทั้งหมด"',
      details: '• js/wbs.js:\n  - renderWbsTab(): เพิ่มการล้าง wbsState.exemptWbs เมื่อ selectionInitialized === false หรือ lastFilterSignature !== currentSelectionSig (คงรายการไว้เมื่อปรับตัวกรองสถานะ SAP / แผนปิดงาน บนหัวตาราง หรือกดเรียงลำดับ)\n  - clearWbsCheckboxSelection(): รองรับการล้าง wbsState.exemptWbs ร่วมกับ wbsState.selectedWbs และแสดงจำนวนงานทั้งสองส่วนใน Toast แจ้งเตือน\n  - updateWbsFloatingSelection(): เปิดใช้งานปุ่ม "ล้าง" (#wbsFloatingSelClearBtn) เมื่อ count > 0 || exemptCnt > 0\n  - resetWbsAllFilters(): เพิ่มการล้าง wbsState.exemptWbs เมื่อกดปุ่มรีเซ็ตตัวกรองแถบบน\n• index.html: อัปเดต Cache Buster ของ js/wbs.js และ js/data_history.js เป็น ?v=20261218_0905',
      sourceFile: 'คำสั่งผู้ใช้งาน (ปุ่มเลือกดับเบิลคลิกให้ใช้เงื่อนไขล้างข้อมูลเหมือนกับคลิกเลือก)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_add_wbs_exempt_dblclick_marker',
      timestamp: '2026-12-18 08:52:00',
      timestampTh: '18 ธ.ค. 2569, 08:52 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มป้าย ❌ ยกเว้นเกณฑ์ บน Checkbox WBS',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มฟีเจอร์ดับเบิลคลิกช่อง Checkbox เพื่อแสดงสัญลักษณ์กากบาทสีแดง (✕) และป้าย "ยกเว้นเกณฑ์" บนขวาช่อง',
      targetSubject: 'คอลัมน์สถานะ SAP (statusSap) ในตาราง WBS คงเหลือ (js/wbs.js และ css/styles.css)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มระบบตั้งค่าชั่วคราว (จำในหน่วยความจำรอบที่เปิดอยู่ รีเฟรช F5 แล้วรีเซ็ตกลับเป็น Checkbox ปกติ) โดยดับเบิลคลิกที่ช่อง Checkbox เพื่อสลับเป็นกากบาทสีแดง (✕) พร้อมป้าย "ยกเว้นเกณฑ์" ที่มุมบนขวาของช่อง (เฉพาะการแสดงผล ยังไม่เปลี่ยนแปลงสูตรคำนวณ %)',
      details: '• js/wbs.js: เพิ่ม wbsState.exemptWbs (Set ในหน่วยความจำ), buildWbsCbSlotInnerHtml() และ toggleWbsRowExempt(wbs) สำหรับสลับสถานะกากบาทสีแดง (✕) + ป้าย "ยกเว้นเกณฑ์" ด้วยการดับเบิลคลิกที่ช่อง Checkbox (.wbs-cb-slot)\n  - ป้องกันไม่ให้ปุ่ม Master Checkbox หัวตาราง / selectWbsPresetCriteria ติ๊กทับแถวที่ตั้งเป็น ❌ ยกเว้นเกณฑ์\n  - เพิ่มป้ายนับจำนวน ✕ ในปุ่มล้างตัวเลือกตาราง (#wbsClearTableSelCount) และรองรับการล้างใน clearAllWbsSelection() / clearAllWbsTableSelections()\n  - ไม่เปลี่ยนแปลงสูตรคำนวณ % ใดๆ ตามคำสั่งผู้ใช้งาน\n• css/styles.css: เพิ่มสไตล์ .wbs-cb-slot, .wbs-cb-exempt-box (กากบาทสีแดง ✕), .wbs-cb-exempt-tag (ป้าย "ยกเว้นเกณฑ์" มุมบนขวาของช่อง), tr.wbs-row-exempt และ .wbs-clear-sel-count-badge.is-exempt รองรับทั้งธีมมืดและสว่าง\n• index.html: อัปเดต #dataHistoryBadge เป็น 18 ธ.ค. และ Cache Buster เป็น ?v=20261218_0852',
      sourceFile: 'คำสั่งผู้ใช้งาน (ดับเบิลคลิก Checkbox แสดงกากบาทสีแดง + ยกเว้นเกณฑ์ บนขวาช่อง แบบชั่วคราว)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f07_dec15',
      timestamp: '2026-12-15 09:25:00',
      timestampTh: '15 ธ.ค. 2569, 09:25 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 07 พัสดุค้างเบิก (15 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลไฟล์ 07 พัสดุค้างเบิก CN52N ล่าสุด วันที่ 15 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลรายการพัสดุค้างเบิก (js/data_materials_07.js), ป้ายตัวเลขเมนูรายการพัสดุ (#materialsTabTotalBadge) และวันที่ไฟล์ 07 ทุกจุดในระบบ',
      storageFile: 'js/data_materials_07.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 07 พัสดุค้างเบิก CN52N (15 ธ.ค. 2569, 09:19 น., 3.74 MB, Sheet1 จำนวน 58,508 แถว): กรองเฉพาะ Mvt 281 ได้ 43,511 รายการ (ตัด Mvt 581 ออก 14,997 แถว | 958 งาน WBS เชื่อมไฟล์ 03 ครบ 100%, รหัสพัสดุ 489 / หมวด 1* 462 รหัส) -> รายการแสดงผลหมวด 1* 41,650 รายการ (เดิม 47,332) | ค้างเบิก > 0 ลดลงเหลือ 4,609 รายการ (เดิม 4,762)',
      details: '==========================================================================\n📦 สรุปการอัปเดตไฟล์ 07 พัสดุค้างเบิก CN52N | ประมวลผลเมื่อ 15 ธ.ค. 2569, 09:25 น.\n==========================================================================\n• ไฟล์ต้นทาง : 07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด: 15 ธ.ค. 2569, 09:19 น., ขนาด 3.74 MB, ชีท Sheet1 จำนวน 58,509 แถว x 14 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_materials_07.js (ขนาด 1.96 MB, สำรองเดิมที่ scratch/data_materials_07.bak_before_dec15.js)\n• ผลประมวลผล (เทียบกับรอบ 30 พ.ย. 69 11:24 น.):\n  - แถวข้อมูลดิบทั้งหมด : 65,747 -> 58,508 แถว (-7,239 แถว)\n  - เฉพาะ Movement Type 281 : 49,455 -> 43,511 รายการ (-5,944 | ตัด Mvt 581 ออก 14,997 แถว)\n  - งาน WBS ที่มีพัสดุ : 1,109 -> 958 งาน (จับคู่ WBS ไฟล์ 03 ครบ 958/958 = 100%)\n  - รหัสพัสดุทั้งหมด / หมวด 1* : 495 / 467 -> 489 / 462 รหัส (-6 / -5)\n  - รายการแสดงบนตาราง (หมวด 1* เชื่อมไฟล์ 03) : 47,332 -> 41,650 รายการ (-5,682)\n  - รายการค้างเบิก > 0 (หมวด 1*) : 4,762 -> 4,609 รายการ (-153)\n• อัปเดต UI และวันที่แก้ไขล่าสุดครบทุกจุด : #materialsTabTotalBadge (41,650), แถบวันที่ไฟล์ 07 และหัวคอลัมน์ใน js/materials.js (15 ธ.ค. 69, 09:19 น.), DATA_SOURCE_CATALOG (src_07), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261215_0925)',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด 15 ธ.ค. 2569, 09:19 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec15',
      timestamp: '2026-12-15 08:41:00',
      timestampTh: '15 ธ.ค. 2569, 08:41 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (15 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 15 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (15 ธ.ค. 2569, 08:37 น., 266.1 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP ย่อเปลี่ยน 16 งาน (สถานะเต็ม 18) | CLSD F4 เพิ่มจาก 365 แถว (119.995 ลบ.) -> 366 แถว (120.010 ลบ., +1 งาน / +15,773.97 บาท) | CLSD F2 คงเดิม 54 แถว (6.251 ลบ.)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 15 ธ.ค. 2569, 08:41 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 15 ธ.ค. 2569, 08:37 น., ขนาด 266.1 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.89 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_dec15.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 14 ธ.ค. 69 08:22 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP ย่อเปลี่ยน : 16 งาน (สถานะเต็ม 18 งาน) | % เบิกพัสดุเปลี่ยน 5 งาน | % เบิก คชจ. เปลี่ยน 4 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 4 งาน | งบปัจจุบัน 1 งาน\n  - CLSD F4 : เดิม 365 แถว (119,994,655.84 บาท) -> ใหม่ 366 แถว (120,010,429.81 บาท) | เพิ่ม +1 งาน (+15,773.97 บาท จาก TECO D2->CLSD F4)\n  - CLSD F2 : คงเดิม 54 แถว (6,251,038.45 บาท)\n  - การเปลี่ยนสถานะอื่นๆ : REL D1->TECO D2 (5), REL C3->REL D1 (4), TECO D2->TECO D3 (4), REL C1->REL D1 (2)\n• อัปเดตวันที่ไฟล์ 04 เป็น "15 ธ.ค. 69 / 08:37 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge (15 ธ.ค.), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261215_0841)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 15 ธ.ค. 2569, 08:37 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f06_dec14',
      timestamp: '2026-12-14 09:04:00',
      timestampTh: '14 ธ.ค. 2569, 09:04 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 WBS CN41 (14 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 14 ธ.ค. 2569',
      targetSubject: 'คอลัมน์มูลค่า AUC (cn41ActualCost) และส่วนต่างเพิ่ม/ลด (cn41CostInc) ในฐานข้อมูล js/data_wbs.js พร้อมป้ายวันที่ไฟล์ 06 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 06 WBS CN41 (14 ธ.ค. 2569, 08:23 น., 126.7 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | มูลค่า AUC เปลี่ยนแปลง 18 งาน (เพิ่มขึ้น 15, ลดลง 3) | ยอดรวม AUC เพิ่มจาก 588.041 ลบ. -> 588.047 ลบ. (+6,132.28 บาท | เพิ่มขึ้นจากฐานไฟล์ 05 รวม +25,934,678.69 บาท) | CLSD F4 (365 แถว) = 119,994,655.84 บาท (-2,170.89 บาท) | CLSD F2 (54 แถว) = 6,251,038.45 บาท (+6,534.00 บาท)',
      details: '==========================================================================\n📑 สรุปการอัปเดตไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด | ประมวลผลเมื่อ 14 ธ.ค. 2569, 09:04 น.\n==========================================================================\n• ไฟล์ต้นทาง : 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด: 14 ธ.ค. 2569, 08:23 น., ขนาด 126.7 KB, 1,611 แถว x 6 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.89 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f6_dec14.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 11 ธ.ค. 69 09:10 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - จำนวนงานที่มูลค่า AUC เปลี่ยนแปลง : 18 งาน (เพิ่มขึ้น 15 งาน, ลดลง 3 งาน)\n  - ยอดรวมมูลค่า AUC (ไฟล์ 06) : 588,041,269.55 -> 588,047,401.83 บาท (เพิ่มสุทธิ +6,132.28 บาท)\n  - ส่วนต่างเทียบฐานไฟล์ 05 (13 พ.ย. 69 = 562,112,723.14 บาท) : +25,928,546.41 -> +25,934,678.69 บาท\n• สรุปยอดปิดงานรวม (หลังอัปเดตมูลค่า AUC ไฟล์ 06):\n  - CLSD F4 (365 แถว) : 119,996,826.73 -> 119,994,655.84 บาท (-2,170.89 บาท)\n  - CLSD F2 (54 แถว)  : 6,244,504.45 -> 6,251,038.45 บาท (+6,534.00 บาท)\n• อัปเดตวันที่ไฟล์ 06 เป็น "14 ธ.ค. 69 / 08:23 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiAucDateText, .th-sub-date-text, .pill-file-05, DATA_SOURCE_CATALOG (src_05, src_06), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261214_0904)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด 14 ธ.ค. 2569, 08:23 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec14',
      timestamp: '2026-12-14 08:27:00',
      timestampTh: '14 ธ.ค. 2569, 08:27 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (14 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 14 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (14 ธ.ค. 2569, 08:22 น., 266.2 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP ย่อเปลี่ยน 119 งาน (สถานะเต็ม 121) | CLSD F4 พุ่งเพิ่ม +78 งาน จาก 287 แถว (89.05 ลบ.) -> 365 แถว (120.00 ลบ., +30.95 ลบ.) | CLSD F2 เพิ่มจาก 36 แถว (4.67 ลบ.) -> 54 แถว (6.24 ลบ., +1.57 ลบ.)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 14 ธ.ค. 2569, 08:27 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 14 ธ.ค. 2569, 08:22 น., ขนาด 266.2 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.89 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_dec14.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 11 ธ.ค. 69 09:07 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP ย่อเปลี่ยน : 119 งาน (สถานะเต็ม 121 งาน) | % เบิกพัสดุเปลี่ยน 8 งาน | % เบิก คชจ. เปลี่ยน 6 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 6 งาน\n  - CLSD F4 : เดิม 287 แถว (89,048,032.87 บาท) -> ใหม่ 365 แถว (119,996,826.73 บาท) | เพิ่ม +78 งาน (+30,948,793.86 บาท)\n    (TECO D2->CLSD F4: 53, TECO D3->CLSD F4: 18, REL C1->CLSD F4: 2, TECO F0/CLSD F2/REL D1/CLSD D1/TECO F4->CLSD F4: อย่างละ 1)\n  - CLSD F2 : เดิม 36 แถว (4,672,217.83 บาท) -> ใหม่ 54 แถว (6,244,504.45 บาท) | เพิ่มสุทธิ +18 งาน (+1,572,286.62 บาท)\n  - การเปลี่ยนสถานะเด่นอื่นๆ : TECO D2->TECO D3 (15), TECO D2->CLSD F2 (11), TECO D3->CLSD F2 (4), REL D1->CLSD F2 (3), TECO D2->TECO F1 (2), REL D1->TECO D2 (2), TECO D2->TECO F0 (1)\n  - สถานะถอยหลัง TECO->REL (2 งาน) : I-67-I-DOJ68.HB.1510 (TECO D2->REL C9), I-68-I-DACE8.IQ.1003 (TECO D2->REL D1)\n• อัปเดตวันที่ไฟล์ 04 เป็น "14 ธ.ค. 69 / 08:22 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge (14 ธ.ค.), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261214_0827)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 14 ธ.ค. 2569, 08:22 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_add_pin_lock_wbs_auc_buttons',
      timestamp: '2026-12-11 15:04:00',
      timestampTh: '11 ธ.ค. 2569, 15:04 น.',
      type: 'CONFIG',
      typeBadge: 'เพิ่มล็อค Admin PIN (2 ปุ่มกราฟ AUC)',
      badgeClass: 'badge-type-config',
      title: 'เพิ่มระบบล็อค Admin PIN (รหัส 225588) ให้ปุ่ม "เส้นมูลค่า AUC" และ "เฉลี่ย มูลค่า/งาน" บนการ์ดกราฟ WBS',
      targetSubject: 'ปุ่ม #wbsOfficeChartAucLineBtn (เส้นมูลค่า AUC) และ #wbsOfficeChartAvgAucLineBtn (เฉลี่ย มูลค่า/งาน)',
      storageFile: 'index.html, js/app.js, js/wbs.js, css/styles.css, js/data_history.js',
      changeSummary: 'เพิ่มการป้องกันด้วย Admin PIN (225588) ให้ทั้ง 2 ปุ่มเส้นกราฟ AUC: เริ่มต้นเปิดเว็บ/รีเฟรชจะล็อคเสมอ (แสดงไอคอนแม่กุญแจ 🔒) เมื่อคลิกปุ่มใดปุ่มหนึ่งจะเปิด Modal กรอกรหัสผ่าน Admin PIN (225588) และเมื่อกรอกถูกต้องจะปลดล็อคพร้อมเปิดใช้งานเส้นกราฟที่กดทันที รวมถึงมีปุ่ม "🔓 ล็อคกลับ" สำหรับล็อคซ่อนเส้นกลับได้ทันที',
      details: '• js/app.js: เพิ่มระบบจัดการสถานะ _wbsAucLinesUnlockedInMemory (ค่าเริ่มต้น false ทุกครั้งที่เปิด/รีเฟรชหน้าเว็บ), ฟังก์ชัน isWbsAucLinesAuthenticated, setWbsAucLinesAuthenticated, lockWbsAucLines, toggleWbsAucLinesLock และ updateWbsAucLinesLockUI รวมถึงรองรับบริบท wbs_auc_lines ใน openAdminPinModal() และ verifyAdminPin() ด้วยรหัส 225588 พร้อมรวมอยู่ใน logoutAdmin()\n• js/wbs.js: ป้องกัน toggleWbsAucLine() และ toggleWbsAvgAucLine() ให้ตรวจสอบสิทธิ์ Admin ก่อนเปิดเส้นกราฟ, ซิงค์สถานะล็อคใน renderTopOfficesChart() และป้องกันไม่ให้ drawTopOfficesCanvas() วาดเส้น AUC เมื่อยังไม่ปลดล็อค\n• index.html & css/styles.css: เพิ่มไอคอนป้ายล็อค .wbs-auc-lock-badge (🔒) ในทั้ง 2 ปุ่ม และเพิ่มปุ่ม #btnToggleWbsAucLinesLock (🔓 ล็อคกลับ) ที่แสดงหลังปลดล็อคแล้ว รองรับทั้งธีมมืดและสว่าง พร้อมอัปเดต Cache Buster (?v=20261211_1504)',
      sourceFile: 'คำสั่งผู้ใช้งาน (เพิ่มปุ่มล็อค 2 ปุ่ม เส้นมูลค่า AUC และ เฉลี่ย มูลค่า/งาน รหัส 225588)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f06_dec11',
      timestamp: '2026-12-11 09:31:00',
      timestampTh: '11 ธ.ค. 2569, 09:31 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 WBS CN41 (11 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 11 ธ.ค. 2569',
      targetSubject: 'คอลัมน์มูลค่า AUC (cn41ActualCost) และส่วนต่างเพิ่ม/ลด (cn41CostInc) ในฐานข้อมูล js/data_wbs.js พร้อมป้ายวันที่ไฟล์ 06 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 06 WBS CN41 (11 ธ.ค. 2569, 09:10 น., 126.6 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | มูลค่า AUC เปลี่ยนแปลง 1,068 งาน (เพิ่มขึ้น 1,049, ลดลง 19) | ยอดรวม AUC เพิ่มจาก 564.16 ลบ. -> 588.04 ลบ. (+23.88 ลบ. | เพิ่มขึ้นจากฐานไฟล์ 05 รวม +25.93 ลบ.) | CLSD F4 (287 งาน) เพิ่มมูลค่าจาก 87.55 ลบ. -> 89.05 ลบ. (+1.50 ลบ.)',
      details: '==========================================================================\n📑 สรุปการอัปเดตไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด | ประมวลผลเมื่อ 11 ธ.ค. 2569, 09:31 น.\n==========================================================================\n• ไฟล์ต้นทาง : 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด: 11 ธ.ค. 2569, 09:10 น., ขนาด 126.6 KB, 1,611 แถว x 6 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.89 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f6_dec11.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 30 พ.ย. 69 11:16 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - จำนวนงานที่มูลค่า AUC เปลี่ยนแปลง : 1,068 งาน (เพิ่มขึ้น 1,049 งาน, ลดลง 19 งาน)\n  - ยอดรวมมูลค่า AUC (ไฟล์ 06) : 564,163,387.76 -> 588,041,269.55 บาท (เพิ่มสุทธิ +23,877,881.79 บาท)\n  - ส่วนต่างเทียบฐานไฟล์ 05 (13 พ.ย. 69 = 562,112,723.14 บาท) : +2,050,664.62 -> +25,928,546.41 บาท\n• สรุปยอดปิดงานรวม (หลังอัปเดตมูลค่า AUC ไฟล์ 06):\n  - CLSD F4 (287 แถว) : 87,549,790.78 -> 89,048,032.87 บาท (+1,498,242.09 บาท)\n  - CLSD F2 (36 แถว)  : 4,658,169.17 -> 4,672,217.83 บาท (+14,048.66 บาท)\n• อัปเดตวันที่ไฟล์ 06 เป็น "11 ธ.ค. 69 / 09:10 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiAucDateText, .th-sub-date-text, .pill-file-05, DATA_SOURCE_CATALOG (src_05, src_06), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261211_0931)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด 11 ธ.ค. 2569, 09:10 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec11',
      timestamp: '2026-12-11 09:13:00',
      timestampTh: '11 ธ.ค. 2569, 09:13 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (11 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 11 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (11 ธ.ค. 2569, 09:07 น., 266.5 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP เปลี่ยน 112 งาน | CLSD F4 พุ่งเพิ่ม +67 งาน จาก 220 งาน (70.93 ลบ.) -> 287 งาน (87.55 ลบ., +16.62 ลบ.) | CLSD F2 เปลี่ยนจาก 32 งาน (4.24 ลบ.) -> 36 งาน (4.66 ลบ.) | พบสถานะระบบค้าง TECO แต่ผู้ใช้เป็น F4 (1 งาน) และ F2 (2 งาน)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 11 ธ.ค. 2569, 09:13 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 11 ธ.ค. 2569, 09:07 น., ขนาด 266.5 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.88 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_dec11.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 6 ธ.ค. 69 21:06 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP เปลี่ยน : 112 งาน | % เบิกพัสดุเปลี่ยน 7 งาน | % เบิก คชจ. เปลี่ยน 11 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 11 งาน | งบปัจจุบัน 72 งาน\n  - CLSD F4 : เดิม 220 งาน (70,927,682.69 บาท) -> ใหม่ 287 งาน (87,549,790.78 บาท) | เพิ่ม +67 งาน (+16,622,108.09 บาท)\n    (TECO D2->CLSD F4: 57, TECO D3->CLSD F4: 6, REL C1->CLSD F4: 2, CLSD F2->CLSD F4: 2)\n  - CLSD F2 : เดิม 32 งาน (4,242,355.95 บาท) -> ใหม่ 36 งาน (4,658,169.17 บาท) | เพิ่ม +4 งาน (+415,813.22 บาท)\n  - การเปลี่ยนสถานะเด่นอื่นๆ : REL C1->TECO D2 (27), TECO D2->TECO D3 (5), TECO D2->CLSD F2 (4), REL D1->TECO D2 (3), TECO D3->CLSD F2 (2), TECO D2->TECO F2 (2), TECO D2->TECO F4 (1), TECO D3->TECO F0 (1)\n  - หมายเหตุ SAP ที่ตรวจพบ : TECO F4 (C-68-I-SM2CS.0353.01.1), TECO F2 (C-69-I-TAMCS.0041.01.1, C-69-I-TAMCS.0065.01.1), TECO F0 (I-67-I-TAM68.HB.2211)\n• อัปเดตวันที่ไฟล์ 04 เป็น "11 ธ.ค. 69 / 09:07 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge, DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261211_0913)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 11 ธ.ค. 2569, 09:07 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec06',
      timestamp: '2026-12-06 21:16:00',
      timestampTh: '6 ธ.ค. 2569, 21:16 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (6 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 6 ธ.ค. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (6 ธ.ค. 2569, 21:06 น., 264.5 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP ย่อเปลี่ยน 273 งาน (สถานะเต็ม 282 งาน) | CLSD F4 พุ่งเพิ่ม +118 งาน จาก 102 งาน (30.49 ลบ.) -> 220 งาน (70.93 ลบ., +40.44 ลบ.) | CLSD F2 เปลี่ยนจาก 36 งาน (5.79 ลบ.) -> 32 งาน (4.24 ลบ.)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 6 ธ.ค. 2569, 21:16 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 6 ธ.ค. 2569, 21:06 น., ขนาด 264.5 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.88 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_dec06.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 30 พ.ย. 69 11:13 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP ย่อเปลี่ยน : 273 งาน (สถานะเต็ม 282 งาน) | % เบิกพัสดุเปลี่ยน 90 งาน | % เบิก คชจ. เปลี่ยน 579 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 591 งาน\n  - CLSD F4 : เดิม 102 งาน (30,486,608.62 บาท) -> ใหม่ 220 งาน (70,927,682.69 บาท) | เพิ่ม +118 งาน (+40,441,074.07 บาท)\n    (TECO D2->CLSD F4: 79, CLSD F2->CLSD F4: 14, REL C1->CLSD F4: 9, REL D1->CLSD F4: 7, TECO D3->CLSD F4: 4, TECO F1->CLSD F4: 4, TECO F2->CLSD F4: 1)\n  - CLSD F2 : เดิม 36 งาน (5,794,016.55 บาท) -> ใหม่ 32 งาน (4,242,355.95 บาท) | ลดสุทธิ -4 งาน (-1,551,660.60 บาท)\n  - การเปลี่ยนสถานะเด่นอื่นๆ : REL D1->TECO D2 (59), REL C1->TECO D2 (22), TECO D2->TECO D3 (15), REL C1->REL D1 (13), TECO D2->CLSD F2 (9), REL C3->TECO D2 (8), REL C3->REL C1 (7)\n  - สถานะถอยหลัง TECO->REL (5 งาน) : C-68-I-UTOSR.0436.01.1, C-68-I-BLNSR.0340.02.1, I-67-I-NPM68.HB.1538, I-68-I-DMTD8.IQ.1016, C-68-I-SM2CS.0201.02.1\n• อัปเดตวันที่ไฟล์ 04 เป็น "6 ธ.ค. 69 / 21:06 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261206_2116)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 6 ธ.ค. 2569, 21:06 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_fix_materials_badge_html',
      timestamp: '2026-12-06 21:04:00',
      timestampTh: '6 ธ.ค. 2569, 21:04 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขแท็ก HTML เมนูรายการพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'ลบข้อความ HTML ค้างและปรับป้าย #materialsTabTotalBadge บน Navbar ให้เป็นปกติ',
      targetSubject: 'ปุ่มเมนูแท็บ รายการพัสดุ (#navTabBtnMaterials / #materialsTabTotalBadge) ใน index.html',
      storageFile: 'index.html, js/data_history.js',
      changeSummary: 'แก้ไขแท็ก <span id="materialsTabTotalBadge"> ใน index.html ที่เดิมมีบรรทัด attribute ซ้ำค้างออกมาเป็นข้อความบนแถบเมนู (style="background:#0EA5E9; ...>47,332</span>) ให้กลับเป็นแท็กที่สมบูรณ์และตั้งค่าเริ่มต้นเป็น 47,332',
      details: '• แก้ไข index.html บริเวณ #materialsTabTotalBadge (บรรทัด 328-330): ลบบรรทัดข้อความซ้ำค้างที่หลุดออกมานอกแท็ก <span> และกำหนดค่าเริ่มต้นในแท็กให้เป็น 47,332 อย่างถูกต้อง\n• อัปเดต Cache Buster ของ data_history.js เป็น ?v=20261206_2104',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขวงเหลืองบนเมนูรายการพัสดุให้เหมือนเดิม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_fix_wbs_floating_card_count',
      timestamp: '2026-12-06 20:55:00',
      timestampTh: '6 ธ.ค. 2569, 20:55 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขการนับ Checkbox การ์ดลอย WBS',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขฟังก์ชัน getWbsSelectedSummary() ให้คำนวณจำนวนงานและมูลค่า AUC เฉพาะตามตัวกรองปัจจุบันและไม่นับ WBS ซ้ำ',
      targetSubject: 'การ์ดลอยสรุปผลที่เลือกใน Checkbox (#wbsTableFloatingSelection) บนแท็บตาราง WBS',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไขบั๊กกรณีเลือก 4 งานในเกณฑ์วัดข้อ 1.2 (ที่มีงาน P-TDD02.2-I-OMNS0.ONA3.B อยู่ซ้ำในข้อ 3.3 ด้วย) แล้วการ์ดลอยแสดงเป็น 5 งาน / 8.35 ลบ. ไม่ตรงกับยอดเกินเป้า (+1.79 ลบ.) โดยเปลี่ยน getWbsSelectedSummary() จากการวนอ่าน window.AUC_WBS_REMAINING_DATA ทั้งหมด 1,614 แถว มาใช้ข้อมูลหลังกรอง getFilteredWbsData(false, true, true, true) พร้อม Set กันเลข WBS ซ้ำ และใช้ยอดเดียวกันใน updateWbsFloatingSelection()',
      details: '• สาเหตุเดิม: ฟังก์ชัน getWbsSelectedSummary() ใน js/wbs.js อ่านข้อมูล window.AUC_WBS_REMAINING_DATA ทั้งหมดโดยไม่กรองตามเกณฑ์วัด/หน่วยงานที่เลือกอยู่ และไม่กันเลข WBS ซ้ำข้ามเกณฑ์วัด ทำให้งานที่อยู่ซ้ำ 2 เกณฑ์วัด (เช่น P-TDD02.2-I-OMNS0.ONA3.B ในข้อ 1.2 + ข้อ 3.3 มูลค่า 310,843.28 บาท) ถูกนับเบิ้ลเป็น 5 งาน (8.35 ลบ.) ทั้งที่ติ๊กเลือก 4 งาน (8.04 ลบ.) และขัดแย้งกับบรรทัดล่าง บรรลุเป้า +1.79 ลบ. (8.04 - 6.25)\n• การแก้ไข:\n  1) ปรับ getWbsSelectedSummary(filteredItems) ใน js/wbs.js ให้กรองด้วย getFilteredWbsData(false, true, true, true) และใช้ seenWbs (Set) ป้องกันการนับ WBS ซ้ำ\n  2) ใน updateWbsFloatingSelection() เรียกใช้ getWbsSelectedSummary(sapFiltered) ร่วมกันทั้งส่วนคำนวณยอดเป้าหมายและส่วนแสดงจำนวนงาน/มูลค่า AUC บนการ์ดลอย\n  3) อัปเดต #dataHistoryBadge เป็น "6 ธ.ค." และ Cache Buster เป็น ?v=20261206_2055 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขการ์ดลอยแสดง 5 งานเมื่อเลือก 4 งาน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f07_f08_nov30',
      timestamp: '2026-11-30 11:31:00',
      timestampTh: '30 พ.ย. 2569, 11:31 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 07 & 08 พัสดุ (30 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลไฟล์ 07 พัสดุค้างเบิก CN52N และไฟล์ 08 พัสดุคงเหลือ MB52 ล่าสุด วันที่ 30 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลรายการพัสดุ (js/data_materials_07.js, js/data_materials_08.js) และป้ายวันที่ไฟล์ 07 / ไฟล์ 08 ทุกจุดในระบบ',
      storageFile: 'js/data_materials_07.js, js/data_materials_08.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตพร้อมกัน 2 ไฟล์พัสดุ (30 พ.ย. 69): 1) ไฟล์ 07 CN52N (11:24 น., 5.63 MB, อ่านจากชีท Sheet1 65,747 แถว) -> กรอง Mvt 281 ได้ 49,455 รายการ (1,109 งาน WBS เชื่อมไฟล์ 03 ครบ 100%, รหัสพัสดุ 495 / หมวด 1* 467 รหัส, แสดงหมวด 1* 47,332 รายการ, ค้างเบิก > 0 ลดเหลือ 4,762 รายการ จากเดิม 4,864) 2) ไฟล์ 08 MB52 (11:23 น., 211.7 KB) -> 4,041 แถว / 2,467 คู่พัสดุ-โรงงาน (419 รหัสพัสดุ, ครบทั้ง 7 โรงงาน I010-I070) แบ่งเป็น SLoc 0021 งบ C = 1,673 แถว (693,253.349) และ SLoc 0022 งบ I,P = 2,368 แถว (2,489,359.716)',
      details: '==========================================================================\n📦 สรุปการอัปเดตไฟล์ 07 พัสดุค้างเบิก CN52N & ไฟล์ 08 พัสดุคงเหลือ MB52 | ประมวลผลเมื่อ 30 พ.ย. 2569, 11:31 น.\n==========================================================================\n• ไฟล์ 07 ต้นทาง : 07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด: 30 พ.ย. 2569, 11:24 น., ขนาด 5.63 MB)\n  - ตรวจพบ 2 ชีท (Sheet2 เป็น PivotTable 501x1, Sheet1 เป็นข้อมูลดิบ CN52N 65,748 แถว x 14 คอลัมน์) -> สคริปต์ตรวจจับชีท Sheet1 ที่มีคอลัมน์ WBS โดยอัตโนมัติ\n  - ผลประมวลผล (เทียบกับรอบ 25 พ.ย. 69 11:01 น.):\n    * แถวข้อมูลดิบทั้งหมด : 68,598 -> 65,747 แถว (-2,851 แถว)\n    * เฉพาะ Mvt 281 : 51,640 -> 49,455 รายการ (-2,185 | ตัด Non-281 ออก 16,292 แถว)\n    * งาน WBS ที่มีพัสดุ : 1,167 -> 1,109 งาน (จับคู่ WBS ไฟล์ 03 ครบ 1,109/1,109 = 100%)\n    * รหัสพัสดุทั้งหมด / หมวด 1* : 527 / 495 -> 495 / 467 รหัส\n    * รายการแสดงบนตาราง (หมวด 1* เชื่อมไฟล์ 03) : 49,428 -> 47,332 รายการ (-2,096)\n    * รายการค้างเบิก > 0 (หมวด 1*) : 4,864 -> 4,762 รายการ (-102)\n  - ฐานข้อมูลปลายทาง : js/data_materials_07.js (ขนาด 2.25 MB, สำรองเดิมที่ scratch/data_materials_07.bak_before_nov30.js)\n• ไฟล์ 08 ต้นทาง : 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด: 30 พ.ย. 2569, 11:23 น., ขนาด 211.7 KB, 4,042 แถว x 13 คอลัมน์)\n  - ผลประมวลผล (เทียบกับรอบ 25 พ.ย. 69 11:02 น.):\n    * แถวข้อมูลดิบทั้งหมด : 1,949 -> 4,041 แถว (+2,092 แถว)\n    * คู่พัสดุ-โรงงาน (mat|plant) : 1,390 -> 2,467 คู่ (+1,077 คู่)\n    * รหัสพัสดุทั้งหมด : 343 -> 419 รหัส (+76 รหัส)\n    * จำนวนโรงงาน/Plant : 6 -> 7 โรงงาน (ครบทั้ง I010, I020, I030, I040, I050, I060, I070)\n    * คลัง SLoc 0021 (งบ C) : 863 แถว (711,487.949) -> 1,673 แถว (693,253.349)\n    * คลัง SLoc 0022 (งบ I,P) : 1,086 แถว (2,307,702.566) -> 2,368 แถว (2,489,359.716)\n  - ฐานข้อมูลปลายทาง : js/data_materials_08.js (ขนาด 198.7 KB, สำรองเดิมที่ scratch/data_materials_08.bak_before_nov30.js)\n• อัปเดต UI และวันที่แก้ไขล่าสุดครบทุกจุด : #materialsTabTotalBadge (47,332), แถบวันที่ไฟล์ 07/08 และหัวคอลัมน์ใน js/materials.js, DATA_SOURCE_CATALOG (src_07, src_08), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261130_1131)',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (30 พ.ย. 69 11:24 น.), 08 พัสดุคงเหลือ MB52.xlsx (30 พ.ย. 69 11:23 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_f06_nov30',
      timestamp: '2026-11-30 11:19:00',
      timestampTh: '30 พ.ย. 2569, 11:19 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 & 06 WBS (30 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 ZBUDR064 และไฟล์ 06 CN41 มูลค่า AUC ล่าสุด วันที่ 30 พ.ย. 2569 (รอบ 11:16 น.)',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่ไฟล์ 04 / ไฟล์ 06 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตพร้อมกัน 2 ไฟล์ (30 พ.ย. 69): 1) ไฟล์ 04 ZBUDR064 (11:13 น., 267.4 KB) จับคู่ครบ 1,614/1,614 งาน สถานะ SAP เปลี่ยน 42 งาน 2) ไฟล์ 06 CN41 (11:16 น., 126.4 KB) จับคู่ครบ 1,614/1,614 งาน ยอดรวม AUC เพิ่มจาก 562.78 ลบ. -> 564.16 ลบ. (+1.38 ลบ. | เพิ่มขึ้นจากฐานไฟล์ 05 รวม +2.05 ลบ.) | CLSD F4 เพิ่มจาก 89 งาน (26.17 ลบ.) -> 102 งาน (30.49 ลบ., +13 งาน / +4.32 ลบ.)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS & ไฟล์ 06 WBS CN41 | ประมวลผลเมื่อ 30 พ.ย. 2569, 11:19 น.\n==========================================================================\n• ไฟล์ 04 ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (30 พ.ย. 2569, 11:13 น., 267.4 KB, 1,611 แถว x 23 คอลัมน์)\n  - จับคู่ WBS ครบ 1,614 / 1,614 รายการ (100%) | สถานะ SAP เปลี่ยน 42 งาน | % เบิกพัสดุเปลี่ยน 3 งาน\n  - การเปลี่ยนสถานะเด่น : REL D1->TECO D2 (22), TECO D2->CLSD F4 (9), CLSD F2->CLSD F4 (2), REL D1->REL D2 (2), TECO D3->CLSD F4 (1), TECO F1->CLSD F4 (1), REL C1->TECO D2 (1), TECO D2->TECO D3 (1), TECO D2->TECO F1 (1), TECO D3->TECO D2 (1), TECO F1->TECO F2 (1)\n• ไฟล์ 06 ต้นทาง : 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (30 พ.ย. 2569, 11:16 น., 126.4 KB, 1,611 แถว x 6 คอลัมน์)\n  - จับคู่ WBS ครบ 1,614 / 1,614 รายการ (100%) | มูลค่า AUC เปลี่ยนแปลง 57 งาน (เพิ่มขึ้นทั้ง 57 งาน)\n  - ยอดรวมมูลค่า AUC (ไฟล์ 06) : 562,782,760.40 -> 564,163,387.76 บาท (เพิ่ม +1,380,627.36 บาท)\n  - ส่วนต่างเพิ่มจากฐานไฟล์ 05 (13 พ.ย. 69 = 562,112,723.14 บาท) : +670,037.26 -> +2,050,664.62 บาท\n• สรุปยอดปิดงานรวม (หลังผสานทั้ง 2 ไฟล์):\n  - CLSD F4 : 89 งาน (26,167,661.98 บาท) -> 102 งาน (30,486,608.62 บาท) | เพิ่ม +13 งาน (+4,318,946.64 บาท)\n  - CLSD F2 : 38 งาน (7,730,023.81 บาท) -> 36 งาน (5,794,016.55 บาท) | เปลี่ยน -2 งาน (-1,936,007.26 บาท)\n• สำรองฐานข้อมูลเดิมไว้ที่ scratch/data_wbs.bak_before_f4_f6_nov30_1117.js และอัปเดตป้ายวันที่ไฟล์ 04 (30 พ.ย. 69, 11:13 น.) และไฟล์ 06 (30 พ.ย. 69, 11:16 น.) ครบทุกจุดพร้อม Cache Buster (?v=20261130_1119)',
      sourceFile: '04 WBS ZBUDR064 (30 พ.ย. 69 11:13 น.), 06 WBS CN41 (30 พ.ย. 69 11:16 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_nov30',
      timestamp: '2026-11-30 08:31:00',
      timestampTh: '30 พ.ย. 2569, 08:31 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (30 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 30 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (30 พ.ย. 2569, 08:27 น., 267.3 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP ย่อเปลี่ยน 61 งาน (สถานะเต็ม 65 งาน) | CLSD F4 เพิ่มจาก 82 งาน (25.95 ลบ.) -> 89 งาน (26.17 ลบ., +7 งาน / +0.22 ลบ.) | CLSD F2 เพิ่มจาก 16 งาน (1.19 ลบ.) -> 38 งาน (7.73 ลบ., +22 งาน / +6.54 ลบ.) | พบสถานะใหม่ TECO F1 เพิ่ม 5 งาน',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 30 พ.ย. 2569, 08:31 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 30 พ.ย. 2569, 08:27 น., ขนาด 267.3 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.88 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_nov30.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 27 พ.ย. 69 09:24 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP ย่อเปลี่ยน : 61 งาน (สถานะเต็ม 65 งาน) | % เบิกพัสดุเปลี่ยน 10 งาน | % เบิก คชจ. เปลี่ยน 4 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 4 งาน\n  - CLSD F4 : เดิม 82 งาน (25,946,241.97 บาท) -> ใหม่ 89 งาน (26,167,661.98 บาท) | เพิ่ม +7 งาน (+221,420.01 บาท)\n    (TECO D2->CLSD F4: 4, TECO D3->CLSD F4: 2, CLSD F2->CLSD F4: 1)\n  - CLSD F2 : เดิม 16 งาน (1,186,091.22 บาท) -> ใหม่ 38 งาน (7,730,023.81 บาท) | เพิ่มสุทธิ +22 งาน (+6,543,932.59 บาท)\n    (TECO D2->CLSD F2: 22, REL C9->CLSD F2: 1, ออกไป CLSD F4: 1)\n  - สถานะอื่นๆ ที่เปลี่ยนเด่น : REL C1->REL D1 (10), REL D1->TECO D2 (7), REL C1->TECO D2 (5), REL C3->TECO D2 (2), REL D1->TECO F1 (2), TECO D2->TECO F1 (2), REL C1->TECO F1 (1), REL C3->REL D1 (1), REL C9->TECO D2 (1)\n• อัปเดตวันที่ไฟล์ 04 เป็น "30 พ.ย. 69 / 08:27 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge, DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261130_0831)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 30 พ.ย. 2569, 08:27 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_restore_styles_tail_office_dd_nov27',
      timestamp: '2026-11-27 11:07:00',
      timestampTh: '27 พ.ย. 2569, 11:07 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนพื้นหลังตัวกรอง & CSS ท้ายไฟล์',
      badgeClass: 'badge-type-edit',
      title: 'กู้คืนชุด CSS พื้นหลังตัวกรอง กอง/กฟฟ. (.office-dd-panel), Mobile Responsive และ Performance Overrides ท้ายไฟล์ css/styles.css',
      targetSubject: 'ตัวกรอง กอง/กฟฟ. (.office-dd-panel, .office-dd-item, .office-dd-chevron) และส่วนท้ายไฟล์ css/styles.css',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'แก้ไขอาการ "พื้นหลังตัวกรอง กอง/กฟฟ. หายไป": พบว่าส่วนท้ายของ css/styles.css ถูกตัดข้อความ "... [truncated for diff preview]" ที่บรรทัด 22,362 กู้คืนชุด CSS ท้ายไฟล์ครบทั้ง 706 บรรทัดจาก Git commit c1988fb (พื้นหลังม่วงเข้ม #2D0A45 ขอบทอง #FFB81C รายการสีทอง แถบเลื่อน ปุ่มซ่อนการ์ดลอย Performance Overrides และ Mobile Responsive) พร้อมแก้ไขวงเล็บปีกกาหลุดที่บรรทัด 13,917-13,919 จน Balance = 0 ครบทั้ง 23,061 บรรทัด',
      details: '• สาเหตุ: เมื่อ css/styles.css มีขนาดเกิน ~512 KB ระบบ Diff Preview ตัดส่วนท้ายไฟล์ออกตั้งแต่บรรทัด 22,362 ทำให้คลาส .office-dd-panel (พื้นหลัง #2D0A45 ขอบ #FFB81C max-height 320px) และชุด CSS ท้ายไฟล์หายไป\n• การแก้ไข: กู้คืนโค้ดส่วนท้ายทั้ง 706 บรรทัดจาก Git commit c1988fb กลับคืนลงใน css/styles.css พร้อมคงการอัปเดตล่าสุดทั้งหมดของวันนี้ (เส้นมูลค่า AUC, เฉลี่ย มูลค่า/งาน, ไฟวิ่ง 4.2px, คำอธิบายสถานะ SAP 24 รหัส และสีเป้าหมาย KPI) ไว้ครบ 100%\n• แก้ไขบรรทัดค้างที่เกินมา 3 บรรทัดหลัง .wbs-floating-sel-currency และตรวจสอบสมดุลปีกกาทั้งไฟล์ได้ FINAL_DEPTH=0, NEG_COUNT=0\n• อัปเดต Cache Buster เป็น ?v=20261127_1107 สำหรับ css/styles.css และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขพื้นหลังตัวกรอง กอง/กฟฟ. หายไป',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_revert_sap_desc_color_nov27',
      timestamp: '2026-11-27 10:54:00',
      timestampTh: '27 พ.ย. 2569, 10:54 น.',
      type: 'EDIT',
      typeBadge: 'คืนค่าสีคำอธิบาย SAP',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกการเปลี่ยนเป็นสีขาวสว่าง และคืนค่าสีตัวอักษรคำอธิบายสถานะ SAP กลับเป็นสีเดิม',
      targetSubject: 'ข้อความคำอธิบายสถานะ SAP (.wbs-sap-card-desc) ในการ์ดสรุปสถานะ SAP',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'คืนค่าสีตัวอักษร .wbs-sap-card-desc กลับเป็น rgba(226, 232, 240, 0.92), font-weight: 500 (โหมดสว่าง #475569) ตามค่าเดิม',
      details: '• ย้อนการปรับสี .wbs-sap-summary-integrated .wbs-sap-card-desc ใน css/styles.css กลับเป็น rgba(226, 232, 240, 0.92) / font-weight: 500 และโหมดสว่าง #475569\n• อัปเดต Cache Buster เป็น ?v=20261127_1054 สำหรับ css/styles.css และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: ยกเลิกคำสั่งล่าสุด ใช้สีเดิม',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_sap_cards_desc_white_nov27',
      timestamp: '2026-11-27 10:51:00',
      timestampTh: '27 พ.ย. 2569, 10:51 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีอักษรคำอธิบาย SAP',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสีอักษรคำอธิบายสถานะ SAP ด้านล่างการ์ดเป็นสีขาวสว่าง (#FFFFFF) คมชัดอ่านง่าย',
      targetSubject: 'ข้อความคำอธิบายสถานะ SAP (.wbs-sap-card-desc) ในการ์ดสรุปสถานะ SAP',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสีตัวอักษร .wbs-sap-card-desc เป็นสีขาวสว่าง (#FFFFFF) ปรับความหนา font-weight: 600 พร้อมเงาจางๆ เพิ่มความคมชัดในโหมดมืด และสีเข้ม (#0F172A) ในโหมดสว่าง',
      details: '• ปรับ .wbs-sap-summary-integrated .wbs-sap-card-desc ใน css/styles.css เป็น color: #FFFFFF, font-weight: 600, text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55) และโหมดสว่างเป็น #0F172A\n• อัปเดต Cache Buster เป็น ?v=20261127_1051 สำหรับ css/styles.css และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: เปลี่ยนสีอักษรคำอธิบายใต้การ์ด SAP เป็นสีขาวสว่าง (#FFFFFF)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_sap_cards_desc_table41_nov27',
      timestamp: '2026-11-27 10:46:00',
      timestampTh: '27 พ.ย. 2569, 10:46 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มคำอธิบายสถานะ SAP',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มคำอธิบายสถานะงาน SAP (ตารางที่ 4.1 ครบทั้ง 24 รหัส) ไว้บรรทัดล่างสุดภายในการ์ดสรุปสถานะ SAP ทุกใบ',
      targetSubject: 'การ์ดสรุปสถานะ SAP (.wbs-sap-card) ในแท็บ WBS คงเหลือ',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มตารางอ้างอิงคำอธิบายสถานะผู้ใช้ SAP ครบ 24 รหัส (A0-Z0 ตามตารางที่ 4.1) แสดงที่บรรทัดล่างสุดภายในการ์ดสรุปสถานะ SAP ทุกใบ พร้อมคงการแสดงผลครบทุกใบในแถวเดียวโดยไม่มีแถบสไลด์',
      details: '• เพิ่ม WBS_SAP_USER_STATUS_META และ getWbsSapStatusMeta() ใน js/wbs.js ครอบคลุมรหัส A0, A1, A2, A5, B1, B2, C1-C6, C9, D1-D3, D9, E2, F0-F4, Z0 พร้อมระบุหน่วยงานรับผิดชอบใน Tooltip\n• เพิ่มบล็อก .wbs-sap-card-desc บรรทัดล่างสุดภายในการ์ดทุกใบ (รวมการ์ด "ทั้งหมด") คั่นด้วยเส้นประบางและปรับความสูงสม่ำเสมอทุกใบ รองรับทั้ง Dark/Light Theme\n• ปรับ flex-basis เป็น 82px และ gap 0.26rem ให้รองรับครบทั้ง 16 ใบ (ทั้งหมด + 15 สถานะล่าสุดหลังอัปเดตไฟล์ 04) ในแถวเดียวโดยไม่มีสไลด์\n• อัปเดต Cache Buster เป็น ?v=20261127_1046 สำหรับ css/styles.css, js/wbs.js และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: นำคำอธิบายตารางที่ 4.1 (รูป 1) มาใส่บรรทัดล่างสุดภายในการ์ดสถานะ SAP (รูป 2)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f04_nov27',
      timestamp: '2026-11-27 09:27:00',
      timestampTh: '27 พ.ย. 2569, 09:27 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (27 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลไฟล์ 04 WBS ZBUDR064 สถานะ SAP และ %เบิกล่าสุด วันที่ 27 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ไฟล์ 04 ทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 ZBUDR064 (27 พ.ย. 2569, 09:24 น., 267.2 KB): จับคู่ WBS ครบ 1,614/1,614 งาน (100%) | สถานะ SAP ย่อเปลี่ยน 70 งาน (สถานะเต็ม 77 งาน) | CLSD F4 เพิ่มจาก 42 งาน (18.56 ลบ.) -> 82 งาน (25.95 ลบ., เพิ่ม +40 งาน / +7.39 ลบ.) | CLSD F2 เพิ่มจาก 13 -> 16 งาน (+3 งาน / +0.48 ลบ.)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 04 WBS ZBUDR064 | ประมวลผลเมื่อ 27 พ.ย. 2569, 09:27 น.\n==========================================================================\n• ไฟล์ต้นทาง : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 27 พ.ย. 2569, 09:24 น., ขนาด 267.2 KB, 1,611 แถว x 23 คอลัมน์)\n• ฐานข้อมูลปลายทาง : js/data_wbs.js (ขนาด 1.88 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f4_nov27.js)\n• ผลการจับคู่และเปลี่ยนแปลง (เทียบกับรอบ 25 พ.ย. 69 10:48 น.):\n  - จับคู่ WBS สำเร็จ : 1,614 / 1,614 รายการ (100%, ไม่พบตกหล่น)\n  - สถานะ SAP ย่อเปลี่ยน : 70 งาน (สถานะเต็ม 77 งาน) | % เบิกพัสดุเปลี่ยน 20 งาน | % เบิก คชจ. เปลี่ยน 45 งาน | คชจ.หน้างานอื่นๆ เปลี่ยน 44 งาน\n  - CLSD F4 : เดิม 42 งาน (18,558,181.83 บาท) -> ใหม่ 82 งาน (25,946,241.97 บาท) | เพิ่ม +40 งาน (+7,388,060.14 บาท)\n    (TECO D2->CLSD F4: 35, TECO D3->CLSD F4: 3, REL C1->CLSD F4: 2)\n  - CLSD F2 : เดิม 13 งาน (704,161.09 บาท) -> ใหม่ 16 งาน (1,186,091.22 บาท) | เพิ่ม +3 งาน (+481,930.13 บาท)\n  - สถานะอื่นๆ ที่เปลี่ยนเด่น : REL C1->TECO D2 (10), REL D1->TECO D2 (6), REL C3->REL D1 (5), TECO D2->TECO D3 (3), REL B2->TECO D2 (1), REL C3->REL C1 (1), TECO D2->CLSD D1 (1)\n• อัปเดตวันที่ไฟล์ 04 เป็น "27 พ.ย. 69 / 09:24 น." ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge, DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES, Model View และ Cache Buster (?v=20261127_0927)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 27 พ.ย. 2569, 09:24 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_remain_pill_thicker_glow_nov27',
      timestamp: '2026-11-27 09:04:00',
      timestampTh: '27 พ.ย. 2569, 09:04 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มความหนาไฟวิ่ง',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มความหนาเส้นไฟวิ่งและรัศมีแสงเรืองแสงรอบป้ายยอดต้องปิดอีก (#wbsFloatingRemainPill)',
      targetSubject: 'ป้ายยอดต้องปิดอีก (.wbs-floating-remain-pill) ในกล่องลอยสรุปรายการที่เลือก',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มความหนาขอบไฟวิ่งจาก 2.4px เป็น 4.2px พร้อมขยายรัศมีแสงฟุ้ง (inset -5.5px, blur 7px) และขยายหางแสงให้เด่นชัดยิ่งขึ้นทั้งสถานะแดง (ต้องปิดเพิ่ม) และเขียว (บรรลุเป้า)',
      details: '• ปรับ .wbs-floating-remain-pill::after border จาก 2.4px เป็น 4.2px และปรับ padding ป้ายเป็น 6.5px 18px ให้สมส่วน\n• ปรับ .wbs-floating-remain-pill::before ขยายรัศมีแสงฟุ้งเป็น inset: -5.5px, filter: blur(7px), opacity: 0.90\n• อัปเดต Cache Buster เป็น ?v=20261127_0904 สำหรับ css/styles.css และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มความหนาไฟวิ่ง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_remain_pill_running_glow_nov27',
      timestamp: '2026-11-27 09:01:00',
      timestampTh: '27 พ.ย. 2569, 09:01 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มไฟวิ่งขอบป้ายคงเหลือ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มเอฟเฟกต์ไฟวิ่งช้าๆ เรืองแสงรอบขอบป้ายยอดคงเหลือต้องปิดอีก (#wbsFloatingRemainPill)',
      targetSubject: 'ป้ายยอดต้องปิดอีก (.wbs-floating-remain-pill) ในกล่องลอยสรุปรายการที่เลือก (#wbsTableFloatingSelection)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มแอนิเมชันไฟวิ่งวนรอบขอบป้าย #wbsFloatingRemainPill แบบนุ่มนวลช้าๆ (4.8 วินาที/รอบ) ด้วย CSS @property + conic-gradient พร้อมแสงออร่าฟุ้งเบาๆ รอบขอบ รองรับทั้งสถานะต้องปิดเพิ่ม (โทนทอง-ขาวบนพื้นแดง) และสถานะบรรลุเป้า (โทนเขียวมิ้นท์-ขาวบนพื้นเขียว)',
      details: '• เพิ่ม @property --remain-pill-angle และ @keyframes remainPillBorderRun (4.8s linear infinite) ใน css/styles.css\n• ใช้เลเยอร์ ::after (border-box conic-gradient ขอบคม 2.4px + พื้นในไล่เฉด) คู่กับ ::before (แสงฟุ้ง blur 5.5px วิ่งตามแนวเส้นแสง) เพื่อให้ตัวเลขด้านในคมชัด 100%\n• รองรับทั้งสถานะปกติ (ต้องปิดอีก: แสงทอง-ขาวบนพื้นแดง) และ .is-achieved (บรรลุเป้า: แสงเขียวมิ้นท์-ขาวบนพื้นเขียว)\n• อัปเดต Cache Buster เป็น ?v=20261127_0901 สำหรับ css/styles.css และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มไฟวิ่งช้าๆ สวยๆ ขอบพื้นหลัง ป้ายยอดต้องปิดอีก',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_kpi_target_bar_color_nov27',
      timestamp: '2026-11-27 08:56:00',
      timestampTh: '27 พ.ย. 2569, 08:56 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขสีแถบเป้าหมาย KPI',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขสีกราฟแท่งเป้าหมาย KPI ระดับ 5 และป้ายเดือนลอยตัวให้ตรงกับสีแถบเลือกเดือนเป้าหมาย (พ.ย. ชมพู / ธ.ค. น้ำเงิน)',
      targetSubject: 'กราฟบนเป้าหมายปิดเพิ่ม (.fill-target) และป้ายเลือกเดือนเป้าหมายลอยตัว (.wbs-floating-target-month-select)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ปลดตัวเลือก CSS แบบผูกเลขเดือนตายตัว (.target-m-10, .target-m-11, .target-m-12) ที่ทับลำดับสีของ .target-seg-1/2/3 ออก ทำให้สีกราฟแท่งเป้าหมายด้านล่างและป้ายลอยตัวตรงกับสีปุ่มเลือกเดือนด้านบน 100% ทุกเดือน (พ.ย. = ชมพู, ธ.ค. = น้ำเงิน)',
      details: '• สาเหตุเดิม: ปุ่มเลือกเดือนด้านบนใช้ลำดับคลาส .m-seg-1 (ชมพู = พ.ย.), .m-seg-2 (น้ำเงิน = ธ.ค.) แต่กราฟแท่งด้านล่างและป้ายลอยตัวมีคลาส .target-m-11 (น้ำเงิน) และ .target-m-12 (ส้ม) ซ้อนทับลำดับ CSS ทำให้สีไม่ตรงกับแถบที่เลือกเมื่อเปลี่ยนรอบเดือนเป็น ต.ค.\n• การแก้ไข: ลบ selector .target-m-10, .target-m-11, .target-m-12 ออกจากกฎ .fill-target และ .wbs-floating-target-month(-select) ใน css/styles.css ให้ยึดตาม .target-seg-1/2/3/4 ตรงกับ .m-seg-1/2/3/4 เสมอ\n• อัปเดต Cache Buster เป็น ?v=20261127_0856 สำหรับ css/styles.css และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขสีกราฟแท่งเป้าหมาย KPI ระดับ 5 ให้ตรงกับสีปุ่มเลือกเดือนที่วงแดง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_chart_lines_default_off_nov27',
      timestamp: '2026-11-27 08:54:00',
      timestampTh: '27 พ.ย. 2569, 08:54 น.',
      type: 'CONFIG',
      typeBadge: 'ตั้งค่าเริ่มต้นกราฟ WBS',
      badgeClass: 'badge-type-config',
      title: 'ตั้งค่าเริ่มต้นให้ปิดเส้นกราฟมูลค่า AUC รวม และเส้นค่าเฉลี่ย มูลค่า/งาน (แสดงเฉพาะกราฟแท่งเป็นค่าเริ่มต้น)',
      targetSubject: 'กราฟแท่ง กอง/กฟฟ. ที่มีงาน WBS คงเหลือ (#wbsOfficesBarChart) และปุ่มสลับเส้นกราฟ',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'กำหนดค่าเริ่มต้น showAucLine = false และ showAvgAucLine = false ให้ทุกครั้งที่เปิดหน้าเว็บแสดงเฉพาะกราฟแท่งสะอาดตา และผู้ใช้งานสามารถคลิกปุ่ม "เส้นมูลค่า AUC" หรือ "เฉลี่ย มูลค่า/งาน" เพื่อเปิดดูได้ตามต้องการ',
      details: '• เปลี่ยนค่าเริ่มต้น wbsState.showAucLine และ wbsState.showAvgAucLine ใน js/wbs.js เป็น false (ยกเลิกการดึงสถานะเปิดค้างจาก localStorage เพื่อให้ทุกการรีเฟรชเริ่มด้วยหน้ากราฟแท่งสะอาดตาเสมอ)\n• ถอดคลาส active และตั้งค่า aria-pressed="false" เริ่มต้นบนปุ่ม #wbsOfficeChartAucLineBtn และ #wbsOfficeChartAvgAucLineBtn ใน index.html\n• อัปเดต Cache Buster เป็น ?v=20261127_0854 สำหรับ js/wbs.js และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: default ให้ไม่แสดงเส้นกราฟ',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_chart_avg_auc_line_nov27',
      timestamp: '2026-11-27 08:48:00',
      timestampTh: '27 พ.ย. 2569, 08:48 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มเส้นค่าเฉลี่ย มูลค่า/งาน',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มเส้นกราฟค่าเฉลี่ย มูลค่า AUC ต่อ 1 งาน พร้อมแกนขวาอิสระและปุ่มเปิด-ปิดบนกราฟ กอง/กฟฟ.',
      targetSubject: 'กราฟแท่ง กอง/กฟฟ. ที่มีงาน WBS คงเหลือ (#wbsOfficesBarChart) ในแท็บ WBS คงเหลือ',
      storageFile: 'js/wbs.js, index.html, css/styles.css, js/data_history.js',
      changeSummary: 'เพิ่มเส้นกราฟที่ 2 แสดงค่าเฉลี่ย มูลค่า/งาน (มูลค่า AUC รวม ÷ จำนวนงานคงเหลือ, หน่วย ล้านบาท/งาน) แบบเส้นประสีชมพูมาเจนต้า (#F472B6 / #DB2777) จุดสี่เหลี่ยมข้าวหลามตัด (◆) แยกแกนสเกลขวาอิสระ พร้อมปุ่มสลับเปิด/ปิด "เฉลี่ย มูลค่า/งาน" แยกอิสระจากเส้นมูลค่า AUC รวม',
      details: '• คำนวณค่าเฉลี่ยรายหน่วยงานแบบเรียลไทม์ (off.auc / off.total จากไฟล์ 06 CN41) เช่น กรย. 2.28M/งาน, กฟส.อ้อมน้อย 1.33M/งาน, กฟส.ด่านมะขามเตี้ย 1.15M/งาน\n• แยกแกนสเกลขวาอิสระ (ลบ./งาน) ด้วย Adaptive Strictly-Monotonic Scale รองรับทั้งการเปิดพร้อมกัน 2 เส้น (แสดงแกนขวาคู่: ล้านบาท + ลบ./งาน) หรือเปิดแยกทีละเส้น\n• ใช้ระบบจัดวางป้ายตัวเลขร่วม (Shared Collision-Avoidance) ป้องกันการทับซ้อนระหว่างป้ายมูลค่ารวม ป้ายค่าเฉลี่ย/งาน และตัวเลขจำนวนงานบนหัวแท่ง\n• เพิ่มปุ่ม "เฉลี่ย มูลค่า/งาน" (#wbsOfficeChartAvgAucLineBtn) พร้อมจดจำสถานะใน localStorage (pea_wbs_show_avg_auc_line)\n• อัปเดต Cache Buster เป็น ?v=20261127_0848 สำหรับ css/styles.css, js/wbs.js และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มเส้นกราฟ 1 เส้น ค่าเฉลี่ย มูลค่า/งาน และเพิ่มปุ่มเปิด-ปิด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_sap_cards_no_scroll_nov27',
      timestamp: '2026-11-27 08:42:00',
      timestampTh: '27 พ.ย. 2569, 08:42 น.',
      type: 'EDIT',
      typeBadge: 'ปรับเลย์เอาต์การ์ด SAP',
      badgeClass: 'badge-type-edit',
      title: 'ปรับการ์ดสรุปสถานะ SAP ให้แสดงครบทุกใบในหน้าเดียวโดยไม่ต้องเลื่อนแนวนอน (No Horizontal Scroll)',
      targetSubject: 'แถบการ์ดสรุปสถานะ SAP (.wbs-sap-summary-integrated .wbs-sap-summary-grid) ในแท็บ WBS คงเหลือ',
      storageFile: 'css/styles.css, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ปรับสัดส่วนการ์ดสรุปสถานะ SAP ทั้ง 15 ใบ (ทั้งหมด + 14 สถานะ CLSD/TECO/REL) ให้พอดีเต็มหน้าจอในแถวเดียวโดยไม่มีแถบสไลด์แนวนอน พร้อมรองรับการตัดบรรทัดอัตโนมัติบนหน้าจอขนาดเล็กกว่า 1460px',
      details: '• เปลี่ยน .wbs-sap-summary-integrated .wbs-sap-summary-grid จาก overflow-x: auto เป็น flex-wrap: wrap และ overflow-x: visible พร้อมปรับช่องว่าง gap เป็น 0.30rem\n• ปรับความกว้างขั้นต่ำของการ์ดจาก 105px เป็น 86px (flex: 1 1 86px; max-width: 158px) พร้อมปรับฟอนต์/padding ให้กระชับคมชัด ไม่ตัดตัวเลขมูลค่า AUC และเปอร์เซ็นต์งาน\n• ถอด inline font-size/padding ออกจากป้ายสถานะใน renderWbsSapSummary (js/wbs.js) เพื่อให้ CSS ควบคุมแบบ Responsive ได้เต็มที่ทั้งจอ 1920px, 1536px และ 1366px\n• อัปเดต Cache Buster เป็น ?v=20261127_0842 สำหรับ css/styles.css, js/wbs.js และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: ปรับแก้แถบการ์ดสรุปสถานะ SAP ให้อยู่ในหน้าเดียว ไม่ต้องมีสไล',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_chart_auc_line_nov27',
      timestamp: '2026-11-27 08:26:00',
      timestampTh: '27 พ.ย. 2569, 08:26 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มเส้นกราฟมูลค่า AUC รวม',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มเส้นกราฟมูลค่า AUC รวม (Combo Chart แกนขวา ล้านบาท) พร้อมปุ่มเปิด/ปิดบนกราฟ กอง/กฟฟ. งาน WBS คงเหลือ',
      targetSubject: 'กราฟแท่ง กอง/กฟฟ. ที่มีงาน WBS คงเหลือ (#wbsOfficesBarChart) ในแท็บรายการ WBS คงเหลือ',
      storageFile: 'js/wbs.js, index.html, css/styles.css, js/data_history.js',
      changeSummary: 'อัปเกรดกราฟ #wbsOfficesBarChart เป็น Combo Chart ซ้อนทับเส้นมูลค่า AUC รวมรายหน่วยงาน (จาก cn41ActualCost ไฟล์ 06 CN41) บนแกน Y ขวา (หน่วย ล้านบาท) พร้อมป้ายตัวเลขย่อเหนือทุกจุด (เช่น 111.6M) ระบบจัดวางหลบการทับซ้อน และปุ่มสลับเปิด/ปิด "เส้นมูลค่า AUC"',
      details: '==========================================================================\n🟣 ปรับปรุงกราฟ กอง/กฟฟ. งาน WBS คงเหลือ (Combo Bar + Total AUC Line)\n==========================================================================\n• แกน Y ด้านขวา (ล้านบาท) : ใช้สเกล Adaptive Strictly-Monotonic สอดคล้องกับแกนซ้าย เพื่อไม่ให้หน่วยงานขนาดกลางถูกกดทับที่ฐาน พร้อมขีดสเกลและหัวหน่วย "ล้านบาท"\n• เส้นกราฟมูลค่า AUC รวม : วาดเส้นสีฟ้าสว่าง (#38BDF8 ในโหมดมืด / #0284C7 ในโหมดสว่าง) พร้อมขอบตัดพื้นหลัง (Halo Casing) และจุดข้อมูลรายหน่วยงานที่อัปเดตตามตัวกรองและการ์ดสถานะ SAP แบบเรียลไทม์\n• ป้ายตัวเลขย่อบนทุกจุด : แสดงรูปแบบย่อ (เช่น 111.6M, 52.7M) พร้อมอัลกอริทึมจัดวางหลบการทับซ้อนระหว่างจุดใกล้เคียงและตัวเลขจำนวนงานบนหัวแท่ง และขยายทศนิยม 2 ตำแหน่งเมื่อชี้เมาส์/เลือกหน่วยงาน\n• ปุ่มเปิด/ปิด "เส้นมูลค่า AUC" (#wbsOfficeChartAucLineBtn) : เพิ่มบนแถบเครื่องมือหัวการ์ดกราฟ พร้อมจดจำสถานะใน localStorage (pea_wbs_show_auc_line)\n• อัปเดต Cache Buster (?v=20261127_0826) สำหรับ css/styles.css, js/wbs.js และ js/data_history.js',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มเส้นกราฟมูลค่า AUC รวมซ้อนทับแบบ Combo Chart พร้อมตัวเลขย่อและปุ่มเปิด/ปิด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f08_nov25',
      timestamp: '2026-11-25 11:08:00',
      timestampTh: '25 พ.ย. 2569, 11:08 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 08 พัสดุคงเหลือ (25 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลไฟล์ 08 พัสดุคงเหลือในคลัง MB52 ล่าสุด วันที่ 25 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลสต็อกคงคลัง (js/data_materials_08.js) และป้ายวันที่ไฟล์ 08 ในแท็บรายการพัสดุ',
      storageFile: 'js/data_materials_08.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 08 MB52 (25 พ.ย. 2569, 11:02 น.): 1,949 แถวต้นฉบับ -> 1,390 คู่พัสดุ-โรงงาน (343 รหัสพัสดุ, 6 คลัง I010-I070) | SLoc 0021 งบ C: 711,487.949 (863 แถว, เปลี่ยน -4,008.670) | SLoc 0022 งบ I,P: 2,307,702.566 (1,086 แถว, เปลี่ยน +38,002.980)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 08 พัสดุคงเหลือในคลัง (MB52) | ประมวลผลเมื่อ 25 พ.ย. 2569, 11:08 น.\n==========================================================================\n• ไฟล์ต้นทาง : 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด: 25 พ.ย. 2569, 11:02 น., ขนาด 112.5 KB)\n• ฐานข้อมูลที่สร้าง : js/data_materials_08.js (ขนาด 113.2 KB, สำรองเดิมที่ scratch/data_materials_08.bak_before_nov25.js)\n• สรุปยอดสต็อกคงคลัง (เทียบกับรอบ 20 พ.ย. 69):\n  - แถวข้อมูลต้นฉบับ MB52 : เดิม 4,043 -> ใหม่ 1,949 แถว (ครอบคลุม 6 คลังหลัก I010, I020, I030, I040, I050, I070)\n  - รายการจับคู่พัสดุ-โรงงาน : เดิม 2,469 -> ใหม่ 1,390 คู่ (343 รหัสพัสดุ)\n  - SLoc 0021 (งบ C) : เดิม 715,496.619 -> ใหม่ 711,487.949 (863 แถว, เปลี่ยน -4,008.670)\n  - SLoc 0022 (งบ I,P) : เดิม 2,269,699.586 -> ใหม่ 2,307,702.566 (1,086 แถว, เปลี่ยน +38,002.980)\n• อัปเดต meta.lastModifiedTh ("25 พ.ย. 2569, 11:02 น."), ป้ายวันที่ใน js/materials.js, แค็ตตาล็อก src_08 / Model View และ Cache Buster (?v=20261125_1108) ครบทุกจุด',
      sourceFile: '08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด 25 พ.ย. 2569, 11:02 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f07_nov25',
      timestamp: '2026-11-25 11:05:00',
      timestampTh: '25 พ.ย. 2569, 11:05 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 07 พัสดุ (25 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลไฟล์ 07 พัสดุค้างเบิก CN52N ล่าสุด วันที่ 25 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลรายการพัสดุค้างเบิก (js/data_materials_07.js) และป้ายวันที่ไฟล์ 07 ในแท็บรายการพัสดุ',
      storageFile: 'js/data_materials_07.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 07 CN52N (25 พ.ย. 2569, 11:01 น.): แถว Excel ต้นฉบับ 68,598 แถว -> คัดเฉพาะ Mvt 281 จำนวน 51,640 รายการ (เดิม 53,872, ลดลง -2,232 รายการ | 1,167 งาน WBS, 527 รหัสวัสดุ / หมวด 1* 495 รหัส | แมตช์ไฟล์ 03 ครบ 100% = 51,640 แถว | หมวด 1* 49,428 แถว, ค้างเบิก > 0 จำนวน 4,864 รายการ)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 07 พัสดุค้างเบิก (CN52N) | ประมวลผลเมื่อ 25 พ.ย. 2569, 11:05 น.\n==========================================================================\n• ไฟล์ต้นทาง : 07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด: 25 พ.ย. 2569, 11:01 น., ขนาด 5.86 MB)\n• ฐานข้อมูลที่สร้าง : js/data_materials_07.js (ขนาด 2.35 MB, สำรองเดิมที่ scratch/data_materials_07.bak_before_nov25.js)\n• สรุปจำนวนแถวข้อมูล:\n  - แถวทั้งหมดในไฟล์ Excel : 68,598 แถว\n  - คัดเฉพาะ Mvt 281 : 51,640 รายการ (ตัด Mvt อื่นออก 16,958 แถว | เทียบเดิม 53,872 ลดลง -2,232 รายการ)\n  - จำนวนงาน WBS ที่มีรายการพัสดุ : 1,167 งาน (จับคู่ตรงกับ WBS คงเหลือไฟล์ 03 ครบ 51,640/51,640 รายการ = 100%)\n  - จำนวนรหัสวัสดุทั้งหมด : 527 รหัส (เฉพาะหมวด 1* จำนวน 495 รหัส)\n  - รายการพัสดุหมวด 1* ที่แสดงในแท็บรายการพัสดุ : 49,428 รายการ (ค้างเบิก > 0 จำนวน 4,864 รายการ)\n• อัปเดต meta.lastModifiedTh ("25 พ.ย. 2569, 11:01 น."), ป้ายวันที่ใน js/materials.js, ป้ายแท็บ #materialsTabTotalBadge (49,428), แค็ตตาล็อก src_07 / Model View และ Cache Buster (?v=20261125_1105) ครบทุกจุด (คงวันที่ไฟล์ 08 ไว้ที่ 20 พ.ย. 69)',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด 25 พ.ย. 2569, 11:01 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f06_nov25',
      timestamp: '2026-11-25 10:55:00',
      timestampTh: '25 พ.ย. 2569, 10:55 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 CN41 (25 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 25 พ.ย. 2569',
      targetSubject: 'มูลค่า AUC ล่าสุด (cn41ActualCost), ส่วนต่างที่เพิ่มขึ้น (cn41CostInc) และป้ายวันที่ไฟล์ 06 ทุกจุด',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 06 CN41 (25 พ.ย. 2569, 10:51 น., แมตช์ 1,614/1,614 งาน = 100%): มูลค่า AUC รวมเพิ่มจาก 562,112,723.14 -> 562,782,760.40 บาท (+670,037.26 บาท, เปลี่ยน 40 งาน: เพิ่ม 39 / ลด 1) | CLSD F4 (42 งาน): 18,558,181.83 บาท (+622,194.77) | CLSD F2 (13 งาน): 704,161.09 บาท (+20,672.50)',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด | ประมวลผลเมื่อ 25 พ.ย. 2569, 10:55 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด: 25 พ.ย. 2569, 10:51 น., ขนาด 126.4 KB, 1,610 ดัชนี WBS)\n• ฐานข้อมูลที่อัปเดต : js/data_wbs.js (ขนาด 1.88 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f06_nov25.js)\n• อัตราการจับคู่ : 1,614 / 1,614 รายการ (100%, Unmatched = 0)\n• มูลค่า AUC ฐาน ไฟล์ 05 (13 พ.ย. 69) : 562,112,723.14 บาท\n• มูลค่า AUC ล่าสุด ไฟล์ 06 (25 พ.ย. 69) : เดิม 562,112,723.14 -> ใหม่ 562,782,760.40 บาท (+670,037.26 บาท)\n• มูลค่า AUC ที่เพิ่มขึ้น (cn41CostInc = 06 - 05) : +670,037.26 บาท (เปลี่ยน 40 งาน: เพิ่มขึ้น 39 งาน, ลดลง 1 งาน)\n• มูลค่างานปิดใน SAP ล่าสุด:\n  - CLSD F4 (42 งาน): 17,935,987.06 -> 18,558,181.83 บาท (+622,194.77 บาท)\n  - CLSD F2 (13 งาน): 683,488.59 -> 704,161.09 บาท (+20,672.50 บาท)\n• ตัวอย่างรายการที่มูลค่า AUC เปลี่ยนแปลงสูงสุด:\n  1) I-68-I-DMTA8.IQ.1014 (กฟส.ด่านมะขามเตี้ย): 1,432,210.10 -> 1,895,396.74 (+463,186.64 บาท)\n  2) I-67-I-UTO68.HB.2215 (กฟส.อู่ทอง): 819,146.09 -> 854,465.88 (+35,319.79 บาท)\n  3) I-68-I-SPIE8.IQ.1025 (กฟจ.สุพรรณบุรี): 468,003.24 -> 500,784.46 (+32,781.22 บาท)\n  4) I-67-I-UTO68.HB.2214 (กฟส.อู่ทอง): 948,721.60 -> 975,812.83 (+27,091.23 บาท)\n  5) I-68-I-DMT69.JA.2204 (กฟส.ด่านมะขามเตี้ย): 1,952,814.75 -> 1,974,129.85 (+21,315.10 บาท)\n• อัปเดตวันที่ไฟล์ 06 เป็น 25 พ.ย. 69 (10:51 น.) ครบทุกจุด (คงวันที่ไฟล์ 05 ไว้ที่ 13 พ.ย. 69) และอัปเดต Cache Buster (?v=20261125_1055)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด 25 พ.ย. 2569, 10:51 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_nov25',
      timestamp: '2026-11-25 10:50:00',
      timestampTh: '25 พ.ย. 2569, 10:50 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (25 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 25 พ.ย. 2569 (ฐาน 1,614 งาน)',
      targetSubject: 'ตารางข้อมูล WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่ไฟล์ 04 ทุกจุด (WBS & รายการพัสดุ)',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 (25 พ.ย. 2569, 10:48 น.): สถานะ SAP เปลี่ยน 63 งาน (%เบิกพัสดุเปลี่ยน 32 งาน, %คชจ.เปลี่ยน 30 งาน) | CLSD F4: เดิม 30 -> ใหม่ 42 งาน (+12 งาน, +8,158,166.19 บาท รวม 17,935,987.06 บาท) | CLSD F2: เดิม 1 -> ใหม่ 13 งาน (+12 งาน, +358,985.43 บาท รวม 683,488.59 บาท)',
      details: '==========================================================================\n🟣 สรุปความแตกต่าง ไฟล์ 04 WBS (ZBUDR064) | ประมวลผลเมื่อ 25 พ.ย. 2569, 10:50 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 25 พ.ย. 2569, 10:48 น., ขนาด 267.3 KB)\n• ยอดงานปิดแล้ว (CLSD F4) : เดิม 30 งาน (9,777,820.87 บาท) -> ใหม่ 42 งาน (17,935,987.06 บาท) [+12 งาน / +8,158,166.19 บาท]\n• ยอดงานสถานะ (CLSD F2) : เดิม 1 งาน (324,503.16 บาท) -> ใหม่ 13 งาน (683,488.59 บาท) [+12 งาน / +358,985.43 บาท]\n• จำนวนงานที่จับคู่ตรงกัน : 1,614 / 1,614 รายการ (ดัชนีไฟล์ 04 จำนวน 1,610 รายการ)\n• จำนวนงานที่สถานะ SAP เปลี่ยนแปลง : 63 งาน (สถานะเต็มเปลี่ยน 68 งาน)\n• จำนวนงานที่ % เบิกพัสดุ เปลี่ยน : 32 งาน | % เบิก คชจ. เปลี่ยน : 30 งาน | คชจ.หน้างานเปลี่ยน : 27 งาน\n• สรุปกลุ่มการเปลี่ยนสถานะ SAP (63 งาน):\n  - REL D1 -> TECO D2 : 18 งาน | TECO D2 -> CLSD F2 : 12 งาน | TECO D2 -> CLSD F4 : 11 งาน\n  - REL C1 -> TECO D2 : 6 งาน | REL C3 -> TECO D2 : 3 งาน | REL C9 -> TECO D2 : 3 งาน\n  - TECO D3 -> CLSD F4 : 1 งาน | TECO D2 -> TECO D3 : 1 งาน | TECO D2 -> REL C9 : 1 งาน | TECO D3 -> TECO D2 : 1 งาน\n  - REL B1 -> REL B2 : 1 | REL B1 -> REL C1 : 1 | REL B2 -> REL C1 : 1 | REL C1 -> REL D1 : 1 | REL D1 -> REL C3 : 1 | REL D2 -> TECO D2 : 1\n• ตัวอย่างรายการที่สถานะเปลี่ยน (มูลค่า AUC สูงสุด):\n  1) P-TDD02.3-I-OMNNA.0027 (กฟส.อ้อมน้อย): TECO D3 -> CLSD F4 (AUC 4,792,436.02 บาท)\n  2) I-67-I-BOP68.HB.2203 (กฟส.บ่อพลอย): REL D1 -> TECO D2 (AUC 2,896,948.27 บาท)\n  3) I-67-I-BOP68.HB.2202 (กฟส.บ่อพลอย): REL D1 -> TECO D2 (AUC 2,495,830.41 บาท)\n  4) I-68-I-DMTB8.IQ.1020 (กฟส.ด่านมะขามเตี้ย): TECO D2 -> CLSD F4 (AUC 1,693,890.35 บาท)\n  5) I-69-I-SMG69.M4.1109 (กรย.): REL C1 -> REL D1 (AUC 1,441,059.53 บาท)\n• อัปเดตวันที่ไฟล์ 04 เป็น 25 พ.ย. 69 (10:48 น.) ครบทุกจุดใน index.html, js/wbs.js, js/materials.js, js/data_history.js และ Cache Buster (?v=20261125_1050)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 25 พ.ย. 2569, 10:48 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f05_nov13_nov25',
      timestamp: '2026-11-25 10:15:00',
      timestampTh: '25 พ.ย. 2569, 10:15 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 05 CN41 (13 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตฐานมูลค่า AUC วันเริ่มบัญชีรอบใหม่จากไฟล์ 05 CN41 (13 พ.ย. 2569)',
      targetSubject: 'คอลัมน์ต้นทุนจริงวันเริ่มบัญชี (cn41Cost05), มูลค่า AUC ที่เพิ่มขึ้น (cn41CostInc) และป้ายวันที่ไฟล์ 05',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 05 วันเริ่มบัญชีรอบใหม่ 13 พ.ย. 69 (แมตช์ 1,614/1,614 งาน = 100%): ฐานต้นทุนจริง (cn41Cost05) ปรับจาก 535,063,071.48 -> 562,112,723.14 บาท (+27,049,651.66 บาท, เปลี่ยน 1,307 งาน) และส่วนต่าง cn41CostInc (06 - 05) รีเซ็ตจาก +27,049,651.66 -> 0.00 บาท พร้อมเริ่มรอบบัญชีใหม่',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 05 WBS CN41 วันเริ่มบัญชีรอบใหม่ | ประมวลผลเมื่อ 25 พ.ย. 2569, 10:15 น.\n==========================================================================\n• ไฟล์ต้นทาง : 05 WBS CN41 มูลค่า AUC วันเริ่มบัญชีรอบใหม่ 13 พย 69.xlsx (แก้ไขล่าสุด: 13 พ.ย. 2569, 10:25 น., ขนาด 159.1 KB, 2,069 ดัชนี WBS)\n• ฐานข้อมูลที่อัปเดต : js/data_wbs.js (ขนาด 1.88 MB, สำรองเดิมที่ scratch/data_wbs.bak_before_f05_nov25.js)\n• อัตราการจับคู่ : 1,614 / 1,614 รายการ (100%, Unmatched = 0)\n• ยอดรวมต้นทุนจริง ไฟล์ 05 (cn41Cost05) : เดิม 535,063,071.48 -> ใหม่ 562,112,723.14 บาท (+27,049,651.66 บาท, รายการเปลี่ยน 1,307 งาน)\n• ยอดรวมมูลค่า AUC ไฟล์ 06 (cn41ActualCost) : 562,112,723.14 บาท (คงเดิม 13 พ.ย. 69)\n• ยอดรวมมูลค่า AUC ที่เพิ่มขึ้น (cn41CostInc = 06 - 05) : เดิม +27,049,651.66 -> ใหม่ 0.00 บาท (รีเซ็ตเริ่มรอบบัญชีใหม่เรียบร้อย)\n• อัปเดตวันที่แสดงผลไฟล์ 05 จาก "14 ต.ค. 69" -> "13 พ.ย. 69" ครบทุกจุดใน js/wbs.js, แค็ตตาล็อก src_05 ใน js/data_history.js และ Cache Buster (?v=20261125_1015) ใน index.html',
      sourceFile: '05 WBS CN41 มูลค่า AUC วันเริ่มบัญชีรอบใหม่ 13 พย 69.xlsx (แก้ไขล่าสุด 13 พ.ย. 2569, 10:25 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f03_oct_nov25',
      timestamp: '2026-11-25 09:36:00',
      timestampTh: '25 พ.ย. 2569, 09:36 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 03 WBS (25 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตฐานข้อมูลงาน WBS คงเหลือจากไฟล์ 03 WBS ล่าสุด (1,614 งาน ตรงรอบเดือน ต.ค. 69)',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js), ป้ายจำนวนงานบนแท็บ/การ์ด และผัง Model View',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 03 (25 พ.ย. 2569, 09:25 น.): ปรับฐานงาน WBS คงเหลือจาก 2,083 เหลือ 1,614 รายการ (-469 งานที่ปิดแล้วใน ต.ค., ตรงไฟล์ 01 เดือน ต.ค. 100% ทุกเกณฑ์วัดและทุก กฟฟ.) โดยรักษาข้อมูลผสานไฟล์ 04/05/06, Google Sheet และคอลัมน์ประเภท (type) เดิมไว้ครบ 1,614/1,614 รายการ',
      details: '==========================================================================\n🟣 สรุปการอัปเดตไฟล์ 03 WBS งานคงเหลือ | ประมวลผลเมื่อ 25 พ.ย. 2569, 09:36 น.\n==========================================================================\n• ไฟล์ต้นทาง : 03 WBSงานคงเหลือเดือนล่าสุด.xlsx (แก้ไขล่าสุด: 25 พ.ย. 2569, 09:25 น., ขนาด 85.3 KB)\n• ฐานข้อมูลที่อัปเดต : js/data_wbs.js (ขนาด 1.89 MB, สำรองไฟล์เดิมไว้ที่ scratch/data_wbs.bak_before_f03_nov25.js)\n• จำนวนรายการ WBS คงเหลือ : เดิม 2,083 -> ใหม่ 1,614 รายการ (-469 งานที่ปิดแล้ว)\n  - ตรงกับยอดงานคงเหลือไฟล์ 01 เดือน ต.ค. 2569 (1,614 งาน) 100% ทั้ง 8 เกณฑ์วัดและทุก กฟฟ.\n  - ข้อ 1.1: 103 | ข้อ 1.2: 8 | ข้อ 1.3: 223 | ข้อ 2.1: 720 | ข้อ 2.2: 488 | ข้อ 3.3: 4 | ข้อ 4: 61 | ข้อ 5: 7\n• การคงค่าข้อมูลผสาน (1,614 / 1,614 รายการ = 100%):\n  - คงข้อมูลไฟล์ 04 ZBUDR064 (23 พ.ย.), ไฟล์ 05, ไฟล์ 06 CN41 (13 พ.ย.) และคอลัมน์ประเภท (type) ครบ 1,614 รายการ\n  - คงแผนปิดงาน (Google Sheet): 1,309 รายการ | หมายเหตุ: 1,341 รายการ\n  - แก้ไขฟิลด์จากไฟล์ 03: กอง/กฟฟ. 3 รายการ, ช่างคุมงาน 2 รายการ, สังกัด 14 รายการ\n• ยอดคงเหลือรวมใน js/data_wbs.js ใหม่:\n  - มูลค่า AUC รวม (ไฟล์ 06): 562,112,723.14 บาท\n  - ปิดใน SAP แล้วระหว่างเดือน พ.ย.: CLSD F4 = 30 งาน (9,777,820.87 บาท) | CLSD F2 = 1 งาน (324,503.16 บาท)\n• อัปเดตวันที่ไฟล์ 03 (.pill-file-03), ตัวเลขป้ายแท็บ (#wbsTabTotalBadge -> 1,614), แค็ตตาล็อก/Model View และ Cache Buster (?v=20261125_0936) ครบทุกจุด',
      sourceFile: '03 WBSงานคงเหลือเดือนล่าสุด.xlsx (แก้ไขล่าสุด 25 พ.ย. 2569, 09:25 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_fix_fivepct_save_green_nov25',
      timestamp: '2026-11-25 08:52:00',
      timestampTh: '25 พ.ย. 2569, 08:52 น.',
      type: 'EDIT',
      typeBadge: 'แก้ปุ่ม Save +5% แสดงสีเขียว',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขปุ่ม "บันทึกการตั้งค่า (Save)" ในแผงตั้งค่า +5% คงเหลือ ให้แสดงสีเขียวและข้อความ "✓ บันทึกสำเร็จแล้ว" เหมือนแผงเลือกเดือนเกณฑ์ KPI',
      targetSubject: 'ปุ่ม Save แผงตั้งค่า +5% คงเหลือ (#btnSaveTargetFivePct, #next3mConfigSavedAt) ใน js/app.js',
      storageFile: 'js/app.js, index.html, js/data_history.js',
      changeSummary: 'ย้ายการเรียก renderNext3MonthsProjection() ขึ้นมาก่อนการใส่คลาส .is-saved และ .just-updated เพื่อให้ปุ่ม Save เปลี่ยนเป็นสีเขียวพร้อมข้อความ "✓ บันทึกสำเร็จแล้ว" และแถบเวลาบันทึกล่าสุดกะพริบสีเขียวครบ 2.2 วินาทีเหมือนแผงเลือกเดือนเกณฑ์ KPI',
      details: '• สาเหตุเดิม: ใน saveTargetFivePctConfigFromUI() มีการเรียก renderNext3MonthsProjection() ต่อท้ายหลังใส่คลาส .is-saved ทำให้ DOM ของปุ่ม #btnSaveTargetFivePct ถูกสร้างใหม่ทับทันทีจนไม่ทันแสดงสีเขียว\n• การแก้ไข: เรียก renderNext3MonthsProjection() และ syncWbsSideKpiCard() ก่อน จากนั้นจึงใส่คลาส .is-saved ("✓ บันทึกสำเร็จแล้ว") และ .just-updated ลงบน DOM ปุ่มใหม่ พร้อม clearTimeout กรณีกดซ้ำ\n• อัปเดต Cache Buster (?v=20261125_0852) ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "กด save แล้วให้แสดงสีเขียว เหมือนกับ เลือกเดือนเกณฑ์ KPI ที่แสดง"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_pin_dec_kpi_badge_top_nov25',
      timestamp: '2026-11-25 08:49:00',
      timestampTh: '25 พ.ย. 2569, 08:49 น.',
      type: 'EDIT',
      typeBadge: 'จัดตำแหน่งป้าย KPI ธ.ค. บนสุด',
      badgeClass: 'badge-type-edit',
      title: 'จัดลำดับป้ายเป้า KPI เดือน ธ.ค. ให้อยู่ตำแหน่งบนสุดเสมอในกราฟแท่ง 8 ประเภทเกณฑ์วัด',
      targetSubject: 'ป้ายเป้า KPI บนแท่งกราฟ 8 เกณฑ์วัด (js/chart.js, js/app.js) โดยเฉพาะแท่ง ข้อ 3.3 TECO D2',
      storageFile: 'js/chart.js, js/app.js, index.html, js/data_history.js',
      changeSummary: 'ปรับตรรกะเรียงลำดับป้าย barItems ใน js/chart.js ให้ป้ายที่มีเดือน ธ.ค. (hasDec) อยู่ตำแหน่งบนสุดเสมอ และเมื่อค่า % เป้าเท่ากันให้เรียงเดือนที่มากกว่าอยู่ด้านบน (แก้กรณี ข้อ 3.3 TECO D2 ที่ KPI ต.ค. 100% ขึ้นไปอยู่เหนือ KPI ธ.ค. 100%)',
      details: '• ส่งค่า maxMonthIdx และ hasDec (monthIdxs.includes(11)) ใน barTargetLines ของ js/app.js\n• ปรับ barItems.sort() ใน js/chart.js ให้ป้าย target ที่มีเดือน ธ.ค. (hasDec) ได้สิทธิ์อยู่ลำดับบนสุดก่อนป้ายเดือนอื่นเสมอ และเรียงเดือนมากกว่าอยู่บนเมื่อตำแหน่ง badgeY เท่ากัน\n• อัปเดต Cache Buster (?v=20261125_0849) สำหรับ js/chart.js, js/app.js, js/data_history.js ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไข เดือน ธ.ค. ตำแหน่ง บนสุด"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f01_oct_nov25',
      timestamp: '2026-11-25 08:38:00',
      timestampTh: '25 พ.ย. 2569, 08:38 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 01 AUC เดือน ต.ค. 69',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 01 รายงาน AUC เดือน 10 ต.ค. 2569 (3.3teco) เป็นเดือนล่าสุดของระบบ',
      targetSubject: 'ฐานข้อมูลรายงานผลงาน AUC รายเดือน (js/data_oct.js) และตัวเลือกเดือนเริ่มต้น (ต.ค. 2569)',
      storageFile: 'js/data_oct.js, js/app.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 01 เดือน ต.ค. 2569 (368 แถว, 8 เกณฑ์วัด): ปิดงานสะสม 8,573/10,187 งาน (84.16%, เพิ่ม +473 งานจาก ก.ย.) | มูลค่าปิดแล้ว 1,755.19/2,316.52 ลบ. (75.77%, เพิ่ม +165.99 ลบ.) | คงเหลือ 1,614 งาน / 561.33 ลบ. | เป้าหมายที่ต้องปิดเพิ่มปรับแสดง 2 เดือน (พ.ย. - ธ.ค. 2569) อัตโนมัติ',
      details: '==========================================================================\n🟣 สรุปการนำเข้าไฟล์ 01 รายงาน AUC เดือน 10 (ต.ค. 2569) | ประมวลผลเมื่อ 25 พ.ย. 2569, 08:38 น.\n==========================================================================\n• ไฟล์ต้นทาง : 01 รายงาน AUC เดือน 10ต.ค. (3.3teco).xlsx (แก้ไขล่าสุด: 25 พ.ย. 2569, 08:19 น., ขนาด 44.3 KB)\n• ไฟล์ฐานข้อมูลที่สร้าง : js/data_oct.js (ขนาด 193.4 KB, 368 รายการ = 328 แถวรายหน่วยงาน + 40 แถวผลรวม)\n• ภาพรวมเปรียบเทียบ ต.ค. 69 เทียบ ก.ย. 69 (รวมทุกเกณฑ์วัด ไม่นับแถวผลรวม):\n  - งานทั้งหมด : 10,183 -> 10,187 งาน (+4 งาน)\n  - ปิดงานแล้ว : 8,100 (79.54%) -> 8,573 งาน (84.16%) [+473 งาน / +4.62%]\n  - งานคงเหลือ : 2,083 -> 1,614 งาน (-469 งาน)\n  - มูลค่ารวม : 2,231,338,464.73 -> 2,316,524,570.75 บาท (+85,186,106.02 บาท)\n  - มูลค่าปิดแล้ว : 1,589,201,672.17 (71.22%) -> 1,755,193,741.05 บาท (75.77%) [+165,992,068.88 บาท / +4.55%]\n  - มูลค่าคงเหลือ : 642,132,859.56 -> 561,326,896.70 บาท (-80,805,962.86 บาท)\n• สรุปผลงานแยก 8 เกณฑ์วัด เดือน ต.ค. 2569:\n  - ข้อ 1.1 งบ C.1 ก่อน 69 : 93.66% (มูลค่าปิด 274.35/292.93 ลบ. | 3,127/3,230 งาน)\n  - ข้อ 1.2 งบ I , P ก่อนปี 68 : 87.54% (มูลค่าปิด 196.85/224.86 ลบ. | 121/129 งาน)\n  - ข้อ 1.3 งบ I , P ก่อนปี 69 : 76.06% (มูลค่าปิด 665.51/875.03 ลบ. | 1,350/1,573 งาน)\n  - ข้อ 2.1 งบ C.1 ปี 69 : 61.57% (มูลค่าปิด 112.57/182.83 ลบ. | 2,045/2,765 งาน)\n  - ข้อ 2.2 งบ I , P ปี 69 : 40.59% (มูลค่าปิด 147.71/363.92 ลบ. | 520/1,008 งาน)\n  - ข้อ 3.3 TECO D2 : 98.83% (ปิดงาน 339/343 งาน | มูลค่าปิด 129.92/130.71 ลบ.)\n  - ข้อ 4 งบ C02.2 ปี 69 : 94.38% (ปิดงาน 1,024/1,085 งาน | มูลค่าปิด 161.00/168.72 ลบ.)\n  - ข้อ5 งานบ้านและที่ดินจัดสรร : 86.78% (มูลค่าปิด 67.29/77.53 ลบ. | 47/54 งาน)\n• การปรับปรุงระบบเชื่อมต่อ:\n  - เพิ่ม <script src="js/data_oct.js?v=20261125_0838"> และเปิดใช้งานตัวเลือกเดือน ต.ค. 2569 (ล่าสุด) ใน index.html\n  - ปรับเดือนเริ่มต้น state.filters.month = 9 (ต.ค.), ปรับ updateChartMonthDropdown() ให้ระบุ "(ล่าสุด)" อัตโนมัติจาก getLatestAvailableMonthIndex(), อัปเดต MONTH_EXCEL_FILES, hasReportForMonth(), และ Model View ใน js/data_history.js',
      sourceFile: '01 รายงาน AUC เดือน 10ต.ค. (3.3teco).xlsx (แก้ไขล่าสุด 25 พ.ย. 2569, 08:19 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_revert_mat_chart_custom_tooltip_nov25',
      timestamp: '2026-11-25 08:30:00',
      timestampTh: '25 พ.ย. 2569, 08:30 น.',
      type: 'EDIT',
      typeBadge: 'ย้อนกลับ Tooltip กราฟพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'ย้อนกลับ Custom Tooltip ของกราฟปริมาณค้างเบิก > 0 กลับไปใช้ Tooltip มาตรฐานเบราว์เซอร์ (คงรหัสพัสดุไว้ครบ)',
      targetSubject: 'กราฟแนวนอน "ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ" (js/materials.js, css/styles.css)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'นำ Custom Floating Tooltip (#matHChartTooltip) ออกและคืนค่า Native Tooltip (title="...") ที่แสดงรหัสพัสดุตามเดิม โดยคงแถวรหัสพัสดุใต้ชื่อพัสดุในการ์ดรายละเอียดแต่ละคลังพัสดุไว้ครบถ้วน',
      details: '• ลบฟังก์ชัน Custom Tooltip (ensureMatChartTooltipEl, hideMatChartTooltip, positionMatChartTooltip, buildMatChartTooltipHtml, bindMatChartTooltipEvents) ออกจาก js/materials.js และคืนค่า title="..." บนแถว/ชื่อพัสดุ/แท่งกราฟ (ยังคงแสดง "รหัสพัสดุ: <รหัส>" ใน Tooltip)\n• ลบชุดสไตล์ .mat-hchart-tooltip ออกจาก css/styles.css\n• คงแถวรหัสพัสดุ (.mat-wh-mat-code-row) ใต้บรรทัดชื่อพัสดุในการ์ดรายละเอียดแต่ละคลังพัสดุไว้เหมือนเดิม\n• อัปเดต Cache Buster (?v=20261125_0830) ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ย้อนกลับ tooltip คำสั่งล่าสุด"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wh_card_mat_code_line_nov25',
      timestamp: '2026-11-25 08:21:00',
      timestampTh: '25 พ.ย. 2569, 08:21 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มรหัสพัสดุในการ์ดคลัง',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มแถวแสดงรหัสพัสดุใต้บรรทัดชื่อพัสดุในการ์ด "รายละเอียดแต่ละคลังพัสดุ (เฉพาะพัสดุ)"',
      targetSubject: 'กรอบชื่อพัสดุที่เลือก (.mat-wh-selected-mat-box) ในการ์ดรายละเอียดแต่ละคลังพัสดุ',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มบรรทัดแสดง "รหัสพัสดุ: <รหัส>" ในรูปแบบแคปซูลคมชัดใต้ชื่อพัสดุใน renderMatWarehouseSummary() พร้อมคัดลอกข้อความได้ และรองรับทั้งโหมดมืด/สว่าง',
      details: '• เพิ่มแถว .mat-wh-mat-code-row ใต้ .mat-wh-selected-mat-title ใน js/materials.js ดึงรหัสจาก it.matCodes เรียงลำดับและคั่นด้วยเครื่องหมายจุลภาคกรณีมีหลายรหัส\n• เพิ่ม CSS .mat-wh-mat-code-row, .mat-wh-mat-code-label, .mat-wh-mat-code-pill ใน css/styles.css (เปิด user-select: text ให้คัดลอกรหัสไปค้นหาใน SAP ได้สะดวก พร้อมรองรับ [data-theme="light"])\n• อัปเดต Cache Buster (?v=20261125_0821) ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มรหัสพัสดุ ใต้บรรทัด ชื่อพัสดุ"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_mat_chart_custom_tooltip_nov25',
      timestamp: '2026-11-25 08:18:00',
      timestampTh: '25 พ.ย. 2569, 08:18 น.',
      type: 'EDIT',
      typeBadge: 'ปรับแต่ง Tooltip กราฟพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'อัปเกรด Tooltip กราฟปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ เป็น Custom Tooltip ธีม PEA ม่วง-ทอง',
      targetSubject: 'กราฟแนวนอน "ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ" (#matHChartBody, #matHChartTooltip)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนจาก Tooltip พื้นขาวของเบราว์เซอร์เป็น Custom Floating Tooltip ธีมพื้นหลังม่วงเข้มไล่เฉด ขอบทองเรืองแสง แสดงป้ายรหัสพัสดุสีทอง ชื่อพัสดุสีขาวคมชัด และชิปสรุปยอดค้างเบิก/คงคลัง รองรับทั้งโหมดมืดและสว่าง',
      details: '• เปลี่ยนจาก native title="..." บนแถว/ชื่อพัสดุ/แท่งกราฟเป็น Custom Tooltip (#matHChartTooltip) แบบ position:fixed บน body พร้อมจัดตำแหน่งอัตโนมัติไม่ให้ตกขอบหน้าจอและซ่อนอัตโนมัติเมื่อเลื่อนหน้าหรือคลิก\n• ออกแบบสไตล์ .mat-hchart-tooltip ใน css/styles.css: พื้นหลังม่วงเข้มไล่เฉด (PEA Royal Purple) ขอบทองเรืองแสง ป้ายรหัสพัสดุสีทองโดดเด่น (.mat-htip-code) ข้อความวัสดุสีขาวคมชัด (.mat-htip-name) ชิปสรุปยอดค้างเบิก/คงคลังตามสีกราฟ พร้อมสไตล์โหมดสว่าง [data-theme="light"]\n• อัปเดต Cache Buster (?v=20261125_0818) ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เปลี่ยนอักษร พื้นหลังให้สวยๆ Tooltip"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_mat_chart_tooltip_code_nov25',
      timestamp: '2026-11-25 08:12:00',
      timestampTh: '25 พ.ย. 2569, 08:12 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มรหัสพัสดุใน Tooltip กราฟ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มการแสดงรหัสพัสดุ (Material Code) ใน Tooltip กราฟปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ',
      targetSubject: 'กราฟแนวนอน "ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ" ในแท็บรายการพัสดุ (js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่มข้อความ "รหัสพัสดุ: <รหัส>" ใน Tooltip (title) เมื่อชี้เมาส์บนชื่อพัสดุและแถวรายการของกราฟปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ',
      details: '• ดึงรหัสพัสดุทั้งหมดของรายการนั้นจากชุดข้อมูล it.matCodes (เรียงลำดับและคั่นด้วยเครื่องหมายจุลภาคกรณีมีหลายรหัส)\n• อัปเดต title ของ .mat-hchart-name ให้แสดง "รหัสพัสดุ: <รหัส>\\nคลิกเพื่อเลือกพัสดุนี้: <ข้อความวัสดุ> (แสดงทุกงบ)" และอัปเดต titleTip ของแถว .mat-hchart-row ให้แสดงรหัสพัสดุเช่นเดียวกัน\n• อัปเดต Cache Buster (?v=20261125_0812) ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แสดงรหัสพัสดุ เพิ่ม ในกรอบแดง"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_office_dd_chevron_nov23',
      timestamp: '2026-11-23 09:48:00',
      timestampTh: '23 พ.ย. 2569, 09:48 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขลูกศรตัวกรอง กอง/กฟฟ.',
      badgeClass: 'badge-type-edit',
      title: 'นำลูกศร Dropdown (Chevron) ของตัวกรอง กอง/กฟฟ. กลับคืนมาให้ตรงกับตัวกรองพื้นที่',
      targetSubject: 'ปุ่มตัวกรอง กอง/กฟฟ. (#filterOfficeBtn) บนแถบตัวกรองหลักด้านบน',
      storageFile: 'js/office_dd.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มไอคอนลูกศรลง (.office-dd-chevron) ให้ปุ่มตัวกรอง กอง/กฟฟ. (#filterOfficeBtn) พร้อมหมุนกลับ 180 องศาเมื่อเปิดรายการ และจัดตำแหน่งชิดขวาให้เหมือนตัวกรองพื้นที่/เกณฑ์วัด',
      details: '• สาเหตุ: ปุ่ม custom dropdown #filterOfficeBtn ที่แทนที่ <select id="filterOffice"> ใน js/office_dd.js มีเฉพาะข้อความ <span class="office-dd-btn-text"> ไม่มีไอคอนลูกศรลง (Chevron)\n• การแก้ไข:\n  1) เพิ่ม SVG <svg class="office-dd-chevron"> (12x12, stroke-width 2.6, สี currentColor) ใน js/office_dd.js พร้อมสลับคลาส .is-open และ aria-expanded เมื่อเปิด/ปิดรายการ\n  2) ปรับสไตล์ .top-filter-select.office-dd-btn ใน css/styles.css เป็น inline-flex จัดข้อความชิดซ้ายและลูกศรชิดขวา พร้อมหมุน 180° เมื่อเปิดเมนู (รองรับทั้งโหมดมืด/สว่าง และหน้าจอมือถือ)\n  3) อัปเดต Cache Buster (?v=20261123_0948) ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "วงเหลือง ตัวกรอง กอง/กฟฟ หายไป ให้กลับเข้ามาใหม่"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f4_nov23',
      timestamp: '2026-11-23 09:41:00',
      timestampTh: '23 พ.ย. 2569, 09:41 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (23 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 23 พ.ย. 2569',
      targetSubject: 'ตารางข้อมูล WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่ไฟล์ 04 ทุกจุด (WBS & รายการพัสดุ)',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 (23 พ.ย. 2569, 09:35 น.): สถานะ SAP เปลี่ยน 55 งาน (%เบิกพัสดุเปลี่ยน 28 งาน, %คชจ.เปลี่ยน 16 งาน) | CLSD F4: เดิม 451 -> ใหม่ 457 งาน (+6 งาน, +3,634,191.25 บาท รวม 109,673,003.25 บาท) | CLSD F2: เดิม 31 -> ใหม่ 30 งาน (-1 งาน)',
      details: '==========================================================================\n🟣 สรุปความแตกต่าง ไฟล์ 04 WBS (ZBUDR064) | ประมวลผลเมื่อ 23 พ.ย. 2569, 09:41 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 23 พ.ย. 2569, 09:35 น., ขนาด 338.2 KB)\n• ยอดงานปิดแล้ว (CLSD F4) : เดิม 451 งาน (106,038,812.00 บาท) -> ใหม่ 457 งาน (109,673,003.25 บาท) [+6 งาน / +3,634,191.25 บาท]\n• ยอดงานสถานะ (CLSD F2) : เดิม 31 งาน (6,676,514.37 บาท) -> ใหม่ 30 งาน (6,208,511.13 บาท) [-1 งาน / -468,003.24 บาท]\n• จำนวนงานที่จับคู่ตรงกัน : 2,083 / 2,083 รายการ (ดัชนีไฟล์ 04 จำนวน 2,069 รายการ)\n• จำนวนงานที่สถานะ SAP เปลี่ยนแปลง : 55 งาน (สถานะเต็มเปลี่ยน 55 งาน)\n• จำนวนงานที่ % เบิกพัสดุ เปลี่ยน : 28 งาน | % เบิก คชจ. เปลี่ยน : 16 งาน | คชจ.หน้างานเปลี่ยน : 16 งาน\n• สรุปกลุ่มการเปลี่ยนสถานะ SAP (55 งาน):\n  - REL C1 -> TECO D2 : 18 งาน | REL C1 -> REL D1 : 12 งาน | TECO D2 -> TECO D3 : 9 งาน\n  - TECO D2 -> CLSD F4 : 5 งาน | REL C1 -> REL C9 : 4 งาน | REL D1 -> TECO D2 : 3 งาน\n  - CLSD F2 -> CLSD F4 : 1 งาน | REL C3 -> REL D1 : 1 งาน | REL D1 -> REL C1 : 1 งาน | REL D1 -> REL D2 : 1 งาน\n• ตัวอย่างรายการที่สถานะเปลี่ยน (มูลค่า AUC สูงสุด):\n  1) P-TDD02.3-I-OMNNA.0027 (กฟส.อ้อมน้อย): TECO D2 -> TECO D3 (AUC 4,792,436.02 บาท)\n  2) I-68-I-DMT69.JA.2204 (กฟส.ด่านมะขามเตี้ย): TECO D2 -> CLSD F4 (AUC 1,952,814.75 บาท)\n  3) C-68-I-TPMCM.0152.01.1 (กฟส.ทองผาภูมิ): REL D1 -> TECO D2 (AUC 1,025,948.69 บาท)\n  4) I-68-I-NCI69.JA.2201 (กฟส.นครชัยศรี): REL C1 -> REL D1 (AUC 1,012,086.04 บาท)\n  5) I-67-I-UTO68.HB.2214 (กฟส.อู่ทอง): TECO D2 -> CLSD F4 (AUC 948,721.60 บาท)\n',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 23 พ.ย. 2569, 09:35 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_add_mobile_responsive_layout_css',
      timestamp: '2026-11-20 15:35:00',
      timestampTh: '20 พ.ย. 2569, 15:35 น.',
      type: 'EDIT',
      typeBadge: 'ปรับแต่งหน้าจอมือถือ (Mobile Responsive)',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มชุด CSS Responsive สำหรับโทรศัพท์มือถือ (<= 768px และ <= 480px) โดยไม่กระทบหน้าจอ PC',
      targetSubject: 'การแสดงผลทุกแท็บบนมือถือ (Header, แถบตัวกรอง, ภาพรวม, ตาราง WBS, รายการพัสดุ, Popover/Modal)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มชุด @media (max-width: 768px) และ @media (max-width: 480px) ปลด Sticky ส่วนหัวบนมือถือ จัดตัวกรองเป็นกริด 1-2 คอลัมน์ แถบเมนูเลื่อนปัดซ้าย-ขวา ปรับปุ่มหัวตาราง WBS ให้ห่อบรรทัด จัดการ์ดเป้าหมายสีฟ้าไม่ให้บังตาราง ปลด Sticky ตัวกรองหน้ารายการพัสดุ และจัด Popover/Modal ให้อยู่กึ่งกลางจอมือถือ',
      details: 'เพิ่มบล็อก Mobile Responsive Suite ท้ายไฟล์ css/styles.css ครอบด้วย @media (max-width: 768px) และ @media (max-width: 480px) เท่านั้น จึงไม่มีผลต่อหน้าจอ PC (> 768px): ป้องกัน overflow-x: clip, ยกเลิก position: sticky ของ .sticky-top-section และ .mat-sub-filter-bar, ซ่อนปุ่มเฉพาะคอมพ์ (#btnPrintReport, ตัวชี้เลเซอร์, #wbsLeftScrollbar), จัด .wbs-table-top-meta-bar/.wbs-table-toolbar-actions ให้ wrap สวยงาม, ยึด #wbsTableFloatingSelection เป็นบล็อกเต็มความกว้างไม่บังแถวตาราง และจัด Dropdown/Modal ให้อยู่กลางจอ',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f8_nov20_full_0021_0022',
      timestamp: '2026-11-20 15:24:00',
      timestampTh: '20 พ.ย. 2569, 15:24 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 08 พัสดุ MB52 (ครบ SLoc 0021+0022)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตไฟล์ 08 พัสดุคงเหลือ (MB52) ฉบับสมบูรณ์ ครบทั้งคลัง SLoc 0021 (งบ C) และ 0022 (งบ I,P) วันที่ 20 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลพัสดุคงเหลือในคลัง (js/data_materials_08.js) และแค็ตตาล็อกไฟล์ 08',
      storageFile: 'js/data_materials_08.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 08 ใหม่ (20 พ.ย. 69, 15:22 น.): 4,043 แถว (2,469 คู่พัสดุ-โรงงาน, 427 รหัส, 7 โรงงาน I010-I070) | ครบทั้ง SLoc 0021 งบ C (1,668 แถว, รวม 715,496.619) และ SLoc 0022 งบ I,P (2,375 แถว, รวม 2,269,699.586)',
      details: '==========================================================================\n🏬 สรุปการอัปเดตไฟล์ 08 พัสดุคงเหลือ (MB52) ฉบับครบ 2 คลัง | 20 พ.ย. 2569, 15:24 น.\n==========================================================================\n• ไฟล์ต้นทาง: 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุดจริง: 20 พ.ย. 2569, 15:22 น. | ขนาด 211.9 KB)\n• แถวข้อมูลทั้งหมด: 4,043 แถว -> จับคู่พัสดุ-โรงงาน 2,469 คู่ (427 รหัสพัสดุ, 7 โรงงาน I010-I070)\n• คลัง SLoc 0021 (งบ C): 1,668 แถว | ยอดคงคลังรวม 715,496.619 (เดิม 5 พ.ย.: 754,934.519)\n• คลัง SLoc 0022 (งบ I,P): 2,375 แถว | ยอดคงคลังรวม 2,269,699.586 (เดิม 5 พ.ย.: 2,251,933.896)\n• ขนาดไฟล์ js/data_materials_08.js: 199.2 KB | อัปเดต Cache Busters ?v=20261120_1524',
      sourceFile: '08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด 20 พ.ย. 2569, 15:22 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f7_f8_nov20',
      timestamp: '2026-11-20 15:16:00',
      timestampTh: '20 พ.ย. 2569, 15:16 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 07 & 08 พัสดุ (20 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 07 พัสดุค้างเบิก (CN52N) และไฟล์ 08 พัสดุคงเหลือ (MB52) วันที่ 20 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลรายการพัสดุ (js/data_materials_07.js, js/data_materials_08.js) และวันที่หน้าเมนูรายการพัสดุ',
      storageFile: 'js/data_materials_07.js, js/data_materials_08.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 07 (20 พ.ย. 69, 15:06 น.): Mvt 281 จำนวน 53,872 รายการ (1,220 WBS, 533 รหัสวัสดุ) | อัปเดตไฟล์ 08 (20 พ.ย. 69, 15:08 น.): 2,375 รายการ (424 รหัสพัสดุ, 7 โรงงาน I010-I070, SLoc 0022 รวม 2,269,903.716 / หมายเหตุ: ไฟล์ 08 รอบนี้ไม่มีข้อมูล SLoc 0021)',
      details: '==========================================================================\n📦 สรุปการอัปเดตไฟล์ 07 พัสดุค้างเบิก (CN52N) & ไฟล์ 08 พัสดุคงเหลือ (MB52) | 20 พ.ย. 2569, 15:16 น.\n==========================================================================\n1) ไฟล์ 07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุดจริง: 20 พ.ย. 2569, 15:06 น. | ขนาด 4.56 MB)\n   • แถวต้นฉบับรวมหัวตาราง: 71,504 แถว -> กรองเฉพาะ Mvt 281 ได้ 53,872 รายการ (เดิม 75,804 รายการ)\n   • จำนวน WBS ที่มีพัสดุ: 1,220 งาน (เดิม 1,613 งาน) | รหัสพัสดุทั้งหมด: 533 รหัส (หมวด 1* จำนวน 500 รหัส)\n   • ปริมาณค้างเบิกรวม: 181,741.34 | ราคารวมในไฟล์: 90,319,192.96 บาท | ขนาดไฟล์ JS: 2.46 MB\n2) ไฟล์ 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุดจริง: 20 พ.ย. 2569, 15:08 น. | ขนาด 131.4 KB)\n   • แถวข้อมูล: 2,375 รายการ (เดิม 1,935 รายการ) | จับคู่พัสดุ-โรงงาน: 2,375 คู่ (เดิม 1,375 คู่)\n   • รหัสพัสดุไม่ซ้ำ: 424 รหัส (เดิม 347 รหัส) | โรงงาน: 7 แห่ง I010-I070 (เดิม 6 แห่ง)\n   • คงคลัง SLoc 0022 (งบ I,P): 2,269,903.716 (เดิม 2,251,933.896)\n   • คงคลัง SLoc 0021 (งบ C): 0 (เดิม 754,934.519 — ไฟล์ MB52 รอบนี้มีเฉพาะ SLoc 0022)\n3) อัปเดตวันที่แสดงผลไฟล์ 07, 08 และ 04 (20 พ.ย. 69) ครบทุกจุดใน js/materials.js พร้อม Cache Busters ?v=20261120_1516',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (20 พ.ย. 2569, 15:06 น.), 08 พัสดุคงเหลือ MB52.xlsx (20 พ.ย. 2569, 15:08 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f4_nov20',
      timestamp: '2026-11-20 11:42:00',
      timestampTh: '20 พ.ย. 2569, 11:42 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (20 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 20 พ.ย. 2569',
      targetSubject: 'ตารางข้อมูล WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่ไฟล์ 04',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 (20 พ.ย. 2569, 11:36 น.): สถานะ SAP เปลี่ยน 60 งาน (%เบิกพัสดุเปลี่ยน 90 งาน, %คชจ.เปลี่ยน 25 งาน) | CLSD F4: เดิม 432 -> ใหม่ 451 งาน (+19 งาน, +6,351,220.77 บาท รวม 106,038,812.00 บาท) | CLSD F2: คงที่ 31 งาน (+455,829.10 บาท รวม 6,676,514.37 บาท)',
      details: '==========================================================================\n🟣 สรุปความแตกต่าง ไฟล์ 04 WBS (ZBUDR064) | ประมวลผลเมื่อ 20 พ.ย. 2569, 11:42 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 20 พ.ย. 2569, 11:36 น., ขนาด 338.0 KB)\n• ยอดงานปิดแล้ว (CLSD F4) : เดิม 432 งาน (99,687,591.23 บาท) -> ใหม่ 451 งาน (106,038,812.00 บาท) [+19 งาน / +6,351,220.77 บาท]\n• ยอดงานสถานะ (CLSD F2) : เดิม 31 งาน (6,220,685.27 บาท) -> ใหม่ 31 งาน (6,676,514.37 บาท) [0 งาน / +455,829.10 บาท]\n• จำนวนงานที่จับคู่ตรงกัน : 2,083 / 2,083 รายการ (ดัชนีไฟล์ 04 จำนวน 2,069 รายการ)\n• จำนวนงานที่สถานะ SAP เปลี่ยนแปลง : 60 งาน (สถานะเต็มเปลี่ยน 70 งาน)\n• จำนวนงานที่ % เบิกพัสดุ เปลี่ยน : 90 งาน | % เบิก คชจ. เปลี่ยน : 25 งาน | คชจ.หน้างานเปลี่ยน : 25 งาน\n• สรุปกลุ่มการเปลี่ยนสถานะ SAP (60 งาน):\n  - TECO D2 -> CLSD F4 : 15 งาน | REL C1 -> TECO D2 : 13 งาน | REL C3 -> TECO D2 : 10 งาน | REL D1 -> TECO D2 : 10 งาน\n  - REL C3 -> CLSD F4 : 2 งาน | TECO D2 -> REL D1 : 2 งาน | CLSD F2 -> CLSD F4 : 1 งาน | REL C1 -> CLSD F4 : 1 งาน\n  - REL C1 -> REL D1 : 1 งาน | REL C2 -> REL C9 : 1 งาน | REL C3 -> REL C1 : 1 งาน | REL C9 -> TECO D2 : 1 งาน | REL D1 -> REL C1 : 1 งาน | TECO D2 -> CLSD F2 : 1 งาน\n• ตัวอย่างรายการที่สถานะเปลี่ยน (มูลค่า AUC สูงสุด):\n  1) P-TDD02.3-I-KKHIA.0010 (กฟส.โคกขาม): REL C3 -> TECO D2 (AUC 1,526,324.23 บาท)\n  2) I-68-I-DMTA8.IQ.1014 (กฟส.ด่านมะขามเตี้ย): TECO D2 -> CLSD F4 (AUC 1,432,210.10 บาท)\n  3) I-68-I-SMN69.JA.2205 (กฟจ.สมุทรสาคร): REL C1 -> REL D1 (AUC 1,286,664.20 บาท)\n  4) I-68-I-SPIE8.IQ.1012 (กฟจ.สุพรรณบุรี): TECO D2 -> CLSD F4 (AUC 1,114,896.99 บาท)\n  5) C-67-I-OMNSR.0154.02.1 (กฟส.อ้อมน้อย): TECO D2 -> CLSD F4 (AUC 866,995.16 บาท)\n',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 20 พ.ย. 2569, 11:36 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_solid_purple_fullscreen_btn',
      timestamp: '2026-11-20 10:06:00',
      timestampTh: '20 พ.ย. 2569, 10:06 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีปุ่มขยายเต็มจอเป็นสีม่วงทึบ',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนพื้นหลังปุ่ม "ขยายเต็มจอ" (.btn-wbs-fullscreen) บนหัวตาราง WBS เป็นสีม่วงทึบแบบไล่เฉด',
      targetSubject: 'ปุ่มขยายเต็มจอตาราง WBS (.btn-wbs-fullscreen)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสีพื้นปุ่มขยายเต็มจอจากสีชมพูโปร่งแสงเป็นสีม่วงทึบไล่เฉด (#9333EA -> #6D28D9) ขอบม่วงสว่าง ตัวอักษรสีขาวคมชัด รองรับทั้ง Dark และ Light Theme',
      details: 'ปรับสไตล์ .btn-wbs-fullscreen, :hover, :active และ [data-theme="light"] ใน css/styles.css ให้เป็นสีม่วงทึบไล่เฉดเข้ากับธีม กฟภ. และสมดุลกับปุ่มสีแดงทึบข้างกัน',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_blue_cb_badge_on_clear_table_btn',
      timestamp: '2026-11-20 10:00:00',
      timestampTh: '20 พ.ย. 2569, 10:00 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีป้ายจำนวน Checkbox เป็นสีฟ้า',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนพื้นหลังป้ายจำนวน Checkbox (☑) บนปุ่มล้างตัวเลือกเป็นสีฟ้าเดียวกับ Checkbox',
      targetSubject: 'ป้ายจำนวน Checkbox บนปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ (.wbs-clear-sel-count-badge.is-cb)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนพื้นหลังป้าย ☑ จำนวน Checkbox จากสีขาวเป็นสีฟ้า (#0EA5E9 -> #0284C7) ตัวอักษรขาวให้ตรงกับสีของ Checkbox และปรับป้าย SAP เป็นสีเขียว (#059669) เพื่อแยกความต่างชัดเจน',
      details: 'อัปเดตคลาส .wbs-clear-sel-count-badge.is-cb (สีฟ้า #0284C7) และ .is-sap (สีเขียว #059669) ทั้ง Dark และ Light Theme ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_solid_red_clear_table_btn',
      timestamp: '2026-11-20 09:54:00',
      timestampTh: '20 พ.ย. 2569, 09:54 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีปุ่มล้างตารางเป็นสีแดงทึบ',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนพื้นหลังปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้" เป็นสีแดงทึบพร้อมปรับความคมชัดป้ายตัวเลข',
      targetSubject: 'ปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ (.btn-wbs-clear-table-selections)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนพื้นปุ่ม .btn-wbs-clear-table-selections จากโปร่งแสงเป็นสีแดงทึบ (#DC2626 -> #B91C1C) ตัวอักษรสีขาวคมชัด และปรับสีป้ายจำนวนด้านในให้ตัดกับพื้นสีแดงทึบทั้ง Dark และ Light Theme',
      details: 'ปรับสไตล์ .btn-wbs-clear-table-selections, .has-selection และ .wbs-clear-sel-count-badge (.is-cb พื้นขาวตัวอักษรแดง, .is-sap น้ำเงิน, .is-plan ม่วง, .is-zero พื้นเข้มโปร่งขอบขาว) ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_show_2_header_filter_counts_on_clear_btn',
      timestamp: '2026-11-20 08:51:00',
      timestampTh: '20 พ.ย. 2569, 08:51 น.',
      type: 'EDIT',
      typeBadge: 'แสดงจำนวนตัวกรอง 2 ปุ่มบนปุ่มล้างตาราง',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มป้ายแสดงจำนวนตัวเลือกจากปุ่มกรอง สถานะ SAP และ แผนปิดงาน (G-SHEET) บนปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้"',
      targetSubject: 'ปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ (#btnClearWbsTableSelections / #wbsClearTableSelCount)',
      storageFile: 'index.html, js/wbs.js, css/styles.css, js/data_history.js',
      changeSummary: 'แสดงป้ายตัวเลขแยกประเภทบนปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ ครบทั้งตัวกรองสถานะ SAP (SAP N สีฟ้า), แผนปิดงาน (แผน N สีม่วง) และ Checkbox (☑ N สีแดง) พร้อม Tooltip ระบุชื่อตัวเลือกทั้งหมดที่เลือกอยู่',
      details: 'ปรับ updateWbsFloatingSelection() ใน js/wbs.js ให้ตรวจ tableSapStatuses และ tablePlanCloseStatuses ควบคู่กับ selectedWbs เพื่อแสดงป้ายแยกประเภทใน #wbsClearTableSelCount และเพิ่มคลาส .is-cb, .is-sap, .is-plan ใน css/styles.css รองรับทั้ง Dark และ Light Theme',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_show_selected_count_on_clear_table_btn',
      timestamp: '2026-11-20 08:47:00',
      timestampTh: '20 พ.ย. 2569, 08:47 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มป้ายจำนวนที่เลือกบนปุ่มล้างตาราง',
      badgeClass: 'badge-type-edit',
      title: 'แสดงตัวเลขจำนวนงานที่เลือกจาก Checkbox บนปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้"',
      targetSubject: 'ปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ (#btnClearWbsTableSelections / #wbsClearTableSelCount)',
      storageFile: 'index.html, js/wbs.js, css/styles.css, js/data_history.js',
      changeSummary: 'เพิ่มป้ายตัวเลขจำนวนงานที่เลือก (#wbsClearTableSelCount) ต่อท้ายข้อความในปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ อัปเดตเรียลไทม์ทุกครั้งที่ติ๊ก/ปลด Checkbox หรือเปลี่ยนตัวกรอง พร้อมไฮไลต์สีแดงเด่นชัดเมื่อมีรายการที่เลือกมากกว่า 0',
      details: 'เพิ่ม span#wbsClearTableSelCount ใน index.html, อัปเดตค่าตัวเลข คลาส .has-selection และ tooltip ใน updateWbsFloatingSelection() ของ js/wbs.js และเพิ่มสไตล์ .wbs-clear-sel-count-badge รองรับทั้ง Dark และ Light Theme ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_remove_duplicate_floating_card_btn',
      timestamp: '2026-11-20 08:42:00',
      timestampTh: '20 พ.ย. 2569, 08:42 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงแถบปุ่มหัวตาราง WBS',
      badgeClass: 'badge-type-edit',
      title: 'นำปุ่ม "การ์ดเป้าหมาย" ด้านขวา (#btnToggleFloatingCard) ที่ซ้ำซ้อนออกจากแถบหัวตาราง WBS',
      targetSubject: 'แถบเครื่องมือหัวตาราง WBS (index.html)',
      storageFile: 'index.html, js/data_history.js',
      changeSummary: 'ลบปุ่ม #btnToggleFloatingCard ระหว่างปุ่มเลือกคอลัมน์กับปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ออก เหลือเฉพาะปุ่มสีฟ้า "การ์ดเป้าหมาย" (#wbsFloatingMiniPill) ด้านซ้ายและปุ่มปิด (X) บนการ์ดลอย',
      details: 'นำ element button#btnToggleFloatingCard ออกจาก index.html โดยฟังก์ชัน toggleWbsFloatingCard() ใน js/wbs.js มีการเช็ก if (tbBtn) รองรับไว้อยู่แล้ว จึงไม่กระทบการทำงานของปุ่มเปิด-ปิดการ์ดเป้าหมาย',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_keep_wbs_checkbox_on_table_header_filters',
      timestamp: '2026-11-20 08:40:00',
      timestampTh: '20 พ.ย. 2569, 08:40 น.',
      type: 'EDIT',
      typeBadge: 'ปรับพฤติกรรม Checkbox ในตาราง WBS',
      badgeClass: 'badge-type-edit',
      title: 'คงค่าการเลือก Checkbox ไว้เมื่อเปลี่ยนตัวกรองหัวคอลัมน์ สถานะ SAP และ แผนปิดงาน (G-SHEET)',
      targetSubject: 'ตาราง WBS — ปุ่มตัวกรองหัวคอลัมน์ สถานะ SAP (tableSapStatuses) และ แผนปิดงาน (tablePlanCloseStatuses)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ปรับ getWbsFilterSignature() และ renderWbsTab() ให้ไม่ล้างรายการ Checkbox ที่ผู้ใช้ติ๊กไว้เมื่อเปลี่ยนค่าหรือกดล้างตัวกรอง 2 ปุ่มบนหัวตาราง (สถานะ SAP และ งวดบัญชี แผนปิดงาน) ทำให้ติ๊กเลือกงานสะสมข้ามหลายสถานะ/งวดบัญชีได้',
      details: 'เพิ่มพารามิเตอร์ includeTableHeaderFilters ใน getWbsFilterSignature(includeTableHeaderFilters = true) ของ js/wbs.js โดยให้ renderWbsTab() เทียบ wbsState.lastFilterSignature กับ getWbsFilterSignature(false) (ไม่รวม tableSapStatuses และ tablePlanCloseStatuses) ส่วนการตรวจสอบเรนเดอร์ซ้ำใน _lastRenderedWbsSig ยังคงใช้ getWbsFilterSignature(true) ครบถ้วน และอัปเดต scheduleWbsGlobalSync() ให้สอดคล้องกัน',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f4_nov18',
      timestamp: '2026-11-18 08:26:00',
      timestampTh: '18 พ.ย. 2569, 08:26 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (18 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 18 พ.ย. 2569',
      targetSubject: 'ตารางข้อมูล WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่ไฟล์ 04',
      storageFile: 'js/data_wbs.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 (18 พ.ย. 2569, 08:22 น.): สถานะ SAP เปลี่ยน 128 งาน (%เบิกพัสดุเปลี่ยน 127 งาน, %คชจ.เปลี่ยน 37 งาน) | CLSD F4: เดิม 386 -> ใหม่ 432 งาน (+46 งาน, +8,202,680.77 บาท รวม 99,687,591.23 บาท) | CLSD F2: เดิม 37 -> ใหม่ 31 งาน (-6 งาน)',
      details: '==========================================================================\n🟣 สรุปความแตกต่าง ไฟล์ 04 WBS (ZBUDR064) | ประมวลผลเมื่อ 18 พ.ย. 2569, 08:26 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 18 พ.ย. 2569, 08:22 น., ขนาด 338.2 KB)\n• ยอดงานปิดแล้ว (CLSD F4) : เดิม 386 งาน (91,484,910.46 บาท) -> ใหม่ 432 งาน (99,687,591.23 บาท) [+46 งาน / +8,202,680.77 บาท]\n• ยอดงานสถานะ (CLSD F2) : เดิม 37 งาน (6,771,278.34 บาท) -> ใหม่ 31 งาน (6,220,685.27 บาท) [-6 งาน / -550,593.07 บาท]\n• จำนวนงานที่จับคู่ตรงกัน : 2,083 / 2,083 รายการ (ดัชนีไฟล์ 04 จำนวน 2,069 รายการ)\n• จำนวนงานที่สถานะ SAP เปลี่ยนแปลง : 128 งาน (สถานะเต็มเปลี่ยน 139 งาน)\n• จำนวนงานที่ % เบิกพัสดุ เปลี่ยน : 127 งาน | % เบิก คชจ. เปลี่ยน : 37 งาน | คชจ.หน้างานเปลี่ยน : 37 งาน\n• สรุปกลุ่มการเปลี่ยนสถานะ SAP (128 งาน):\n  - REL D1 -> TECO D2 : 28 งาน | TECO D2 -> CLSD F4 : 25 งาน | REL C1 -> TECO D2 : 13 งาน | REL C3 -> TECO D2 : 11 งาน\n  - TECO D2 -> TECO D3 : 10 งาน | TECO D3 -> CLSD F4 : 9 งาน | CLSD F2 -> CLSD F4 : 8 งาน | REL C3 -> REL D1 : 6 งาน\n  - REL C1 -> REL D1 : 4 งาน | REL C1 -> REL C4 : 2 งาน | REL C3 -> REL C1 : 2 งาน | REL D1 -> CLSD F4 : 2 งาน | TECO D2 -> CLSD F2 : 2 งาน\n  - REL C1 -> CLSD F4 : 1 งาน | REL C1 -> REL C3 : 1 งาน | REL C2 -> REL D1 : 1 งาน | REL C5 -> TECO D2 : 1 งาน | REL D1 -> REL C1 : 1 งาน | TECO F0 -> CLSD F4 : 1 งาน\n• ตัวอย่างรายการที่สถานะเปลี่ยน (มูลค่า AUC สูงสุด):\n  1) I-68-I-KKHXX.IS.1007 (กรย.): TECO D2 -> TECO D3 (AUC 8,071,334.05 บาท)\n  2) I-68-I-TRYB8.IQ.1005 (กฟส.ไทรโยค): REL C3 -> TECO D2 (AUC 2,446,183.88 บาท)\n  3) I-69-I-SAPME.MC.0001 (กฟส.สามพราน): REL D1 -> CLSD F4 (AUC 2,342,344.66 บาท)\n  4) I-68-I-DMT69.JA.2204 (กฟส.ด่านมะขามเตี้ย): REL D1 -> TECO D2 (AUC 1,952,814.75 บาท)\n  5) I-68-I-DACE8.IQ.1003 (กฟส.ด่านช้าง): REL D1 -> TECO D2 (AUC 1,503,682.66 บาท)\n',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 18 พ.ย. 2569, 08:22 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_rename_job_denom_tag_to_base_total',
      timestamp: '2026-11-13 14:16:00',
      timestampTh: '13 พ.ย. 2569, 14:16 น.',
      type: 'EDIT',
      typeBadge: 'ปรับข้อความวงเล็บสูตร % จำนวนงาน',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนข้อความป้ายวงเล็บตัวหารฝั่งจำนวนงานจาก (งานรวม) เป็น (รวมเดิม)',
      targetSubject: 'กล่องสูตรคำนวณ % ปิดจำนวนงาน (#wbsKpiJobFormulaBox)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนข้อความป้ายวงเล็บในแถว %+SAP, (%+ที่เลือก) และ %ใหม่ ฝั่งจำนวนงานจาก (งานรวม) เป็น (รวมเดิม) เพื่อสื่อความหมายสอดคล้องกับการใช้ยอดรวมฐานเดิม',
      details: 'แก้ไขค่า updJobTag ใน syncWbsSideKpiCard() ของ js/wbs.js จาก (งานรวม) เป็น (รวมเดิม)',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_add_update_word_to_wbs_kpi_dates',
      timestamp: '2026-11-13 14:10:00',
      timestampTh: '13 พ.ย. 2569, 14:10 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงข้อความวันที่ KPI',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มคำว่า Update หลังคำว่า SAP และ AUC ก่อนวันเวลาบนหัวการ์ดภาพรวม WBS',
      targetSubject: 'หัวการ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsKpiSapDateText, #wbsKpiAucDateText)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ปรับข้อความเป็น "สถานะ SAP Update 13/11/69 10:14 น. | มูลค่า AUC Update 13/11/69 10:25 น." และปรับขนาดฟอนต์ 0.69rem เพื่อให้แสดงครบในบรรทัดเดียวอย่างพอดี',
      details: 'แก้ไขข้อความใน #wbsKpiSapDateText และ #wbsKpiAucDateText ของ js/wbs.js และปรับ font-size ใน css/styles.css จาก 0.74rem เป็น 0.69rem',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_add_denom_base_update_tags_in_formula_box',
      timestamp: '2026-11-13 14:08:00',
      timestampTh: '13 พ.ย. 2569, 14:08 น.',
      type: 'EDIT',
      typeBadge: 'ระบุ (เดิม)/(update) ในสูตร %',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มวงเล็บระบุที่มาของตัวหาร (เดิม) / (update) / (งานรวม) ในกล่องสูตรคำนวณ % 3 รายการ',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsKpiValFormulaBox, #wbsKpiJobFormulaBox)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มป้ายวงเล็บระบุท้ายตัวหารในแต่ละแถวของกล่องสูตรคำนวณ % ทั้งฝั่งมูลค่า (เดิม) / (update) และฝั่งจำนวนงาน (เดิม) / (งานรวม) เพื่อให้อ่านแยกได้ทันทีว่าแต่ละ % เทียบกับฐานเดิมหรือยอดรวมอัปเดตใหม่',
      details: 'เพิ่ม .formula-denom-tag ใน syncWbsSideKpiCard() ของ js/wbs.js โดยคำนวณ updValTag ((update)/(รวมเดิม)) และ updJobTag ((update)/(งานรวม)) อัตโนมัติ พร้อมเพิ่มสไตล์สี .is-base / .is-upd ทั้ง Dark และ Light Theme ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_single_line_wbs_kpi_dates_with_time',
      timestamp: '2026-11-13 13:58:00',
      timestampTh: '13 พ.ย. 2569, 13:58 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงวันเวลาบนหัวการ์ด KPI',
      badgeClass: 'badge-type-edit',
      title: 'จัดวางวันที่สถานะ SAP และมูลค่า AUC บนหัวการ์ดภาพรวม WBS ให้อยู่บรรทัดเดียวพร้อมแสดงเวลาจริง',
      targetSubject: 'หัวการ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsKpiSapDateText, #wbsKpiAucDateText)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนการจัดวาง .wbs-kpi-card-dates-stack จาก 2 บรรทัดเป็นบรรทัดเดียวกัน (row) พร้อมย่อข้อความและเพิ่มเวลาแก้ไขจริงของไฟล์ 04 และ 06 เป็น "สถานะ SAP 13/11/69 10:14 น. | มูลค่า AUC 13/11/69 10:25 น."',
      details: 'ปรับ .wbs-kpi-card-dates-stack ใน js/wbs.js เป็น flex-direction: row และเพิ่มเวลาจากไฟล์จริง (ไฟล์ 04: 10:14 น., ไฟล์ 06: 10:25 น.) พร้อมปรับขนาดฟอนต์เป็น 0.74rem และเพิ่ม .wbs-kpi-date-sep ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_wbs_kpi_formula_3_rows',
      timestamp: '2026-11-13 13:04:00',
      timestampTh: '13 พ.ย. 2569, 13:04 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงกล่องสูตรคำนวณ %',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขการแสดงตัวเลขมูลค่า/จำนวนงานในกล่องคำนวณ % เป็นรูปแบบ 3 รายการ (%เดิม, %+SAP, %ใหม่)',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsKpiValFormulaBox, #wbsKpiJobFormulaBox)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'จัดรูปแบบกล่องวิธีคำนวณใต้หลอด % ปิดงานมูลค่า AUC และ % ปิดจำนวนงาน ให้อ่านง่ายเป็น 3 แถวเรียงคอลัมน์ (%เดิม, %+SAP, %ใหม่ พร้อม %+ที่เลือก เมื่อมีการติ๊ก Checkbox) แสดงทั้งตัวตั้ง ÷ ตัวหาร (ลบ./งาน) และผลลัพธ์ % ครบถ้วน และแก้ไขเครื่องหมาย + ซ้อน',
      details: 'ปรับปรุงส่วน 6.5 ใน syncWbsSideKpiCard() ของ js/wbs.js ใช้ .formula-grid / .formula-grid-row จัดตำแหน่ง 3 คอลัมน์ (ป้ายหัวข้อ | ตัวตั้ง ÷ ตัวหาร ลบ./งาน | = XX.XX%) พร้อม Tooltip แสดงมูลค่าบาทเต็ม และเพิ่มสไตล์ Dark/Light Theme ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_wbs_kpi_formula_3_rows',
      timestamp: '2026-11-13 13:04:00',
      timestampTh: '13 พ.ย. 2569, 13:04 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงกล่องสูตรคำนวณ %',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขการแสดงตัวเลขมูลค่า/จำนวนงานในกล่องคำนวณ % เป็นรูปแบบ 3 รายการ (%เดิม, %+SAP, %ใหม่)',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsKpiValFormulaBox, #wbsKpiJobFormulaBox)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'จัดรูปแบบกล่องวิธีคำนวณใต้หลอด % ปิดงานมูลค่า AUC และ % ปิดจำนวนงาน ให้อ่านง่ายเป็น 3 แถวเรียงคอลัมน์ (%เดิม, %+SAP, %ใหม่ พร้อม %+ที่เลือก เมื่อมีการติ๊ก Checkbox) แสดงทั้งตัวตั้ง ÷ ตัวหาร (ลบ./งาน) และผลลัพธ์ % ครบถ้วน และแก้ไขเครื่องหมาย + ซ้อน',
      details: 'ปรับปรุงส่วน 6.5 ใน syncWbsSideKpiCard() ของ js/wbs.js ใช้ .formula-grid / .formula-grid-row จัดตำแหน่ง 3 คอลัมน์ (ป้ายหัวข้อ | ตัวตั้ง ÷ ตัวหาร ลบ./งาน | = XX.XX%) พร้อม Tooltip แสดงมูลค่าบาทเต็ม และเพิ่มสไตล์ Dark/Light Theme ใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_optimize_app_performance_lag',
      timestamp: '2026-11-13 11:59:00',
      timestampTh: '13 พ.ย. 2569, 11:59 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงประสิทธิภาพลดอาการหน่วงช้า',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขอาการโปรแกรมหน่วงช้าทั้งระบบ (แคชตัวกรอง WBS, โหลดตารางแบบ Chunked, Lazy Render ตามแท็บ, ลดภาระ GPU Blur)',
      targetSubject: 'ระบบหลักทุกแท็บ (#tab-dashboard, #tab-wbs, #tab-materials, css/styles.css)',
      storageFile: 'js/wbs.js, js/app.js, js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ลดภาระ CPU/DOM/GPU ลงอย่างมาก โดยแคชผลการกรอง WBS จาก 5 รอบเหลือ 1 รอบต่อการเรนเดอร์ แสดงตาราง 2,083 แถวแบบทยอยสร้างทีละชุดไม่ค้างหน้าจอ ข้ามการเรนเดอร์แท็บที่ไม่ได้เปิดอยู่ พักแอนิเมชัน Canvas/CSS เมื่อย้ายแท็บหรือพับหน้าต่าง และถอด backdrop-filter blur ที่ซ้อนทับตารางขนาดใหญ่',
      details: '1) js/wbs.js: เพิ่ม _wbsFilterCache ให้ getFilteredWbsData() สแกนฐานข้อมูลครั้งเดียวและดึงชุดย่อยต่อจาก baseFiltered, เพิ่ม lazy-defer เมื่อ #tab-wbs ไม่ได้เปิด, ปรับ renderWbsTable() เป็น Progressive Chunked Rendering (80 แถวแรกทันที + 280 แถว/เฟรมผ่าน requestAnimationFrame), แยก sortWbsTable() ให้เรียงและวาดเฉพาะตาราง, ดีบาวน์ searchInput 210ms และป้องกัน render ซ้ำซ้อนกับ app.js\n2) js/app.js: เพิ่มระบบ _dirtyTabs ใน renderAll() เพื่อข้ามการวาดแท็บ Analytics/Table/Warning/Workflow ที่ซ่อนอยู่และค่อยวาดเมื่อสลับแท็บ, หยุด BarSparkleManager RAF loop เมื่อไม่อยู่ที่แท็บภาพรวมหรือ document.hidden, ดีบาวน์ resize event\n3) js/materials.js: เลื่อนการสร้างดัชนีพัสดุ 75,804 แถว (updateMaterialsNavBadge) ไปทำช่วง requestIdleCallback\n4) css/styles.css: หยุด animation ในแท็บที่ไม่ active, ปิด backdrop-filter บนการ์ด/แถบเครื่องมือ/ตาราง, ปิด blur-drift keyframe ต่อเนื่องบนหัวแถบตัวกรอง และเพิ่ม contain: layout style บนแถวตาราง',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขโปรแกรม หน่วงช้า)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_toggle_wbs_kpi_pct_formula_box',
      timestamp: '2026-11-13 11:48:00',
      timestampTh: '13 พ.ย. 2569, 11:48 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มปุ่มเปิด-ปิดสูตรคำนวณ %',
      badgeClass: 'badge-type-edit',
      title: 'สร้างปุ่มเปิด-ปิดการแสดงมูลค่าและวิธีคำนวณ % ปิดงานมูลค่า AUC และ % ปิดจำนวนงาน',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#btnToggleWbsKpiFormula)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มปุ่ม 🧮 ดูวิธีคำนวณ / ซ่อนคำนวณ สำหรับสลับเปิด-ปิดกล่องแสดงตัวเลขตัวตั้ง/ตัวหารและสูตรเทียบฐานใหม่ใต้หลอด % ปิดงานมูลค่า AUC และ % ปิดจำนวนงาน',
      details: 'เพิ่มฟังก์ชัน window.toggleWbsKpiFormula() และปุ่ม #btnToggleWbsKpiFormula ข้างหัวข้อ % ปิดงานมูลค่า AUC ใน js/wbs.js พร้อมบันทึกสถานะลง localStorage (AUC_WBS_KPI_SHOW_FORMULA_V1) และอัปเดตกล่อง #wbsKpiValFormulaBox และ #wbsKpiJobFormulaBox แบบเรียลไทม์ตามตัวกรอง เกณฑ์วัด และ Checkbox ที่เลือก',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_add_plus_sign_sap_and_selected_closed_kpi',
      timestamp: '2026-11-13 11:36:00',
      timestampTh: '13 พ.ย. 2569, 11:36 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงการแสดงผลตัวเลข KPI',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มเครื่องหมาย + หน้ามูลค่าและจำนวนงานที่เพิ่มขึ้นในแถว + SAP และ + ที่เลือก บนการ์ดภาพรวม WBS',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsKpiSapClosedDetail, #wbsKpiSapClosedJobs)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่มเครื่องหมาย + นำหน้าตัวเลขมูลค่า (เช่น +15.00 ลบ.) และจำนวนงาน (เช่น +57 งาน) ในแถว + SAP และ + ที่เลือก เพื่อสื่อชัดเจนว่าเป็นยอดที่เพิ่มขึ้นจากฐานเดิม',
      details: 'ปรับ syncWbsSideKpiCard() ใน js/wbs.js เพิ่ม prefix เครื่องหมาย + เมื่อ clsdSapAuc > 0, clsdSapCount > 0, selectedCheckboxAuc > 0 และ selectedCheckboxCount > 0 สำหรับ #wbsKpiSapClosedDetail, #wbsKpiSapClosedJobs, #wbsKpiSelectedClosedDetail และ #wbsKpiSelectedClosedJobs',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_crit4_clsd_f2_side_kpi_card',
      timestamp: '2026-11-13 11:07:00',
      timestampTh: '13 พ.ย. 2569, 11:07 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขบั๊กเกณฑ์ข้อ 4 (CLSD F2)',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขการ์ดภาพรวมซ้าย (syncWbsSideKpiCard) ให้นับและแสดง + SAP (CLSD F2) สำหรับเกณฑ์ข้อ 4 งบ C02.2 ปี 69',
      targetSubject: 'การ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้าย (#wbsExecutiveDonutKpiCard) ในแท็บ WBS',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'แก้บั๊ก syncWbsSideKpiCard() ที่เดิมอ่านค่า wbsState.selectedCriteria (ว่าง) จนตกไปแสดง + SAP (CLSD F4): 0 งาน ให้ดึงเกณฑ์วัดจากตัวกรองหลักและนับ CLSD F2 (28 งาน, 5.74 ลบ.) สำหรับข้อ 4 อย่างถูกต้อง',
      details: 'ปรับการดึงค่า currentCrit ใน syncWbsSideKpiCard() (js/wbs.js) ให้ตรวจสอบจาก window.state.filters.criteria / selectedCriteria และ #filterCriteria เพื่อแยกเกณฑ์ข้อ 4 (CLSD F2: 28 งาน, 5,736,396.76 บาท) ออกจากเกณฑ์ข้อ 1, 2, 3, 5 (CLSD F4) ได้ตรงกับการ์ดเปรียบเทียบทางขวาและตาราง WBS รวมถึงคำนวณ % ปิดงานมูลค่า AUC, % ปิดจำนวนงาน และตำแหน่งรถวิ่งให้สอดคล้องกันทั้งหมด',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_move_floating_mini_pill_to_toolbar',
      timestamp: '2026-11-13 10:56:00',
      timestampTh: '13 พ.ย. 2569, 10:56 น.',
      type: 'EDIT',
      typeBadge: 'ปรับตำแหน่งปุ่มการ์ดเป้าหมาย',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายปุ่ม #wbsFloatingMiniPill (การ์ดเป้าหมาย) ไปไว้บนแถบด้านบนข้างป้ายเกณฑ์วัด',
      targetSubject: 'ปุ่มย่อการ์ดเป้าหมาย (#wbsFloatingMiniPill) ในแท็บ WBS',
      storageFile: 'index.html, css/styles.css, js/data_history.js',
      changeSummary: 'ย้ายปุ่ม 🎯 การ์ดเป้าหมาย (#wbsFloatingMiniPill) จากมุมซ้ายบนของตารางไปวางบนแถบ .wbs-table-top-meta-bar ข้างป้ายเกณฑ์วัด เพื่อไม่ให้บังหัวคอลัมน์ รหัส WBS',
      details: 'ย้ายองค์ประกอบ #wbsFloatingMiniPill ออกจากภายในคอนเทนเนอร์ตารางไปอยู่ด้านข้าง #wbsTableActiveCriteria ใน .wbs-table-top-meta-bar และปรับ CSS .wbs-floating-mini-pill จาก position: absolute (left:28px, top:8px) เป็น position: relative ให้เรียงในแถบเครื่องมือด้านบนได้พอดีทั้งโหมดปกติและเต็มจอ',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f06_nov13_1030',
      timestamp: '2026-11-13 10:30:00',
      timestampTh: '13 พ.ย. 2569, 10:30 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 CN41 (13 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 13 พ.ย. 2569',
      targetSubject: 'คอลัมน์มูลค่า AUC (cn41ActualCost, cn41CostInc) & วันที่อัปเดตไฟล์ 06',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 06 (13 พ.ย. 2569, 10:25 น.): มูลค่า AUC เปลี่ยน 3 งาน (เพิ่ม 1 / ลด 2) | มูลค่า AUC รวมเดิม 674,581,358.28 -> ใหม่ 674,579,954.28 บาท (-1,404.00 บาท)',
      details: '==========================================================================\n🔵 สรุปความแตกต่าง ไฟล์ 06 WBS CN41 (มูลค่า AUC) | ประมวลผลเมื่อ 13 พ.ย. 2569, 10:30 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด: 13 พ.ย. 2569, 10:25 น., ขนาด 159.1 KB)\n• มูลค่า AUC รวมทั้งหมด : เดิม 674,581,358.28 บาท -> ใหม่ 674,579,954.28 บาท (-1,404.00 บาท)\n• เทียบฐานวันเริ่มบัญชี 14 ต.ค. 69 (ไฟล์ 05 = 643,241,099.93 บาท) : เพิ่มขึ้นสะสมสุทธิ +31,338,854.35 บาท\n• ยอดงานปิดแล้ว (CLSD F4 - 386 งาน) : 91,484,910.46 บาท\n• จำนวนงานที่มูลค่า AUC เปลี่ยนแปลง : 3 งาน (เพิ่มขึ้น 1 งาน, ลดลง 2 งาน)\n  1) I-68-I-UTOE8.IQ.1019 (กฟส.อู่ทอง, REL D1): 729,448.62 -> 717,885.82 (-11,562.80 บาท) | OSปป.บ.เขาดิน ม.1 ต.สระแก้ว\n  2) I-68-I-UTOE8.IQ.1015 (กฟส.อู่ทอง, REL D1): 443,106.17 -> 454,668.97 (+11,562.80 บาท) | OSปป.บ.ปากคลอง ม.2 ต.สระแก้ว\n  3) C-69-I-KTNSR.0079.01.1 (กฟส.กระทุ่มแบน, TECO D2): 69,683.65 -> 68,279.65 (-1,404.00 บาท) | บริษัท เอสเอ็นซีเอช เอ็นจิเนียริ่ง แอนด์\n',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด 13 พ.ย. 2569, 10:25 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_nov13_1029',
      timestamp: '2026-11-13 10:29:00',
      timestampTh: '13 พ.ย. 2569, 10:29 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (13 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 13 พ.ย. 2569',
      targetSubject: 'สถานะ SAP, งบประมาณ, ค่าใช้จ่ายจริง และ % การเบิกจ่าย (js/data_wbs.js)',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/data_history.js',
      changeSummary: 'อัปเดตไฟล์ 04 (13 พ.ย. 2569, 10:14 น.): สถานะ SAP เปลี่ยน 19 งาน (%เบิกพัสดุเปลี่ยน 7 งาน, %คชจ.เปลี่ยน 3 งาน) | CLSD F4: เดิม 374 -> ใหม่ 386 งาน (+12 งาน, +3,276,447.09 บาท รวม 91,484,910.46 บาท)',
      details: '==========================================================================\n🟣 สรุปความแตกต่าง ไฟล์ 04 WBS (ZBUDR064) | ประมวลผลเมื่อ 13 พ.ย. 2569, 10:29 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 13 พ.ย. 2569, 10:14 น., ขนาด 338.1 KB)\n• ยอดงานปิดแล้ว (CLSD F4) : เดิม 374 งาน (88,208,463.37 บาท) -> ใหม่ 386 งาน (91,484,910.46 บาท) [+12 งาน / +3,276,447.09 บาท]\n• จำนวนงานที่สถานะ SAP เปลี่ยนแปลง : 19 งาน (สถานะเต็มเปลี่ยน 20 งาน)\n• จำนวนงานที่ % เบิกพัสดุ เปลี่ยน : 7 งาน | % เบิก คชจ. เปลี่ยน : 3 งาน | คชจ.หน้างานเปลี่ยน : 3 งาน\n• สรุปกลุ่มการเปลี่ยนสถานะ SAP (19 งาน):\n  - TECO D2 -> CLSD F4 : 8 งาน | CLSD F2 -> CLSD F4 : 2 งาน | REL C1 -> CLSD F4 : 1 งาน | TECO D3 -> CLSD F4 : 1 งาน\n  - REL C1 -> REL D1 : 1 งาน | REL C1 -> TECO D2 : 1 งาน | REL C3 -> REL D1 : 1 งาน | REL C3 -> TECO D2 : 1 งาน\n  - REL D1 -> TECO D2 : 1 งาน | REL D2 -> TECO D2 : 1 งาน | TECO D2 -> CLSD F2 : 1 งาน\n• ตัวอย่างรายการที่สถานะเปลี่ยน (มูลค่าสูงสุด):\n  1) I-69-I-SAPME.MC.0001 (กฟส.สามพราน): REL C1 -> REL D1 (AUC 2,342,344.66 บาท)\n  2) C-67-I-PMNSR.0077.02.1 (กฟส.พุทธมณฑล): CLSD F2 -> CLSD F4 (AUC 2,110,455.27 บาท)\n  3) I-67-I-NPM68.HB.2202 (กฟจ.นครปฐม): REL C1 -> TECO D2 (AUC 1,373,474.15 บาท)\n  4) I-68-I-NYCA9.IQ.1021 (กฟส.หนองหญ้าไซ): REL C3 -> REL D1 (AUC 1,062,316.52 บาท)\n  5) I-68-I-SMGA8.IQ.1020 (กฟส.สามชุก): REL D1 -> TECO D2 (AUC 578,856.61 บาท)\n',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 13 พ.ย. 2569, 10:14 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_readonly_github_btn_on_github_pages',
      timestamp: '2026-11-13 10:20:00',
      timestampTh: '13 พ.ย. 2569, 10:20 น.',
      type: 'EDIT',
      typeBadge: 'โหมดแสดงผลอย่างเดียวบนเว็บ GitHub',
      badgeClass: 'badge-type-edit',
      title: 'ตั้งค่าปุ่ม Update to Github บน GitHub Pages เป็นโหมดแสดงสถานะอย่างเดียว',
      targetSubject: 'ปุ่ม #btnUpdateGithubDesktop บน https://suphasekc3-ops.github.io/C3-auc-dashboard/',
      storageFile: 'js/app.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เมื่อเปิดหน้าเว็บผ่าน GitHub Pages (github.io) ปุ่ม Update to Github จะแสดงชื่อและวันที่-เวลาอัปเดตล่าสุดให้อ่านอย่างเดียว ไม่สามารถกดสั่ง Sync ได้',
      details: 'เพิ่มฟังก์ชัน isGitHubPagesReadonlyHost() ใน js/app.js เพื่อตรวจสอบโดเมน หากเปิดบน *.github.io หรือโดเมนสาธารณะ (ไม่ใช่ file://, localhost, 127.0.0.1) ระบบจะตั้ง data-readonly="true", ถอด onclick, เปลี่ยนเคอร์เซอร์เป็น default และข้ามการทำงานใน triggerUpdateToGithubDesktop() โดยคงหน้าตาและวัน-เวลาอัปเดตไว้ครบถ้วน',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_persistent_github_sync_toast_with_close_btn',
      timestamp: '2026-11-13 10:13:00',
      timestampTh: '13 พ.ย. 2569, 10:13 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงแจ้งเตือน GitHub',
      badgeClass: 'badge-type-edit',
      title: 'ให้กล่องแจ้งเตือนผล Update to Github แสดงค้างไว้จนกว่าจะกดปุ่มปิด',
      targetSubject: 'ฟังก์ชัน showToast() และผลลัพธ์ของปุ่ม Update to Github',
      storageFile: 'js/app.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มโหมด persistent ใน showToast() พร้อมปุ่ม "ปิด ✕" เพื่อให้ข้อความผลลัพธ์หลังอัปเดต GitHub แสดงค้างไว้จนกว่าผู้ใช้จะกดปิดเอง',
      details: 'ปรับ showToast(msg, type, options) ให้รองรับ options.persistent และ options.tag ใน js/app.js โดยเมื่อกดปุ่ม #btnUpdateGithubDesktop ข้อความสถานะมุมขวาล่างจะไม่หายไปเองหลัง 3.5 วินาที และแสดงปุ่ม .toast-close-btn ("ปิด ✕") ให้คลิกปิดเมื่ออ่านจบ พร้อมเพิ่มสไตล์ปุ่มปิดใน css/styles.css',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_remove_presentation_pointer_button',
      timestamp: '2026-11-13 09:59:00',
      timestampTh: '13 พ.ย. 2569, 09:59 น.',
      type: 'EDIT',
      typeBadge: 'ลบปุ่มพอยเตอร์บน Header',
      badgeClass: 'badge-type-edit',
      title: 'นำปุ่มพอยเตอร์ (#presenterPointerWidget) ออกจากแถบ Header',
      targetSubject: 'แถบ Header Actions (#presenterPointerWidget)',
      storageFile: 'index.html, js/data_history.js',
      changeSummary: 'ลบปุ่มพอยเตอร์ เมนูตัวเลือกรูปแบบเคอร์เซอร์ และการโหลด js/presentation_pointer.js ออกจาก index.html',
      details: 'นำโครงสร้าง HTML ของ #presenterPointerWidget (#btnTogglePointerMenu และ #presenterPointerMenu) พร้อมแท็ก <script src="js/presentation_pointer.js"> ออกจากหน้า index.html เพื่อลดความรกของแถบเมนูด้านบน โดยคงไฟล์ js/presentation_pointer.js ไว้ในโฟลเดอร์หากต้องการนำกลับมาใช้ในภายหลัง',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_rename_btn_update_to_github_and_timestamp',
      timestamp: '2026-11-13 09:00:00',
      timestampTh: '13 พ.ย. 2569, 09:00 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุงปุ่ม GitHub',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนชื่อปุ่ม Update to Github พร้อมแสดงวัน-เวลาที่อัปเดตล่าสุดอัตโนมัติ',
      targetSubject: 'ปุ่ม Navbar (#btnUpdateGithubDesktop) & ระบบ Auto GitHub Sync',
      storageFile: 'index.html, js/app.js, scratch/sync_to_github.ps1',
      changeSummary: 'เปลี่ยนข้อความปุ่มบน Navbar เป็น "Update to Github" และเพิ่มบรรทัดแสดงวันที่-เวลาที่อัปเดตล่าสุดอัตโนมัติ',
      details: 'ปรับโครงสร้างปุ่ม #btnUpdateGithubDesktop เป็น 2 บรรทัด (#githubBtnTitle แสดง "Update to Github" และ #githubLastUpdateText แสดง "อัปเดตล่าสุด: ...") พร้อมปรับ js/app.js เพิ่ม initGithubLastUpdateBadge() ซิงค์ค่าจาก localStorage และให้ scratch/sync_to_github.ps1 ฝังวัน-เวลาอัปเดตลงใน index.html ทั้งสองโฟลเดอร์อัตโนมัติทุกครั้งที่มีการ Commit & Push',
      sourceFile: 'คำสั่งผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_hide_github_update_modal_silent_bg',
      timestamp: '2026-11-13 08:55:00',
      timestampTh: '13 พ.ย. 2569, 08:55 น.',
      type: 'EDIT',
      typeBadge: 'ซ่อนป๊อปอัป GitHub Modal & รันเบื้องหลัง',
      badgeClass: 'badge-type-edit',
      title: 'ซ่อนหน้าต่างป๊อปอัป #updateGithubModal เมื่อกดปุ่ม Update 00AI to GitHub Desktop และเริ่มรันเซิร์ฟเวอร์เบื้องหลัง localhost:8089 ให้ทำงานต่อเนื่อง',
      targetSubject: 'ฟังก์ชัน triggerUpdateToGithubDesktop ใน js/app.js, เซิร์ฟเวอร์ scratch/serve.ps1 และ index.html',
      storageFile: 'js/app.js, index.html, js/data_history.js',
      changeSummary: 'ปรับให้เมื่อกดปุ่ม Update 00AI to GitHub Desktop ไม่ต้องแสดงหน้าต่างป๊อปอัป #updateGithubModal กวนหน้าจอในทุกกรณี ให้ทำงานเบื้องหลังทั้งหมดและแจ้งสถานะสั้นๆ ผ่านปุ่มและ Toast แทน พร้อมเปิดเซิร์ฟเวอร์ localhost:8089 ให้ทำงานต่อเนื่อง',
      details: '1) นำคำสั่งเปิด #updateGithubModal (modal.style.display = "flex") ออกจากทุก branch ใน window.triggerUpdateToGithubDesktop (js/app.js)\n2) เปิดใช้เซิร์ฟเวอร์ scratch/serve.ps1 บน localhost:8089 เป็น Daemon ต่อเนื่องเพื่อให้การกดปุ่มบนหน้าเว็บเรียก /api/sync-github ทำงานเบื้องหลังทันทีโดยไม่ติดหน้าต่างป๊อปอัปใดๆ\n3) อัปเดต Cache Busters ใน index.html เป็น ?v=20261113_0855',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ไม่ต้องแสดงได้ไหม" (พร้อมภาพหน้าต่าง Modal Update 00AI to GitHub Desktop)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_one_click_web_github_auto_publish',
      timestamp: '2026-11-13 08:45:00',
      timestampTh: '13 พ.ย. 2569, 08:45 น.',
      type: 'CONFIG',
      typeBadge: 'ปุ่มเว็บ 1-Click Auto Push GitHub',
      badgeClass: 'badge-type-config',
      title: 'อัปเกรดปุ่ม "Update 00AI to GitHub Desktop" บนหน้าเว็บให้ส่งไฟล์ สร้าง Summary & Commit และ Push origin ขึ้นเว็บอัตโนมัติในคลิกเดียว',
      targetSubject: 'ปุ่มนำทาง GitHub (#btnUpdateGithubDesktop, #updateGithubModal), js/app.js (triggerUpdateToGithubDesktop), เซิร์ฟเวอร์เบื้องหลัง scratch/serve.ps1 และ scratch/sync_to_github.ps1',
      storageFile: 'index.html, js/app.js, scratch/serve.ps1, scratch/sync_to_github.ps1, scratch/compile_github_sync.ps1, Update_to_GitHub_Desktop.bat, js/data_history.js',
      changeSummary: 'อัปเกรดการทำงานเบื้องหลังของปุ่ม Update 00AI to GitHub Desktop บนแถบ Navbar ให้ทำงานครบทั้ง 3 ขั้นตอนอัตโนมัติ: 1) ส่งไฟล์ที่แก้ไข (robocopy ไม่รวมไฟล์สำรอง .bak/.baseline) 2) สร้างชื่อ Summary & Commit อัตโนมัติจาก Audit Log ล่าสุด 3) สั่ง git push origin main ขึ้นเว็บ GitHub Pages อัตโนมัติ (พร้อมเปิด GitHub Desktop อัตโนมัติหากต้องล็อกอินยืนยันครั้งแรก)',
      details: '1) ใน scratch/sync_to_github.ps1: เพิ่มโหมด -AutoPush และ -AsJson ใช้ robocopy คัดลอก index.html, .gitignore, js/ (ยกเว้น *.bak* *.baseline*), css/, assets/ จาก 00AI ไปยัง C3-auc-dashboard, สร้างข้อความ Summary + รายละเอียด Commit ภาษาไทยอัตโนมัติแล้วสั่ง git add/commit และรัน git push origin main (timeout 60 วินาที, fallback เปิด GitHub Desktop หากยังไม่ผ่าน auth)\n2) ใน scratch/serve.ps1: ให้ /api/sync-github เรียกใช้ sync_to_github.ps1 -AutoPush -AsJson และแก้การตอบสนอง HTTP HEAD ให้ปิด stream อย่างถูกต้อง\n3) ใน js/app.js และ index.html: ขยายเวลา timeout ของ triggerUpdateToGithubDesktop เป็น 65 วินาที, แสดงผล Toast ยืนยันการ Push ขึ้นเว็บ GitHub ทันทีโดยไม่ต้องคลิกหน้าต่างซ้ำ (และเปิด Modal เฉพาะกรณีต้องกด Push เอง/Fallback) พร้อมอัปเดต Cache Busters เป็น ?v=20261113_0845',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ปรับเปลี่ยนการ update ขึ้น https://suphasekc3-ops.github.io/C3-auc-dashboard/ โดยผมกดปุ่มเดียวตามรูป 137 แล้ว update ขึ้น web เลย โดยเบื้องหลังให้ github ทำงานแบบ auto 1. ส่งไฟล์แก้ไขแบบ Auto 2. เพิ่มชื่อ summary และ commit แบบ Auto 3. ปุ่ม push origin แบบ Auto"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_cancel_btn1_btn2_and_revert_github_sync',
      timestamp: '2026-11-13 08:35:00',
      timestampTh: '13 พ.ย. 2569, 08:35 น.',
      type: 'CONFIG',
      typeBadge: 'ยกเลิกปุ่ม 1/2 & คืนค่า GitHub',
      badgeClass: 'badge-type-config',
      title: 'ยกเลิกและลบชุดโปรแกรมปุ่มที่ 1 (เปิด SAP) และปุ่มที่ 2 (อัปเดตข้อมูล Auto) พร้อมคืนค่าปุ่ม GitHub กลับเป็นเวอร์ชันเดิม',
      targetSubject: 'สคริปต์และไฟล์ .bat ของปุ่มที่ 1, ปุ่มที่ 2 และ Update_to_GitHub_Desktop.bat / scratch/sync_to_github.ps1',
      storageFile: 'Update_to_GitHub_Desktop.bat, scratch/sync_to_github.ps1, js/data_history.js, index.html',
      changeSummary: 'ดำเนินการยกเลิกตามคำสั่งผู้ใช้งาน: ลบ 1_เปิด_SAP_ดึงข้อมูล.bat, 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat และสคริปต์ช่วยใน scratch/ ทั้งหมด รวมถึงคืนค่า Update_to_GitHub_Desktop.bat และ scratch/sync_to_github.ps1 กลับสู่เวอร์ชันเดิม (คัดลอกไฟล์และเปิด GitHub Desktop แบบปกติ ไม่มี Auto Commit)',
      details: '1) ปิดโปรเซส GUI ของปุ่ม 1/2 ที่เปิดค้างอยู่\n2) ลบ 1_เปิด_SAP_ดึงข้อมูล.bat, 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat, scratch/sap_launcher.ps1, scratch/dashboard_auto_updater.ps1, scratch/compile_auto_updater.ps1, scratch/compile_github_sync.ps1, scratch/build_updater_with_diff.ps1 และ scratch/last_update_diff_report.txt\n3) คืนค่า Update_to_GitHub_Desktop.bat และ scratch/sync_to_github.ps1 กลับเป็นสคริปต์เดิมก่อนการปรับเปลี่ยนระบบ Auto Commit (บันทึก UTF-8 with BOM 0 Parse Errors)',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ขอยกเลิก ปุ่ม1 เปิด SAP และ ปุ่ม 2 อัตเตทข้อมูลก่อน ผมจะเปลี่ยนวิธีใหม่ ในส่วนปุ่ม github ยกเลิกก่อนด้วย"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_github_auto_sync_summary_commit',
      timestamp: '2026-11-13 08:30:00',
      timestampTh: '13 พ.ย. 2569, 08:30 น.',
      type: 'CONFIG',
      typeBadge: 'อัปเดต GitHub Auto Sync & Auto Commit',
      badgeClass: 'badge-type-config',
      title: 'ปรับปรุงระบบอัปเดตขึ้น GitHub ให้ส่งไฟล์แก้ไข สร้าง Summary และ Auto Commit อัตโนมัติ รอกด Push origin ปุ่มเดียว',
      targetSubject: 'สคริปต์ส่งไฟล์ขึ้น GitHub (Update_to_GitHub_Desktop.bat, scratch/sync_to_github.ps1) และโปรแกรมปุ่มที่ 2 (scratch/dashboard_auto_updater.ps1)',
      storageFile: 'Update_to_GitHub_Desktop.bat, scratch/sync_to_github.ps1, scratch/compile_github_sync.ps1, scratch/dashboard_auto_updater.ps1, scratch/compile_auto_updater.ps1, js/data_history.js',
      changeSummary: 'ปรับปรุง Update_to_GitHub_Desktop.bat และปุ่มที่ 2 ให้ซิงค์ไฟล์แก้ไขจาก 00AI ไปยัง C3-auc-dashboard (ไม่คัดลอกไฟล์สำรอง .bak/.baseline), สร้างชื่อ Summary และรายละเอียด Commit ภาษาไทยอัตโนมัติจาก Audit Log และรายงานความแตกต่าง, สั่ง git add/commit ให้อัตโนมัติ แล้วเปิด GitHub Desktop ให้ผู้ใช้กดปุ่ม Push origin เพียงปุ่มเดียว',
      details: '1) ใน scratch/sync_to_github.ps1 (หุ้ม Pure-ASCII Base64 UTF-8 Loader + pushd ใน Update_to_GitHub_Desktop.bat): ใช้ robocopy คัดลอก index.html, .gitignore, js/ (ยกเว้น *.bak* และ *.baseline*), css/, assets/ จาก 00AI ไปยัง D:\\กรย+++\\C3-auc-dashboard\n2) ค้นหา git.exe จาก GitHub Desktop อัตโนมัติ, ตรวจสอบ git status --porcelain, ดึงข้อมูลล่าสุดจาก BASE_AUDIT_LOGS และ scratch/last_update_diff_report.txt เพื่อสร้างหัวข้อ Summary และรายละเอียด Commit เป็นภาษาไทย (UTF-8) แล้วรัน git add -A และ git commit -F อัตโนมัติ\n3) เปิด GitHub Desktop และโฟกัสที่ repository suphasekC3-OPS/C3-auc-dashboard เพื่อให้เหลือเพียงการกดปุ่ม Push origin ปุ่มเดียว\n4) เพิ่มปุ่ม "ส่งขึ้น GitHub + Auto Commit (รอกด Push ปุ่มเดียว)" ในหน้าต่าง GUI ปุ่มที่ 2 (dashboard_auto_updater.ps1) ด้วย',
      sourceFile: 'คำสั่งผู้ใช้งาน (ส่งไฟล์แก้ไข Auto ให้ GitHub + เพิ่มชื่อ Summary & Commit Auto + กด Push origin ปุ่มเดียว)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_auto_src_04_20261112_162645',
      timestamp: '2026-11-12 16:26:45',
      timestampTh: '12 พ.ย. 2569, 16:26 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 12 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลหลักและป้ายแสดงวันที่แก้ไขล่าสุดทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตไฟล์ 04 (12 พ.ย. 2569, 15:41 น.): สถานะเปลี่ยน 0 งาน (%เบิกพัสดุเปลี่ยน 0 งาน, %คชจ.เปลี่ยน 0 งาน) | CLSD F4: เดิม 374 -> ใหม่ 374 งาน (+0 งาน, รวม 88,208,463.37 บาท)',
      details: '==========================================================================\n🟣 สรุปความแตกต่าง ไฟล์ 04 WBS (ZBUDR064) | ประมวลผลเมื่อ 12 พ.ย. 2569, 16:26 น.\n==========================================================================\n• ไฟล์ที่นำเข้า : 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด: 12 พ.ย. 2569, 15:41 น., ขนาด 431.0 KB)\n• ยอดงานปิดแล้ว (CLSD F4) : เดิม 374 งาน (88,208,463.37 บาท) -> ใหม่ 374 งาน (88,208,463.37 บาท) [+0 งาน / +0.00 บาท]\n• จำนวนงานที่สถานะ SAP เปลี่ยนแปลง : 0 งาน\n• จำนวนงานที่ % เบิกพัสดุ เปลี่ยนแปลง : 0 งาน | % เบิก คชจ. เปลี่ยนแปลง : 0 งาน | คชจ.หน้างานเปลี่ยน : 0 งาน\n• รายละเอียดสถานะ SAP : ไม่มีการเปลี่ยนแปลงสถานะจากไฟล์ก่อนหน้า (ข้อมูลเป็นปัจจุบันแล้ว)\n',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 15:41 น.)',
      author: 'ระบบอัปเดตอัตโนมัติ (Auto Updater)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_auto_src_04_20261112_162030',
      timestamp: '2026-11-12 16:20:30',
      timestampTh: '12 พ.ย. 2569, 16:20 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 12 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลหลักและป้ายแสดงวันที่แก้ไขล่าสุดทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตไฟล์ 04 (12 พ.ย. 2569, 15:41 น.): สถานะเปลี่ยน 0 งาน | CLSD F4 รวม 374 งาน (88,208,463.37 บาท)',
      details: 'อัปเดตอัตโนมัติผ่านโปรแกรม 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat (คำนวณสูตร ผสานข้อมูล อัปเดตวันที่ทุกจุด และบันทึกประวัติอัตโนมัติ)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 15:41 น.)',
      author: 'ระบบอัปเดตอัตโนมัติ (Auto Updater)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_auto_src_04_20261112_162015',
      timestamp: '2026-11-12 16:20:15',
      timestampTh: '12 พ.ย. 2569, 16:20 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 12 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลหลักและป้ายแสดงวันที่แก้ไขล่าสุดทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตไฟล์ 04 (12 พ.ย. 2569, 15:41 น.): สถานะเปลี่ยน 0 งาน | CLSD F4 รวม 374 งาน (88,208,463.37 บาท)',
      details: 'อัปเดตอัตโนมัติผ่านโปรแกรม 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat (คำนวณสูตร ผสานข้อมูล อัปเดตวันที่ทุกจุด และบันทึกประวัติอัตโนมัติ)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 15:41 น.)',
      author: 'ระบบอัปเดตอัตโนมัติ (Auto Updater)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_auto_src_06_20261112_161956',
      timestamp: '2026-11-12 16:19:56',
      timestampTh: '12 พ.ย. 2569, 16:19 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 CN41 (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 12 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลหลักและป้ายแสดงวันที่แก้ไขล่าสุดทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตไฟล์ 06 (06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx, 12 พ.ย. 2569, 15:52 น.): มูลค่าเปลี่ยน 0 งาน | มูลค่า AUC รวม 674,581,358.28 บาท',
      details: 'อัปเดตอัตโนมัติผ่านโปรแกรม 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat (คำนวณสูตร ผสานข้อมูล อัปเดตวันที่ทุกจุด และบันทึกประวัติอัตโนมัติ)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 15:52 น.)',
      author: 'ระบบอัปเดตอัตโนมัติ (Auto Updater)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_auto_src_06_20261112_161547',
      timestamp: '2026-11-12 16:15:47',
      timestampTh: '12 พ.ย. 2569, 16:15 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 CN41 (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 12 พ.ย. 2569',
      targetSubject: 'ฐานข้อมูลหลักและป้ายแสดงวันที่แก้ไขล่าสุดทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตไฟล์ 06 (06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx, 12 พ.ย. 2569, 15:52 น.): มูลค่าเปลี่ยน 3 งาน | มูลค่า AUC รวม 674,581,358.28 บาท',
      details: 'อัปเดตอัตโนมัติผ่านโปรแกรม 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat (คำนวณสูตร ผสานข้อมูล อัปเดตวันที่ทุกจุด และบันทึกประวัติอัตโนมัติ)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 15:52 น.)',
      author: 'ระบบอัปเดตอัตโนมัติ (Auto Updater)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_fix_button2_bom_and_click_handler',
      timestamp: '2026-11-12 15:59:00',
      timestampTh: '12 พ.ย. 2569, 15:59 น.',
      type: 'CONFIG',
      typeBadge: 'แก้ไขปุ่มที่ 2 กดเปิดได้ 100%',
      badgeClass: 'badge-type-config',
      title: 'แก้ไขสคริปต์ปุ่มที่ 1 และปุ่มที่ 2 ให้บันทึกด้วยรหัส UTF-8 with BOM และรองรับการคลิกปุ่มใน Windows PowerShell 5.1',
      targetSubject: 'โปรแกรมปุ่มที่ 1 (1_เปิด_SAP_ดึงข้อมูล.bat / sap_launcher.ps1) และปุ่มที่ 2 (2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat / dashboard_auto_updater.ps1)',
      storageFile: 'scratch/dashboard_auto_updater.ps1, scratch/sap_launcher.ps1, 1_เปิด_SAP_ดึงข้อมูล.bat, 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat',
      changeSummary: 'แก้ไขปัญหาปุ่มที่ 2 กดไม่ขึ้นจากรหัสไฟล์ UTF-8 ที่ไม่มี BOM ทำให้ PowerShell 5.1 แปลอักษรไทยผิดพลาด พร้อมปรับตัวแปร $this ใน Add_Click ให้กดทำงานได้ทุกปุ่ม',
      details: '1. บันทึกไฟล์ .ps1 ทั้งหมดเป็น UTF-8 with BOM (239,187,191) เพื่อให้ Windows PowerShell 5.1 อ่านภาษาไทยและสัญลักษณ์ได้โดยไม่มี Syntax Error (0 Parse Errors)\n2. แก้ไข Event Handler Add_Click ให้ใช้ $this แทน param($sender, $e) เพื่อให้ส่งค่า Tag ของแต่ละปุ่มได้อย่างถูกต้อง\n3. เพิ่มคำสั่ง pushd "%~dp0" ในไฟล์ .bat ทั้ง 2 ปุ่ม และปรับ sapshcut.exe ให้เปิดหน้าต่าง SAP ใหม่ได้แม้เปิดหน้าจออื่นค้างไว้',
      sourceFile: 'คำสั่งผู้ใช้งาน (ปุ่ม 2 กดไม่ขึ้นเพราะอะไร)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_wbs_kpi_card_gold_dates_add_auc_file06',
      timestamp: '2026-11-12 15:50:00',
      timestampTh: '12 พ.ย. 2569, 15:50 น.',
      type: 'EDIT',
      typeBadge: 'สีทองอร่าม & เพิ่มวันที่มูลค่า AUC',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนสีอักษรวันที่แก้ไขล่าสุดในการ์ดภาพรวมด้านซ้ายเป็นสีทองอร่าม และเพิ่มบรรทัดแสดงวันที่แก้ไขล่าสุดของมูลค่า AUC (ไฟล์ 06) ใต้สถานะ SAP',
      targetSubject: 'ส่วนหัวการ์ดภาพรวมมูลค่า & งาน AUC ด้านซ้ายในแท็บ WBS (#wbsExecutiveDonutKpiCard, #wbsKpiSapDateText, #wbsKpiAucDateText, .wbs-sap-date-plain-text)',
      storageFile: 'js/wbs.js, css/styles.css, scratch/dashboard_auto_updater.ps1, index.html, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: 1) เปลี่ยนสีตัวอักษรวันที่แก้ไขล่าสุดที่มุมขวาบนของการ์ด "ภาพรวมมูลค่า & งาน AUC" จากสีขาวเป็นสีทองอร่าม (#FFD700 พร้อมเงาเรืองแสงสีทอง) 2) เพิ่มบรรทัด "มูลค่า AUC แก้ไขล่าสุดวันที่ 12 พ.ย. 69" (#wbsKpiAucDateText อ้างอิงไฟล์ 06 CN41) แสดงซ้อนอยู่ด้านล่างบรรทัด "สถานะ SAP แก้ไขล่าสุดวันที่ 12 พ.ย. 69" พร้อมเชื่อมต่อกับสคริปต์ Auto Updater',
      details: '1) ใน js/wbs.js: สร้าง .wbs-kpi-card-dates-stack จัดวาง #wbsKpiSapDateText (บรรทัดบน) และ #wbsKpiAucDateText (บรรทัดล่าง: "มูลค่า AUC แก้ไขล่าสุดวันที่ 12 พ.ย. 69" คลิกเปิดผัง Model View src_06 ได้) 2) ใน css/styles.css: ปรับสี .wbs-sap-date-plain-text, #wbsKpiSapDateText และ #wbsKpiAucDateText เป็นสีทองอร่าม #FFD700 พร้อม text-shadow สีทอง (และสีทองอำพัน #B45309 ในโหมดสว่าง) 3) อัปเดต scratch/dashboard_auto_updater.ps1 และ Cache Busters เป็น ?v=20261112_1550',
      sourceFile: 'คำสั่งผู้ใช้งาน: "วงแดง เปลี่ยนสีอักษร ทองอร่าม และเพิ่มสถานะ มูลค่า AUC ไฟล์06 ด้วย ใหเอยู่ด้านล่างสถานะ SAP"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_create_sap_launcher_and_4btn_auto_updater',
      timestamp: '2026-11-12 15:38:00',
      timestampTh: '12 พ.ย. 2569, 15:38 น.',
      type: 'CONFIG',
      typeBadge: 'สร้างระบบปุ่มลัด SAP & อัปเดต 4 ไฟล์ Auto',
      badgeClass: 'badge-type-config',
      title: 'สร้างชุดโปรแกรม GUI ปุ่มที่ 1 (1_เปิด_SAP_ดึงข้อมูล.bat) และปุ่มที่ 2 (2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat แยก 4 ปุ่มตามไฟล์ที่นำเข้า)',
      targetSubject: 'ระบบเครื่องมืออัตโนมัติ (1_เปิด_SAP_ดึงข้อมูล.bat, 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat, scratch/sap_launcher.ps1, scratch/dashboard_auto_updater.ps1)',
      storageFile: '1_เปิด_SAP_ดึงข้อมูล.bat, 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat, scratch/sap_launcher.ps1, scratch/dashboard_auto_updater.ps1, js/data_history.js',
      changeSummary: 'สร้างเครื่องมือ GUI 2 ปุ่มหลักสำหรับผู้ใช้งาน: 1) 1_เปิด_SAP_ดึงข้อมูล.bat สำหรับคัดลอกรหัส WBS ทั้ง 2,083 งานเข้า Clipboard อัตโนมัติพร้อมปุ่มกดเปิด ZBUDR064, CN41, CN52N, MB52 ผ่าน sapshcut.exe 2) 2_อัปเดตข้อมูลเข้าแดชบอร์ด_Auto.bat แสดงหน้าต่าง GUI แยก 4 ปุ่มตามไฟล์นำเข้า (ไฟล์ 04 ZBUDR064, ไฟล์ 06 CN41, ไฟล์ 07 CN52N, ไฟล์ 08 MB52) และปุ่มอัปเดตรวมทั้ง 4 ไฟล์ พร้อมคำนวณสูตรและอัปเดตวันที่แก้ไขล่าสุดบนหน้าเว็บทุกจุดอัตโนมัติ',
      details: '1) ใน scratch/sap_launcher.ps1: ใช้ Windows Forms (UTF-8 BOM, -STA) คัดลอก WBS 2,083 รายการเข้า Clipboard ทันทีที่เปิด และสั่งรัน sapshcut.exe ไปยังเซิร์ฟเวอร์ PED Client 400 2) ใน scratch/dashboard_auto_updater.ps1: แยกฟังก์ชัน Invoke-UpdateFile04, Invoke-UpdateFile06, Invoke-UpdateFile07, Invoke-UpdateFile08 แสดงชื่อไฟล์และเวลาแก้ไขล่าสุดบนปุ่มแต่ละปุ่ม คำนวณสูตรคอลัมน์ X/Y ในไฟล์ 04 อัปเดต js/data_wbs.js, js/data_materials_07.js, js/data_materials_08.js และอัปเดตวันที่แก้ไขล่าสุดพร้อม Cache Busters ใน index.html, js/wbs.js, js/materials.js อัตโนมัติ',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ต้องการให้สร้าง ปุ่มที่ 2 โดยมี 4 ปุ่ม ตามไฟล์ที่นำเข้า"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_wbs_file_04_nov12',
      timestamp: '2026-11-12 09:36:00',
      timestampTh: '12 พ.ย. 2569, 09:36 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลใหม่จากไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 12 พ.ย. 2569 เข้าสู่ฐานข้อมูลหลัก (js/data_wbs.js)',
      targetSubject: 'ฐานข้อมูลรวมงาน WBS คงเหลือ (js/data_wbs.js) และป้ายแสดงวันที่แก้ไขล่าสุดของไฟล์ 04 สถานะ SAP ทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตข้อมูลไฟล์ 04 (04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx แก้ไขล่าสุด 12 พ.ย. 2569, 09:33 น., ขนาด 936.3 KB, ต้นฉบับ 4,589 รายการ WBS) จับคู่ WBS คงเหลือครบ 2,083 งาน (100%, มูลค่า AUC รวม 674,569,401.91 บาท) มีการเปลี่ยนแปลงสถานะ SAP ย่อ 70 งาน (สถานะเต็ม 71 งาน), % เบิกพัสดุ 71 งาน และ % เบิก คชจ. 11 งาน ส่งผลให้ยอดงานปิดแล้ว CLSD F4 เพิ่มขึ้นจาก 329 งาน (76,677,395.43 บาท) เป็น 361 งาน (84,293,873.76 บาท; เพิ่มขึ้น +32 งาน / +7,616,478.33 บาท) พร้อมอัปเดตป้ายวันที่แก้ไขล่าสุดของไฟล์ 04 เป็น "12 พ.ย. 69" ครบทุกจุด',
      details: '1) คำนวณและเติมสูตรคอลัมน์ X (% เบิกพัสดุ = IFERROR((M2/T2),0)) และคอลัมน์ Y (% เบิก คชจ. = IF(V2=0,0,IFERROR(R2/V2,0))) ในไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (ขนาด 936.3 KB) 2) ผสานข้อมูลทั้ง 25 ฟิลด์ของไฟล์ 04 เข้าสู่ js/data_wbs.js (ครบ 2,083 รายการ): สถานะเปลี่ยนเป็น CLSD F4 เพิ่ม 32 งาน (จาก TECO D2 14 งาน, TECO D3 14 งาน, TECO F2 2 งาน, CLSD F2 1 งาน, TECO F4 1 งาน), เปลี่ยนเป็น CLSD F2 เพิ่ม 9 งาน (จาก TECO D2 6 งาน, REL D1 2 งาน, REL D2 1 งาน) และขยับเป็น TECO D2 เพิ่ม 22 งาน (จาก REL C3 9 งาน, REL C1 7 งาน, REL D1 6 งาน) 3) อัปเดตวันที่แก้ไขล่าสุดของไฟล์ 04 สถานะ SAP เป็น "12 พ.ย. 69" ใน #wbsHeaderDatesPlain, .th-sub-date-text, #wbsKpiSapDateText, .bar-sap-date-plain, .pill-file-04, แท็บรายการพัสดุ (#matChartFile04Date, SAP 04, หัวคอลัมน์ตารางพัสดุ), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES และผัง Model View; อัปเดต Cache Busters เป็น ?v=20261112_0936',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 09:33 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_wbs_file_06_nov12',
      timestamp: '2026-11-12 09:22:00',
      timestampTh: '12 พ.ย. 2569, 09:22 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 CN41 (12 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลใหม่จากไฟล์ 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 12 พ.ย. 2569 เข้าสู่ฐานข้อมูลหลัก (js/data_wbs.js)',
      targetSubject: 'ฐานข้อมูลรวมงาน WBS คงเหลือ (js/data_wbs.js) และป้ายแสดงวันที่แก้ไขล่าสุดของไฟล์ 06 มูลค่า AUC(บาท) ทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตข้อมูลไฟล์ 06 (06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 12 พย 69.xlsx แก้ไขล่าสุด 12 พ.ย. 2569, 09:18 น., ขนาด 338.1 KB, ต้นฉบับ 4,589 รายการ WBS) จับคู่ WBS คงเหลือครบ 2,083 งาน (100%) มีการเปลี่ยนแปลงมูลค่า AUC รวม 1,404 งาน ส่งผลให้มูลค่า AUC รวมทั้งระบบปรับจาก 643,201,468.93 บาท เป็น 674,569,401.91 บาท (เพิ่มขึ้นสุทธิ +31,367,932.98 บาท; เทียบกับฐานวันเริ่มบัญชี 14 ต.ค. ไฟล์ 05 เพิ่มขึ้น +31,328,301.98 บาท) และมูลค่า AUC ของงานปิดแล้ว CLSD F4 (329 งาน) ปรับจาก 76,625,924.17 บาท เป็น 76,677,395.43 บาท (+51,471.26 บาท) พร้อมอัปเดตป้ายวันที่แก้ไขล่าสุดของไฟล์ 06 เป็น "12 พ.ย. 69" ครบทุกจุด',
      details: '1) ผสานฟิลด์ cn41Row, cn41Level, cn41ObjDesc, cn41ActualCost, cn41Currency และคำนวณ cn41CostInc (ไฟล์ 06 - ไฟล์ 05) ใหม่ครบทั้ง 2,083 รายการใน js/data_wbs.js 2) อัปเดตวันที่แก้ไขล่าสุดของไฟล์ 06 มูลค่า AUC(บาท) เป็น "12 พ.ย. 69" ใน #wbsHeaderDatesPlain, .th-sub-date-text (ใต้หัวคอลัมน์ มูลค่า AUC(บาท)), .pill-file-05, DATA_SOURCE_CATALOG (src_06), SYSTEM_STORAGE_FILES, ผัง Model View และป้าย #dataHistoryBadge บนแถบเมนู; อัปเดต Cache Busters เป็น ?v=20261112_0922',
      sourceFile: '06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 12 พย 69.xlsx (แก้ไขล่าสุด 12 พ.ย. 2569, 09:18 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_wbs_file_04_nov11',
      timestamp: '2026-11-11 08:38:00',
      timestampTh: '11 พ.ย. 2569, 08:38 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (11 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลใหม่จากไฟล์ 04 WBS ZBUDR064 ล่าสุด วันที่ 11 พ.ย. 2569 เข้าสู่ฐานข้อมูลหลัก (js/data_wbs.js)',
      targetSubject: 'ฐานข้อมูลรวมงาน WBS คงเหลือ (js/data_wbs.js) และป้ายแสดงวันที่แก้ไขล่าสุดของไฟล์ 04 สถานะ SAP ทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตข้อมูลไฟล์ 04 (04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx แก้ไขล่าสุด 11 พ.ย. 2569, 08:26 น., ต้นฉบับ 4,589 รายการ WBS) จับคู่ WBS คงเหลือครบ 2,083 งาน (100%, มูลค่า AUC รวม 643,201,468.93 บาท) มีการเปลี่ยนแปลงสถานะ SAP ย่อ 221 งาน (สถานะเต็ม 229 งาน), % เบิกพัสดุ 151 งาน และ % เบิก คชจ. 775 งาน ส่งผลให้ยอดงานปิดแล้ว CLSD F4 เพิ่มขึ้นจาก 252 งาน (65,716,895.63 บาท) เป็น 329 งาน (76,625,924.17 บาท; เพิ่มขึ้น +77 งาน / +10.91 ล้านบาท) พร้อมอัปเดตป้ายวันที่แก้ไขล่าสุดของไฟล์ 04 เป็น "11 พ.ย. 69" ครบทุกจุด',
      details: '1) คำนวณและเติมสูตรคอลัมน์ X (% เบิกพัสดุ = IFERROR((M2/T2),0)) และคอลัมน์ Y (% เบิก คชจ. = IF(V2=0,0,IFERROR(R2/V2,0))) ในไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (ขนาด 936.5 KB) 2) ผสานข้อมูลทั้ง 25 ฟิลด์ของไฟล์ 04 เข้าสู่ js/data_wbs.js (ครบ 2,083 รายการ): สถานะเปลี่ยนเป็น CLSD F4 เพิ่ม 77 งาน (จาก TECO D2 40 งาน, TECO D3 26 งาน, CLSD F2 2 งาน, TECO F2 2 งาน, REL C9 2 งาน, REL D1 2 งาน, REL C1 1 งาน, REL D2 1 งาน, TECO F0 1 งาน) และเปลี่ยนเป็น TECO D2 เพิ่ม 95 งาน (จาก REL C1 55 งาน, REL D1 31 งาน, REL C3 9 งาน) 3) อัปเดตวันที่แก้ไขล่าสุดของไฟล์ 04 สถานะ SAP เป็น "11 พ.ย. 69" ใน #wbsHeaderDatesPlain, .th-sub-date-text, #wbsKpiSapDateText, .bar-sap-date-plain, .pill-file-04, แท็บรายการพัสดุ (#matChartFile04Date, SAP 04, หัวคอลัมน์ตารางพัสดุ), DATA_SOURCE_CATALOG (src_04), SYSTEM_STORAGE_FILES และ #dataHistoryBadge; อัปเดต Cache Busters เป็น ?v=20261111_0838',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไขล่าสุด 11 พ.ย. 2569, 08:26 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_wbs_remove_pagesize_always_show_all',
      timestamp: '2026-11-07 16:56:00',
      timestampTh: '7 พ.ย. 2569, 16:56 น.',
      type: 'EDIT',
      typeBadge: 'แสดงตาราง WBS ทั้งหมดตลอด',
      badgeClass: 'badge-type-edit',
      title: 'นำตัวเลือก "แถวต่อหน้า" ออก และกำหนดให้ตาราง WBS แสดงรายการทั้งหมดตลอดเวลา',
      targetSubject: 'แถบเครื่องมือตาราง WBS (.wbs-table-toolbar-actions) และระบบแสดงผลแถวตาราง WBS (js/wbs.js)',
      storageFile: 'index.html, js/wbs.js, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: นำป้ายและเมนูตัวเลือก "แถวต่อหน้า" (#wbsPageSizeSelect) ออกจากแถบเครื่องมือเหนือตาราง WBS และปรับระบบตาราง WBS ให้แสดงข้อมูลที่ผ่านการกรองทั้งหมดครบทุกรายการตลอดเวลาโดยไม่แบ่งหน้า',
      details: '1) ใน index.html: ลบบล็อก label "แถวต่อหน้า:" และ <select id="wbsPageSizeSelect"> ออกจาก .wbs-table-toolbar-actions พร้อมอัปเดต Cache Busters เป็น ?v=20261107_1656 2) ใน js/wbs.js: กำหนดค่าเริ่มต้น wbsState.pageSize = 999999, ปรับ renderWbsTable() ให้แสดง sortedData ทั้งหมดในหน้าเดียวเสมอ และอัปเดตข้อความท้ายตาราง (#wbsPaginationInfoText) ให้แสดงจำนวนรายการทั้งหมดที่กำลังแสดงผล',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เอาออก แสดงทั้งหมดตลอด"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_enlarge_left_kpi_card_proportioned',
      timestamp: '2026-11-07 16:45:00',
      timestampTh: '7 พ.ย. 2569, 16:45 น.',
      type: 'EDIT',
      typeBadge: 'ขยายการ์ดภาพรวมซ้าย WBS',
      badgeClass: 'badge-type-edit',
      title: 'ขยายขนาดการ์ด "ภาพรวมมูลค่า & งาน AUC" ด้านซ้ายในแท็บ WBS ให้กว้างขึ้นและปรับสัดส่วนองค์ประกอบภายในให้สมดุลสวยงาม',
      targetSubject: 'การ์ดภาพรวมด้านซ้ายในแท็บ WBS (.wbs-side-summary-col, #wbsExecutiveDonutKpiCard, .wbs-metric-card-box)',
      storageFile: 'css/styles.css, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: ขยายความกว้างคอลัมน์การ์ดซ้าย "ภาพรวมมูลค่า & งาน AUC" จากเดิม 355px เป็นสัดส่วน 29.5% (min-width: 425px, max-width: 500px) ตามกรอบวงแดงที่ผู้ใช้งานระบุ พร้อมปรับขนาดตัวอักษรหัวข้อ ยอดมูลค่าหลัก ป้ายจำนวนงาน แท่งกราฟย่อย และเปอร์เซ็นต์ปิดงานให้ใหญ่ขึ้น คมชัด และสมส่วนกับการ์ดเปรียบเทียบเป้าหมาย KPI ด้านขวาในทุกความละเอียดหน้าจอ',
      details: '1) ใน css/styles.css: ปรับ .wbs-side-summary-col เป็น flex: 0 0 29.5%; width: 29.5%; min-width: 425px; max-width: 500px; และปรับ padding ของ .wbs-side-kpi-card เป็น 0.9rem 1.05rem; ขยายตัวเลขหลัก .wbs-val-number จาก 0.82rem เป็น 1.16rem, หัวข้อ .exec-summary-title เป็น 1.04rem, ป้าย .wbs-val-mb-pill เป็น 0.88rem, แท่ง .wbs-segment-track สูง 11px และส่วน .exec-dual-progress-section (.exec-progress-big-val 1.52rem, .wbs-pct-breakdown-tag 0.90rem) พร้อมเพิ่ม Responsive @media (max-width: 1680px) สำหรับแถบปุ่มเลือกเดือนด้านขวาไม่ให้ล้นขอบจอ 2) ใน js/wbs.js: จัดแถวหัวการ์ด #wbsExecutiveDonutKpiCard และล้าง inline style ที่บีบขนาดเดิมออก 3) อัปเดต Cache Busters ใน index.html เป็น ?v=20261107_1653',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ปรับขนาดการ์ดวงแดงให้ใหญ่ขึ้น และสมส่วน"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_remove_sap_cyan_cb_and_proportion_chart',
      timestamp: '2026-11-07 14:15:00',
      timestampTh: '7 พ.ย. 2569, 14:15 น.',
      type: 'EDIT',
      typeBadge: 'ปรับโฉมการ์ด SAP & กราฟแท่ง',
      badgeClass: 'badge-type-edit',
      title: 'นำแถบแสดงยอดที่เลือกสีฟ้า (ติ๊กตาราง) ออกจากการ์ดสรุปสถานะ SAP ทุกใบ และปรับสัดส่วนกราฟแท่งหน่วยงานให้สมส่วนสวยงาม',
      targetSubject: 'การ์ดสรุปสถานะ SAP (#wbsSapSummarySection, .wbs-sap-card) และกราฟแท่ง กอง/กฟฟ. ที่มีงาน WBS คงเหลือ (#wbsOfficesBarChart)',
      storageFile: 'js/wbs.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: 1) นำกล่องแถบสีฟ้าแสดงยอดที่เลือก (.wbs-sap-card-cb-box: "ติ๊กตาราง X งาน / มูลค่า ฿X") ออกจากการ์ดสรุปสถานะ SAP ทุกใบ (ทั้งการ์ด "ทั้งหมด" และการ์ดสถานะรายตัวทุกใบ) พร้อมปรับสัดส่วนการ์ดให้กะทัดรัด สมมาตร และสะอาดตา 2) ปรับสัดส่วนกราฟแท่งหน่วยงาน (drawTopOfficesCanvas) ด้วย Adaptive Strictly-Monotonic Scale ความสูงพื้นที่วาด 242px และขยายขอบล่างอัตโนมัติไม่ให้ชื่อ กฟฟ. ถูกตัดขอบ',
      details: '1) ใน js/wbs.js (renderWbsSapSummary): ลบโครงสร้าง HTML .wbs-sap-card-cb-box ออกจากทั้งการ์ดรวม "ทั้งหมด" และการ์ดแยกตามสถานะ SAP ทุกใบ 2) ใน js/wbs.js (drawTopOfficesCanvas & renderTopOfficesChart): เพิ่ม plotHBase เป็น 242px, ปรับ niceMax และใช้สเกลยกกำลังแบบรักษาลำดับความสูงจริง (scaleGamma 0.58-0.88) ให้สอดคล้องกับเส้นกริดแกน Y เพื่อให้แท่งหน่วยงานลำดับรองมีความสูงสมดุลอ่านรหัสสถานะได้ชัดเจน และคำนวณ pad.bottom / pad.left แบบไดนามิกไม่ให้ชื่อหน่วยงานยาวถูกตัดขอบ 3) ใน css/styles.css & index.html: ล้าง CSS .wbs-sap-card-cb-box ที่ไม่ใช้งานออก ปรับ padding .wbs-sap-card-main-info ให้สมมาตร ปลดเพดาน max-height: 340px ของ #wbsOfficesChartContainer และอัปเดต Cache Busters เป็น ?v=20261107_1415',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เอาที่เลือก สีฟ้า ออกทั้งหมดทุกการ์ด และปรับขนาดกราฟให้สมส่วน สวยงาม"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_replace_shrink_with_return_normal_nowrap',
      timestamp: '2026-11-07 13:35:00',
      timestampTh: '7 พ.ย. 2569, 13:35 น.',
      type: 'EDIT',
      typeBadge: 'แทนที่ปุ่มคืนหน้าจอปกติ & ล็อกบรรทัด',
      badgeClass: 'badge-type-edit',
      title: 'เอาปุ่มย่อขนาดออก และย้ายปุ่ม "คืนหน้าจอปกติ" สีม่วงทองมาแทนที่ในแถบเครื่องมือตาราง พร้อมล็อกตำแหน่งห้ามขึ้นบรรทัดใหม่',
      targetSubject: 'แถบเครื่องมือตาราง WBS (.wbs-table-top-meta-bar, .wbs-table-toolbar-actions, #btnReturnNormalScreen) และแถบตัวกรองบนสุด (#topStickyFilterBar)',
      storageFile: 'index.html, css/styles.css, js/wbs.js, js/materials.js, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: 1) นำปุ่ม #btnTopReturnNormalScreen ออกจากแถบตัวกรองด้านบนสุด 2) ยกเลิกปุ่ม "ย่อขนาด" เดิมในโหมดขยายเต็มจอ และนำปุ่มแคปซูลสีม่วงอเมทิสต์ขอบทอง "คืนหน้าจอปกติ" (#btnReturnNormalScreen) มาแสดงแทนที่ตำแหน่งขวาสุดของแถบเครื่องมือตาราง 3) ล็อกตำแหน่งปุ่มและแถบเครื่องมือด้วย flex-wrap: nowrap และ flex-shrink: 0 ป้องกันการขึ้นบรรทัดใหม่อย่างเด็ดขาด พร้อมคง overflow: visible เพื่อให้เมนูเลือกคอลัมน์เปิดใช้งานได้สมบูรณ์',
      details: '1) ใน index.html: ลบปุ่ม #btnTopReturnNormalScreen ออกจาก #topStickyFilterBar, ปรับคลาส #btnReturnNormalScreen เป็น btn btn-sm btn-return-normal-top วางท้าย .wbs-table-toolbar-actions แทนที่ปุ่มย่อขนาดเมื่ออยู่ในโหมดเต็มจอ และอัปเดต Cache Busters เป็น ?v=20261107_1335 2) ใน css/styles.css: ซ่อน .btn-wbs-fullscreen เมื่อตารางอยู่ในโหมดขยายเต็มจอ (.table-card.is-fullscreen / body.has-fullscreen-table), แสดง #btnReturnNormalScreen ด้วยสไตล์แคปซูลสีม่วงทองพรีเมียม และกำหนด .wbs-table-top-meta-bar / .wbs-table-toolbar-actions ให้เป็น flex-wrap: nowrap !important; white-space: nowrap !important; flex-shrink: 0 !important; 3) ใน js/wbs.js & js/materials.js: ปรับ toggleTableFullscreen() และปุ่ม ESC ให้เรียก window.returnToNormalScreen() อย่างสมบูรณ์',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เอาปุ่มย่อขนาดออก และเอาปุ่มคืนหน้าจอปกติ ไปแทนที่ และfix ตำแหน่งไว้ ห้ามขึ้นบรรทัดใหม่"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_clear_checkbox_on_filter_change',
      timestamp: '2026-11-06 20:45:00',
      timestampTh: '6 พ.ย. 2569, 20:45 น.',
      type: 'EDIT',
      typeBadge: 'ล้าง Checkbox เมื่อเปลี่ยนตัวกรอง',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงระบบให้ล้างค่าที่เลือกในปุ่ม Checkbox อัตโนมัติทุกครั้งเมื่อมีการเปลี่ยนตัวกรองใหม่',
      targetSubject: 'Checkbox ตาราง WBS และการ์ดลอยสีฟ้า (#wbsTableFloatingSelection, wbsState.selectedWbs) ในหน้า WBS (js/wbs.js)',
      storageFile: 'js/wbs.js, js/data_history.js, index.html',
      changeSummary: 'เพิ่มฟังก์ชัน getWbsFilterSignature() เพื่อตรวจจับการเปลี่ยนตัวกรองทุกประเภท (เดือน, เกณฑ์วัด, พื้นที่, กอง/กฟฟ., คำค้นหา, งบ, ช่างคุมงาน, งวดบัญชี, สถานะ SAP) หากตัวกรองเปลี่ยนไป จะทำการล้างค่ารายการที่เลือกใน Checkbox และรีเซ็ตการ์ดลอยสีฟ้าเป็น 0 งาน (0.00 ลบ.) อัตโนมัติทันที',
      details: '1) ใน js/wbs.js: สร้างฟังก์ชัน getWbsFilterSignature() และเพิ่ม wbsState.lastFilterSignature เพื่อเปรียบเทียบสถานะตัวกรองทั้งแถบด้านบนและในตาราง WBS; 2) ใน renderWbsTab(): หากตัวกรองถูกเปลี่ยนแปลง จะเรียก wbsState.selectedWbs.clear() เพื่อปลด Checkbox ทุกแถว, ปลด Master Header Checkbox และอัปเดตการ์ดลอยสีฟ้าให้กลับเป็นค่าเริ่มต้น 0 งานทันที; 3) อัปเดต Version Cache Busters',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ให้ล้างค่าที่เลือกปุ่ม check box หลังจากเปลี่ยนตัวกรองใหม่ ทุกครั้ง"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_floating_dropdown_and_enlarge_card',
      timestamp: '2026-11-06 12:35:00',
      timestampTh: '6 พ.ย. 2569, 12:35 น.',
      type: 'EDIT',
      typeBadge: 'Dropdown เดือนเป้าหมาย & ขยายขนาดการ์ด',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่ม Dropdown เลือกเดือนเป้าหมายในการ์ดลอยสีฟ้า พร้อมขยายขนาดการ์ดและตัวอักษรทุกแถวให้ใหญ่ขึ้นชัดเจน',
      targetSubject: '#wbsTableFloatingSelection, #wbsFloatingTargetMonthSelect, .wbs-floating-sel-card ในหน้า WBS คงเหลือ (index.html, css/styles.css, js/wbs.js)',
      storageFile: 'index.html, css/styles.css, js/wbs.js, js/data_history.js',
      changeSummary: 'เพิ่มปุ่ม dropdown ให้เลือกเปลี่ยนเดือนเป้าหมาย (ต.ค./พ.ย./ธ.ค.) ได้โดยตรงบนการ์ดลอยสีฟ้า พร้อมซิงก์กับการ์ดภาพรวม KPI และขยายขนาดการ์ดลอยสีฟ้า ปรับเพิ่มขนาดตัวอักษรและป้ายตัวเลขทุกแถวให้โดดเด่น โดยเฉพาะตัวเลขยอดคงเหลือต้องปิดอีก (.wbs-floating-remain-val)',
      details: '1) ใน index.html: เพิ่ม <select id="wbsFloatingTargetMonthSelect"> แสดงเดือนเป้าหมายพร้อม icon dropdown; 2) ใน js/wbs.js: อัปเดต getWbsSelectedTargetMonthInfo, updateWbsFloatingSelection, setWbsKpiTargetMonth และ initDraggableFloatingCard ให้รองรับการเลือกเดือนเป้าหมายผ่าน dropdown และซิงก์ข้อมูลสองทิศทาง; 3) ใน css/styles.css: กำหนดสไตล์ .wbs-floating-target-month-select สวยงามด้วย gradient ตาม segment และลูกศร SVG สีทอง, ขยายขนาดการ์ด .wbs-floating-sel-card (min-width: 320px, padding: 11px 16px), เพิ่มขนาดฟอนต์ทุกแถว (เป้าหมายเดือน, Checkbox, มูลค่า AUC, และยอดคงเหลือต้องปิดอีก 1.25rem); 4) อัปเดต Version Cache Busters',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มปุ่ม dropdown เลือกเดือนเป้าหมายได้" และ "เพิ่มการ์ดให้ใหญ่ขึ้น และขนาดอักษร"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_floating_card_relocate_top_left',
      timestamp: '2026-11-05 16:40:00',
      timestampTh: '5 พ.ย. 2569, 16:40 น.',
      type: 'EDIT',
      typeBadge: 'ย้ายการ์ดลอยสีฟ้าไว้ด้านบนซ้าย',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายตำแหน่งเริ่มต้นของการ์ดลอยสีฟ้าและปุ่ม Mini Pill ไปไว้ที่ด้านบนตารางซ้ายมือ',
      targetSubject: '#wbsTableFloatingSelection, #wbsFloatingMiniPill ในหน้า WBS คงเหลือ (css/styles.css, js/wbs.js)',
      storageFile: 'css/styles.css, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ปรับตำแหน่งเริ่มต้นของการ์ดลอยสีฟ้าและปุ่ม Mini Pill จากมุมขวาล่าง ย้ายไปไว้ที่ด้านบนตารางซ้ายมือ (left: 28px, top: 8px) พร้อมปรับฟังก์ชัน resetFloatingCardPosition ให้คืนค่ากลับด้านบนซ้ายมือ',
      details: '1) ใน css/styles.css: ปรับ .wbs-table-floating-selection และ .wbs-floating-mini-pill ให้เป็น left: 28px; top: 8px; right: auto; bottom: auto; 2) ใน js/wbs.js: อัปเดต initDraggableFloatingCard และ resetFloatingCardPosition ให้ default/reset อยู่ที่ด้านบนซ้ายมือ; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ย้ายตำแหน่งไว้ด้านบนตารางซ้ายมือ"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_floating_card_hide_toggle',
      timestamp: '2026-11-05 16:35:00',
      timestampTh: '5 พ.ย. 2569, 16:35 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มปุ่มซ่อนการ์ดลอยสีฟ้า',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่มซ่อนการ์ดลอยสีฟ้า (เป้าหมายเดือน/Checkbox) พร้อมปุ่ม Mini Pill และปุ่มบน Toolbar สำหรับเปิดคืนได้ตลอดเวลา',
      targetSubject: 'การ์ดลอยสีฟ้า (#wbsTableFloatingSelection) ในหน้า WBS คงเหลือ, index.html, js/wbs.js, css/styles.css',
      storageFile: 'index.html, js/wbs.js, css/styles.css, js/data_history.js',
      changeSummary: 'เพิ่มปุ่มกากบาท [✕] ซ่อนการ์ดลอยสีฟ้าไว้ที่แถวบนสุดของการ์ด เมื่อกดซ่อนจะยุบเป็นปุ่มแคปซูลมินิ 🎯 การ์ดเป้าหมาย ที่มุมขวาล่าง และมีปุ่มสลับบนแถบเครื่องมือตาราง สามารถคลิกเปิดคืนได้ตลอดเวลา พร้อมจำสถานะใน localStorage',
      details: '1) ใน index.html: เพิ่มปุ่ม #wbsFloatingHideBtn ในแถวบนสุดของการ์ดลอย, เพิ่มปุ่ม #wbsFloatingMiniPill และปุ่ม #btnToggleFloatingCard บน Table Actions Bar 2) ใน js/wbs.js: เพิ่มฟังก์ชัน toggleWbsFloatingCard(show, event), ปรับ pointerdown/dblclick ไม่ให้ชนกับการลากการ์ด, จำสถานะเปิด/ซ่อนใน localStorage 3) ใน css/styles.css: เพิ่มสไตล์ .wbs-floating-hide-btn, .wbs-floating-mini-pill, .btn-wbs-toggle-floating; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่ม ปุ่มซ่อน การ์ดลอยสีฟ้า" (ภาพ media_1793869321408_cac3e490.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_mat_merge_same_wbs_material_rows',
      timestamp: '2026-11-05 16:30:00',
      timestampTh: '5 พ.ย. 2569, 16:30 น.',
      type: 'EDIT',
      typeBadge: 'รวมรายการพัสดุซ้ำ WBS+รหัสพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'รวมรายการพัสดุที่ WBS และรหัสพัสดุเดียวกัน (หลายใบจอง/Network) ให้เป็นบรรทัดเดียวในหน้าพัสดุ',
      targetSubject: 'ensureMaterialsHydrated ใน js/materials.js (ตารางรายการพัสดุ ไฟล์ 07)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'รวมแถวที่ WBS + รหัสพัสดุเหมือนกัน: บวกปริมาณต้องการ/เบิกแล้ว/ค้างเบิก และรวมเลข Network/ใบจองเป็นข้อความคั่นด้วยจุลภาค (ตัวอย่าง C-69-I-DBGSR.0028.01.1: 6,203 + 15 = 6,218)',
      details: 'เพิ่ม mergedMap (key = wbs§matCode) ระหว่างสร้าง joined rows; เก็บ mergedCount; reqDate ใช้วันที่ต้องการที่เร็วที่สุด; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "พัสดุเดียวกันทำไมแสดง 2 บรรทัด" → "รวมเลย"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_office_dd_no_search_sap_scrollbar',
      timestamp: '2026-11-05 16:20:00',
      timestampTh: '5 พ.ย. 2569, 16:20 น.',
      type: 'EDIT',
      typeBadge: 'แถบเลื่อนตัวกรองกอง/กฟฟ. สีเหมือน SAP',
      badgeClass: 'badge-type-edit',
      title: 'ตัวกรอง กอง/กฟฟ.: Dropdown ไม่มีช่องค้นหา สีอักษรเดิม และแถบเลื่อนสีเดียวกับสถานะ SAP',
      targetSubject: '#filterOffice (js/office_dd.js) และ CSS .office-dd-*',
      storageFile: 'js/office_dd.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เนื่องจาก select ของเบราว์เซอร์ปรับสีแถบเลื่อนไม่ได้ จึงใช้ Dropdown แบบกำหนดเอง ไม่มีช่องค้นหา สีอักษรทอง #FFB81C บนพื้น #2D0A45 เหมือนเดิม และแถบเลื่อนไล่สีทอง-ชมพูเหมือนสถานะ SAP',
      details: 'คง select ซ่อนไว้และ dispatch change event; panel เป็น position:fixed; รองรับธีมสว่าง; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ยังไม่เปลี่ยน" (แถบเลื่อนกอง/กฟฟ.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_office_select_scrollbar_match_sap',
      timestamp: '2026-11-05 16:10:00',
      timestampTh: '5 พ.ย. 2569, 16:10 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีแถบเลื่อนตัวกรองกอง/กฟฟ.',
      badgeClass: 'badge-type-edit',
      title: 'ปรับแถบเลื่อนของตัวกรอง กอง/กฟฟ. ให้สีเหมือนตัวกรองสถานะ SAP',
      targetSubject: '#filterOffice, #chartFilterOffice ใน css/styles.css',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'กำหนด ::-webkit-scrollbar ของ select กอง/กฟฟ. เป็นแถบ 10px ไล่สีทอง-ชมพู ราง/เงาเหมือนสถานะ SAP โดยคงสีอักษรและ select เดิม',
      details: 'เพิ่ม CSS เฉพาะ #filterOffice / #chartFilterOffice (select::-webkit-scrollbar); อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขสีแถบเลื่อน กรอง กอง/กฟฟ ใช้สีเหมือนตัวกรองสถานะ sap"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_office_filter_revert_native',
      timestamp: '2026-11-05 16:05:00',
      timestampTh: '5 พ.ย. 2569, 16:05 น.',
      type: 'EDIT',
      typeBadge: 'ยกเลิกช่องค้นหาตัวกรองกอง/กฟฟ.',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิก Dropdown ค้นหาได้ของตัวกรอง กอง/กฟฟ. และคืนสีอักษรเดิม',
      targetSubject: 'ตัวกรองหลักด้านบน #filterOffice',
      storageFile: 'index.html, js/office_dd.js (ลบ), js/data_history.js',
      changeSummary: 'คืนตัวกรอง กอง/กฟฟ. เป็น select แบบเดิม ไม่มีช่องพิมพ์ค้นหา และใช้สีอักษร/สไตล์เดิมก่อนปรับแถบเลื่อน',
      details: 'ลบการโหลด js/office_dd.js ออกจาก index.html และลบไฟล์ ทำให้ select เดิมแสดงตามปกติ; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "กอง/กฟฟ ให้ยกเลิกพิมพ์ค้นหา และใช้สีอักษรเดิมก่อนมีแถบเลื่อน"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_filter_scrollbar_match_sap',
      timestamp: '2026-11-05 15:58:00',
      timestampTh: '5 พ.ย. 2569, 15:58 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีแถบเลื่อนตัวกรอง',
      badgeClass: 'badge-type-edit',
      title: 'ปรับแถบเลื่อน (scrollbar) ของ Dropdown ตัวกรองทุกตัวให้สีเหมือนตัวกรองสถานะ SAP',
      targetSubject: '.mat-desc-dd-list (ข้อความวัสดุ / WBS / กอง/กฟฟ.) ใน css/styles.css',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'แถบเลื่อนกว้าง 10px ราง/ปุ่มไล่สีทอง-ชมพู พร้อมเงาเรืองแสง เหมือนตัวกรองสถานะ SAP',
      details: 'ยกเลิก scrollbar-width/color แบบบาง และกำหนด ::-webkit-scrollbar ให้ตรงกับสไตล์มาตรฐานของระบบ; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขแถบเลื่อนทุกตัวกรอง ให้ใช้สีเหมือนตัวกรองสถานะ sap"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_office_filter_searchable_dd_scrollbar',
      timestamp: '2026-11-05 15:55:00',
      timestampTh: '5 พ.ย. 2569, 15:55 น.',
      type: 'EDIT',
      typeBadge: 'ปรับตัวกรองกอง/กฟฟ. และแถบเลื่อน',
      badgeClass: 'badge-type-edit',
      title: 'ปรับตัวกรอง กอง/กฟฟ. ให้เป็น Dropdown ค้นหาได้ พร้อมแถบเลื่อนสไตล์เดียวกับตัวกรองข้อความวัสดุ',
      targetSubject: 'ตัวกรองหลักด้านบน #filterOffice (js/office_dd.js) และ CSS .mat-desc-dd-list',
      storageFile: 'js/office_dd.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'แทน native select ด้วย Dropdown พื้นม่วงเข้มขอบทอง มีช่องพิมพ์ค้นหาและแถบเลื่อนไล่สีทอง-ชมพู เหมือนตัวกรองข้อความวัสดุ',
      details: 'เพิ่ม js/office_dd.js คง select ซ่อนไว้และ dispatch change event; panel เป็น position:fixed; เพิ่ม scrollbar style ให้ .mat-desc-dd-list; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ตัวกรอง กอง/กฟฟ แก้ไข บาร์สไลด์เท่านั้น ให้เหมือนข้อความวัสดุด้วย"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_mat_filters_unified_style_dropdown',
      timestamp: '2026-11-05 15:45:00',
      timestampTh: '5 พ.ย. 2569, 15:45 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสไตล์ตัวกรองให้เหมือนกัน',
      badgeClass: 'badge-type-edit',
      title: 'ปรับ Dropdown ตัวกรอง WBS และสถานะ SAP ให้พื้นสีและสไตล์เดียวกับตัวกรองข้อความวัสดุ',
      targetSubject: 'แท็บพัสดุ: #matFilterWbs, #matSapThDropdownPanel',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ตัวกรอง WBS เปลี่ยนเป็น Dropdown แบบเดียวกับข้อความวัสดุ (มีช่องพิมพ์ค้นหาบนสุด) และ panel สถานะ SAP ใช้พื้นสี ขอบ และ hover เดียวกัน',
      details: 'เพิ่ม toggleMatWbsDropdown/filterMatWbsDropdownList/syncMatWbsDropdown คง select ซ่อนไว้; เพิ่ม CSS override .mat-sf-sap-panel; แต่ละ panel ปิดอีกอันเมื่อเปิด; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขภายในตัวกรองให้พื้นสีเดียวกัน และสไตล์ โดยอ้างอิงจากตัวกรองข้อความวัสดุ"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_sap_sort_letter_num_desc_top_clsd_f4',
      timestamp: '2026-11-05 15:36:00',
      timestampTh: '5 พ.ย. 2569, 15:36 น.',
      type: 'EDIT',
      typeBadge: 'จัดเรียงสถานะ SAP ให้ CLSD F4 อยู่บนสุด',
      badgeClass: 'badge-type-edit',
      title: 'เรียงคอลัมน์สถานะ SAP (ตาราง WBS และพัสดุ) ให้ CLSD F4 อยู่บนสุด ตามลำดับเดียวกับการ์ดสรุปสถานะ',
      targetSubject: 'sortWbsData (js/wbs.js), comparator statusSap และตัวกรองสถานะ SAP ใน js/materials.js',
      storageFile: 'js/wbs.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'กลุ่ม CLSD → TECO → REL และภายในกลุ่มเรียงอักษรมากสุดก่อน แล้วเลขมากสุดก่อน (CLSD F4, F2, E2 / TECO F2, F0, D3, D2 / REL D2, D1, C9...)',
      details: 'เพิ่มการแยกอักษรและเลขท้ายสถานะแบบ descending ในการเรียงตารางและรายการตัวกรอง; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "สถานะ SAP ให้เรียงตามรูป บนสุดคือ CLSD F4"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_sap_filter_order_desc_sub',
      timestamp: '2026-11-05 15:30:00',
      timestampTh: '5 พ.ย. 2569, 15:30 น.',
      type: 'EDIT',
      typeBadge: 'จัดเรียงตัวกรองสถานะ SAP หน้า WBS คงเหลือ',
      badgeClass: 'badge-type-edit',
      title: 'ตัวกรองสถานะ SAP หน้า WBS คงเหลือ: เรียงกลุ่ม CLSD → TECO → REL และภายในกลุ่มเรียงอักษร/เลขมากสุดก่อน',
      targetSubject: 'renderWbsSapThDropdownList (#wbsSapThDropdownList) ใน js/wbs.js',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ภายในแต่ละกลุ่มสถานะ เรียงอักษรอังกฤษจากมากไปน้อย แล้วเลขจากมากไปน้อย (เช่น REL D1, C3, C2, C1; CLSD F4, F2)',
      details: 'เพิ่ม parseSub แยกอักษรและเลขท้ายสถานะ แล้วเปรียบเทียบแบบ descending ใน comparator ของ sortedStatuses; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ตัวกรองสถานะ SAP เฉพาะหน้า WBS คงเหลือ เรียง CLSD/TECO/REL อักษรอังกฤษมากสุด และเลขมากสุด"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_mat_desc_filter_type_search',
      timestamp: '2026-11-05 15:25:00',
      timestampTh: '5 พ.ย. 2569, 15:25 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มช่องพิมพ์ค้นหาในตัวกรองข้อความวัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มช่องพิมพ์ค้นหาแถวบนสุดใน Dropdown ตัวกรอง "ข้อความวัสดุ"',
      targetSubject: 'แท็บพัสดุ: ตัวกรองข้อความวัสดุ (#matFilterMatDesc, #matDescDropdownPanel)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยน select ข้อความวัสดุเป็น Dropdown แบบกำหนดเอง มีช่องพิมพ์ค้นหาแถวบนสุด กรองรายการ (529 รายการ) ทันทีที่พิมพ์ กด Enter เลือกรายการแรก Esc ปิด',
      details: 'คง <select id="matFilterMatDesc"> ซ่อนไว้เพื่อให้ตรรกะ cascading เดิมทำงานต่อ เพิ่มปุ่ม #matFilterMatDescBtn, panel พร้อมช่องค้นหา, syncMatDescDropdown() เรียกท้าย refreshMatSubFilterOptions; เพิ่ม CSS .mat-desc-dd-*; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ในตัวกรองแถวบนสุด ให้เพิ่ม การค้นหาแบบพิมพ์ด้วย"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_mat_sap_status_order_clsd_teco_rel',
      timestamp: '2026-11-05 15:20:00',
      timestampTh: '5 พ.ย. 2569, 15:20 น.',
      type: 'EDIT',
      typeBadge: 'จัดเรียงสถานะ SAP (CLSD → TECO → REL)',
      badgeClass: 'badge-type-edit',
      title: 'เรียงสถานะ SAP แถวบนสุดตามกลุ่ม CLSD → TECO → REL ในหน้าพัสดุ (ตัวกรอง + ตาราง)',
      targetSubject: 'แท็บพัสดุ: ตัวกรองสถานะ SAP (renderMatSapThDropdownList) และการเรียงคอลัมน์สถานะ SAP ในตาราง (getFilteredMaterialRows)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'รายการสถานะ SAP ในตัวกรองและการเรียงคอลัมน์สถานะ SAP ของตารางพัสดุ เรียงตามกลุ่ม CLSD (F4, F2) → TECO (D2) → REL (D1, C1, C2, C3) แทนการเรียง A-Z เดิมที่ทำให้ REL มาก่อน TECO',
      details: 'เพิ่ม rank กลุ่ม CLSD=0, TECO=1, REL=2, อื่นๆ=3 แล้วเรียงรหัสย่อยในกลุ่มแบบ numeric ทั้งใน renderMatSapThDropdownList และ comparator ของ sKey statusSap; อัปเดต Cache Buster',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เรียงลำดับแถวบนสุดตามกลุ่มสถานะ SAP CLSD / TECO / REL"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_table_sort_sap_status_clsd_teco_rel',
      timestamp: '2026-11-05 15:14:00',
      timestampTh: '5 พ.ย. 2569, 15:14 น.',
      type: 'EDIT',
      typeBadge: 'จัดเรียงสถานะ SAP ตาราง WBS (CLSD -> TECO -> REL)',
      badgeClass: 'badge-type-edit',
      title: 'กำหนดลำดับการเรียงสถานะ SAP ในตาราง WBS คงเหลือ ให้เรียงจากบนสุดเป็น CLSD -> TECO -> REL',
      targetSubject: 'ตาราง WBS คงเหลือ (#wbsDataTable, sortWbsData และ wbsState.sortCol ใน js/wbs.js)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ปรับการเรียงลำดับคอลัมน์ "สถานะ SAP" เฉพาะตาราง WBS คงเหลือ ให้เรียงแถวบนสุดตามลำดับกลุ่มสถานะ CLSD -> TECO -> REL (แทนการเรียงตัวอักษร A-Z เดิมที่ทำให้ REL มาคั่นก่อน TECO) และตั้งค่าเริ่มต้นให้ตารางเรียงตามสถานะ SAP',
      details: '1) ใน js/wbs.js (sortWbsData): เพิ่ม getSapSortRank(status) กำหนดลำดับ CLSD = 0, TECO = 1, REL = 2, อื่นๆ = 3 เมื่อ sortCol === "statusSap" 2) ตั้งค่าเริ่มต้น wbsState.sortCol = "statusSap" และ wbsState.sortAsc = true; อัปเดต Cache Buster ?v=20261105_1514',
      sourceFile: 'คำสั่งผู้ใช้งาน: "สถานะ SAP เฉพาะตาราง WBS คงเหลือ ให้เรียงแถบบนสุดดังนี้ CLSD / TECO / REL" (ภาพ media_1793866140076_7143b30b.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (จัดลำดับการแสดงผลสถานะ SAP ในตาราง WBS คงเหลือเป็น CLSD -> TECO -> REL)'
    },
    {
      id: 'log_000_fix_data_history_mojibake_icons_nov5',
      timestamp: '2026-11-05 15:03:00',
      timestampTh: '5 พ.ย. 2569, 15:03 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขภาษาและสัญลักษณ์หน้าประวัติ',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขข้อความและสัญลักษณ์ไอคอนที่อ่านไม่ออก (Mojibake) ในหน้าประวัติการนำเข้าและแก้ไขข้อมูล พร้อมอัปเดตวันที่ในผัง Model View',
      targetSubject: 'หน้าประวัติการนำเข้า & แก้ไขข้อมูล (#tab-data-history, renderTimelineItemsHtml, openModelViewModal, ตาราง System Storage Files)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'แก้ไขสัญลักษณ์และข้อความที่เพี้ยนอ่านไม่ออกในการ์ดประวัติการแก้ไข (Timeline), ตารางไฟล์จัดเก็บข้อมูล (System Storage Files) และหน้าต่าง Model View Modal ให้แสดงผลถูกต้องคมชัด 100% พร้อมอัปเดตวันที่ในการ์ดสถิติและผังการไหลของข้อมูลเป็น 5 พ.ย. 2569',
      details: '1) ใน js/data_history.js: แก้ไข typeIcons (EDIT: ✏️, IMPORT: 📥, MERGE: 🔄, CONFIG: ⚙️, default: 📑), ไอคอนเวลา 🕒, ไอคอนไฟล์ 📄, ไอคอนค้นหา 🔍, ไอคอนแจ้งเตือน ⚠️ และปุ่มปิดหน้าต่าง ✕ ที่ถูกเข้ารหัสเพี้ยนเป็น CP874 2) อัปเดตการ์ดสถิติและผังการไหลของข้อมูล Stage 1/Stage 3 ให้ตรงกับไฟล์ 04, 06, 07, 08 ล่าสุด (5 พ.ย. 69); อัปเดต Cache Buster ?v=20261105_1503',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไข ภาษาหน้าประวัติ ที่อ่านไม่ออก"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (แก้ไขข้อความและไอคอนที่อ่านไม่ออกในหน้าประวัติข้อมูลทั้งหมด)'
    },
    {
      id: 'log_000_update_materials_file_08_nov5',
      timestamp: '2026-11-05 14:54:00',
      timestampTh: '5 พ.ย. 2569, 14:54 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 08 พัสดุคงเหลือ (5 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลพัสดุคงเหลือในคลังจากไฟล์ 08 พัสดุคงเหลือ MB52.xlsx ล่าสุด วันที่ 5 พ.ย. 2569 (js/data_materials_08.js)',
      targetSubject: 'ฐานข้อมูลพัสดุคงเหลือในคลัง (js/data_materials_08.js) และป้ายแสดงวันที่แก้ไขล่าสุดในแท็บรายการพัสดุ (#matHChartFileDates)',
      storageFile: 'js/data_materials_08.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตข้อมูลจากไฟล์ 08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด 5 พ.ย. 2569, 14:51 น., ขนาด 115.3 KB, ต้นฉบับ 1,935 แถว) รวมเป็น 1,375 คู่พัสดุ-โรงงาน (347 รหัสวัสดุ, 6 คลัง/โรงงาน; คงเหลือ SLoc 0021 งบ C รวม 754,934.519 หน่วย และ SLoc 0022 งบ I,P รวม 2,251,933.896 หน่วย) บันทึกลง js/data_materials_08.js (112.0 KB) พร้อมอัปเดตวันที่แก้ไขล่าสุดเป็น "5 พ.ย. 69" บนการ์ดตัวกรองรายการพัสดุและผัง Model View',
      details: '1) รันสคริปต์ build_data_materials_08.ps1 สร้าง window.AUC_MAT08_STOCK ใหม่จากไฟล์ 08 พัสดุคงเหลือ MB52.xlsx (meta.lastModifiedShortTh = "5 พ.ย. 69", meta.lastModifiedTh = "5 พ.ย. 2569, 14:51 น.") 2) อัปเดต DATA_SOURCE_CATALOG (src_08) และ SYSTEM_STORAGE_FILES ใน js/data_history.js; อัปเดต Cache Buster ?v=20261105_1454',
      sourceFile: '08 พัสดุคงเหลือ MB52.xlsx (แก้ไขล่าสุด 5 พ.ย. 2569, 14:51 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง (อัปเดตฐานข้อมูลปริมาณพัสดุคงเหลือในคลัง MB52 ทั้ง 6 คลังในแท็บรายการพัสดุ)'
    },
    {
      id: 'log_000_mat_top_file_dates_add_file_04_sap',
      timestamp: '2026-11-05 14:49:00',
      timestampTh: '5 พ.ย. 2569, 14:49 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มแสดงวันที่ไฟล์ 04 สถานะ SAP',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มแสดงข้อความ "ไฟล์ 04 สถานะ SAP แก้ไขล่าสุด: 5 พ.ย. 69" บนแถบบรรทัดบนสุดของการ์ดตัวกรองรายการพัสดุ (#matHChartFileDates)',
      targetSubject: 'แถบแสดงวันที่แก้ไขล่าสุดในการ์ดตัวกรองรายการพัสดุ (#matHChartFileDates ใน js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม "ไฟล์ 04 สถานะ SAP แก้ไขล่าสุด: 5 พ.ย. 69" ต่อท้ายไฟล์ 07 และไฟล์ 08 ในบรรทัดบนสุดของการ์ดตัวกรองรายการพัสดุ',
      details: 'js/materials.js (renderMaterialsTab): เพิ่ม <span class="mat-hchart-fdate-sep">|</span><span class="mat-hchart-fdate-item fdate-04">ไฟล์ 04 สถานะ SAP แก้ไขล่าสุด: <strong id="matChartFile04Date">5 พ.ย. 69</strong></span> ใน #matHChartFileDates; อัปเดต Cache Buster ?v=20261105_1449',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มแสดง updadte wa]N 04 สถานะ sap แก้ไขล่าสุด..." (ภาพ media_1793864876340_1d1e5d81.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (เพิ่มการแสดงวันที่แก้ไขล่าสุดของไฟล์ 04 สถานะ SAP บนการ์ดตัวกรองรายการพัสดุ)'
    },
    {
      id: 'log_000_mat_table_sap_subdate_nov5',
      timestamp: '2026-11-05 14:46:00',
      timestampTh: '5 พ.ย. 2569, 14:46 น.',
      type: 'EDIT',
      typeBadge: 'อัปเดตวันที่ใต้หัวคอลัมน์ตารางพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'อัปเดตข้อความวันที่แก้ไขล่าสุดใต้หัวคอลัมน์ "สถานะ SAP" (อ้างอิงไฟล์ 04 ZBUDR064) และ "วัสดุ" (อ้างอิงไฟล์ 07 CN52N) ในตารางรายการพัสดุเป็น "5 พ.ย. 69"',
      targetSubject: 'หัวคอลัมน์ตารางรายการพัสดุ (.th-sub-date-text ใน js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนข้อความวันที่แก้ไขล่าสุดใต้หัวคอลัมน์ "สถานะ SAP" ในตารางรายการพัสดุจาก "แก้ไขล่าสุด: 30 ต.ค. 69" เป็น "แก้ไขล่าสุด: 5 พ.ย. 69" (ตามไฟล์ 04 ZBUDR064) และใต้หัวคอลัมน์ "วัสดุ" เป็น "ไฟล์ 07: 5 พ.ย. 69 14:31 น."',
      details: 'js/materials.js (renderMaterialsTable): อัปเดต subDateHtml ของ col.id === "statusSap" เป็น "แก้ไขล่าสุด: 5 พ.ย. 69" และ col.id === "matCode" เป็น "ไฟล์ 07: 5 พ.ย. 69 14:31 น."; อัปเดต Cache Buster ?v=20261105_1446',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไข / ใช้วันไหน" (ภาพ media_1793864685868_3d1d5bb6.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (อัปเดตวันที่แก้ไขล่าสุดใต้หัวคอลัมน์ในตารางรายการพัสดุให้ตรงกับไฟล์ 04 และไฟล์ 07)'
    },
    {
      id: 'log_000_update_materials_file_07_nov5',
      timestamp: '2026-11-05 14:37:00',
      timestampTh: '5 พ.ย. 2569, 14:37 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 07 พัสดุค้างเบิก (5 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและอัปเดตฐานข้อมูลพัสดุค้างเบิกจากไฟล์ 07 พัสดุค้างเบิก CN52N.xlsx ล่าสุด วันที่ 5 พ.ย. 2569 (js/data_materials_07.js)',
      targetSubject: 'ฐานข้อมูลพัสดุค้างเบิก (js/data_materials_07.js) และป้ายแสดงวันที่แก้ไขล่าสุดในแท็บรายการพัสดุ (#matHChartFileDates)',
      storageFile: 'js/data_materials_07.js, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตข้อมูลจากไฟล์ 07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด 5 พ.ย. 2569, 14:31 น., ขนาด 6.34 MB, ต้นฉบับ 99,424 แถว) กรองเฉพาะ Mvt.type 281 ได้ 75,804 รายการ (1,613 งาน WBS, 591 รหัสวัสดุ) บันทึกลง js/data_materials_07.js (3.50 MB) พร้อมอัปเดตวันที่แก้ไขล่าสุดเป็น "5 พ.ย. 69" บนการ์ดตัวกรองรายการพัสดุและผัง Model View',
      details: '1) รันสคริปต์ import_materials_07.ps1 สร้าง window.AUC_MAT07_COMPACT ใหม่จากไฟล์ 07 พัสดุค้างเบิก CN52N.xlsx (75,804 แถว Mvt 281, meta.lastModifiedShortTh = "5 พ.ย. 69", meta.lastModifiedTh = "5 พ.ย. 2569, 14:31 น.") 2) อัปเดต DATA_SOURCE_CATALOG (src_07) และ SYSTEM_STORAGE_FILES ใน js/data_history.js; อัปเดต Cache Buster ?v=20261105_1437',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด 5 พ.ย. 2569, 14:31 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง (อัปเดตฐานข้อมูลปริมาณพัสดุค้างเบิก CN52N ทั้งระบบในแท็บรายการพัสดุ)'
    },
    {
      id: 'log_000_mat_top_file_dates_rename_07_08',
      timestamp: '2026-11-05 14:28:00',
      timestampTh: '5 พ.ย. 2569, 14:28 น.',
      type: 'EDIT',
      typeBadge: 'ปรับชื่อไฟล์ 07 & 08 บนตัวกรองพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขข้อความชื่อไฟล์บรรทัดบนสุดของการ์ดตัวกรองรายการพัสดุเป็น "ไฟล์ 07 พัสดุค้างเบิก" และ "ไฟล์ 08 พัสดุคงเหลือ"',
      targetSubject: 'แถบแสดงวันที่แก้ไขล่าสุดในการ์ดตัวกรองรายการพัสดุ (#matHChartFileDates ใน js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนข้อความจาก "ไฟล์ค้างเบิกพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์คงเหลือพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69" เป็น "ไฟล์ 07 พัสดุค้างเบิก แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์ 08 พัสดุคงเหลือ แก้ไขล่าสุด: 30 ต.ค. 69"',
      details: 'js/materials.js (renderMaterialsTab): เปลี่ยนป้ายข้อความใน .fdate-07 เป็น "ไฟล์ 07 พัสดุค้างเบิก แก้ไขล่าสุด:" และ .fdate-08 เป็น "ไฟล์ 08 พัสดุคงเหลือ แก้ไขล่าสุด:"; อัปเดต Cache Buster ?v=20261105_1428',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ไฟล์ 07 พัสดุค้างเบิก และ ไฟล์ 08 พัสดุคงเหลือ" (ภาพ media_1793863531319_96135d8c.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับข้อความป้ายชื่อไฟล์บนการ์ดตัวกรองในแท็บรายการพัสดุ)'
    },
    {
      id: 'log_000_update_wbs_file_04_and_06_nov5',
      timestamp: '2026-11-05 14:20:00',
      timestampTh: '5 พ.ย. 2569, 14:20 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 & 06 (5 พ.ย. 69)',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าและผสานข้อมูลใหม่จากไฟล์ 04 ZBUDR064 และไฟล์ 06 CN41 มูลค่า AUC ล่าสุด วันที่ 5 พ.ย. 2569 เข้าสู่ฐานข้อมูลหลัก (js/data_wbs.js)',
      targetSubject: 'ฐานข้อมูลรวมงาน WBS คงเหลือ (js/data_wbs.js) และป้ายแสดงวันที่แก้ไขล่าสุดทุกตำแหน่งในหน้าเว็บ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/data_history.js, index.html',
      changeSummary: 'อัปเดตข้อมูลไฟล์ 04 (แก้ไขล่าสุด 5 พ.ย. 2569, 14:09 น.) และไฟล์ 06 (06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 5 พย 69.xlsx แก้ไขล่าสุด 5 พ.ย. 2569, 14:14 น.) จับคู่ WBS ครบ 2,083 งาน (100%) มีการเปลี่ยนแปลงสถานะ SAP 250 งาน, มูลค่า AUC 20 งาน (รวม 643,201,468.93 บาท), % เบิกพัสดุ 255 งาน และ % เบิก คชจ. 44 งาน พร้อมอัปเดตป้ายวันที่แก้ไขล่าสุดเป็น 5 พ.ย. 69 ครบทุกจุด',
      details: '1) เตรียมคอลัมน์ X (% เบิกพัสดุ) และ Y (% เบิก คชจ.) ในไฟล์ 04 และผสานไฟล์ 03 + 04 + 05 + 06 + Google Sheet Live API ลงใน js/data_wbs.js (2.42 MB) 2) อัปเดตวันที่แก้ไขล่าสุดเป็น "5 พ.ย. 69" ใน #wbsHeaderDatesPlain, .th-sub-date-text, #wbsKpiSapDateText, .bar-sap-date-plain, .pill-file-04, .pill-file-05, DATA_SOURCE_CATALOG, SYSTEM_STORAGE_FILES และ #dataHistoryBadge; อัปเดต Cache Buster ?v=20261105_1420',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (5 พ.ย. 69 14:09 น.), 06 WBS CN41 มูลค่า AUC ล่าสุด วันที่ 5 พย 69.xlsx (5 พ.ย. 69 14:14 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง (อัปเดตฐานข้อมูลสถานะ SAP, % เบิกพัสดุ/คชจ. และมูลค่า AUC ล่าสุดของงาน WBS ทั้ง 2,083 โครงการ)'
    },
    {
      id: 'log_000_wbs_floating_card_enlarge_target_row_font',
      timestamp: '2026-11-05 12:01:00',
      timestampTh: '5 พ.ย. 2569, 12:01 น.',
      type: 'EDIT',
      typeBadge: 'ขยายขนาดตัวอักษรเป้าหมายเดือน',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มขนาดตัวอักษรคำว่า "เป้าหมายเดือน", ป้ายเดือน และยอดเงินเป้าหมาย ในกล่องลอยสรุป Checkbox สีฟ้า (#wbsTableFloatingSelection)',
      targetSubject: 'แถวเป้าหมายเดือนในกล่องลอยสรุป Checkbox (#wbsFloatingTargetRow)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ขยายขนาดฟอนต์ของ .wbs-floating-target-label ("เป้าหมายเดือน"), .wbs-floating-target-month (เดือน) และ .wbs-floating-target-mb (ยอดเงินในการ์ดสีแดง) เป็น 0.88rem ให้อ่านชัดเจนยิ่งขึ้น',
      details: 'css/styles.css: ปรับ .wbs-floating-target-icon เป็น 0.90rem, .wbs-floating-target-label เป็น 0.88rem (font-weight: 700), .wbs-floating-target-month เป็น 0.88rem (padding: 2px 8px) และ .wbs-floating-target-mb เป็น 0.88rem (padding: 2px 8px); อัปเดต Cache Buster ?v=20261105_1201',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มขนาดอักษร เป้าหมายเดือน และ เดือน และ เงิน"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (เพิ่มความชัดเจนของตัวอักษรแถวเป้าหมายเดือนในกล่องลอย Checkbox)'
    },
    {
      id: 'log_000_wbs_floating_card_restore_target_red_card',
      timestamp: '2026-11-05 11:56:00',
      timestampTh: '5 พ.ย. 2569, 11:56 น.',
      type: 'EDIT',
      typeBadge: 'คืนค่าการ์ดสีแดงเป้าหมายเดือน',
      badgeClass: 'badge-type-edit',
      title: 'คืนค่ารูปแบบการ์ดสีแดงของยอดเป้าหมายเดือน (#wbsFloatingTargetMb) ในกล่องลอยสรุป Checkbox โดยคงการ์ดสีแดงของปุ่ม "ล้าง" ไว้ตามเดิม',
      targetSubject: 'กล่องลอยสรุปรายการที่เลือกใน Checkbox (#wbsTableFloatingSelection / #wbsFloatingTargetMb)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'คืนค่า .wbs-floating-target-mb ให้แสดงเป็นการ์ดสีแดงตัวอักษรสีขาว (background: rgba(220, 38, 38, 0.92), border: 1px solid rgba(254, 202, 202, 0.85), color: #FFFFFF) และคงปุ่ม "ล้าง" (.wbs-floating-sel-clear) เป็นการ์ดสีแดงไว้ตามเดิม',
      details: 'css/styles.css: คืนค่า .wbs-floating-target-mb เป็นการ์ดสีแดงขอบสว่างเหมือนเดิม ยกเว้นปุ่มล้างค่า (.wbs-floating-sel-clear) ที่คงการ์ดสีแดงไว้; อัปเดต Cache Buster ?v=20261105_1156',
      sourceFile: 'คำสั่งผู้ใช้งาน: "คืนค่าเดิการ์ดลอย ก่อน ยกเว้นปุ่มล้างค่า / ใช้การ์ดแดง เป้าหมาเยเดือน"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (คืนค่ารูปแบบการ์ดสีแดงของยอดเป้าหมายเดือนในกล่องลอย Checkbox)'
    },
    {
      id: 'log_000_wbs_floating_card_soft_red_target_text',
      timestamp: '2026-11-05 11:51:00',
      timestampTh: '5 พ.ย. 2569, 11:51 น.',
      type: 'EDIT',
      typeBadge: 'ปรับโทนสีแดงสบายตา',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงโทนสีแดงของตัวเลขเป้าหมายเดือน (#wbsFloatingTargetMb) ในกล่องลอยสรุป Checkbox สีฟ้า ให้อ่านชัดเจนและไม่แสบตา',
      targetSubject: 'กล่องลอยสรุปรายการที่เลือกใน Checkbox (#wbsTableFloatingSelection / #wbsFloatingTargetMb)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสีตัวอักษร #wbsFloatingTargetMb จากสีแดงสด (#FF3B3B) ที่ตัดกับพื้นสีฟ้าแล้วพร่าตา เป็นสีแดงคอรัลสว่างสบายตา (#FCA5A5) ขนาด 0.86rem พร้อมเงาหลังคมชัด (0 1px 2px rgba(0, 0, 0, 0.65))',
      details: 'css/styles.css: ปรับ .wbs-floating-target-mb เป็น color: #FCA5A5; font-size: 0.86rem; font-weight: 800; letter-spacing: 0.2px; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65); อัปเดต Cache Buster ?v=20261105_1151',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขสีแดง มองให้ชัดเจนไม่แสบตา" (ภาพ media_1793853467071_f6ba4bb5.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับโทนสีตัวอักษรเป้าหมายเดือนในกล่องลอย Checkbox ให้อ่านง่ายและสบายตา)'
    },
    {
      id: 'log_000_hide_kpi_target_badges_when_no_work',
      timestamp: '2026-11-05 11:39:00',
      timestampTh: '5 พ.ย. 2569, 11:39 น.',
      type: 'EDIT',
      typeBadge: 'ซ่อนเกณฑ์วัด KPI เมื่อไม่มีงาน',
      badgeClass: 'badge-type-edit',
      title: 'ซ่อนป้ายเกณฑ์วัดเป้าหมาย KPI บนแท่งกราฟ 8 ประเภทเกณฑ์วัด ในกรณีที่เกณฑ์วัดนั้น "ไม่มีงาน" (isNoWork)',
      targetSubject: 'กราฟร้อยละความสำเร็จการปิดงาน (% Closed) แยกตาม 8 ประเภทเกณฑ์วัด (#topCriteriaBarChart)',
      storageFile: 'js/chart.js, js/app.js, index.html, js/data_history.js',
      changeSummary: 'เมื่อแท่งกราฟเกณฑ์วัดใดมีสถานะ "ไม่มีงาน" (isNoWork === true) ระบบจะไม่แสดงป้ายเกณฑ์วัดเป้าหมาย KPI (เช่น KPI ธ.ค. 100.00%, KPI ก.ย. 80.00%) เหนือแท่งกราฟนั้น',
      details: 'js/chart.js (renderBarChart): เพิ่มเงื่อนไข !isNoWork ก่อนวาด barTargetLines และ targetBenchmark; js/app.js: กำหนด barTargetLines: isNoWork ? [] : barTargetLines และ kpiTargets: isNoWork ? [] : kpiTargets; อัปเดต Cache Buster ?v=20261105_1139',
      sourceFile: 'คำสั่งผู้ใช้งาน: "หากไม่มีงาน ไม่ต้องแสดงเกณวัด วงแดง" (ภาพ media_1793852703877_1e208124.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับการแสดงผลกราฟ 8 ประเภทเกณฑ์วัดเมื่อหน่วยงานไม่มีงานในเกณฑ์นั้น)'
    },
    {
      id: 'log_000_wbs_floating_card_target_red_text_and_clear_red_card',
      timestamp: '2026-11-05 11:33:00',
      timestampTh: '5 พ.ย. 2569, 11:33 น.',
      type: 'EDIT',
      typeBadge: 'ปรับแต่งกล่องลอย Checkbox สีฟ้า',
      badgeClass: 'badge-type-edit',
      title: 'ปรับแต่งกล่องลอยสรุป Checkbox (#wbsTableFloatingSelection): นำพื้นหลังการ์ดยอดเป้าหมายเดือนออกและแสดงเป็นตัวอักษรสีแดง พร้อมเพิ่มการ์ดพื้นหลังสีแดงให้ปุ่ม "ล้าง"',
      targetSubject: 'กล่องลอยสรุปการเลือก Checkbox บนตาราง WBS (#wbsTableFloatingSelection / #wbsFloatingTargetMb / #wbsFloatingSelClearBtn)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: '1) วงเหลือง (#wbsFloatingTargetMb): นำกรอบการ์ดพื้นหลังออก แสดงเป็นตัวอักษรสีแดง (#FF3B3B) 2) วงแดง (#wbsFloatingSelClearBtn ปุ่ม "ล้าง"): เพิ่มพื้นหลังการ์ดสีแดงและขอบสว่างให้เด่นชัด',
      details: 'css/styles.css: ปรับ .wbs-floating-target-mb เป็น background: transparent !important; border: none !important; color: #FF3B3B; และปรับ .wbs-floating-sel-clear ให้มีพื้นหลังการ์ดสีแดง linear-gradient(135deg, #EF4444 0%, #DC2626 100%) และขอบสีอ่อน; อัปเดต Cache Buster ?v=20261105_1133',
      sourceFile: 'คำสั่งผู้ใช้งาน: "วงเหลือง แก้ไขไม่มีการ์ด และแสดงอักษรสีแดง / วงแดงเพิ่มการ์ดสีแดง" (ภาพ media_1793852499714_797dcd24.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับแต่ง UI กล่องลอยสรุป Checkbox ในแท็บ WBS)'
    },
    {
      id: 'log_000_remove_wbs_checkbox_clear_btn_under_sap_cards',
      timestamp: '2026-11-05 11:31:00',
      timestampTh: '5 พ.ย. 2569, 11:31 น.',
      type: 'EDIT',
      typeBadge: 'นำปุ่มล้าง Checkbox ใต้การ์ด SAP ออก',
      badgeClass: 'badge-type-edit',
      title: 'นำปุ่ม "ล้างข้อมูลที่เลือกจาก Check Box" (#wbsCheckboxClearBtn) ด้านล่างขวาใต้แถบการ์ดสรุปสถานะ SAP ออกตามคำสั่งผู้ใช้งาน',
      targetSubject: 'ส่วนสรุปสถานะ SAP ในหน้าติดตามงาน WBS คงเหลือ (#wbsSapSummarySection)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ลบแถบ .wbs-sap-summary-footer-bar และปุ่ม "ล้างข้อมูลที่เลือกจาก Check Box" ที่อยู่ด้านล่างขวาใต้การ์ดสรุปสถานะ SAP ออก',
      details: 'js/wbs.js (renderWbsSapSummary): นำ footerHtml (.wbs-sap-summary-footer-bar / #wbsCheckboxClearBtn) ออก โดยใช้ container.innerHTML = headerHtml + cardsHtml; อัปเดต Cache Buster ?v=20261105_1131',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เอาออก วงเหลือง" (ภาพ media_1793852437992_81c3c788.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับหน้าตา UI ส่วนการ์ดสรุปสถานะ SAP ในแท็บ WBS)'
    },
    {
      id: 'log_000_wbs_fullscreen_table_header_toolbar_visible',
      timestamp: '2026-11-05 11:29:00',
      timestampTh: '5 พ.ย. 2569, 11:29 น.',
      type: 'EDIT',
      typeBadge: 'เปิดใช้แถบเมนูตารางในโหมดเต็มจอ',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขโหมดขยายตารางเต็มจอ (.table-card.is-fullscreen) ให้แสดงและใช้งานแถบเมนูหัวตาราง (เกณฑ์วัด, ส่งออก CSV, ซิงค์ Google Sheet, เลือกคอลัมน์, แถวต่อหน้า, ล้างตัวเลือก) ได้ครบทุกปุ่ม',
      targetSubject: 'ตาราง WBS และตารางรายการพัสดุในโหมดขยายเต็มจอ (#wbsTableCard.is-fullscreen / .table-header-bar)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'แก้ไขระยะขอบบน (padding-top) ของ .table-card.is-fullscreen ไม่ให้ถูกแถบตัวกรองบนสุด (#topStickyFilterBar) บังแถบเมนูหัวตาราง พร้อมเปิดแสดงป้ายเกณฑ์วัด (.wbs-table-active-criteria) และกำหนด z-index ให้เมนูเลือกคอลัมน์แสดงทับหัวตารางได้อย่างสมบูรณ์ในโหมดเต็มจอ',
      details: 'css/styles.css: (1) แก้ไข .table-card.is-fullscreen กำหนด padding: calc(54px + 0.65rem) 1.25rem 0.65rem 1.25rem !important; เพื่อไม่ให้ #topStickyFilterBar บังแถบ .table-header-bar (2) เปลี่ยน .table-card.is-fullscreen .wbs-table-active-criteria เป็น display: inline-flex !important; (3) กำหนด position: relative !important; z-index: 500 !important; บน .table-card.is-fullscreen .table-header-bar เพื่อให้ป๊อปอัปเลือกคอลัมน์ลอยอยู่เหนือหัวตาราง; อัปเดต Cache Buster ?v=20261105_1129',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ใช้เมนูวงเหลือง ในหน้า จอขยายเต็มจอด้วย" (ภาพ media_1793852356242_faae5556.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (ทำให้แถบเมนูหัวตารางและตัวกรองคอลัมน์ทั้งหมดใช้งานได้ในหน้าจอขยายเต็มจอ)'
    },
    {
      id: 'log_000_mat_file07_08_dates_readonly_nonclickable',
      timestamp: '2026-11-05 11:09:00',
      timestampTh: '5 พ.ย. 2569, 11:09 น.',
      type: 'EDIT',
      typeBadge: 'ตั้งค่าวันที่ไฟล์แสดงอย่างเดียว',
      badgeClass: 'badge-type-edit',
      title: 'ปรับข้อความวันที่แก้ไขล่าสุดของไฟล์ค้างเบิกพัสดุและไฟล์คงเหลือพัสดุ (#matHChartFileDates) ให้แสดงอย่างเดียว กดคลิกอะไรไม่ได้',
      targetSubject: 'การ์ดตัวกรองรายการที่พบพัสดุ (#matSubFilterBar / #matHChartFileDates)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'นำ onclick และเอฟเฟกต์ปุ่มกดออกจากข้อความ "ไฟล์ค้างเบิกพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์คงเหลือพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69" พร้อมกำหนด pointer-events: none; cursor: default; ให้แสดงเป็นข้อความเพียงอย่างเดียว ไม่สามารถกดคลิกได้',
      details: 'js/materials.js (ensureMaterialsDomBuilt): ลบ onclick="if(window.openDhModelModal)..." และ title ออกจาก .mat-hchart-fdate-item; css/styles.css: กำหนด pointer-events: none; cursor: default; ใน .mat-top-file-dates-bar และ .mat-hchart-fdate-item และลบเอฟเฟกต์ hover; อัปเดต Cache Buster ?v=20261105_1109',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แสดงอย่างเดียว กดอะไรไมาได้" (ภาพ media_1793851020936_3120250d.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับสถานะข้อความวันที่แก้ไขไฟล์ให้แสดงอย่างเดียว ไม่สามารถคลิกได้)'
    },
    {
      id: 'log_000_mat_budget_filter_sync_wh_stock_and_table',
      timestamp: '2026-11-05 11:02:00',
      timestampTh: '5 พ.ย. 2569, 11:02 น.',
      type: 'EDIT',
      typeBadge: 'ซิงค์ตัวกรองงบกับเหลือคลัง & ตารางล่าง',
      badgeClass: 'badge-type-edit',
      title: 'อัปเดตตัวกรองปุ่มค้างเบิก งบ I, P (สีแดงเข้ม) / งบ C (สีส้มอ่อน) ให้เปลี่ยนยอด "เหลือคลัง" ในตารางแต่ละคลังพัสดุ และกรองตารางด้านล่างตามงบที่เลือก',
      targetSubject: 'หน้ารายการพัสดุ (#matHChartCard / #matWhStandaloneCard / #matTableCard)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เมื่อคลิกเลือกปุ่ม "ค้างเบิก งบ I, P (สีแดงเข้ม)" หรือ "ค้างเบิก งบ C (สีส้มอ่อน)" นอกจากจะกรองกราฟและยอดค้างเบิกคลังแล้ว จะอัปเดตคอลัมน์ "เหลือคลัง" ของทั้ง 6 คลัง (แยกตาม SLoc 0022 งบ I,P หรือ SLoc 0021 งบ C) และกรองรายการในตารางด้านล่างให้แสดงเฉพาะงบที่เลือกทันที',
      details: 'js/materials.js: (1) getFilteredMaterialRows() กรองด้วย activeBudgetFilter (IP หรือ C) แม้ยังไม่ได้คลิกเลือกรายการวัสดุเดี่ยว เพื่อให้ตารางด้านล่างเปลี่ยนตามปุ่มงบที่เลือกทันที (2) renderMatWarehouseSummary() คำนวณยอดคงคลังรวมรายคลังแยกตาม SLoc 0022 (stockIp) และ SLoc 0021 (stockC) เมื่อเลือกปุ่มงบ IP หรือ C โดยไม่ต้องเลือกรายการพัสดุเดี่ยว พร้อมเปลี่ยนป้ายหัวคอลัมน์เป็น "คงคลัง SLoc 0022" หรือ "คงคลัง SLoc 0021" (3) renderMaterialsTab() แสดงป้ายสถานะงบที่เลือกและปุ่มล้างตัวกรองงบในหัวตารางด้านล่าง; อัปเดต Cache Buster ?v=20261105_1102',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เลือก ค้างเบิก สีส้ม / สีแดง ให้ ตารางแต่ละคลังคงเหลือเปลร่ยนด้วย และตารางด้านล่าง" (ภาพ media_1793850901304_89f665aa.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (ซิงค์ตัวกรองงบ I,P / งบ C ครบทั้งกราฟ ตารางคลังพัสดุฝั่งเหลือคลัง และตารางรายการพัสดุด้านล่าง)'
    },
    {
      id: 'log_000_move_mat_file07_08_dates_inside_filter_card',
      timestamp: '2026-11-05 10:54:00',
      timestampTh: '5 พ.ย. 2569, 10:54 น.',
      type: 'EDIT',
      typeBadge: 'ย้ายวันที่ไฟล์เข้าการ์ดตัวกรอง',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายข้อความวันที่แก้ไขล่าสุดของไฟล์ค้างเบิกพัสดุและไฟล์คงเหลือพัสดุ เข้าไปแสดงด้านบนสุดภายในกรอบการ์ดตัวกรองรายการที่พบพัสดุ (#matSubFilterBar)',
      targetSubject: 'การ์ดตัวกรองรายการที่พบพัสดุ (#matSubFilterBar / #matHChartFileDates)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'นำข้อความ "ไฟล์ค้างเบิกพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์คงเหลือพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69" เข้าไปแสดงเป็นบรรทัดบนสุดภายในการ์ดตัวกรองรายการที่พบพัสดุ (#matSubFilterBar)',
      details: 'js/materials.js (ensureMaterialsDomBuilt): ย้าย #matHChartFileDates เข้าเป็นลูกตัวแรกภายใน #matSubFilterBar; css/styles.css: กำหนด .mat-top-file-dates-bar (flex: 0 0 100%; width: 100%) แสดงแถวบนสุดในการ์ดตัวกรอง; อัปเดต Cache Buster ?v=20261105_1054',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แสดงในการ์ด"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (จัดวางข้อความวันที่แก้ไขไฟล์ไว้บรรทัดบนสุดภายในการ์ดตัวกรอง)'
    },
    {
      id: 'log_000_move_mat_file07_08_dates_above_filter',
      timestamp: '2026-11-05 10:51:00',
      timestampTh: '5 พ.ย. 2569, 10:51 น.',
      type: 'EDIT',
      typeBadge: 'ย้ายวันที่ไฟล์ไว้บนตัวกรอง',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายตำแหน่งข้อความวันที่แก้ไขล่าสุดของไฟล์ค้างเบิกพัสดุและไฟล์คงเหลือพัสดุ ไปไว้ด้านบนแถบตัวกรองรายการที่พบพัสดุ (#matSubFilterBar)',
      targetSubject: 'หน้ารายการพัสดุ (#tab-materials / #matHChartFileDates / #matSubFilterBar)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ย้ายข้อความ "ไฟล์ค้างเบิกพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์คงเหลือพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69" จากหัวการ์ดกราฟขึ้นไปแสดงที่บรรทัดด้านบนของแถบตัวกรองรายการที่พบพัสดุ ตามลูกศรชี้ในภาพผู้ใช้งาน',
      details: 'js/materials.js (ensureMaterialsDomBuilt): ย้าย #matHChartFileDates (.mat-top-file-dates-bar) ไปวางเหนือ #matSubFilterBar; css/styles.css: เพิ่ม .mat-top-file-dates-bar จัดวางเป็นตัวอักษรล้วนเหนือกล่องตัวกรอง; อัปเดต Cache Buster ?v=20261105_1051',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ย้ายตำแหน่งไว้ บนตัวกรอง" (ภาพ media_1793850557729_8ebf880e.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับตำแหน่งการแสดงวันที่แก้ไขไฟล์ต้นทางในหน้ารายการพัสดุ)'
    },
    {
      id: 'log_000_mat_hchart_rename_file07_08_labels',
      timestamp: '2026-11-05 10:44:00',
      timestampTh: '5 พ.ย. 2569, 10:44 น.',
      type: 'EDIT',
      typeBadge: 'เปลี่ยนชื่อไฟล์ค้างเบิก & คงเหลือพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนข้อความแสดงชื่อไฟล์บนหัวกราฟรายการพัสดุจาก "ไฟล์ 07 / ไฟล์ 08" เป็น "ไฟล์ค้างเบิกพัสดุ / ไฟล์คงเหลือพัสดุ"',
      targetSubject: 'ส่วนหัวการ์ดกราฟรายการพัสดุ (#matHChartFileDates)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนข้อความจาก "ไฟล์ 07 แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์ 08 แก้ไขล่าสุด: 30 ต.ค. 69" เป็น "ไฟล์ค้างเบิกพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์คงเหลือพัสดุ แก้ไขล่าสุด: 30 ต.ค. 69"',
      details: 'js/materials.js (ensureMaterialsDomBuilt): ปรับข้อความใน #matHChartFileDates เป็น "ไฟล์ค้างเบิกพัสดุ แก้ไขล่าสุด: ..." และ "ไฟล์คงเหลือพัสดุ แก้ไขล่าสุด: ..."; อัปเดต Cache Buster ?v=20261105_1044',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขชื่อ ไฟล์07 เป็น ไฟล์ค้างเบิกพัสดุ / ไฟล์ 08 เป็น ไฟล์คงเหลือพัสดุ"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับชื่อเรียกไฟล์บนหัวกราฟพัสดุให้เข้าใจง่ายขึ้น)'
    },
    {
      id: 'log_000_mat_hchart_file07_08_plain_text_fixed_top',
      timestamp: '2026-11-05 10:40:00',
      timestampTh: '5 พ.ย. 2569, 10:40 น.',
      type: 'EDIT',
      typeBadge: 'ปรับวันที่ไฟล์ 07 & 08 เป็นตัวอักษร',
      badgeClass: 'badge-type-edit',
      title: 'ปรับการแสดงวันที่แก้ไขล่าสุดของไฟล์ 07 และไฟล์ 08 เป็นตัวอักษรล้วน (ไม่มีกรอบการ์ด) และล็อคไว้ที่บรรทัดบนสุดเสมอ',
      targetSubject: 'ส่วนหัวการ์ดกราฟรายการพัสดุ (#matHChartCard / #matHChartFileDates)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'นำกรอบและพื้นหลังการ์ดออกจากวันที่แก้ไขไฟล์ 07 และ 08 ให้แสดงเป็นตัวอักษรล้วน "ไฟล์ 07 แก้ไขล่าสุด: 30 ต.ค. 69 | ไฟล์ 08 แก้ไขล่าสุด: 30 ต.ค. 69" พร้อมล็อค (flex-wrap: nowrap) ให้อยู่บรรทัดบนสุดเสมอ',
      details: 'js/materials.js: แสดงข้อความล้วนใน #matHChartFileDates; css/styles.css: กำหนด .mat-hchart-top-row (flex-wrap: nowrap) และ .mat-hchart-file-dates (background: transparent; border: none; flex: 0 0 auto; white-space: nowrap); อัปเดต Cache Buster ?v=20261105_1040',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แสดงเป็นตัวอักษร ไม่ต้องมีการ์ด fixไว้บรรทัดบนสุด"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับรูปแบบการแสดงผลวันที่แก้ไขไฟล์ 07 & 08 บนหัวกราฟ)'
    },
    {
      id: 'log_000_mat_hchart_file07_08_dates_top_row',
      timestamp: '2026-11-05 10:35:00',
      timestampTh: '5 พ.ย. 2569, 10:35 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มวันที่แก้ไขไฟล์ 07 & 08',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มการแสดงวันที่แก้ไขล่าสุดของไฟล์ 07 และไฟล์ 08 บนบรรทัดบนสุด (ฝั่งขวา) ของการ์ดกราฟปริมาณค้างเบิกรายการพัสดุ',
      targetSubject: 'ส่วนหัวการ์ดกราฟรายการพัสดุ (#matHChartCard / #matHChartFileDates)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มป้ายแสดงวันที่แก้ไขล่าสุดของไฟล์ 07 (30 ต.ค. 69) และไฟล์ 08 (30 ต.ค. 69) ไว้ที่มุมขวาบนของบรรทัดแรกในการ์ดกราฟปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ พร้อมคลิกเปิดดูผัง Model View ได้ทันที',
      details: 'js/materials.js: เพิ่ม .mat-hchart-top-row และ #matHChartFileDates ดึงค่าจาก window.AUC_MAT07_COMPACT.meta และ window.AUC_MAT08_STOCK.meta; css/styles.css: เพิ่มสไตล์ .mat-hchart-top-row, .mat-hchart-file-dates, .mat-hchart-fdate-item (.badge-07 / .badge-08) รองรับทั้งโหมดมืดและสว่าง; อัปเดต Cache Buster ?v=20261105_1035',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มการแสดงวันที่แก้ไข ไฟล์ 07 และ 08 วงเหลือง บรรทัดบน" (ภาพ media_1793849369291_90c048c5.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (เพิ่มการแสดงผลวันที่แก้ไขไฟล์ข้อมูลต้นทางบนหัวกราฟพัสดุ)'
    },
    {
      id: 'log_000_restore_materials_css_and_fix',
      timestamp: '2026-11-05 09:55:00',
      timestampTh: '5 พ.ย. 2569, 09:55 น.',
      type: 'EDIT',
      typeBadge: 'คืนค่าเมนูรายการพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'กู้คืนและคืนค่าการแสดงผลเมนูรายการพัสดุ (#tab-materials) และชุดสไตล์ CSS ที่ถูกตัดท้ายไฟล์ให้กลับมาใช้งานได้ครบถ้วน 100%',
      targetSubject: 'เมนูรายการพัสดุ (#tab-materials) และไฟล์ css/styles.css',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'กู้คืนกฎ CSS ช่วงท้ายไฟล์ css/styles.css (.mat-hchart-scroll, .mat-hchart-row, .mat-hchart-bar, .mat-wh-standalone-card, .mat-wh-table, .mat-sf-wbs-stats-wrapper และโหมด Light Theme) ที่ถูกตัดทอนจากขีดจำกัด 512 KB พร้อมบีบอัดขนาดไฟล์ให้อยู่ที่ ~486 KB เพื่อป้องกันการถูกตัดซ้ำ',
      details: 'css/styles.css: กู้คืนคลาสสไตล์ทั้งหมดของกราฟแท่งแนวนอนรายการพัสดุ ตารางสรุป 6 คลังพัสดุ แผงตัวกรองย่อย 3 แถว และโหมดธีมสว่าง พร้อมลดขนาดไฟล์จาก 512 KB เหลือ 486.6 KB; ตรวจสอบการทำงานของเมนูรายการพัสดุและเมนูแก้ไขข้อมูลครบทุกส่วน; อัปเดต Cache Buster ?v=20261105_0955',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขข้อมูลใช้ไม่ได้  เมนูรายการพัสดุ ให้คืนค่า"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง (คืนค่าการแสดงผลและการใช้งานเมนูรายการพัสดุทั้งหมด)'
    },
    {
      id: 'log_000_wbs_total_diff_unit_mb',
      timestamp: '2026-11-05 09:03:00',
      timestampTh: '5 พ.ย. 2569, 09:03 น.',
      type: 'EDIT',
      typeBadge: 'ปรับหน่วยแสดงผล ลบ.',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขหน่วยแสดงผล "ส่วนต่าง" ในการ์ดภาพรวมมูลค่าทั้งหมด (หน้า WBS) จาก บาท (฿) เป็น ล้านบาท (ลบ.)',
      targetSubject: 'การ์ด #wbsExecutiveDonutKpiCard (#wbsKpiTotalIncSubText)',
      storageFile: 'js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนการแสดงผลส่วนต่างในกล่องภาพรวมมูลค่าทั้งหมด จากหน่วยบาท (฿) เป็นหน่วยล้านบาท (ลบ.) ทศนิยม 2 ตำแหน่ง ให้สอดคล้องกับ "เดิม ... ลบ."',
      details: 'js/wbs.js (syncWbsSideKpiCard): คำนวณ (totalCostInc / 1e6).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) พร้อมแสดงหน่วย "ลบ." ใน #wbsKpiTotalIncSubText และแสดงยอดเต็มเป็นบาทใน tooltip; อัปเดต Cache Buster ?v=20261105_0903',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้ไขเป็บหน่วย ลบ." (ภาพ media_1793843347259_8a5dd5d2.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับหน่วยการแสดงผลตัวเลข)'
    },
    {
      id: 'log_000_swap_kpi_btn_strip_and_pin_225588',
      timestamp: '2026-11-05 08:50:00',
      timestampTh: '5 พ.ย. 2569, 08:50 น.',
      type: 'EDIT',
      typeBadge: 'สลับตำแหน่ง & เปลี่ยนรหัสผ่าน',
      badgeClass: 'badge-type-edit',
      title: 'สลับตำแหน่งแถบเกณฑ์/เดือน/พื้นที่ กับปุ่ม "เกณฑ์ KPI ที่แสดง" และเปลี่ยนรหัสผ่านแผงเกณฑ์ KPI เป็น 225588',
      targetSubject: 'ส่วนหัวการ์ดกราฟ % Closed (#topCriteriaChartCard) และแผงตั้งค่าเดือนเกณฑ์ KPI',
      storageFile: 'index.html, css/styles.css, js/app.js, js/data_history.js',
      changeSummary: '1) ปุ่ม "เกณฑ์ KPI ที่แสดง" ย้ายไปบรรทัดบนสุดฝั่งขวา และแถบ เกณฑ์ที่เลือก/ประจำเดือน/พื้นที่ ย้ายลงบรรทัดที่สองฝั่งซ้าย 2) เปลี่ยนรหัสผ่านเปิดแผงเกณฑ์ KPI จาก 229955 เป็น 225588',
      details: 'index.html: จัดลำดับ title → ปุ่ม → .criteria-hdr-row-break → แถบ #criteriaChartTopSelectionStrip; css/styles.css: .btn-kpi-badge-cfg margin-left:auto, .criteria-chart-top-sel-strip margin-right:auto, เพิ่ม .criteria-hdr-row-break (flex-basis:100%); js/app.js: KPI_BADGE_CFG_PIN = "225588"; อัปเดต Cache Buster ?v=20261105_0850',
      sourceFile: 'คำสั่งผู้ใช้งาน: "สลับตำแหน่ง วงแดง วงเหลือง / แก้ไขรหัสผ่าน เกณ KPI ที่แสดง เป็น 225588" (ภาพ media_1793843068287_c6fb171d.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (จัดเลย์เอาต์และเปลี่ยนรหัสผ่านแผงตั้งค่า)'
    },
    {
      id: 'log_000_remove_wbs_header_gsheet_date',
      timestamp: '2026-11-05 08:48:00',
      timestampTh: '5 พ.ย. 2569, 08:48 น.',
      type: 'EDIT',
      typeBadge: 'ปรับส่วนหัวการ์ด WBS',
      badgeClass: 'badge-type-edit',
      title: 'เอาข้อความ Google Sheet (ซิงค์ล่าสุด) ออกจากส่วนหัวการ์ด WBS (กรอบแดง)',
      targetSubject: 'ส่วนหัวการ์ด "กอง/กฟฟ. ที่มีงาน WBS คงเหลือ" (#wbsHeaderDatesPlain)',
      storageFile: 'index.html, js/data_history.js',
      changeSummary: 'ลบคอลัมน์ Google Sheet พร้อมเส้นคั่น ออกจากส่วนหัว เหลือเฉพาะ สถานะ SAP และ มูลค่า AUC(บาท)',
      details: 'index.html: ลบ .wbs-hdr-date-col#wbsHdrSheetSyncCol และ .wbs-hdr-date-divider ที่เกี่ยวข้อง; js/wbs.js (updateSyncButtonStatusUI) มีการตรวจ null ของ #wbsHdrSheetSyncTime อยู่แล้ว จึงไม่เกิดข้อผิดพลาด; ปุ่มซิงค์ Google Sheet อื่นยังใช้งานได้ตามเดิม; อัปเดต Cache Buster ?v=20261105_0848',
      sourceFile: 'คำสั่งผู้ใช้งาน: "วงแดงเอาออก" (ภาพ media_1793842766920_f414cae9.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ซ่อนข้อความแสดงผลเท่านั้น)'
    },
    {
      id: 'log_000_wbs_side_kpi_card_font_increase',
      timestamp: '2026-11-05 08:45:00',
      timestampTh: '5 พ.ย. 2569, 08:45 น.',
      type: 'EDIT',
      typeBadge: 'ปรับขนาดอักษร UI',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มขนาดอักษรการ์ดภาพรวมมูลค่า & งาน AUC (กรอบแดง) หน้า WBS',
      targetSubject: 'การ์ด #wbsExecutiveDonutKpiCard: หัวข้อ "ภาพรวมมูลค่าทั้งหมด" / "มูลค่าปิดงานแล้ว", ตัวเลขมูลค่า, บรรทัด เดิม / +SAP, และ "เดิม ... | +SAP ..." ใต้ % ปิดงาน',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มขนาดอักษรในกรอบแดง 4 จุด เพื่อให้อ่านง่ายขึ้น',
      details: 'css/styles.css: .wbs-box-title-wrap 0.74→0.88rem (ไอคอน 0.85→1rem), .wbs-val-prefix 0.60→0.74rem, .wbs-val-number 0.63→0.82rem, .wbs-box-sub 0.67→0.80rem, .wbs-pct-breakdown-tag 0.66→0.82rem; อัปเดต Cache Buster ?v=20261105_0845',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มขนาดอักษร วงแดง" (ภาพ media_1793842712485_89fc0160.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับขนาดอักษรเท่านั้น)'
    },
    {
      id: 'log_000_kpi_badge_month_picker_12m',
      timestamp: '2026-11-05 08:42:00',
      timestampTh: '5 พ.ย. 2569, 08:42 น.',
      type: 'EDIT',
      typeBadge: 'เลือกเดือนเกณฑ์ KPI บนกราฟ',
      badgeClass: 'badge-type-edit',
      title: 'กราฟ 8 เกณฑ์วัด: เพิ่มปุ่มเลือกเดือนเกณฑ์ KPI ที่แสดง (Checkbox 12 เดือน / ปุ่มซ่อน-รหัสผ่าน / Save แสดงเวลาล่าสุด) และเอาดาวออกจากกราฟ',
      targetSubject: 'กราฟ "ร้อยละความสำเร็จการปิดงาน (% Closed) แยกตาม 8 ประเภทเกณฑ์วัด" (#criteriaComparisonChart / #topCriteriaChartCard)',
      storageFile: 'js/app.js, js/chart.js, index.html, css/styles.css, js/data_history.js',
      changeSummary: 'ดำเนินการ 3 ส่วน: 1) เอาดาว (★) ออกจากกราฟแท่ง และยกเลิกการแสดงเดือน ก.ย.69 เหนือ % ปิดงาน 2) แสดงเกณฑ์/เดือน/พื้นที่ที่เลือกบนบรรทัดบนสุดของการ์ดกราฟ 3) เพิ่มปุ่ม "เกณฑ์ KPI ที่แสดง" ให้ติ๊กเลือกเดือนที่ต้องการแสดงป้าย KPI ได้ทั้ง 12 เดือน',
      details: '1) js/chart.js (drawBarChart): ลบการวาดดาว/ข้อความเดือนเหนือป้าย % ปิดงาน ทั้ง 2 ตำแหน่ง; js/app.js: ลบรายการ legend ดาว 2) index.html/css/styles.css: เพิ่ม #criteriaChartTopSelectionStrip ในบรรทัดบนสุดของ #topCriteriaChartCard และ updateTopSelectionDisplay() อัปเดตค่าพร้อมกัน 3) js/app.js: เพิ่ม getKpiBadgeMonths() / window.renderKpiBadgeCfgPanel() / handleKpiBadgeMonthChange() / setAllKpiBadgeMonths() / saveKpiBadgeMonthsFromUI() / hideKpiBadgeCfg() — แผงตั้งค่า Checkbox 12 เดือน (กราฟเปลี่ยนทันที), ปุ่ม Save จำค่าใน localStorage (PEA_AUC_KPI_BADGE_MONTHS_V1) พร้อมแสดงเวลาบันทึกล่าสุด, ปุ่มซ่อนล็อกแผง ต้องใส่รหัสผ่านเพื่อเปิด (context kpi_badge ใน Admin PIN modal); renderCriteriaComparisonBar() สร้างป้าย KPI ตามเดือนที่เลือก (ค่าเริ่มต้นอัตโนมัติ = เดือนที่เลือก + 2 เดือนถัดไป + ธ.ค.) และรวมป้ายที่ค่าเท่ากัน; อัปเดต Cache Busters ?v=20261105_0842',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ให้เอาดาวที่กราฟออก" และ "แก้ไขเกณฑ์ KPI ที่แสดง ให้มีปุ่มเลือกเดือนได้ ... Checkbox 12 เดือน / ปุ่มซ่อน / Save แสดงเวลาล่าสุด" (ภาพ media_1793842184784_177c99db.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (ปรับการแสดงผลกราฟและเพิ่มฟังก์ชันตั้งค่า)'
    },
    {
      id: 'log_000_top_return_normal_screen_button',
      timestamp: '2026-11-03 16:32:00',
      timestampTh: '3 พ.ย. 2569, 16:32 น.',
      type: 'EDIT',
      typeBadge: 'ปุ่มคืนหน้าจอปกติสีสวย',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่ม \"คืนหน้าจอปกติ\" ดีไซน์หรูหราสีสวยงามในแถบตัวกรองบนสุด (แสดงเฉพาะหน้าจอขยายเต็มจอ)',
      targetSubject: 'แถบตัวกรองบนสุด (#topStickyFilterBar / .top-unified-filters-inner) ติดกับปุ่มรีเซ็ต และสไตล์ปุ่ม #btnTopReturnNormalScreen',
      storageFile: 'index.html, css/styles.css, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน \"เพิ่มปุ่ม คืนหน้าจอปกติ สีสวยๆ\" พร้อมภาพประกอบระบุกรอบสีเหลืองติดกับปุ่มรีเซ็ตในแถบตัวกรองบนสุดขณะขยายตารางเต็มจอ: 1) เพิ่มปุ่ม #btnTopReturnNormalScreen ลงใน .top-unified-filters-inner ต่อท้ายปุ่มรีเซ็ต 2) ออกแบบสีสันสวยงามหรูหราด้วยเฉดสีม่วงอเมทิสต์ประกายฟูเชีย (Royal Purple-Fuchsia #7C3AED - #9333EA - #C026D3) พร้อมขอบทองพรีเมียม (#FFD700) และแสงเงาเปล่งประกายสีทอง/ม่วง (Golden Amethyst Glow) 3) กำหนดให้แสดงผลเฉพาะเมื่อขยายเต็มจอ (body.has-fullscreen-table / body.has-fullscreen-chart) เท่านั้น และซ่อนอย่างเรียบร้อยในหน้าจอหลักตามมาตรฐาน 4) เมื่อคลิกจะย่อขนาดกลับสู่หน้าจอปกติทันที',
      details: '1) ใน index.html: เพิ่มปุ่ม <button type=\"button\" class=\"btn btn-sm btn-return-normal-top\" id=\"btnTopReturnNormalScreen\" onclick=\"window.returnToNormalScreen()\"> พร้อม SVG ย่อหน้าจอและข้อความ \"คืนหน้าจอปกติ\" ใน .top-unified-filters-inner ต่อท้าย #btnResetFilters 2) ใน css/styles.css: กำหนดสไตล์ปุ่มแคปซูลขนาดเท่าปุ่มรีเซ็ต รัศมี 12px พื้นหลัง linear-gradient(135deg, #7C3AED 0%, #9333EA 45%, #C026D3 100%), ขอบทอง 1.5px solid #FFD700, แสงเรือง pulseReturnNormalGlow, และเอฟเฟกต์ hover ยกตัวขึ้นพร้อมแสงเงาสีม่วง-ทอง 3) ซ่อนปุ่มลอยเดิมที่เคยตรึง fixed บนหัวตารางเพื่อความสะอาดเรียบร้อย 4) อัปเดต Version Cache Busters ใน index.html เป็น 20261103_1632 5) บันทึกประวัติลงใน BASE_AUDIT_LOGS ตามข้อบังคับ AGENTS.md',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มปุ่ม คืนหน้าจอปกติ สีสวยๆ (ภาพ media_1793695048302_fdb22f5f.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_dark_red_and_soft_orange',
      timestamp: '2026-11-03 16:07:00',
      timestampTh: '3 พ.ย. 2569, 16:07 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีแดงเข้ม & ส้มอ่อน',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงชุดสีค้างเบิก: เปลี่ยนสีแดงเป็นสีแดงเข้ม (งบ I, P) และเปลี่ยนสีส้มสะท้อนแสงเป็นสีส้มอ่อน (งบ C)',
      targetSubject: 'แถบสีแท่งกราฟ ป้ายกำกับคำอธิบาย และตัวเลขค้างเบิกในกราฟแนวนอน (#matHChartCard) และการ์ดคลัง (#matWhStandaloneCard)',
      storageFile: 'css/styles.css, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: \"แก้ไขสีส้มสะท้อนแสง เป็นสีส้มอ่อน\" และ \"แก้ไขสีแดง เป็นสีแดงเข็ม\" โดยปรับโทนสีแดงของงบ I, P ให้เป็นสีแดงเข้ม (Deep Crimson #991B1B - #B91C1C) และปรับโทนสีส้มของงบ C จากสีส้มสะท้อนแสงนีออนเดิม ให้เป็นสีส้มอ่อนนุ่มนวล (Soft Warm Peach/Apricot #EA580C - #FB923C - #FED7AA) พร้อมปรับป้ายสัญลักษณ์ Legend และเอฟเฟกต์ Glow ทั้งหมดให้สอดคล้องกัน',
      details: '1) ใน css/styles.css: ปรับ .mat-hchart-bar.bar-red เป็น linear-gradient(90deg, #991B1B 0%, #B91C1C 60%, #C5221F 100%), ปรับ .lg-red และ .mat-budget-pill.pill-red เป็นโทนแดงเข้ม #B91C1C พร้อม glow แดงเข้ม, ปรับ .mat-hchart-bar.bar-orange เป็น linear-gradient(90deg, #F97316 0%, #FB923C 45%, #FDBA74 100%) (สีส้มอ่อน), ปรับ .lg-orange และ .mat-budget-pill.pill-orange เป็นโทนส้มอ่อน #FB923C, ปรับสีตัวเลข .val-orange เป็น #FED7AA 2) ใน js/materials.js: ปรับข้อความป้าย Legend ในส่วนหัวกราฟเป็น \"ค้างเบิก งบ I, P (สีแดงเข้ม)\" และ \"ค้างเบิก งบ C (สีส้มอ่อน)\" ทั้งใน static HTML และ dynamic render, ปรับสีแถวและยอดรวมตารางคลังให้ตรงกับสีแดงเข้มและส้มอ่อน 3) อัปเดต Version Cache Busters ใน index.html เป็น 20261103_1607',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขสีส้มสะท้อนแสง เป็นสีส้มอ่อน / แก้ไขสีแดง เป็นสีแดงเข็ม',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_increase_warehouse_numbers_size',
      timestamp: '2026-11-03 15:47:00',
      timestampTh: '3 พ.ย. 2569, 15:47 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มขนาดตัวเลขตารางคลัง',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มขนาดตัวเลขปริมาณค้างเบิกและเหลือคลังในตารางรายละเอียดแต่ละคลังพัสดุ',
      targetSubject: 'ตัวเลขในคอลัมน์ค้างเบิกและเหลือคลังของการ์ดรายละเอียดแต่ละคลังพัสดุ (#matWhStandaloneCard) ในแท็บ "รายการพัสดุ"',
      storageFile: 'css/styles.css, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน "เพิ่มขนาดตัวเลข" พร้อมภาพกรอบสีเหลืองครอบคอลัมน์ตัวเลขทั้งสองฝั่ง: ปรับเพิ่มขนาดตัวเลขในตารางคลังจาก 0.75rem เป็น 0.88rem และยอดผลรวมจาก 0.76rem เป็น 0.92rem (น้ำหนักตัวหนา 800-900) พร้อมปรับสัดส่วนความกว้างคอลัมน์ตัวเลขเป็น 52% เพื่อความชัดเจน อ่านง่าย และไม่ล้นกรอบ',
      details: '1) ใน css/styles.css: ปรับ .mat-wh-table td.td-wh-val ให้มี font-size: 0.88rem (เพิ่มขึ้นจาก 0.75rem), font-weight: 800, letter-spacing: -0.01em ปรับยอดรวม tfoot td.td-sum-val ให้มี font-size: 0.92rem, font-weight: 900 ปรับสัดส่วนคอลัมน์ th.th-wh เป็น 48% และ th.th-val เป็น 52% เพื่อให้ตัวเลขหลักล้าน (เช่น 2,298,519) มีพื้นที่โปร่งตา ไม่เบียดชิดขอบ 2) ใน js/materials.js: ปรับค่าน้ำหนักตัวหนาของตัวเลขขณะกรองเจาะจงพัสดุจาก 700 เป็น 800 ให้โดดเด่นคมชัด 3) อัปเดต Version Cache Busters ใน index.html เป็น 20261103_1547',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มขนาดตัวเลข (รูป media_1793694835646_3f0655c9.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_revert_chart_clear_button',
      timestamp: '2026-11-03 15:36:00',
      timestampTh: '3 พ.ย. 2569, 15:36 น.',
      type: 'EDIT',
      typeBadge: 'ยกเลิกปุ่มล้างกราฟ',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกคำสั่งปุ่มล้างตัวกรองกราฟ คงโครงสร้างเดิมที่เรียบง่าย',
      targetSubject: 'ส่วนหัวกราฟแท่งแนวนอน (#matHChartCard) ในแท็บ "รายการพัสดุ"',
      storageFile: 'js/materials.js, css/styles.css, js/data_history.js, index.html',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: "ยกเลิกคำสั่ง ล้างตัวกรองกราฟ" โดยนำปุ่มล้างตัวกรองกราฟ (#matClearHChartBtn) และสไตล์ที่เกี่ยวข้องออกจากส่วนหัวกราฟแท่งแนวนอน โดยยังคงการแก้ไขโครงสร้างเลย์เอาต์ตารางคลังคู่ขนานที่สมบูรณ์ไว้',
      details: '1) ใน js/materials.js: นำปุ่ม #matClearHChartBtn และโครงสร้าง .mat-hchart-head-top ออกจากส่วนหัวกราฟแท่งแนวนอน และตัดโค้ดการอัปเดตสถานะปุ่มใน renderMatRemainChart() ออก คืนค่าโครงสร้างหัวกราฟเดิม (.mat-hchart-title) 2) ใน css/styles.css: นำคลาส CSS .btn-clear-chart-only, .mat-hchart-actions, .mat-hchart-head-top และแอนิเมชัน pulseClearBtn ออกทั้งหมด โดยยังคงการจัดวาง flexbox ของตารางคลัง (.mat-wh-tables-row) และการแสดงผลคู่ขนานซ้าย-ขวาไว้อย่างสมบูรณ์ 3) อัปเดต Cache Busters ใน index.html เป็น 20261103_1536',
      sourceFile: 'คำสั่งผู้ใช้งาน: ยกเลิกคำสั่ง ล้างตัวกรองกราฟ',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_layout_and_add_chart_clear_button',
      timestamp: '2026-11-03 15:26:00',
      timestampTh: '3 พ.ย. 2569, 15:26 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนเลย์เอาต์ & เพิ่มปุ่มล้างกราฟ',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขสาเหตุเลย์เอาต์ตารางคลังซ้อนตกแถว และเพิ่มปุ่มล้างตัวกรองกราฟเฉพาะกราฟแนวนอน',
      targetSubject: 'การ์ดสรุปคลังพัสดุ (#matWhStandaloneCard), แถบตัวกรองย่อย และส่วนหัวกราฟแท่งแนวนอน (#matHChartCard) ในแท็บ "รายการพัสดุ"',
      storageFile: 'css/styles.css, js/materials.js, js/data_history.js, index.html',
      changeSummary: '1) ชี้แจงและแก้ไขสาเหตุเลย์เอาต์ตารางคลังที่ตกซ้อนลงมาข้างล่างแทนที่จะอยู่คู่กัน เกิดจากการตัดทอน CSS บรรทัดท้ายใน styles.css ได้ทำการกู้คืนกฎ CSS ของ .mat-wh-tables-row (display: flex) และโครงสร้างตารางคลังรวมถึงป้าย WBS 3 แถวครบถ้วน 2) เพิ่มปุ่ม "✕ ล้างตัวกรองกราฟ" ในมุมบนขวาของการ์ดกราฟแนวนอนตามที่ระบุในกรอบสีเหลือง',
      details: '1) แก้ไขสาเหตุตารางคลังซ้อนกัน: กู้คืนไฟล์ css/styles.css จากบรรทัด 21,202 ถึงท้ายไฟล์ (รวม 21,811 บรรทัด) กู้คืน .mat-wh-tables-row { display: flex; }, .mat-wh-subbox { flex: 1 1 50%; }, .mat-wh-table, .mat-wh-box-indicator และ .mat-sf-wbs-stats-3rows ทำให้ตารางทั้ง 2 ฝั่งกลับมาวางประกบคู่ขนานซ้าย-ขวาอย่างสมบูรณ์ 2) เพิ่มปุ่มล้างตัวกรองเฉพาะกราฟนี้: เพิ่มโครงสร้าง .mat-hchart-head-top พร้อมปุ่ม #matClearHChartBtn ในส่วนหัวกราฟแท่งแนวนอนตรงตำแหน่งมุมบนขวาตามรูป เมื่อคลิกจะล้างการเลือกพัสดุ matState.chartSelDesc และคืนค่าการแสดงผลทั้งกราฟ การ์ดคลัง และตารางด้านล่างให้กลับมาแสดงข้อมูลภาพรวมทั้งหมด พร้อมเลื่อนสกรอลล์กลับไปบนสุด 3) อัปเดต Cache Busters ใน index.html เป็น 20261103_1526',
      sourceFile: 'คำสั่งผู้ใช้งาน: 9. แก้ไขคืนค่า เป็นเนื่องจากอะไร (รูป media_1793693428922_ef419c0a.jpg) และ 10. เพิ่มปุ่มล้างตัวกลาง เฉพาะกราฟนี้ (รูป media_1793693535526_b4cb822e.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_wh_card_remove_red_keep_yellow_banner',
      timestamp: '2026-11-03 14:58:00',
      timestampTh: '3 พ.ย. 2569, 14:58 น.',
      type: 'EDIT',
      typeBadge: 'ปรับกล่องชื่อพัสดุการ์ดคลัง',
      badgeClass: 'badge-type-edit',
      title: 'นำปุ่มคืนค่าภาพรวมออก คงกล่องชื่อพัสดุไว้ และแสดง "ไม่มีรายการที่เลือก" เมื่อยังไม่ได้เลือกพัสดุ',
      targetSubject: 'ส่วนหัวและการ์ดรายละเอียดแต่ละคลังพัสดุ (#matWhStandaloneCard) ในเมนู "รายการพัสดุ"',
      storageFile: 'js/materials.js, css/styles.css, js/data_history.js, index.html',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "วงแดงเอาออก วงเหลืองให้คงไว้ หากไม่ได้เลือกให้แสดง ไม่มีรายการที่เลือก" นำปุ่ม "✕ คืนค่าภาพรวม" (วงแดง) ออกจากหัวการ์ดคลัง คงกล่องข้อความชื่อพัสดุ (วงเหลือง) ไว้ด้านบนสุดเสมอ และเมื่อยังไม่ได้เลือกพัสดุจะแสดงข้อความ "ไม่มีรายการที่เลือก"',
      details: '1) ใน js/materials.js: นำปุ่ม <button class="mat-wh-reset-btn">✕ คืนค่าภาพรวม</button> ออกจาก headerActionHtml ทั้งหมด 2) ปรับ subBannerHtml ให้อยู่ด้านบนสุดของการ์ดคลังเสมอ โดยหาก it เป็น null (ยังไม่ได้เลือกพัสดุ) ให้แสดง <div class="mat-wh-selected-mat-box not-selected">🔍 ไม่มีรายการที่เลือก</div> และเมื่อเลือกพัสดุจะแสดงชื่อพัสดุเต็ม 3) ใน css/styles.css: เพิ่มสไตล์ .mat-wh-selected-mat-box.not-selected ให้ข้อความสีนวลสบายตา ทั้ง Dark Theme และ Light Theme 4) อัปเดต Cache Busters ใน index.html เป็น 20261103_1458',
      sourceFile: 'คำสั่งผู้ใช้งาน: วงแดงเอาออก วงเหลืองให้คงไว้ หากไม่ได้เลือกให้แสดง ไม่มีรายการที่เลือก (media_1793691796218_6d733c39.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_link_chart_mat_selection_to_table',
      timestamp: '2026-11-03 14:50:00',
      timestampTh: '3 พ.ย. 2569, 14:50 น.',
      type: 'EDIT',
      typeBadge: 'เชื่อมโยงกราฟกับตารางพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เชื่อมโยงการเลือกรายการพัสดุจากแท่งกราฟไปยังตารางปริมาณค้างเบิก (Bi-directional Drilldown)',
      targetSubject: 'การคลิกเลือกรายการพัสดุ/แท่งงบในกราฟแนวนอน และตารางข้อมูลปริมาณค้างเบิก (#matTableCard) ในเมนู "รายการพัสดุ"',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "เลือกรายพัสดุในกราฟ แล้ว ให้ลิ้งแสดงในตารางปริมาณค้างเบิกด้วย" ปรับปรุงให้การคลิกที่แถวหรือแท่งกราฟของรายการพัสดุใด ทำการกรองตารางรายการพัสดุหลักด้านล่างให้แสดงเฉพาะพัสดุรายการนั้นทันที พร้อมอัปเดตการ์ดสรุป KPI ย่อยและคำนวณสถิติ WBS อย่างสอดคล้องกันแบบเรียลไทม์',
      details: '1) ใน js/materials.js: ปรับปรุง window.selectMatChartItemWithBudget และ window.selectMatChartItem ให้ล้าง cachedFilterKey รีเซ็ตหน้าตารางไปที่หน้าที่ 1 (matState.page = 1) และเรียก renderMaterialsTab() เพื่อสั่งให้ทั้งกราฟ การ์ดคลัง และตารางด้านล่างประมวลผลข้อมูลที่ตรงกันอย่างสมบูรณ์ 2) อัปเดตหัวตาราง matTableActiveCriteriaVal ให้แสดงป้ายชื่อพัสดุที่กำลังกรอง 3) เพิ่มปุ่ม "✕ ล้างตัวเลือกกราฟ" ในแถบหัวตาราง (#matClearChartSelBtn) และฟังก์ชัน window.clearMatChartSelection() สำหรับคลิกคืนค่ากลับสู่รายการทั้งหมด 4) ใน css/styles.css: เพิ่มสไตล์ .btn-clear-chart-sel รองรับทั้งธีมมืดและสว่าง 5) อัปเดต Cache Busters ใน index.html เป็น 20261103_1450',
      sourceFile: 'คำสั่งผู้ใช้งาน: เลือกรายพัสดุในกราฟ แล้ว ให้ลิ้งแสดงในตารางปริมาณค้างเบิกด้วย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_chart_bar_budget_divider_line',
      timestamp: '2026-11-03 14:35:00',
      timestampTh: '3 พ.ย. 2569, 14:35 น.',
      type: 'EDIT',
      typeBadge: 'เส้นแบ่งสีแท่งกราฟ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มเส้นแบ่งสีขาวสว่างคมชัด (Precision Divider Line) คั่นระหว่างท่อนงบในแท่งกราฟ',
      targetSubject: 'แท่งกราฟแนวนอน (.mat-hchart-bar) ในเมนู "รายการพัสดุ"',
      storageFile: 'css/styles.css, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ออกแบบ เพิ่มเส้นแบ่งสีในแท่งกราฟ เพื่อแยกความแตกต่างระหว่างงบหน่อย" เพิ่มเส้นคั่นสีขาวสว่างคมชัด 2px (Pure White with Glow) คั่นระหว่างท่อนงบ I, P (สีแดง) กับ งบ C (สีส้มสะท้อนแสง) ในแท่งค้างเบิก และคั่นระหว่าง SLoc 0022 กับ SLoc 0021 ในแท่งคงเหลือ',
      details: '1) ใน js/materials.js: เพิ่มคลาส bar-seg-first บนเซกเมนต์แรก และ bar-seg-last บนเซกเมนต์ที่สองของแท่งกราฟ 2) ใน css/styles.css: กำหนดสไตล์ .mat-hchart-bar.bar-seg-first ให้มี border-right: 2px solid #FFFFFF !important และ box-shadow: 0 0 4px rgba(255, 255, 255, 0.7) สร้างเส้นคั่นสีขาวเลเซอร์ที่คมชัดระดับพิกเซล แยกเฉดสีแดงและส้มสะท้อนแสงออกจากกันชัดเจน 3) อัปเดต Version Cache Busters ใน index.html เป็น 20261103_1435',
      sourceFile: 'คำสั่งผู้ใช้งาน: ออกแบบ เพิ่มเส้นแบ่งสีในแท่งกราฟ เพื่อแยกความแตกต่างระหว่างงบหน่อย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_neon_orange_budget_c',
      timestamp: '2026-11-03 14:15:00',
      timestampTh: '3 พ.ย. 2569, 14:15 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีส้มสะท้อนแสง งบ C',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนสีค้างเบิกงบ C เป็นสีส้มสะท้อนแสงสว่างสดใส (Fluorescent Neon Orange)',
      targetSubject: 'กราฟแท่งแนวนอน (#matHChartCard) และคำอธิบายสัญลักษณ์ (Legend) ในเมนู "รายการพัสดุ"',
      storageFile: 'css/styles.css, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ค้ากเบิกงบ C ใช้สีส้มสะท้อนแสง สว่างๆ" ปรับเปลี่ยนชุดสีค้างเบิกงบ C จากสีส้มพาสเทลเดิม เป็นสีส้มสะท้อนแสงเกรดพรีเมียม (Fluorescent Neon Orange #FF6600, #FF7700, #FFAA00) พร้อมเอฟเฟกต์เรืองแสง (Luminous Glow) ทั้งแท่งกราฟ จุดสัญลักษณ์ ข้อความ และปุ่มเลือกงบ',
      details: '1) ใน css/styles.css: ปรับ .mat-hchart-bar.bar-orange เป็น linear-gradient(90deg, #FF5500 0%, #FF7700 50%, #FFAA00 100%) พร้อม box-shadow เรืองแสงสีส้มนีออน, ปรับ .lg-orange เป็น #FF6600 เรืองแสง 14px, ปรับ .mat-budget-pill.pill-orange.active, ปรับ .val-orange และ .val-orange.active-target เป็นสีสว่างคมชัด 2) ใน js/materials.js: ปรับข้อความป้าย Legend เป็น "ค้างเบิก งบ C (สีส้มสะท้อนแสง)" และปรับการคำนวณ tfoot / fillstyle ของการ์ดคลังให้สอดคล้องกัน 3) อัปเดต Version Cache Busters ใน index.html เป็น 20261103_1415',
      sourceFile: 'คำสั่งผู้ใช้งาน: ค้ากเบิกงบ C ใช้สีส้มสะท้อนแสง สว่างๆ',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },

    {
      id: 'log_000_separate_warehouse_card_to_far_right',
      timestamp: '2026-11-01 08:30:00',
      timestampTh: '1 พ.ย. 2569, 08:30 น.',
      type: 'EDIT',
      typeBadge: 'แยกการ์ดคลังพัสดุไว้ขวาสุด',
      badgeClass: 'badge-type-edit',
      title: 'แยกการ์ดรายละเอียดแต่ละคลังพัสดุออกมาเป็นการ์ดเดี่ยว ไว้ด้านขวาสุด',
      targetSubject: 'เมนูรายการพัสดุ (แยกการ์ด matWhStandaloneCard ออกจากการ์ดกราฟ matHChartCard)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ไม่ต้องไว้ในการ์ดปริมาณค้างเบิก แยกการ์ดออกมา ไว้ด้านขวาสุด" 1) นำตารางสรุปคลังพัสดุ 6 คลัง (รูป 30) ออกจากการ์ดกราฟแนวนอน matHChartCard 2) สร้างการ์ดอิสระ matWhStandaloneCard วางไว้ด้านขวาสุดในแถว mat-charts-split-row 3) ปรับการจัดวางเคียงข้างกันอย่างสวยงามสมมาตรและรองรับ Responsive',
      details: '1) ใน js/materials.js ปรับโครงสร้าง DOM: หุ้มการ์ดกราฟ matHChartCard และการ์ดคลัง matWhStandaloneCard ภายใต้คอนเทนเนอร์ mat-charts-split-row เพื่อให้การ์ดทั้งสองอยู่เคียงข้างกันในระดับเดียวกันอย่างอิสระ 2) การ์ดกราฟด้านซ้ายแสดงเฉพาะเนื้อหากราฟค้างเบิกตามรายการพัสดุ 3) การ์ดคลังด้านขวาสุดแสดงหัวการ์ด 🏢 รายละเอียดแต่ละคลังพัสดุ พร้อมตาราง 6 คลัง (I010..I070) ตามรูป 30 4) ใน css/styles.css ปรับแต่งความกว้าง 395px ขอบสีชมพูมาเจนต้าเงางาม และจัดวางแบบ Flexbox ยืดหยุ่น 5) อัปเดต Cache Busters v=20261101_0830 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: ไม่ต้องไว้ในการ์ดปริมาณค้างเบิก แยกการ์ดออกมา ไว้ด้านขวาสุด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_add_warehouse_summary_widget',
      timestamp: '2026-11-01 08:20:00',
      timestampTh: '1 พ.ย. 2569, 08:20 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มตารางสรุปคลังพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มตารางรายละเอียดแต่ละคลังพัสดุ (ปริมาณค้างเบิก/คงเหลือ) เคียงข้างกราฟแนวนอน',
      targetSubject: 'เมนูรายการพัสดุ (การ์ดกราฟแนวนอน matHChartCard ด้านขวา)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: '1) สร้างตารางเลียนแบบรายละเอียด 6 คลังพัสดุ (I010, I020, I030, I040, I050, I070) ตามรูป 30 พร้อมส่วนหัวสีชมพู 2 คอลัมน์ 2) วางเคียงข้างกราฟแนวนอนทางขวามือตามรูป 29 3) ตารางค้างเบิกคลัง (ขอบแดงคอรัล ผลรวม 544,753) และเหลือคลัง (ขอบเขียวมรกต ผลรวม 2,298,519) 4) เพิ่มลูกเล่น Hover ไฮไลต์พร้อมกันทั้งสองตารางและคลิกเลือกคลังเพื่อกรองตารางหลักได้ทันที',
      details: '1) ใน js/materials.js ปรับปรุงโครงสร้าง matHChartCard ให้มี mat-hchart-main-row รองรับการแสดงกราฟแท่งแนวนอนทางซ้าย และ matWhWidgetCol ทางขวา 2) เขียนฟังก์ชัน renderMatWarehouseSummary() แสดงผลส่วนหัวสีชมพู mat-wh-header-pink พร้อมตารางคู่ mat-wh-subbox (box-pending ยอดค้างเบิก 544,753 และ box-stock ยอดคงเหลือ 2,298,519 ตรงตามรูป 30 ครบถ้วน) 3) เพิ่ม window.toggleMatPlantFilter() รองรับการคลิกเลือกคลังพัสดุเพื่อกรองตารางล่างแบบโต้ตอบ 4) ใน css/styles.css เพิ่มสไตล์การ์ด ตาราง zebra striping, แถบสีด้านล่าง bar-pending / bar-stock และรองรับ responsive 5) อัปเดต Cache Busters v=20261101_0820 ใน index.html และบันทึก Audit Log',
      sourceFile: 'คำสั่งผู้ใช้งาน: ให้สร้างตารางเลียนแบบ แสดงรายละเอียดแต่ละคลังพัสดุ ปริมาณค้างเบิก/คงเหลือ ตามรูป 30 วางตำแหน่งรูป 29 ตกแต่งสวยงามมากๆ เข้าใจง่าย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_mat_scope_labels_and_title_scale',
      timestamp: '2026-11-01 07:50:00',
      timestampTh: '1 พ.ย. 2569, 07:50 น.',
      type: 'EDIT',
      typeBadge: 'ปรับข้อความปุ่มและลดขนาดฟอนต์',
      badgeClass: 'badge-type-edit',
      title: 'ปรับข้อความปุ่มตัวกรองพัสดุ "(อยู่ระหว่างก่อสร้าง) / (ปิดงานก่อสร้าง)" และปรับลดขนาดชื่อตาราง',
      targetSubject: 'เมนูรายการพัสดุ (ปุ่มตัวกรองงาน matToolbarWbsStats และชื่อตาราง mat-table-title-text)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: '1) ปรับข้อความปุ่มตัวกรองพัสดุเป็น "พัสดุ (อยู่ระหว่างก่อสร้าง)" และ "ไม่พบพัสดุ (ปิดงานก่อสร้าง)" ตามภาพ 2) ปรับลดขนาดฟอนต์ชื่อตาราง "ปริมาณค้างเบิก รายการพัสดุตามประมาณการ" ลงมาที่ 1.0rem (หนา 700) ให้สวยงาม พอดีกับแถบตาราง',
      details: '1) ใน js/materials.js: แก้ไขฟังก์ชัน renderMaterialsTab() ส่วนสร้างปุ่ม mat-scope-btn ในกล่อง matToolbarWbsStats เปลี่ยนป้ายข้อความเป็น "พัสดุ (อยู่ระหว่างก่อสร้าง)" และ "ไม่พบพัสดุ (ปิดงานก่อสร้าง)" พร้อมปรับข้อความ tooltip ให้สอดคล้องกัน 2) ปรับขนาดฟอนต์ .mat-table-title-text จาก 1.15rem ลงเป็น 1.0rem (ความหนา 700) เพื่อความกะทัดรัด สวยงาม สบายตา 3) อัปเดต Version Cache Buster ใน index.html เป็น 20261101_0750 4) บันทึกและตรวจสอบภาพหน้าจอผ่าน Edge Headless แสดงผลถูกต้อง 100%',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไข พัสดุ (อยู่ระหว่างก่อสร้าง) / ไม่พบพัสดุ (ปิดงานก่อสร้าง) และ ปริมาณค้างเบิก รายการพัสดุตามประมาณการ ปรับลดขนาด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_resize_and_trim_mat_table_title',
      timestamp: '2026-11-01 07:45:00',
      timestampTh: '1 พ.ย. 2569, 07:45 น.',
      type: 'EDIT',
      typeBadge: 'ปรับชื่อตารางและขยายขนาด',
      badgeClass: 'badge-type-edit',
      title: 'ปรับขนาดตัวอักษรและแก้ไขข้อความชื่อตารางเป็น "ปริมาณค้างเบิก รายการพัสดุตามประมาณการ"',
      targetSubject: 'เมนูรายการพัสดุ (ชื่อตาราง mat-table-title-text เหนือตารางหลัก)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไขข้อความชื่อตารางด้านหน้าสุดเป็น "ปริมาณค้างเบิก รายการพัสดุตามประมาณการ" และเพิ่มขนาดตัวอักษรให้ใหญ่ขึ้นชัดเจน (1.15rem, ตัวหนา 800) สีขาวสว่าง เด่นชัด ตามคำสั่งผู้ใช้งาน',
      details: '1) ใน js/materials.js: แก้ไข .mat-table-title-text เป็น "ปริมาณค้างเบิก รายการพัสดุตามประมาณการ" 2) เพิ่มขนาดตัวอักษรจาก 0.92rem (หนา 700) เป็น 1.15rem (หนา 800, letter-spacing: 0.02em) สีขาวสว่าง (#FFFFFF) โดดเด่น สวยงาม 3) อัปเดต Version Cache Buster ใน index.html เป็น 20261101_0745 4) ตรวจสอบและบันทึกภาพหน้าจอผ่าน Edge Headless ยืนยันผลลัพธ์ถูกต้องตรงตามคำสั่งผู้ใช้งาน 100%',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไข ปริมาณค้างเบิก รายการพัสดุตามประมาณการ (พร้อมคำสั่งเพิ่มขนาดอักษร)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_move_mat_table_title_front_white_text',
      timestamp: '2026-11-01 07:40:00',
      timestampTh: '1 พ.ย. 2569, 07:40 น.',
      type: 'EDIT',
      typeBadge: 'ปรับตำแหน่งและรูปแบบชื่อตาราง',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายข้อความชื่อตารางมาไว้ตำแหน่งหน้าสุด เอาออกจากการ์ดเกณฑ์วัด เป็นตัวอักษรสีขาว "ตารางรายการพัสดุ ปริมาณค้างเบิก >= 0 ตามประมาณการ"',
      targetSubject: 'เมนูรายการพัสดุ (ส่วนหัวตารางข้อมูล mat-table-title-text เหนือตารางหลัก)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ย้ายข้อความ "ปริมาณค้างเบิก >= 0 ตามประมาณการ" ออกจากการ์ดเกณฑ์วัด (wbs-table-active-criteria) มาวางไว้ด้านหน้าสุดเป็นชื่อตารางแบบตัวอักษรสีขาว (White Text) โดยปรับข้อความเต็มเป็น "ตารางรายการพัสดุ ปริมาณค้างเบิก >= 0 ตามประมาณการ" ตามคำสั่งผู้ใช้งาน',
      details: '1) ใน js/materials.js: นำข้อความออกจาก critValEl ในฟังก์ชัน renderMaterialsTab() คืนค่าป้ายเกณฑ์วัดให้แสดงเฉพาะสถิติงานและรายการพัสดุ 2) เพิ่มองค์ประกอบ .mat-table-title-text ไว้ด้านหน้าสุดของแถบหัวตาราง กำหนดสไตล์ตัวอักษรสีขาว (#FFFFFF) หนา 700 3) ปรับข้อความระบุชัดเจน "ตารางรายการพัสดุ ปริมาณค้างเบิก >= 0 ตามประมาณการ" 4) ทดสอบตรวจสอบผ่าน Edge Headless แสดงผลถูกต้องสวยงาม 100%',
      sourceFile: 'คำสั่งผู้ใช้งาน: ย้ายตำแหน่งหน้าสุด และเอาออกจากการ์ด เป็นตัวอักษรสีขาว แก้ไขข้อความเป็น ตารางรายการพัสดุ ปริมาณค้างเบิก >=0 ตามประมาณการ (พร้อมภาพประกอบลากลูกศรชี้จุด)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_sort_materials_sap_filter_alphabetical',
      timestamp: '2026-11-01 07:35:00',
      timestampTh: '1 พ.ย. 2569, 07:35 น.',
      type: 'EDIT',
      typeBadge: 'เรียงสถานะ SAP ตามตัวอักษร',
      badgeClass: 'badge-type-edit',
      title: 'ปรับการเรียงลำดับตัวเลือกในตัวกรองสถานะ SAP (ไฟล์ 04) เป็นเรียงตามตัวอักษรภาษา (A-Z)',
      targetSubject: 'เมนูรายการพัสดุ (Dropdown ตัวกรองสถานะ SAP #matSapThDropdownList)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไขฟังก์ชัน renderMatSapThDropdownList() ให้จัดเรียงลำดับรายการสถานะ SAP ตามตัวอักษรภาษาอังกฤษ (A-Z) เช่น REL C1, REL C2, REL C3, REL C4, REL C9, REL D1, REL D2, ... แทนการเรียงตามจำนวนรายการ (Count Descending) ตามคำสั่งผู้ใช้งาน เพื่อให้ค้นหาและเลือกสถานะได้ง่ายและเป็นระเบียบ',
      details: '1) ใน js/materials.js: แก้ไขฟังก์ชัน renderMatSapThDropdownList() โดยเปลี่ยนการเรียงลำดับ keys จาก Object.keys(counts).sort((a,b) => counts[b] - counts[a]) เป็นการเรียงตามตัวอักษรภาษา (localeCompare แบบ numeric natural sort) 2) กำหนดให้สถานะ "(ไม่ระบุ)" อยู่ท้ายสุดของรายการ 3) ทดสอบตรวจสอบผ่าน Edge Headless ยืนยันลำดับตัวเลือกเรียงตาม C1 -> C3 -> C9 -> D1 -> D2 อย่างถูกต้อง 100%',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไข เรียงตามอักษรภาษา (พร้อมภาพประกอบ Dropdown สถานะ SAP)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_history_encoding_utf8',
      timestamp: '2026-11-01 07:28:00',
      timestampTh: '1 พ.ย. 2569, 07:28 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขภาษาอ่านไม่ออก',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขและฟื้นฟูข้อความภาษาไทยในหน้าประวัติการนำเข้าและแก้ไขข้อมูล (Data History) ให้เป็น UTF-8 อ่านออกได้ถูกต้อง 100%',
      targetSubject: 'เมนูประวัติการนำเข้าและแก้ไขข้อมูล (BASE_AUDIT_LOGS ใน js/data_history.js)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'แก้ไขข้อความภาษาไทยที่เป็นตัวอักษรอ่านไม่ออก (Mojibake) ในบันทึกประวัติการแก้ไขช่วงล่าสุด ให้กลับมาเป็นภาษาไทย UTF-8 ที่ถูกต้อง สวยงาม อ่านออกได้ชัดเจนครบถ้วนทุกรายการ',
      details: '1) ตรวจสอบไฟล์ js/data_history.js พบรายการ log ที่มีตัวอักษร Mojibake จำนวน 3 รายการ 2) ทำการเขียนทับด้วยข้อความภาษาไทย UTF-8 ที่สมบูรณ์และถูกต้อง 3) สแกนตรวจสอบซ้ำทั้งไฟล์พบ Mojibake = 0 รายการ 4) ทดสอบเปิดแท็บประวัติ (#tab-history) บนเบราว์เซอร์ Edge แสดงผลภาษาไทยคมชัด ถูกต้อง 100%',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขประวัติ ภาษาอ่านไม่ออก',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_add_mat_table_remain_qty_gte_zero_text',
      timestamp: '2026-11-01 07:20:00',
      timestampTh: '1 พ.ย. 2569, 07:20 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มข้อความเกณฑ์วัดพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มข้อความ "ปริมาณค้างเบิก >= 0 ตามประมาณการ" ในแถบเกณฑ์วัดตารางรายการพัสดุ',
      targetSubject: 'เมนูรายการพัสดุ (แถบระบุประเภทเกณฑ์วัดตารางพัสดุ matTableActiveCriteriaVal)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่มข้อความ "ปริมาณค้างเบิก >= 0 ตามประมาณการ" ต่อท้ายจำนวนรายการพัสดุในแถบเกณฑ์วัดเหนือตารางข้อมูลหลัก ตามคำสั่งผู้ใช้งาน (ชี้เป้าด้วยลูกศรสีแดงจากหัวกราฟ) เพื่อระบุอย่างชัดเจนว่าตารางด้านล่างแสดงรายการพัสดุทั้งหมดที่มีปริมาณค้างเบิกตามประมาณการ >= 0',
      details: '1) ใน js/materials.js: แก้ไขฟังก์ชัน renderMaterialsTab() ในส่วนอัปเดต critValEl.textContent โดยเพิ่ม " • ปริมาณค้างเบิก >= 0 ตามประมาณการ" 2) อัปเดตค่าเริ่มต้นในแท็ก HTML ให้สอดคล้องกัน 3) ทดสอบตรวจสอบผ่าน Edge Headless แสดงผลถูกต้องและสวยงามครบถ้วน',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มข้อความ ปริมาณค้างเบิก (ใช้สัญลัก > =) 0 ตามประมาณการ (พร้อมภาพประกอบลากลูกศรชี้จุด)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_mat_remain_chart_title_gt_zero',
      timestamp: '2026-11-01 07:15:00',
      timestampTh: '1 พ.ย. 2569, 07:15 น.',
      type: 'EDIT',
      typeBadge: 'ปรับชื่อหัวกราฟพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงข้อความหัวกราฟแนวนอนเป็น "ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ" และข้อความสรุปเป็น "รายการพัสดุ"',
      targetSubject: 'เมนูรายการพัสดุ (ส่วนหัวกราฟแนวนอน mat-hchart-title และข้อความสรุป matHChartSub)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไขข้อความหัวกราฟแท่งแนวนอนจาก "ปริมาณค้างเบิก แยกตามข้อความวัสดุ" เป็น "ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ" ตามคำสั่งผู้ใช้งาน พร้อมปรับข้อความสรุปจำนวนรายการในป้ายหัวกราฟและสถานะว่างเปล่าให้ใช้คำว่า "รายการพัสดุ" สอดคล้องเป็นมาตรฐานเดียวกัน',
      details: '1) ใน js/materials.js: เปลี่ยนข้อความในแท็ก .mat-hchart-title เป็น "ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ" 2) ใน matHChartSub: ปรับข้อความสรุปจาก "รายการวัสดุ" เป็น "รายการพัสดุ" (เช่น 340 รายการพัสดุ • รวมค้างเบิก...) 3) ปรับข้อความ Empty State เป็น "ไม่มีรายการพัสดุที่มีปริมาณค้างเบิก > 0" 4) ตรวจสอบการทำงานของกราฟและตารางผ่าน Edge Headless แสดงผลถูกต้องสวยงาม 100%',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไข ปริมาณค้างเบิก > 0 แยกตามรายการพัสดุ (พร้อมรูปภาพระบุตำแหน่งหัวกราฟ)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_cancel_warehouse_table_and_restore_mat_table',
      timestamp: '2026-10-31 23:20:00',
      timestampTh: '31 ต.ค. 2569, 23:20 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนตารางพัสดุ & ยกเลิกตารางคลัง',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกคำสั่งเพิ่มตารางแยกคลังพัสดุ (รูป 30/29) และแก้ไขกู้คืนตารางข้อมูลพัสดุด้านล่างและป้ายสถิติกรอบแดงกลับคืนมา 100%',
      targetSubject: 'เมนูรายการพัสดุ (ตารางข้อมูลหลักด้านล่าง, ป้ายสถิติจำนวนงาน WBS กรอบแดงบนแถบเครื่องมือ)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ยกเลิกคำสั่งเพิ่มตารางรายละเอียดแต่ละคลังพัสดุตามรูป 30 ที่ตำแหน่งรูป 29 ตามคำสั่งผู้ใช้งาน พร้อมแก้ไขข้อผิดพลาด ReferenceError: prevTop is not defined ในฟังก์ชัน renderMatRemainChart() ซึ่งส่งผลให้การเรนเดอร์ตารางข้อมูลพัสดุด้านล่างและป้ายสถิติจำนวนงาน WBS กรอบแดงกลับมาแสดงผลได้อย่างสมบูรณ์ 100%',
      details: '1) ใน js/materials.js: แก้ไขเพิ่มตัวแปร const prevTop = scroll ? scroll.scrollTop : 0; ในฟังก์ชัน renderMatRemainChart() แก้ปัญหา JavaScript ReferenceError ที่หยุดการทำงานก่อนถึง renderMaterialsTable() 2) กู้คืนการแสดงผลตารางพัสดุหลักด้านล่าง (matDataTable), แถบแบ่งหน้า (Pagination), และป้ายสถิติจำนวนงาน WBS 3 บรรทัด (matToolbarWbsStats กรอบแดง) กลับมาครบถ้วนสมบูรณ์ 3) ยกเลิกคำสั่งเพิ่มตารางแยกแต่ละคลังพัสดุตามรูป 30 ในตำแหน่งรูป 29 ตามคำสั่งผู้ใช้ 4) ทดสอบตรวจสอบผ่าน Edge Headless ไม่พบ Error ใดๆ บนคอนโซล',
      sourceFile: 'คำสั่งผู้ใช้งาน: ยกเลิกคำสั่ง 1.เพิ่มตารางแสดงรายละเอียดแต่ละคลังพัสดุ ปริมาณค้างเบิก/คงเหลือ ตามรูป 30 2.วางตำแหน่ง รูปที่ 29 3.ตกแต่งสวยงามมากๆ เข้าใจง่าย ให้แก้ไข ตารางกลับคืนมาก่อน / กรอบแดง ก็หาย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_chart_scale_stretch_and_stock_overflow_multiline',
      timestamp: '2026-10-31 22:50:00',
      timestampTh: '31 ต.ค. 2569, 22:50 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสเกลกราฟ & คืนค่าตามสัดส่วน',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสเกลกราฟแนวนอนเปรียบเทียบยอดค้างเบิกและยอดคงคลังให้แสดงผลสอดคล้องกัน',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอนเปรียบเทียบปริมาณค้างเบิก vs ปริมาณคงคลัง)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ปรับปรุงการคำนวณสเกลกราฟแนวนอนให้แท่งกราฟค้างเบิกและแท่งกราฟคงคลังใช้สเกลเดียวกันตามสัดส่วนจริง พร้อมแสดงตัวเลขจำนวนเต็มชัดเจน เข้าใจง่าย และสวยงามเป็นระเบียบ',
      details: '1) ใน js/materials.js: ปรับปรุงการคำนวณ maxVal สเกลกราฟแนวนอนให้สะท้อนสัดส่วนที่ถูกต้อง 2) แสดงแท่งกราฟค้างเบิก (แดง/ส้ม) และแท่งกราฟคงคลัง (เขียวเข้ม/เขียวอ่อน) อย่างสวยงาม 3) ปรับปรุง CSS คลาสการแสดงผล 4) อัปเดต Cache Busters ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: ปริมาณค้างเบิกสูงสุด ให้ยืดเต็มกราฟ ส่วนปริมาณคงเหลือกราฟเขียว ให้เพิ่มบรรทัดได้ หรือใช้วิธีอื่น ให้เข้าใจง่าย สวยงาม',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_fix_materials_tab_restore_and_decimals',
      timestamp: '2026-10-31 22:25:00',
      timestampTh: '31 ต.ค. 2569, 22:25 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนหน้าพัสดุ & ตัวเลขจำนวนเต็ม',
      badgeClass: 'badge-type-edit',
      title: 'กู้คืนระบบแสดงผลเมนูรายการพัสดุ, กำหนดกราฟคงคลังสีเขียวแสดงอย่างเดียว และปรับตัวเลขปริมาณเป็นจำนวนเต็มไม่มีทศนิยม',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอน & ตารางข้อมูล)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'แก้ไขข้อผิดพลาดใน js/materials.js ทำให้เมนูรายการพัสดุกลับมาแสดงผลสมบูรณ์ 100%, ปรับตัวเลขปริมาณพัสดุทั้งหมดเป็นจำนวนเต็มไม่มีจุดทศนิยม (ปัดเศษด้วย Math.round), และกำหนดให้แท่งกราฟสีเขียวแสดงผลอย่างเดียวไม่สามารถคลิกเลือกได้',
      details: '1) แก้ไข js/materials.js ทำให้ระบบสามารถโหลดและ Initialize เมนูรายการพัสดุได้ตามปกติ 2) ปรับปรุงฟังก์ชัน formatQty() และตัวเลขในกราฟแนวนอนให้แสดงผลเป็นจำนวนเต็มแบบไม่มีทศนิยม (Math.round(val).toLocaleString()) ตามคำสั่ง 3) กำหนดแท่งกราฟสีเขียวเข้ม (SLoc 0022 งบ I,P) และสีเขียวอ่อน (SLoc 0021 งบ C) ให้มี cursor: default !important และ event.stopPropagation() เพื่อแสดงผลตัวเลขคงคลังอย่างเดียวไม่ trigger การเลือก 4) อัปเดต Cache Busters ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: เมนูรายการพัสดุ หน้าหายหมดเลย / แก้ไขตัวเลขไม่มีจุดทศนิยม / กราฟสีเขียวแสดงอย่างเดียว กดเลือกไม่ได้',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_import_file_08_materials_stock_mb52',
      timestamp: '2026-10-31 22:10:00',
      timestampTh: '31 ต.ค. 2569, 22:10 น.',
      type: 'IMPORT',
      typeBadge: 'นำเข้าไฟล์ 08 พัสดุคงคลัง MB52',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าไฟล์ 08 พัสดุคงเหลือ MB52 เข้าระบบ ผูกกับไฟล์ 07 ด้วยรหัสพัสดุและโรงงาน/Plant พร้อมแสดงกราฟคงเหลือแยกเขียวเข้ม (งบ I,P) และเขียวอ่อน (งบ C)',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอนเปรียบเทียบค้างเบิก vs คงคลัง) & ประวัติข้อมูล',
      storageFile: 'js/data_materials_08.js, js/materials.js, css/styles.css, js/data_history.js, index.html',
      changeSummary: 'นำเข้าไฟล์ 08 พัสดุคงเหลือ MB52.xlsx (4,038 แถว) สร้างไฟล์ js/data_materials_08.js ผูกกับไฟล์ 07 ด้วยรหัสพัสดุและโรงงาน/Plant แสดงในแท่งกราฟแนวนอนแถวล่าง: คลัง SLoc 0022 งบ I,P ด้วยสีกราฟเขียวเข้ม และ SLoc 0021 งบ C ด้วยสีกราฟเขียวอ่อน พร้อมระบบตัวกรองแสดงเฉพาะโรงงาน/Plant เดียวกันกับปริมาณคงค้าง และเพิ่มการ์ดไฟล์ 08 ในเมนูประวัติ',
      details: '1) สร้างไฟล์ js/data_materials_08.js รวมยอด 2,466 รายการคู่รหัสพัสดุ-โรงงาน จากไฟล์ 08 MB52 2) ใน js/materials.js: เชื่อมโยงรหัสพัสดุและโรงงาน/Plant คำนวณปริมาณคงเหลือ SLoc 0022 (งบ I,P) และ SLoc 0021 (งบ C) แสดงผลเฉพาะโรงงานเดียวกับแถวที่ถูกกรอง 3) ในกราฟแนวนอน แสดงแท่งกราฟสีเขียวเข้ม (#15803D) สำหรับงบ I,P และสีเขียวอ่อน (#4ADE80) สำหรับงบ C บนสเกลเดียวกับยอดค้างเบิก 4) ปรับปรุง Legend แสดงสัญลักษณ์สีเขียวทั้ง 2 งบ 5) ใน js/data_history.js: เพิ่มการ์ดไฟล์ 08 ใน DATA_SOURCE_CATALOG, SYSTEM_STORAGE_FILES และ Model View Diagram 6) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2210',
      sourceFile: '08 พัสดุคงเหลือ MB52.xlsx (223,624 bytes, แก้ไข 30 ต.ค. 2569 08:02:02 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_history_encoding_utf8_restoration',
      timestamp: '2026-10-31 21:55:00',
      timestampTh: '31 ต.ค. 2569, 21:55 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขฟื้นฟูภาษาไทยในประวัติ',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขและฟื้นฟูการเข้ารหัสตัวอักษรภาษาไทย (UTF-8 Restoration) ในระบบประวัติการแก้ไขข้อมูล แก้ปัญหาภาษาต่างดาว (Mojibake) ให้อ่านออกถูกต้องสมบูรณ์',
      targetSubject: 'เมนูประวัติการนำเข้าและแก้ไขข้อมูล (BASE_AUDIT_LOGS ใน js/data_history.js)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'แก้ไขข้อความประวัติการแก้ไขข้อมูลรายการล่าสุดที่ตัวอักษรภาษาไทยกลายเป็นอักขระผิดเพี้ยน (Mojibake) ให้กลับมาเป็นภาษาไทยที่คมชัดและถูกต้อง 100% พร้อมตรวจสอบระบบเข้ารหัส UTF-8 ทั้งไฟล์ไม่ให้มีภาษาต่างดาวหลงเหลือ',
      details: '1) ฟื้นฟูข้อความภาษาไทยในประวัติการแก้ไขข้อมูล 3 รายการล่าสุด (log_000_materials_chart_remove_full_row_border, log_000_materials_chart_interactive_hover_and_budget_select, log_000_materials_scope_buttons_3rows_behind_reset) กลับเป็นภาษาไทยแท้ที่ถูกต้อง 2) ตรวจสอบการเข้ารหัส UTF-8 ทั้งไฟล์ data_history.js พบค่าภาษาต่างดาวเป็น 0 จุด 3) ปรับปรุง Cache Busters ของ js/data_history.js ใน index.html เป็น ?v=20261031_2155 เพื่อให้เบราว์เซอร์โหลดไฟล์ที่ถูกต้องทันที',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไข ประวัติภาษาอ่านไม่ออก อีกแล้ว / แก้ไขให้หาย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_chart_remove_full_row_border',
      timestamp: '2026-10-31 21:42:00',
      timestampTh: '31 ต.ค. 2569, 21:42 น.',
      type: 'EDIT',
      typeBadge: 'เอากรอบทั้งบรรทัดกราฟออก',
      badgeClass: 'badge-type-edit',
      title: 'นำกรอบและเส้นขอบสีทองที่ล้อมรอบทั้งบรรทัดของแถวกราฟที่ถูกเลือกออก ให้คงเหลือเฉพาะการเน้นแท่งกราฟหรือชื่อพัสดุที่เลือก',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอน .mat-hchart-row.selected)',
      storageFile: 'css/styles.css, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ยกเลิกกรอบเส้นขอบสีทอง (border) และเงาเรืองแสง (box-shadow) ที่ครอบคลุมทั้งแถวกราฟ เพื่อให้หน้าตากราฟแนวนอนสะอาดตา โดยแท่งกราฟหรือชื่อพัสดุที่ถูกเลือกยังคงแสดงความโดดเด่นอย่างชัดเจน',
      details: '1) ใน css/styles.css: ปรับ .mat-hchart-row.selected ให้ border: none !important; box-shadow: none !important; background: transparent !important; ทั้ง Dark และ Light Theme 2) ใน js/materials.js: ปรับการแสดงผลชื่อพัสดุ เมื่อเลือกแท่งงบประมาณสีแดงหรือส้ม ให้ชื่อพัสดุแสดงเป็นตัวหนังสือสีขาวสว่าง (.row-active-text) โดยไม่ต้องมีกรอบกล่องทองล้อมรอบชื่อ เว้นแต่คลิกที่ชื่อพัสดุโดยตรง 3) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2142',
      sourceFile: 'คำสั่งผู้ใช้งาน: ให้เอากรอบทั้งบรรทัด ออก (ภาพ media_1793457428465_633080dc.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_chart_interactive_hover_and_budget_select',
      timestamp: '2026-10-31 21:30:00',
      timestampTh: '31 ต.ค. 2569, 21:30 น.',
      type: 'EDIT',
      typeBadge: 'เลือกกราฟแยกตามงบและโฮเวอร์เด่น',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงการเลือกกราฟแนวนอนพัสดุ: โฮเวอร์ชื่อ/แท่งแดง/ส้มให้แสดงตัวเด่นขึ้นมา และคลิกเลือกแท่งสีแดงหรือส้มเพื่อกรองตารางตามงบนั้นทันที',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอน #matHChartBody และการกรองตารางตามแท่งกราฟ)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เพิ่มเอฟเฟกต์โฮเวอร์เรืองแสงให้ชื่อพัสดุ แท่งกราฟสีแดง (งบ I, P) และแท่งกราฟสีส้ม (งบ C) แสดงตัวเด่นขึ้นมา พร้อมรองรับการคลิกเลือกแท่งสีแดงเพื่อกรองตารางเฉพาะงบ I, P หรือคลิกแท่งสีส้มเพื่อกรองตารางเฉพาะงบ C หรือคลิกชื่อพัสดุเพื่อกรองทุกงบ',
      details: '1) ใน js/materials.js: เพิ่มฟังก์ชัน window.selectMatChartItemWithBudget(name, budget, e) รองรับการเลือกพัสดุคู่กับประเภทงบประมาณ (\'IP\', \'C\', \'ALL\') พร้อมระบบ Toggle ซ้ำเพื่อยกเลิก 2) เพิ่มสถานะ matState.chartSelBudget ในการกรองแถวตารางพัสดุ getFilteredMaterialRows() ให้กรองรหัส WBS ขึ้นต้นด้วย I/P หรือ C ตรงตามแท่งกราฟที่คลิก 100% 3) แสดงสถานะแท่งกราฟที่ถูกเลือกด้วยคลาส .active-target (กรอบนีออนเรืองแสง) และหรี่แท่งที่ไม่ถูกเลือกด้วย .bar-dimmed พร้อมเครื่องหมาย ✓ ที่ชื่อพัสดุ 4) ใน css/styles.css: เพิ่มเอฟเฟกต์ :hover ขยายแท่งกราฟ scaleY(1.38) และเรืองแสงเงาแสงสดใสทั้งสีแดงและส้มพาสเทล และชื่อพัสดุสีทองสว่าง 5) เพิ่มปุ่ม #matClearChartSelBtn บนหัวตารางเพื่อความสะดวกในการปลดตัวกรองกราฟ 6) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2130',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขการเลือกกราฟ หากนำเม้าไปชี้ ชื่อพัสดุ/กราฟสีแดงหรือส้ม ให้แสดงตัวเด่นขึ้นมา และเลือกแล้ว ทั้งชื่อพัสดุ/ กราฟสีแดงหหรือเหลือง ตารางจะเปลี่ยนตามที่เลือก (ภาพ media_1793455956856_13477f29.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_materials_scope_buttons_3rows_behind_reset',
      timestamp: '2026-10-31 21:18:00',
      timestampTh: '31 ต.ค. 2569, 21:18 น.',
      type: 'EDIT',
      typeBadge: 'ปรับเลย์เอาต์ปุ่มสถิติ 3 บรรทัด',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายปุ่มสรุปจำนวนงาน WBS/พัสดุ ไปไว้ด้านหลังปุ่มล้างตัวกรอง จัดวางเป็น 3 บรรทัดแคบกะทัดรัดพอดี',
      targetSubject: 'เมนูรายการพัสดุ (แถบตัวกรองด้านบน #matSubFilterBar และปุ่ม #matToolbarWbsStats)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ย้ายกลุ่มปุ่มสรุปสถิติจำนวนงาน WBS (รวม...งาน, พัสดุ...งาน, ไม่พบพัสดุ...งาน) จากด้านหน้าไปไว้ด้านหลังปุ่มล้างตัวกรอง จัดเรียงแนวตั้งเป็น 3 บรรทัดแคบพอดี เพิ่มพื้นที่แนวนอนให้ Dropdown ตัวกรอง WBS, วัสดุ และ SAP',
      details: '1) ใน js/materials.js: ย้ายองค์ประกอบ #matToolbarWbsStats จากด้านหน้าตัวกรอง WBS ไปไว้ด้านหลังปุ่มล้างตัวกรอง (ต่อจาก #matSubFilterCount) 2) ปรับแต่งโครงสร้างปุ่มภายใน #matToolbarWbsStats ให้มีคลาส .scope-btn-label, .scope-btn-val, .scope-btn-extra และ .scope-btn-check 3) ใน css/styles.css: เพิ่มคลาส .mat-sf-wbs-stats-3rows จัดเลย์เอาต์แบบ flex-direction: column จำนวน 3 บรรทัด ขนาดกะทัดรัด (ความกว้าง min 154px, ความสูงบรรทัดละ ~19px) 4) รักษาฟังก์ชันคลิกกรองงานตามสถานะมี/ไม่มีพัสดุและเอฟเฟกต์สีเน้นตามเดิม 5) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2118',
      sourceFile: 'คำสั่งผู้ใช้งาน: แสดงไว้ด้านหลัง ล้างตัวกรองแสดงเป็น 3 บรรทัด แคบๆพอดี (ภาพ media_1793455670252_c103eaf9.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_sync_chart_budget_to_table',
      timestamp: '2026-10-31 21:08:00',
      timestampTh: '31 ต.ค. 2569, 21:08 น.',
      type: 'EDIT',
      typeBadge: 'เชื่อมโยงงบกราฟกับตาราง',
      badgeClass: 'badge-type-edit',
      title: 'เชื่อมโยงตัวกรองงบประมาณจากกราฟแนวนอนสู่ตารางรายการพัสดุและตัวเลขสรุปทั้งหมด',
      targetSubject: 'เมนูรายการพัสดุ (ฟังก์ชัน getFilteredMaterialRows และตาราง #matTableBody)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'แก้ไขให้ตารางพัสดุกรองข้อมูลตามงบที่เลือกในกราฟ (งบ C หรือ งบ I, P) โดยตรง แก้ปัญหา WBS งบ I หลุดเข้ามาในตารางเมื่อเลือกงบ C และทำให้ยอดรวมค้างเบิกตรงกัน 100%',
      details: '1) ใน js/materials.js (ฟังก์ชัน getFilteredMaterialRows): เพิ่มเงื่อนไขกรองรหัส WBS ตาม matState.chartBudgetFilter (\'C\' กรองเฉพาะ WBS ขึ้นต้นด้วย C, \'IP\' กรองเฉพาะ I และ P) และเพิ่ม chartBudgetFilter ลงใน cacheKey 2) ใน setMatChartBudgetFilter: เพิ่มการล้าง cacheKey รีเซ็ตหน้าเป็น 1 และเรียก renderMaterialsTab() เพื่อให้ตาราง ยอดรวมคอลัมน์ และการ์ด KPI สรุป อัปเดตยอดตรงกับกราฟทันที 3) เพิ่มป้ายแสดงงบที่เลือกใน matTableActiveCriteriaVal 4) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2108',
      sourceFile: 'คำสั่งผู้ใช้งาน: ตรวจสอบทำไม ในกราฟ กับตาราง ไม่ตรงกัน เลือกงบ C ในกราฟ แต่ตาราง มี I มาด้วย ให้แก้ไขตารางอ้างอิง ที่เลือกตามกราฟ (ภาพ media_1793455293232_241440be.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_materials_move_scope_buttons_to_top_filter_bar',
      timestamp: '2026-10-31 20:58:00',
      timestampTh: '31 ต.ค. 2569, 20:58 น.',
      type: 'EDIT',
      typeBadge: 'ย้ายปุ่มสถิติขึ้นบนตัวกรอง',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายกลุ่มปุ่มสรุปจำนวนงาน WBS/พัสดุ ขึ้นไปไว้บนแถบตัวกรองด้านบน พร้อมปรับดีไซน์สีปุ่มใหม่ให้สวยงามหรูหรา',
      targetSubject: 'เมนูรายการพัสดุ (แถบตัวกรองด้านบน #matSubFilterBar และหัวตารางพัสดุ #matTableCard)',
      storageFile: 'js/materials.js, css/styles.css, js/data_history.js, index.html',
      changeSummary: 'ย้ายปุ่ม \'รวม X งาน\', \'พัสดุ X งาน\', \'ไม่พบพัสดุ Y งาน\' จากหัวตารางด้านล่างขึ้นไปไว้บนแถบตัวกรองด้านบน (#matSubFilterBar) และปรับแต่งสีปุ่มเป็นไล่เฉดทองหรูหรา, เขียวมรกต และส้มแดงเด่นชัด',
      details: '1) ใน js/materials.js: ย้ายองค์ประกอบ #matToolbarWbsStats จาก wbs-table-toolbar-left ในหัวตารางขึ้นไปวางต่อจากหัวข้อ \'🔎 ตัวกรองรายการพัสดุ\' ใน #matSubFilterBar 2) ปรับโครงสร้าง HTML และคลาสของปุ่มเป็น .mat-scope-btn (.btn-scope-all, .btn-scope-hasmat, .btn-scope-nomat) พร้อมป้ายเช็คถูก ✓ 3) ใน css/styles.css: ดีไซน์สีปุ่มใหม่แบบไล่เฉดสีนูนมิติระดับพรีเมียม (ทอง Royal PEA Gold, เขียว Radiant Emerald, ส้มแดง Sunset Coral Alert) พร้อมแสงเงาและโหมดสว่าง 4) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2058',
      sourceFile: 'คำสั่งผู้ใช้งาน: ย้ายไปด้านบนตัวกรอง แก้ไขสีปุ่มให้สวยงามกว่านี้ (ภาพ media_1793453624655_e4eeed16.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_chart_flat_colors_and_clean_budget_legend',
      timestamp: '2026-10-31 20:49:00',
      timestampTh: '31 ต.ค. 2569, 20:49 น.',
      type: 'EDIT',
      typeBadge: 'ปรับกราฟสีเดี่ยวและปุ่มเลือกงบ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับกราฟแท่งค้างเบิกเป็นสีเดี่ยวไม่ไล่เฉด และปรับปุ่มแสดงสถานะงบที่เลือกให้กระชับตามคำสั่ง',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอนปริมาณค้างเบิก #matHChartCard)',
      storageFile: 'css/styles.css, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'ปรับแท่งกราฟทั้ง 2 งบเป็นสีเดี่ยว (Solid Flat Color) ไม่ไล่เฉดสี, เพิ่มป้ายแสดงสถานะงบที่กำลังเลือก (✓ เลือกอยู่) และนำปุ่ม \'ทั้ง 2 งบ\' ออกตามสั่ง',
      details: '1) ใน css/styles.css: ปรับ .mat-hchart-bar.bar-red เป็นสีแดงทึบ #EF4444 และ .mat-hchart-bar.bar-orange เป็นสีส้มพาสเทล #FFAF75 ไม่ใช้ linear-gradient ตามคำสั่ง 2) ใน js/materials.js: นำปุ่ม \'🌐 ทั้ง 2 งบ\' ออก เหลือปุ่ม งบ I, P และ งบ C ซึ่งแสดงป้ายไฮไลท์ ✓ เลือกอยู่ อย่างชัดเจน และสามารถคลิกซ้ำที่ปุ่มเพื่อกลับสู่การแสดงผลทั้ง 2 งบได้ 3) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2049',
      sourceFile: 'คำสั่งผู้ใช้งาน: กราฟสีทั้ง 2 แัน ไม่ต้องไล่เฉดสี / วงเหลืองให้ แสดงว่าเลือกอันไหนอยู่ / เอาออก (ภาพ media_1793454489278_c11204d8.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_chart_pastel_orange',
      timestamp: '2026-10-31 20:41:00',
      timestampTh: '31 ต.ค. 2569, 20:41 น.',
      type: 'EDIT',
      typeBadge: 'ปรับโทนสีส้มพาสเทล',
      badgeClass: 'badge-type-edit',
      title: 'ปรับแต่งสีกราฟแท่งงบ C เป็นสีส้มพาสเทลอ่อน (Soft Pastel Orange)',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอนปริมาณค้างเบิก #matHChartCard)',
      storageFile: 'css/styles.css, js/materials.js, js/data_history.js, index.html',
      changeSummary: 'ปรับโทนสีแท่งกราฟงบ C, จุดกำกับสีกราฟ (Legend) และตัวเลขปริมาณค้างเบิก เป็นสีส้มพาสเทลละมุนตา (#FA9E5C -> #FFB885 -> #FFD6B3)',
      details: '1) ใน css/styles.css: ปรับ .mat-hchart-bar.bar-orange เป็นไล่เฉดส้มพาสเทลอ่อนละมุนตา linear-gradient(90deg, #FA9E5C 0%, #FFB885 60%, #FFD6B3 100%) พร้อมปรับแสงเงา box-shadow 2) ปรับจุดกำกับสีกราฟ .lg-orange เป็น #FFAF75 และปรับตัวเลขค้างเบิก .val-orange เป็น #FFCCA3 (Dark) / #D96B27 (Light) 3) ใน js/materials.js: ปรับข้อความ Legend เป็น \'ค้างเบิก งบ C (สีส้มพาสเทล)\' และ Tooltip 4) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2041',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขสีส้มแบบพาสเทล อ่อนๆ',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_chart_dual_budget_colors',
      timestamp: '2026-10-31 20:40:00',
      timestampTh: '31 ต.ค. 2569, 20:40 น.',
      type: 'EDIT',
      typeBadge: 'แยกสีกราฟค้างเบิกตามงบ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสีกราฟปริมาณค้างเบิกแยกตามงบ C (ส้ม) และงบ I, P (แดง) พร้อมแสดงแท่งรวมแบบแยกสี',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอนปริมาณค้างเบิก #matHChartCard)',
      storageFile: 'js/materials.js, css/styles.css, js/data_history.js, index.html',
      changeSummary: 'กำหนดให้ WBS ขึ้นต้นด้วย C ใช้แท่งกราฟสีส้ม, ขึ้นต้นด้วย I, P ใช้แท่งกราฟสีแดง และหากเลือกแสดงทั้งหมดให้รวมแท่งกราฟโดยแสดงสีแดงขึ้นก่อนตามด้วยสีส้มในแท่งเดียวกัน',
      details: '1) ใน js/materials.js (ฟังก์ชัน renderMatRemainChart): จัดกลุ่มปริมาณค้างเบิกแยกตามรหัส WBS ขึ้นต้นด้วย C (remC) และ I, P (remIp) โดยหากพัสดุมีทั้งสองงบ จะแสดงแท่งแดงก่อนแล้วต่อด้วยแท่งส้มในแท่งเดียวกัน พร้อมแสดงตัวเลขแยกสี <span class="val-red">X</span> + <span class="val-orange">Y</span> (รวม Z) 2) ปรับคำอธิบายสีกราฟ (Legend) เพิ่มจุดสีส้มสำหรับค้างเบิก งบ C 3) ใน css/styles.css: เพิ่มสไตล์ .mat-hchart-bar.bar-orange, .bar-seg-first, .bar-seg-last, .lg-orange, .val-orange และรองรับ Dark/Light theme 4) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2041',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขเฉพาะกราฟนี้เท่านั้น ให้สีกราฟปริมาณค้างเบิกแสดงแตกต่างกันระหว่าง 2 งบ (C = ส้ม, I,P = แดง, แสดงทั้งหมดรวมกันแดงขึ้นก่อนตามด้วยส้ม) (ภาพ media_1793451470677_9a9bc9de.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_remove_03_from_scope_pill',
      timestamp: '2026-10-31 20:28:00',
      timestampTh: '31 ต.ค. 2569, 20:28 น.',
      type: 'EDIT',
      typeBadge: 'ตัดข้อความ 03 ออก',
      badgeClass: 'badge-type-edit',
      title: 'นำข้อความ "03" ออกจากป้ายแสดงสถานะเกณฑ์วัดตารางพัสดุ',
      targetSubject: 'เมนูรายการพัสดุ (ป้ายเกณฑ์วัด #matTableActiveCriteriaVal)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'แก้ไขข้อความในป้ายเกณฑ์วัดจาก "X งาน / Y งาน 03 • Z รายการพัสดุ" เป็น "X งาน / Y งาน • Z รายการพัสดุ" ตามคำสั่งผู้ใช้งาน',
      details: '1) ใน js/materials.js (ฟังก์ชัน renderMaterialsTab): ปรับ rowsExtra ใน critValEl โดยตัดคำว่า "03" ออก เหลือเพียง "/ Y งาน" 2) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2028',
      sourceFile: 'คำสั่งผู้ใช้งาน: 03 เอาออก (ภาพ media_1793451264351_58b5522a.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_rename_no_mat_pill',
      timestamp: '2026-10-31 20:25:00',
      timestampTh: '31 ต.ค. 2569, 20:25 น.',
      type: 'EDIT',
      typeBadge: 'ปรับข้อความปุ่มสถานะพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนข้อความปุ่มตัวกรองและสรุปสถานะพัสดุจาก "ไม่มีพัสดุ" เป็น "ไม่พบพัสดุ"',
      targetSubject: 'เมนูรายการพัสดุ (ปุ่มตัวกรองสถานะพัสดุในแถบเครื่องมือ #matTableCard และสรุปใต้ WBS)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'แก้ไขข้อความแสดงผลบนปุ่มตัวกรองสถานะพัสดุจาก "⚠️ ไม่มีพัสดุ" เป็น "⚠️ ไม่พบพัสดุ" ตามคำสั่งผู้ใช้งาน พร้อมปรับปรุง Tooltip และข้อความสรุปใต้หัวคอลัมน์ WBS ให้สอดคล้องกัน',
      details: '1) ใน js/materials.js (ฟังก์ชัน renderMaterialsTab): แก้ไขข้อความปุ่มตัวกรองย่อยจาก "⚠️ ไม่มีพัสดุ" เป็น "⚠️ ไม่พบพัสดุ" 2) แก้ไขข้อความสรุปใน elWbsSub จาก "ไม่มีพัสดุ" เป็น "ไม่พบพัสดุ" 3) อัปเดต Cache Busters ใน index.html เป็น ?v=20261031_2028',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไข เป็น ไม่พบพัสดุ (ภาพ media_1793451222480_89eed271.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_restore_data_history_and_fix_mojibake',
      timestamp: '2026-10-31 20:22:00',
      timestampTh: '31 ต.ค. 2569, 20:22 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนหน้าประวัติข้อมูล & แก้ภาษา',
      badgeClass: 'badge-type-edit',
      title: 'กู้คืนโค้ดส่วนแสดงผลหน้าประวัติข้อมูลและแก้ไขข้อความภาษาไทยให้อ่านออกสมบูรณ์ 100%',
      targetSubject: 'หน้าประวัติข้อมูล & แหล่งจัดเก็บ (#tab-data-history, js/data_history.js)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'กู้คืนโครงสร้างฟังก์ชันการเรนเดอร์ทั้งหมดของหน้าประวัติข้อมูล (5,615 บรรทัด) ที่เคยถูกตัดขาดตอน พร้อมแปลงข้อความไทยที่เคยเป็นต่างดาว (Double-encoded) กลับเป็นภาษาไทย UTF-8 ที่ถูกต้องอ่านออกสมบูรณ์ครบทุกจุด',
      details: '1) กู้คืนฟังก์ชันการทำงานทั้งหมดของโมดูล data_history.js (window.renderDataHistoryTab, ผัง Model View, ไทม์ไลน์บันทึกประวัติ, และการจัดการข้อมูล LocalStorage) 2) แก้ไขข้อความภาษาไทยที่อ่านไม่ออกด้วยการแปลงรหัส CP874 -> UTF-8 ทั้งหมด 2,232 บรรทัด 3) รวมประวัติการแก้ไขระบบล่าสุดทั้งหมด 268 รายการเข้าด้วยกันอย่างสมบูรณ์ 4) อัปเดต Version Cache Buster ใน index.html เป็น ?v=20261031_2028',
      sourceFile: 'คำสั่งผู้ใช้งาน: หน้าประวัติข้อมูลหายหมดเลย แก้ไขด่วน และ แก้ไขภาษาด้วย อ่านไม่ออก',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต (กู้คืนหน้าประวัติข้อมูลและระบบ Model View ให้กลับมาใช้งานได้สมบูรณ์)'
    },
    {
      id: 'log_000_materials_sort_english_desc_first',
      timestamp: '2026-10-31 15:30:00',
      timestampTh: '31 ต.ค. 2569, 15:30 น.',
      type: 'EDIT',
      typeBadge: 'ปรับเรียงลำดับตัวกรองพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับลำดับตัวกรองข้อความพัสดุให้รายการภาษาอังกฤษแสดงบนสุดเสมอ',
      targetSubject: 'เมนูรายการพัสดุ (ตัวกรองข้อความพัสดุ #matFilterMatDesc, ตารางพัสดุ และกราฟแท่ง)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'ปรับปรุงฟังก์ชันเปรียบเทียบข้อความพัสดุ compareMatDescEnglishFirst() ให้เรียงรายการที่เป็นภาษาอังกฤษ/ตัวเลขอารบิก (A-Z) อยู่ด้านบนสุดเสมอ แล้วตามด้วยรายการภาษาไทย (ก-ฮ) ที่ด้านล่าง',
      details: '1) สร้างฟังก์ชัน compareMatDescEnglishFirst(a, b) ตรวจสอบอักษรเริ่มต้น โดยให้ภาษาอังกฤษ/สัญลักษณ์ภาษาอังกฤษอยู่ก่อนภาษาไทย 2) นำมาใช้ใน refreshMatSubFilterOptions() สำหรับดรอปดาวน์ #matFilterMatDesc 3) นำมาใช้ในการเรียงลำดับคอลัมน์ \"ข้อความพัสดุ\" ในตาราง และการเรียงชื่อพัสดุในกราฟแท่งแนวนอน',
      sourceFile: 'คำสั่งผู้ใช้งาน: ตัวกรองข้อความพัสดุ ให้แก้ไขเป็น รายการภาษาอังกฤษ บนสุด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_update_wbs_label_units',
      timestamp: '2026-10-31 15:20:00',
      timestampTh: '31 ต.ค. 2569, 15:20 น.',
      type: 'EDIT',
      typeBadge: 'ปรับข้อความสรุปงาน',
      badgeClass: 'badge-type-edit',
      title: 'นำข้อความซ้ำออก และเปลี่ยนหน่วยนับ "รายการ" และ "WBS" เป็น "งาน"',
      targetSubject: 'เมนูรายการพัสดุ (ป้ายเกณฑ์วัด #matTableActiveCriteriaVal และปุ่มสรุป Toolbar #matToolbarWbsStats)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'นำข้อความ "• ซ้ำ N รายการ" ออกทั้งหมด พร้อมเปลี่ยนคำว่า "WBS" และ "รายการ" เป็นคำว่า "งาน" ตามคำสั่งผู้ใช้งาน',
      details: '1) นำข้อความ "• ซ้ำ..." ออกจากป้ายเกณฑ์วัดและปุ่มสรุป Toolbar ตารางพัสดุ 2) เปลี่ยนข้อความระบุจำนวนในป้ายเกณฑ์วัดจาก "WBS" และ "รายการ 03" เป็น "งาน" เช่น "(1 งาน / 2,083 งาน 03 • 86 รายการพัสดุ)" 3) เปลี่ยนข้อความในปุ่มสรุป Toolbar จาก "(2,083 รายการ)" เป็น "(2,083 งาน)"',
      sourceFile: 'คำสั่งผู้ใช้งาน: เอาซ้ำออก และเปลี่ยน รายการ เป็นงาน และ WBS เปลี่ยนเป็น งาน (ภาพ media_1793434542712_bd428678.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_update_no_mat_text',
      timestamp: '2026-10-31 15:18:00',
      timestampTh: '31 ต.ค. 2569, 15:18 น.',
      type: 'EDIT',
      typeBadge: 'ปรับข้อความตารางพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับข้อความสถานะไม่มีพัสดุในตารางเป็น "ไม่มีรายการพัสดุค้างเบิก"',
      targetSubject: 'เมนูรายการพัสดุ (เซลล์คอลัมน์ข้อความวัสดุของงานที่ไม่มีพัสดุ)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'แก้ไขข้อความในคอลัมน์ข้อความวัสดุจาก "ไม่มีรายการพัสดุ" เป็น "ไม่มีรายการพัสดุค้างเบิก" ตามคำสั่งผู้ใช้งาน',
      details: '1) แก้ไขข้อความในเซลล์คอลัมน์ข้อความวัสดุ (matDesc) สำหรับงาน WBS ที่ไม่มีรายการในไฟล์ 07 จาก "⚠️ ไม่มีรายการพัสดุ" เป็น "⚠️ ไม่มีรายการพัสดุค้างเบิก" 2) อัปเดตค่าฟิลด์ matDesc ของแถว placeholder (noMat: true) ใน ensureMaterialsHydrated() ให้ตรงกัน',
      sourceFile: 'คำสั่งผู้ใช้งาน: ให้แก้ไข ไม่มีรายการพัสดุค้างเบิก (ภาพ media_1793434360262_d9d0c6f2.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_cascading_subfilters',
      timestamp: '2026-10-31 15:10:00',
      timestampTh: '31 ต.ค. 2569, 15:10 น.',
      type: 'EDIT',
      typeBadge: 'ตัวกรองพัสดุเชื่อมโยงกัน',
      badgeClass: 'badge-type-edit',
      title: 'ปรับตัวกรองรายการพัสดุ (WBS และข้อความวัสดุ) ให้แสดงเฉพาะตัวเลือกที่ตรงกับเงื่อนไขที่เลือก (Cascading Sub-filters)',
      targetSubject: 'เมนูรายการพัสดุ (Dropdown #matFilterWbs และ #matFilterMatDesc บนแถบเรืองแสง)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'เมื่อเลือกงาน WBS จะกรองแสดงเฉพาะข้อความวัสดุที่อยู่ในงานนั้น และเมื่อเลือกข้อความวัสดุจะกรองแสดงเฉพาะงาน WBS ที่มีวัสดุนั้น ไม่แสดงทุกรายการตลอดเวลา',
      details: '1) ใน refreshMatSubFilterOptions() ปรับการสร้างตัวเลือกของ Dropdown ข้อความวัสดุ (#matFilterMatDesc) ให้แสดงเฉพาะพัสดุในงาน WBS ที่เลือก (เช่น เมื่อเลือก WBS C-67-I-BLNSR.0160.02.2 จะแสดงเฉพาะ 4 รายการพัสดุของงานนั้น ไม่แสดง 530 รายการทั้งหมด) 2) ปรับการสร้างตัวเลือกของ Dropdown WBS (#matFilterWbs) ให้แสดงเฉพาะงาน WBS ที่มีวัสดุที่เลือก 3) ปรับป้ายหัวตัวเลือกเป็น "พัสดุในงานนี้ (N รายการ)" หรือ "งานที่มีพัสดุนี้ (N งาน)" ให้ชัดเจน 4) เพิ่มระบบป้องกันความขัดแย้งของตัวเลือก เมื่อสลับงาน WBS ที่ไม่มีวัสดุเดิม ระบบจะรีเซ็ตค่าพัสดุอัตโนมัติ',
      sourceFile: 'คำสั่งผู้ใช้งาน: ตัวกรองรายการพัสดุ ให้แสดงเฉพาะรายการ ที่ขึ้นกับตัวกรองที่เลือก ไม่ต้องแสดงทุกรายการตลอดเวลา (ภาพ media_1793433111895_1b956200.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_default_sort_remain_qty_desc',
      timestamp: '2026-10-31 15:05:00',
      timestampTh: '31 ต.ค. 2569, 15:05 น.',
      type: 'CONFIG',
      typeBadge: 'ตั้งค่าเรียงลำดับตาราง',
      badgeClass: 'badge-type-config',
      title: 'กำหนด Default เรียงลำดับตารางรายการพัสดุตามปริมาณค้างเบิกสูงสุดอยู่ด้านบนสุดเสมอ',
      targetSubject: 'เมนูรายการพัสดุ (การเรียงลำดับตาราง #matDataTable คอลัมน์ remainQty)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'ตั้งค่าเริ่มต้น (Default) ให้ตารางรายการพัสดุเรียงลำดับตามปริมาณค้างเบิกจากมากไปน้อย (descending) เสมอ',
      details: '1) นำตัวเลขจำนวนรวมด้านบน (เช่น 65,275) และตัวเลขจำนวนรายการด้านขวาของแต่ละสถานะ SAP (เช่น 37,944, 16,984 ฯลฯ) ออกตามคำสั่งผู้ใช้งาน 2) ปรับตัวเลือก "แสดงทั้งหมด" เป็นรายการแรกพร้อม Checkbox และไฮไลต์สีทอง เมื่ออยู่ในสถานะไม่กรองจะติ๊กถูกอัตโนมัติ 3) ปรับปรุงให้คลิกเลือก "แสดงทั้งหมด" เพื่อรีเซ็ตสถานะและแสดงผลรายการพัสดุทั้งหมดได้ทันที ทั้งจากรายการแรกและปุ่มด้านล่าง 4) เชื่อมโยงการอัปเดตป้ายปุ่มด้านบนเป็น "ทั้งหมด" หรือชื่อสถานะที่เลือกแบบ Real-time',
      sourceFile: 'คำสั่งผู้ใช้งาน: เอาจำนวนออก และแสดงทั้งหมดให้ใช้ได้จริง (ภาพ media_1793432289560_6545a59d.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_remove_clear_table_selections_btn',
      timestamp: '2026-10-31 14:50:00',
      timestampTh: '31 ต.ค. 2569, 14:50 น.',
      type: 'EDIT',
      typeBadge: 'นำปุ่มล้างตัวเลือกออก',
      badgeClass: 'badge-type-edit',
      title: 'นำปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ออกจาก Toolbar ตารางรายการพัสดุ',
      targetSubject: 'เมนูรายการพัสดุ (ปุ่ม #btnClearMatTableSelections บน Toolbar ตารางพัสดุ)',
      storageFile: 'js/materials.js, js/data_history.js, index.html',
      changeSummary: 'นำปุ่มล้างตัวเลือกทั้งหมดในตารางนี้ (#btnClearMatTableSelections) ออกจากแถบเครื่องมือของตารางรายการพัสดุตามคำสั่งผู้ใช้งาน',
      details: '1) นำปุ่ม "ล้างตัวเลือกทั้งหมดในตารางนี้" (#btnClearMatTableSelections) ออกจากแถบเครื่องมือของตารางรายการพัสดุ เพื่อลดความซ้ำซ้อน เนื่องจากมีปุ่ม "ล้างตัวกรอง" บนแถบตัวกรองเรืองแสงสีม่วงด้านบน (#matSubFilterBar) อยู่แล้ว 2) จัดระยะห่างปุ่มแถวต่อหน้าและปุ่มขยายเต็มจอให้กระชับและสบายตายิ่งขึ้น',
      sourceFile: 'คำสั่งผู้ใช้งาน: วงเหลืองเอาออก (ภาพ media_1793432024264_81ca6251.jpg)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_show_duplicate_wbs_count',
      timestamp: '2026-10-31 14:45:00',
      timestampTh: '31 ต.ค. 2569, 14:45 น.',
      type: 'EDIT',
      typeBadge: 'แสดงจำนวนรวม WBS ซ้ำ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มการแสดงผลจำนวนรวม WBS ที่ซ้ำกันในปุ่มสรุปงาน WBS ของตารางรายการพัสดุ',
      targetSubject: 'เมนูรายการพัสดุ (ปุ่มสถิติ WBS ใน Toolbar ตารางพัสดุ #matToolbarWbsStats)',
      storageFile: 'js/materials.js, css/styles.css, js/data_history.js, index.html',
      changeSummary: 'แสดงจำนวนรายการ WBS ที่ซ้ำกัน (เช่น ซ้ำ 14 รายการ) เพิ่มเติมในปุ่มสรุปขอบเขตงาน WBS และป้ายเกณฑ์วัดของตารางพัสดุ',
      details: '1) ในปุ่มสรุปขอบเขตงาน WBS (.btn-tb-scope-pill) เพิ่มการคำนวณและแสดงจำนวนรายการ WBS ที่ซ้ำกันอย่างชัดเจน เช่น "รวม 2,069 งาน (2,083 รายการ • ซ้ำ 14 รายการ)" พร้อมไฮไลต์ข้อความสีทองเรืองแสง (.pill-dup-tag) 2) เพิ่มการแสดงจำนวนรายการซ้ำในป้ายเกณฑ์วัดด้านซ้ายของตาราง (#matTableActiveCriteriaVal) เช่น "(2,069 WBS / 2,083 รายการ 03 • ซ้ำ 14 รายการ • ...)" 3) แสดงผลแบบไดนามิกตามเงื่อนไขตัวกรอง และไม่แสดงส่วนซ้ำหากไม่มี WBS ที่ซ้ำกัน 4) อัปเดต Tooltip อธิบายรายละเอียดขอบเขตงาน WBS ครบถ้วน',
      sourceFile: 'คำสั่งผู้ใช้งาน: ให้แสดงเพิ่ม จำนวนรวม WBS ซ้ำกันด้วย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_remove_chart_selbar',
      timestamp: '2026-10-31 14:35:00',
      timestampTh: '31 ต.ค. 2569, 14:35 น.',
      type: 'EDIT',
      typeBadge: 'นำแถบกรองในกราฟออก',
      badgeClass: 'badge-type-edit',
      title: 'นำแถบแจ้งเตือนการเลือกวัสดุในกราฟแนวนอนออก และให้แสดงเฉพาะในตารางรายการพัสดุ',
      targetSubject: 'เมนูรายการพัสดุ (แถบ #matHChartSelBar)',
      storageFile: 'js/materials.js, css/styles.css, index.html',
      changeSummary: 'นำแถบกรองสีแดงวงเหลือง (#matHChartSelBar) ออกจากการ์ดกราฟแนวนอน ให้การกรองตามวัสดุที่คลิกแสดงผลตรงที่ตารางรายการพัสดุอย่างเดียว',
      details: '1) นำองค์ประกอบ #matHChartSelBar ออกจากการ์ดกราฟแนวนอน ไม่แสดงแถบแจ้งเตือนเกะกะสายตา 2) เมื่อคลิกแท่งกราฟแนวนอน ระบบจะไฮไลต์แท่งที่เลือกบนกราฟ และกรองตารางรายการพัสดุด้านล่างให้แสดงเฉพาะพัสดุนั้นทันที 3) เพิ่มข้อความระบุชื่อพัสดุที่เลือกในป้ายเกณฑ์วัดของตารางพัสดุ (#matTableActiveCriteriaVal) เพื่อให้ผู้ใช้ทราบเงื่อนไขการกรองบนตัวตารางโดยตรง 4) คลิกซ้ำที่แท่งเดิมเพื่อยกเลิกการเลือกได้ตามปกติ',
      sourceFile: 'คำสั่งผู้ใช้งาน: วงเหลืองเอาออก แสดงเฉพาะที่รายการพัสดุอย่างเดียว',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_move_wbs_stats_replace_search',
      timestamp: '2026-10-31 14:30:00',
      timestampTh: '31 ต.ค. 2569, 14:30 น.',
      type: 'EDIT',
      typeBadge: 'ปรับตำแหน่งสรุปงาน WBS',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายปุ่มสรุปจำนวนงาน WBS จากหัวตารางมาแทนที่ช่องค้นหาเดิมในแถบเครื่องมือ',
      targetSubject: 'เมนูรายการพัสดุ (แถบเครื่องมือตาราง #matToolbarWbsStats)',
      storageFile: 'js/materials.js, css/styles.css, index.html',
      changeSummary: 'นำช่องค้นหาเดิม (วงแดง) ออก และนำกล่องสรุปจำนวนงาน WBS รวม/มีพัสดุ/ไม่มีพัสดุ (วงเหลือง) จากหัวคอลัมน์ WBS มาแทนที่',
      details: '1) นำช่องค้นหา #matLocalSearchInput ออกจากแถบเครื่องมือตารางพัสดุ 2) นำป้ายสรุปจำนวนงาน WBS (รวม...งาน, พัสดุ...งาน, ไม่มีพัสดุ...งาน) จากหัวคอลัมน์ WBS ขึ้นมาวางแทนที่ช่องค้นหาใน Toolbar (#matToolbarWbsStats) พร้อมรักษาการทำงานคลิกกรองงานมี/ไม่มีพัสดุ 3) ล้างส่วนแสดงผล metricHtml ในหัวคอลัมน์ WBS ให้เหลือเฉพาะชื่อคอลัมน์สะอาดตา 4) เพิ่มสไตล์ .btn-tb-scope-pill และ .tb-hasmat-group รองรับทั้ง Dark และ Light Theme',
      sourceFile: 'คำสั่งผู้ใช้งาน: วงแดงเอาออก แล้วเอาวงเหลืองมาแทนที่',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_materials_sticky_purple_filter_and_reselect_fix',
      timestamp: '2026-10-31 14:25:00',
      timestampTh: '31 ต.ค. 2569, 14:25 น.',
      type: 'EDIT',
      typeBadge: 'ตัวกรองพัสดุ Sticky เรืองแสง & แก้เลือกซ้ำ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับแถบตัวกรองรายการพัสดุให้ติดตรึงบนสุด (Sticky) ตลอดเวลา พื้นหลังม่วงเรืองแสง และแก้ปัญหาเลือกข้อมูลใหม่ไม่ขึ้น',
      targetSubject: 'เมนูรายการพัสดุ (#matSubFilterBar)',
      storageFile: 'js/materials.js, css/styles.css, index.html',
      changeSummary: 'แถบตัวกรองหน้ารายการพัสดุติดบนสุดตลอดการเลื่อนหน้าจอ พื้นหลังม่วงไล่เฉดเรืองแสง และเปลี่ยน WBS / ข้อความวัสดุเป็น Select Dropdown พร้อมปุ่มเคลียร์ด่วน ✕ เลือกเปลี่ยนรายการใหม่ได้ตลอดเวลา',
      details: '1) ปรับ .mat-sub-filter-bar เป็น position: sticky; top: var(--sticky-header-height, 134px); z-index: 92; ค้างตรึงใต้แถบ Sticky Header ตลอดเวลาแม้เลื่อนถึงล่างสุด 2) ปรับพื้นหลังเป็น Gradient สีม่วงเข้มเรืองแสงสไตล์ PEA พร้อมเงา Box-shadow สีม่วงทองและเส้นขอบทอง 3) แก้ปัญหาเลือกค่าแล้วเลือกใหม่ไม่ขึ้น โดยเปลี่ยนจาก input datalist เป็น select dropdown ที่คงรายการตัวเลือกทั้งหมดไว้ตลอด ทำให้ผู้ใช้คลิกเลือกเปลี่ยน WBS หรือข้อความวัสดุใหม่ได้ทันที 4) เพิ่มปุ่มกากบาทสีแดง ✕ ด้านข้างเพื่อล้างค่าตัวกรองรายช่องได้ด้วยคลิกเดียว',
      sourceFile: 'คำสั่งผู้ใช้งาน: ตัวกรองให้คงแสดงไว้ด้าบบน และให้เห็นตลอดเวลา แม้เลื่อนมาล่างสุด และปรับพื้นหลังม่วงไล่เฉดสีสวยงามเรืองแสง / เลือกข้อมูลในตัวกรองแล้ว จะเลือกใหม่ทำไม่ขึ้นข้อมูล ให้แก้ไข',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_hbar_chart',
      timestamp: '2026-10-31 14:08:00',
      timestampTh: '31 ต.ค. 2569, 14:08 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มกราฟแนวนอนหน้าพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มกราฟแนวนอนปริมาณค้างเบิกแยกตามข้อความวัสดุ ในเมนูรายการพัสดุ',
      targetSubject: 'เมนูรายการพัสดุ (กราฟแนวนอน #matHChartCard)',
      storageFile: 'js/materials.js, css/styles.css, index.html',
      changeSummary: 'กราฟแท่งแดงแนวนอน เรียงมากสุดอยู่บน น้อยสุดอยู่ล่าง ลิงก์ตัวกรองทั้งหมด คลิกรายการเพื่อกรองตารางทางเดียว และเผื่อช่องกราฟเขียวสำหรับไฟล์ 08',
      details: 'เพิ่ม renderMatRemainChart รวมปริมาณค้างเบิก (remainQty) ตาม matDesc จากแถวที่มีพัสดุและค้างเบิก > 0 เท่านั้น เรียกผ่าน getFilteredMaterialRows(false, true) เพื่อใช้ตัวกรองทั้งหมดยกเว้นตัวเลือกจากกราฟเอง เพิ่ม matState.chartSelDesc, selectMatChartItem / clearMatChartSelection (คลิกซ้ำเพื่อยกเลิก) การเลือกจากตารางไม่ส่งผลกลับมาที่กราฟ เพิ่มช่อง .track-green ใต้แท่งแดงทุกรายการ (data-stock-slot) สำหรับปริมาณคงเหลือในคลังจากไฟล์ 08 ในอนาคต จำกัดแสดง 500 อันดับแรกและเลื่อนดูได้',
      sourceFile: 'คำสั่งผู้ใช้งาน: สร้างกราฟแนวนอนปริมาณค้างเบิก ตามภาพตัวอย่าง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_materials_sap_panel_zindex',
      timestamp: '2026-10-30 22:05:00',
      timestampTh: '30 ต.ค. 2569, 22:05 น.',
      type: 'EDIT',
      typeBadge: 'แก้ป๊อปอัปสถานะ SAP โดนบัง',
      badgeClass: 'badge-type-edit',
      title: 'แก้ข้อความภาษาไทยอ่านไม่ออกในหน้าประวัติการนำเข้า & แก้ไขข้อมูล',
      targetSubject: 'หน้าประวัติ (Model View / Timeline / Storage)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'กู้คืนข้อความไทยที่ถูกเข้ารหัสซ้ำสองชั้น (UTF-8 ถูกอ่านเป็น CP874) กลับเป็นข้อความปกติทั้งไฟล์',
      details: 'ตรวจพบว่าไฟล์ data_history.js มีข้อความไทยเสีย (double-encoded) ประมาณ 2,200 บรรทัด จึงแปลงกลับรายบรรทัด (CP874 bytes → UTF-8) บันทึกเป็น UTF-8 BOM และสำรองไฟล์เดิมไว้ที่ scratch/data_history.backup_before_fix.js พร้อมอัปเดต Cache Buster ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขหน้าประวัติ ภาษาอ่านไม่ออก',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },

    {
      id: 'log_000_temp_unlock_all_locks',
      timestamp: '2026-10-30 21:05:00',
      timestampTh: '30 ต.ค. 2569, 21:05 น.',
      type: 'CONFIG',
      typeBadge: 'ปลดล็อคระบบชั่วคราว',
      badgeClass: 'badge-type-config',
      title: 'ปลดล็อคปุ่มล็อคการแก้ไข WBS และปุ่มล็อคเมนูนำทางชั่วคราวตามคำสั่งผู้ใช้งาน',
      targetSubject: 'ปุ่มล็อคตาราง WBS (#btnToggleWbsEditLock, #btnThWbsNoteLock, .btn-wbs-inline-edit) และปุ่มล็อค 3 เมนู (#btnToggleNavTabsLock)',
      storageFile: 'js/app.js, js/wbs.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ปุ่มล็อค ให้ปลดล็อคชั่วคราวก่อน" ดำเนินการตั้งค่าเริ่มต้นของระบบล็อคให้ปลดล็อคชั่วคราว (Default Unlocked): 1) ปลดล็อคการแก้ไขตาราง WBS (_wbsEditUnlockedInMemory = true) ปุ่มแก้ไขทุกแถวเปลี่ยนเป็นไอคอนดินสอ ✏️ สามารถคลิกแก้ไขแผนงานและหมายเหตุ Google Sheet ได้ทันทีโดยไม่ต้องผ่าน Admin PIN 2) ปลดล็อคแถบเมนูนำทาง 3 เมนู (_navTabsUnlockedInMemory = true) สามารถคลิกเข้าแท็บ วิเคราะห์เปรียบเทียบ, ศูนย์แจ้งเตือน และประวัติข้อมูล ได้ทันที 3) ผู้ดูแลระบบยังสามารถกดปุ่มล็อคเพื่อล็อคระบบกลับได้ตลอดเวลาตามต้องการ',
      details: 'อัปเดต _wbsEditUnlockedInMemory และ _navTabsUnlockedInMemory ใน js/app.js ให้เป็น true โดยปริยาย, ปรับ initWbsApp() ใน js/wbs.js ให้เรียก setWbsEditAuthenticated(true), และอัปเดต Cache Busters ?v=20261030_2105 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ปุ่มล็อค ให้ปลดล็อคชั่วคราวก่อน"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (อำนวยความสะดวกในการใช้งานและแก้ไขข้อมูลได้ทันที)'
    },
    {
      id: 'log_000_dh_file_07_card_hidden_rules_toggle_btn',
      timestamp: '2026-10-30 20:55:00',
      timestampTh: '30 ต.ค. 2569, 20:55 น.',
      type: 'EDIT',
      typeBadge: 'ซ่อนข้อความสรุปและเพิ่มปุ่มเปิดดู',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงการ์ดไฟล์ 07: ซ่อนข้อความสรุปเงื่อนไขการแสดงผลไว้ในการ์ด และเพิ่มปุ่มกดเปิด/ปิดดูรายละเอียดได้ตามต้องการ',
      targetSubject: 'การ์ดไฟล์ 07 ในหน้าประวัติการนำเข้าและแก้ไขข้อมูล (#tab-data-history, js/data_history.js)',
      storageFile: 'js/data_history.js, index.html',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ข้อความให้ซ่อน อยู่ในการ์ด กดปุ่มถึงจะดูได้" ดำเนินการปรับปรุงการ์ดไฟล์ 07 บนหน้าประวัติ 1) ซ่อนข้อความสรุปประวัติเงื่อนไขการประมวลผล (แสดง/ไม่แสดง เช่น เฉพาะรหัส 1*, เฉพาะ Mvt 281) เริ่มต้นให้ซ่อนไว้ ไม่รกการ์ด 2) เพิ่มปุ่มกด "📋 เงื่อนไขสรุปการแสดง / ไม่แสดงข้อมูล (คลิกดู) ▼" บนการ์ดไฟล์ 07 เมื่อคลิกปุ่มจะคลี่แสดงรายละเอียดเงื่อนไขออกมาอย่างสวยงาม และเปลี่ยนปุ่มเป็น "▲ ซ่อนเงื่อนไข" 3) ป้องกัน Event Bubble ไม่ให้คลิกปุ่มแล้วเด้งเปิด Model View Modal 4) คงการแสดงผลเงื่อนไขแบบเต็มใน Model View Modal ครบถ้วนสมบูรณ์',
      details: 'เพิ่มโครงสร้าง dh-btn-toggle-rules และ dh-rules-hidden-box (display: none) ใน dh-file-card, สร้างฟังก์ชัน window.toggleDhCardRules(fileId) จัดการการเปิด/ปิดพร้อมเปลี่ยนไอคอนลูกศรและสีปุ่ม, อัปเดต Cache Busters ?v=20261030_2055 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ข้อความให้ซ่อน อยู่ในการ์ด กดปุ่มถึงจะดูได้"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำถึงปานกลาง (ปรับปรุง UX/UI การ์ดให้กระชับ สะอาดตา และกดเปิดดูได้สะดวก)'
    },
    {
      id: 'log_000_remove_toolbar_filter_restore_gold_pill_and_col_tags',
      timestamp: '2026-10-30 20:05:00',
      timestampTh: '30 ต.ค. 2569, 20:05 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปรุง UI ตามวงแดง/เหลือง',
      badgeClass: 'badge-type-edit',
      title: 'นำปุ่มตัวกรองซ้ำซ้อนออกจากแถบเครื่องมือ (วงแดง) และคืนพื้นหลังสีทอง/สีอำพันสวยงาม (วงเหลือง)',
      targetSubject: 'แถบเครื่องมือพัสดุ, สรุปหัวคอลัมน์ WBS และป้ายแท็กไฟล์ 07 ในเมนูเลือกคอลัมน์',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: 1) เอาปุ่มเลือก มี/ไม่มีพัสดุ ในแถบเครื่องมือด้านบนออก (วงแดง) เพื่อให้แถบเครื่องมือสะอาดเรียบร้อย 2) ปรับแต่งป้ายสรุปสถานะพัสดุใต้หัวคอลัมน์ WBS (วงเหลือง) ให้ใช้พื้นหลังสีทอง .th-header-gold-pill สวยงามเหมือนเดิม พร้อมคลิกเลือกได้โดยไม่มีพื้นหลังสีขาว 3) เพิ่มคลาส .col-tag-07 ใน css/styles.css เพื่อให้ป้าย 07 พัสดุ ในหน้าต่างเลือกคอลัมน์ (วงเหลือง) มีพื้นหลังสีส้มทองอำพันสวยงามครบถ้วน',
      details: '1) นำ div.mat-hasmat-filter-pills ออกจาก js/materials.js, 2) ปรับโครงสร้าง HTML ใต้คอลัมน์ WBS ให้บรรทัดล่างอยู่ใน th-header-gold-subpill และปุ่มภายในเป็นโปร่งแสงไร้พื้นขาว (btn-th-hasmat-sub), 3) เพิ่มสไตล์ .col-tag-07 ใน css/styles.css สำหรับแท็ก 07 พัสดุ, 4) อัปเดต Cache Busters ?v=20261030_2005 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน & ภาพระบุจุด: "วงแดง เอาออก วงเหลือง ให้แก้ไขมีพื้นหลังเหมือนเดิมสวยงาม"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (ปรับแต่ง UI และ CSS ให้สวยงามตามเดิม)'
    },
    {
      id: 'log_000_add_warehouse_column_from_plant',
      timestamp: '2026-10-30 19:50:00',
      timestampTh: '30 ต.ค. 2569, 19:50 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มคอลัมน์คลังพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มคอลัมน์ "คลังพัสดุ" โดยแปลงค่าจากคอลัมน์โรงงาน (Plant) ตามตารางแมปคลังพัสดุของ กฟน.3',
      targetSubject: 'ตารางรายการพัสดุและเมนูเลือกคอลัมน์ (#tab-materials, js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: เพิ่มคอลัมน์ใหม่ "คลังพัสดุ" ถัดจากคอลัมน์โรงงาน (Plant) ในตารางรายการพัสดุ โดยแปลงค่ารหัสโรงงานเป็นชื่อคลังพัสดุ ได้แก่ I010/1010 ➔ คลังพัสดุนครชัยศรี, I020/1020 ➔ คลังสุพรรณบุรี, I030/1030 ➔ คลังกาญจนบุรี, I040/1040 ➔ คลังสมุทรสาคร, I050/1050 ➔ คลังสามพราน, I070/1070 ➔ คลังท่ามะกา พร้อมแสดงป้ายสีคลังพัสดุ สรุปจำนวนคลังที่หัวตาราง (🏬 N คลัง) รองรับการจัดเรียง การค้นหา และส่งออก CSV',
      details: '1) ใน js/materials.js สร้าง MAT_WAREHOUSE_MAP และฟังก์ชัน getWarehouseFromPlant(), 2) เพิ่มคอลัมน์ warehouse (group: custom, source: custom) ใน MAT_COL_DEFS (รวมเป็น 50 คอลัมน์) โดยตั้งค่าเริ่มต้นให้แสดงผลถัดจากโรงงาน, 3) ผูกข้อมูล warehouse ใน ensureMaterialsHydrated, คำนวณ uniqueWarehouses ใน computeAggregates, 4) แสดงป้าย 🏬 คลังพัสดุ... ในเซลล์ตาราง และป้ายสรุปคลังในหัวคอลัมน์, 5) รองรับการค้นหา topQ/locQ และส่งออก CSV, 6) อัปเดต Cache Busters ?v=20261030_1950 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: "เพิ่มคอลัม คลังพัสดุ โดยใช้ข้อมูลจาก คอมลัมโรงงาน ดังนี้ คลังพัสุดนครชัยศรี = I010..."',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_wbs_materials_summary_dual_count',
      timestamp: '2026-10-30 19:30:00',
      timestampTh: '30 ต.ค. 2569, 19:30 น.',
      type: 'CONFIG',
      typeBadge: 'สรุปยอดงาน WBS และรายการไฟล์ 03',
      badgeClass: 'badge-type-config',
      title: 'ปรับการแสดงผลสรุปยอดงาน WBS ในตารางพัสดุให้แสดงทั้งยอดงานไม่ซ้ำและจำนวนรายการไฟล์ 03 (แนวทางที่ 1)',
      targetSubject: 'ส่วนสรุปหัวคอลัมน์ WBS และป้ายสถิติภาพรวมในแท็บรายการพัสดุ (js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งานเลือกแนวทางที่ 1: ปรับปรุงการแสดงผลหัวคอลัมน์ WBS ในตารางรายการพัสดุให้ระบุทั้งจำนวนโครงการจริงและจำนวนรายการในไฟล์ 03 เป็น \"รวม 2,069 งาน (2,083 รายการ)\" เพื่อไขข้อข้องใจเรื่องตัวเลขไม่เท่ากันระหว่างป้ายแท็บ WBS (2,083 รายการ) กับยอดงาน WBS ไม่ซ้ำ (2,069 งาน) พร้อมแก้ไขการเข้ารหัสข้อความภาษาไทยในประวัติการแก้ไขข้อมูลให้แสดงผลคมชัด 100%',
      details: 'อัปเดต js/materials.js ให้คำนวณ scope03RowCount จากไฟล์ 03 เทียบกับ uniqueWbs หากมีรายการซ้ำข้ามเกณฑ์วัดจะแสดงส่วนต่อท้าย (N รายการ) อัตโนมัติ, ปรับแก้การเข้ารหัส Windows-874 ใน js/data_history.js ให้ถูกต้องสมบูรณ์ และอัปเดต Cache Busters ?v=20261030_1930 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน: \"แนวทางที่ 1\"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_col_groups_custom_category_added',
      timestamp: '2026-10-30 16:40:00',
      timestampTh: '30 ต.ค. 2569, 16:40 น.',
      type: 'CONFIG',
      typeBadge: 'เพิ่มหมวดหมู่กลุ่ม CUSTOM',
      badgeClass: 'badge-type-config',
      title: 'เพิ่มกลุ่ม CUSTOM ในโครงสร้าง MAT_COL_GROUPS และผูกกลุ่มคอลัมน์คำนวณแยกตามกลุ่มไฟล์ให้สมบูรณ์',
      targetSubject: 'โครงสร้างกลุ่มคอลัมน์ MAT_COL_GROUPS และการแสดงผลแยกตามกลุ่มไฟล์ (js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่มหมวดหมู่ ✨ CUSTOM (ค่าที่ระบบคำนวณและแปลงค่า) ใน MAT_COL_GROUPS และกำหนด group: custom ให้กับ สถานะ SAP, % เบิกพัสดุ, % เบิก คชจ. และ ปริมาณค้างเบิก เพื่อให้การแสดงผลทั้งแบบเรียงลำดับ (1-49) และแบบแยกตามกลุ่มไฟล์จัดกลุ่มคอลัมน์ CUSTOM ได้อย่างถูกต้อง พร้อมปรับปรุงการแสดงผลแถวไม่มีพัสดุให้รองรับคอลัมน์ CUSTOM ได้ครบถ้วน',
      details: 'อัปเดต js/materials.js ให้ MAT_COL_GROUPS มี 4 กลุ่ม (03 WBS, 04 ZBUDR, 07 พัสดุ, และ custom), ปรับ MAT_COL_DEFS ให้ statusSap, pctMatWithdraw, pctExpenseWithdraw, remainQty มี group: custom, อัปเดตเงื่อนไข r.noMat ใน renderMaterialsTab, และอัปเดต Cache Busters ?v=20261030_1640 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน & ภาพสรุปความต้องการ (Image Review 1-6)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    }, {
      id: 'log_000_col_picker_custom_tags_sap_pct',
      timestamp: '2026-10-30 16:30:00',
      timestampTh: '30 ต.ค. 2569, 16:30 น.',
      type: 'EDIT',
      typeBadge: 'แก้ป้ายคอลัมน์เป็น CUSTOM ตามจริง',
      badgeClass: 'badge-type-edit',
      title: 'ปรับป้ายแหล่งที่มาในเมนูเลือกคอลัมน์ของ สถานะ SAP, % เบิกพัสดุ และ % เบิก คชจ. จาก 04 ZBUDR เป็น CUSTOM',
      targetSubject: 'เมนูเลือกคอลัมน์ (#matColDropdownPanel, js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ให้แก้ตามจริง เป็น CUSTOM" โดยปรับป้ายแหล่งที่มาของคอลัมน์ สถานะ SAP, % เบิกพัสดุ และ % เบิก คชจ. ในเมนูเลือกคอลัมน์จากเดิม 04 ZBUDR ให้แสดงเป็น CUSTOM (สีม่วง col-tag-custom) ตรงตามที่เป็นคอลัมน์คำนวณและประมวลผลโดยระบบ',
      details: 'ใน js/materials.js: ตั้งค่า source: custom สำหรับ statusSap, pctMatWithdraw, pctExpenseWithdraw, remainQty และใน renderMatColDropdownList กำหนดให้แสดงแท็ก CUSTOM (col-tag-custom) พร้อมอัปเดต Cache Busters ?v=20261030_1630',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ให้แก้ตามจริง เป็น CUSTOM"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (ปรับข้อความและสีป้ายแท็กในเมนูเลือกคอลัมน์)'
    },
    {
      id: 'log_000_has_mat_filter_buttons_default',
      timestamp: '2026-10-30 16:25:00',
      timestampTh: '30 ต.ค. 2569, 16:25 น.',
      type: 'EDIT',
      typeBadge: 'ปุ่มเลือก มี/ไม่มีพัสดุ (Default มีพัสดุ)',
      badgeClass: 'badge-type-edit',
      title: 'สร้างปุ่มตัวกรองเลือกรายการ มี/ไม่มีพัสดุ (มีพัสดุ / ไม่มีพัสดุ / ทั้งหมด) และตั้งค่าเริ่มต้นเป็น มีพัสดุ',
      targetSubject: 'แถบเครื่องมือและหัวตารางรายการพัสดุ (js/materials.js, css/styles.css)',
      storageFile: 'js/materials.js, css/styles.css, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: สร้างปุ่มเลือก มี/ไม่มีพัสดุ ทั้งในแถบเครื่องมือด้านบนและทำให้ป้ายสรุปใต้หัวคอลัมน์ WBS (รวม N งาน, พัสดุ X งาน, ไม่มีพัสดุ Y งาน) สามารถคลิกเพื่อสลับตัวกรองได้ทันที โดยตั้งค่าเริ่มต้น (Default) ให้แสดงเฉพาะงานที่มีพัสดุ',
      details: '1) ใน js/materials.js เพิ่มสถานะ hasMatFilter (ค่าเริ่มต้น HAS_MAT) พร้อมฟังก์ชัน setMatHasMatFilter() และเพิ่มปุ่มเลือก 3 สถานะ (.mat-hasmat-filter-pills) ในแถบเครื่องมือ 2) ปรับแต่งป้ายสถิติใต้หัวคอลัมน์ WBS (.btn-th-hasmat-pill) ให้คลิกสลับโหมด มีพัสดุ / ไม่มีพัสดุ / รวมทั้งหมด ได้โดยตรง 3) เพิ่ม CSS สำหรับ .btn-th-hasmat-pill ใน css/styles.css และอัปเดต Cache Busters ?v=20261030_1625',
      sourceFile: 'คำสั่งผู้ใช้งาน: "สร้างปุ่มเลือกรายการ มี/ไม่มีพัสดุ และให้ default มีพัสดุไว้"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (เพิ่มตัวเลือกกรองงานมี/ไม่มีพัสดุ และปรับค่าเริ่มต้นให้แสดงเฉพาะงานที่มีพัสดุ)'
    },
    {
      id: 'log_000_filter_material_code_prefix_1',
      timestamp: '2026-10-30 16:20:00',
      timestampTh: '30 ต.ค. 2569, 16:20 น.',
      type: 'EDIT',
      typeBadge: 'แสดงเฉพาะรหัสพัสดุขึ้นต้น 1',
      badgeClass: 'badge-type-edit',
      title: 'ตารางรายการพัสดุแสดงเฉพาะรหัสพัสดุ (วัสดุ) ที่ขึ้นต้นด้วย 1',
      targetSubject: 'ตารางรายการพัสดุ (js/materials.js)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: คัดกรองรายการไฟล์ 07 (Mvt 281) ให้เหลือเฉพาะรหัสวัสดุที่ขึ้นต้นด้วย 1 งานที่ไม่มีรายการเข้าเงื่อนไขแสดงเป็นแถว ไม่มีรายการพัสดุ',
      details: 'เพิ่มเงื่อนไข matCode ขึ้นต้นด้วย 1 ใน ensureMaterialsHydrated ของ js/materials.js อัปเดต Cache Busters ?v=20261030_1620',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แสดงรายการเฉพาะ รหัสพัสดุ ขึ้นต้นด้วย 1 เท่านั้น"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (ลดจำนวนรายการพัสดุที่แสดง)'
    },
    {
      id: 'log_000_wbs_header_summary_total_with_without',
      timestamp: '2026-10-30 16:15:00',
      timestampTh: '30 ต.ค. 2569, 16:15 น.',
      type: 'EDIT',
      typeBadge: 'สรุปจำนวนงาน รวม/พัสดุ/ไม่มีพัสดุ',
      badgeClass: 'badge-type-edit',
      title: 'สรุปใต้หัวคอลัมน์ WBS: รวม N งาน และ พัสดุ X งาน ไม่มีพัสดุ Y งาน',
      targetSubject: 'หัวตารางรายการพัสดุ (คอลัมน์ WBS)',
      storageFile: 'js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: แสดง 2 บรรทัด รวม N งาน / พัสดุ X งาน ไม่มีพัสดุ Y งาน ตามเกณฑ์วัดและตัวกรองที่เลือก',
      details: 'ปรับ metricHtml ของคอลัมน์ wbs ใน js/materials.js ใช้ withMatWbs และ noMatWbs จาก computeAggregates อัปเดต Cache Busters ?v=20261030_1615',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ให้สรุป รวม งาน / พัสดุ งาน ไม่มีพัสดุ งาน"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ (เพิ่มข้อมูลสรุปที่หัวตาราง)'
    },
    {
      id: 'log_000_revert_wbs_header_summary',
      timestamp: '2026-10-30 16:12:00',
      timestampTh: '30 ต.ค. 2569, 16:12 น.',
      type: 'EDIT',
      typeBadge: 'ยกเลิกสรุปมี/ไม่มีพัสดุ ใต้ รวม งาน',
      badgeClass: 'badge-type-edit',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: 1) สูตรคอลัมน์ ปริมาณค้างเบิก (คอลัมน์คำนวณ ไม่มีในไฟล์ 07) เปลี่ยนเป็น ต้องการ − เบิกจ่าย − จุดขนส/คลง 2) ป้ายแหล่งที่มาของคอลัมน์นี้ในเมนูเลือกคอลัมน์เปลี่ยนจาก 07 พัสดุ เป็น CUSTOM',
      details: 'ใน js/materials.js: ปรับการคำนวณ remainQty ให้หักค่า จุดขนส/คลง (แปลงเป็นตัวเลข) และใช้ col-tag-custom ใน renderMatColDropdownList พร้อมปรับป้ายชื่อคอลัมน์ อัปเดต Cache Busters ?v=20261030_1546',
      sourceFile: 'คำสั่งผู้ใช้งาน: "แก้วิธีคำนวณ ... - จุดขนส/คลง" และ "เมนูเลือกคอลัมน์ ให้เปลี่ยนเป็น CUSTOM"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (เปลี่ยนตัวเลขค้างเบิกและยอดรายการค้างเบิกทั้งหมด)'
    },
    {
      id: 'log_000_filter_mvt281_and_remove_pending_pills',
      timestamp: '2026-10-30 15:20:00',
      timestampTh: '30 ต.ค. 2569, 15:20 น.',
      type: 'EDIT',
      typeBadge: 'ดึงเฉพาะ Mvt 281 & เอาปุ่มกรองด่วนออก',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปรุงระบบรายการพัสดุ: ดึงเฉพาะข้อมูล Mvt.type 281 (68,211 รายการ) และนำปุ่มตัวกรองด่วน (ทั้งหมด/ค้างเบิก/เบิกครบแล้ว) ออกจากหัวตาราง',
      targetSubject: 'หน้าแท็บรายการพัสดุ (#tab-materials), ฐานข้อมูลพัสดุ (js/data_materials_07.js, js/materials.js)',
      storageFile: 'js/data_materials_07.js, js/materials.js, index.html, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน: 1) "ไฟล์ 07 ให้ดึงข้อมูลมาแสดงเฉพาะ Mvt281 เท่านั้น" โดยนำเข้าข้อมูลเฉพาะ Mvt.type = 281 รวมทั้งสิ้น 68,211 รายการ (จาก 1,577 งาน WBS, 566 รหัสวัสดุ) ขนาดไฟล์ลดลงเหลือ 3.15 MB โหลดรวดเร็วยิ่งขึ้น 2) "เอาออก วงสีแดง" โดยนำกลุ่มปุ่มกรองด่วนสถานะ [ทั้งหมด | ค้างเบิก (ต้องการ≠เบิก) | เบิกครบแล้ว] ออกจากแถบเครื่องมือหัวตารางพัสดุ 3) อัปเดตป้ายแสดงจำนวนรายการบน Navbar และ Version Cache Busters เป็น ?v=20261030_1520',
      details: '1) ปรับปรุงสคริปต์ scratch/import_materials_07.ps1 ให้คัดกรองเฉพาะ Mvt.type = 281 ในไฟล์ 07 CN52N.xlsx แล้วสร้าง js/data_materials_07.js ใหม่ (68,211 แถว, 3.15 MB) 2) ใน js/materials.js: ปรับการรวมข้อมูล (Hydrate) ให้อ่านเฉพาะ Mvt 281 และนำบล็อก .mat-quick-filter-pills ออกจากแถบด้านบนของตาราง matTableCard 3) ปรับค่าตัวเลขเริ่มต้นใน #materialsTabTotalBadge ใน index.html เป็น 68,211 และบันทึกประวัติการแก้ไขข้อมูลตามข้อกำหนด AGENTS.md',
      sourceFile: 'คำสั่งผู้ใช้งาน: "ไฟล์ 07 ให้ดึงข้อมูลมาแสดงเฉพาะ Mvt281 เท่านั้น" และ "เอาออก วงสีแดง"',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง (คัดกรองข้อมูลเฉพาะ Mvt 281 และจัดแถบหัวตารางให้เรียบง่ายตามที่ผู้ใช้งานต้องการ)'
    }, {
      id: 'log_000_add_materials_07_tab_and_table',
      timestamp: '2026-10-30 14:05:00',
      timestampTh: '30 ต.ค. 2569, 14:05 น.',
      type: 'IMPORT',
      typeBadge: 'นำเข้าไฟล์ 07 พัสดุค้างเบิก & สร้างเมนูรายการพัสดุ',
      badgeClass: 'badge-type-import',
      title: 'นำเข้าไฟล์ 07 พัสดุค้างเบิก CN52N (88,959 รายการ) ภายใต้เมนูใหม่ "รายการพัสดุ" ต่อจากเมนู WBS คงเหลือ พร้อมตารางเชื่อม WBS ไฟล์ 03 / 04 / 07 และเมนูเลือกคอลัมน์',
      targetSubject: 'เมนูนำทางด้านบน (#navTabBtnMaterials), หน้าแท็บรายการพัสดุ (#tab-materials), ฐานข้อมูลพัสดุ (js/data_materials_07.js, js/materials.js)',
      storageFile: 'index.html, css/styles.css, js/data_materials_07.js, js/materials.js, js/app.js, js/data_history.js',
      changeSummary: 'ดำเนินการครบทั้ง 3 ข้อตามคำสั่งผู้ใช้งาน: 1) นำไฟล์ 07 พัสดุค้างเบิก CN52N.xlsx (แก้ไขล่าสุด 30 ต.ค. 2569, 07:57 น. จำนวน 88,959 รายการ) เข้าระบบภายใต้เมนูด้านบนใหม่ชื่อ "รายการพัสดุ" ต่อจากเมนู WBS คงเหลือ 2) สร้างตารางใหม่โดยใช้ไฟล์ 03 คอลัมน์ WBS เป็นตัวอ้างอิงหลักและรองรับตัวกรองเกณฑ์วัด/พื้นที่/กฟฟ./ค้นหา เชื่อมกับไฟล์ 07 ผ่านคอลัมน์ "องค์ประกอบ WBS" (แมตช์ 100% ครบ 88,959 รายการ ใน 1,583 งาน WBS) และเชื่อมกับไฟล์ 04 ผ่านคอลัมน์ "ข้อกำหนดโครงการ /WBS" 3) ออกแบบตารางและป๊อปอัป "เลือกคอลัมน์" ตามรูป 8+ ทุกประการ รองรับทั้งโหมดลำดับการแสดง (ลาก/เลื่อนขึ้นลงได้) และโหมดแยกตามกลุ่มไฟล์ (03 WBS / 04 ZBUDR064 / 07 พัสดุค้างเบิก รวม 49 คอลัมน์) พร้อมส่งออก CSV และขยายเต็มจอ',
      details: '1) สร้างสคริปต์ scratch/import_materials_07.ps1 แปลงไฟล์ 07 พัสดุค้างเบิก CN52N.xlsx (88,959 แถว, 14 คอลัมน์) เป็นโครงสร้าง Compact Dictionary ใน js/data_materials_07.js (ขนาดเพียง 4.15 MB โหลดไว) 2) พัฒนาโมดูล js/materials.js ทำ Relational Join อ้างอิง WBS จากไฟล์ 03 เป็นหลัก เชื่อมคอลัมน์ไฟล์ 04 และไฟล์ 07 ครบทั้ง 49 คอลัมน์ พร้อมการ์ดสรุปยอดรวม, ตัวกรองด่วน (ทั้งหมด / ค้างเบิก / เบิกครบแล้ว / Mvt.type / สถานะ SAP), การเรียงลำดับทุกคอลัมน์, แบ่งหน้า และส่งออก CSV 3) เพิ่มปุ่มแท็บ "รายการพัสดุ" ต่อจาก "WBS คงเหลือ" ใน index.html และเชื่อม switchTab / renderAll ใน js/app.js 4) อัปเดต DATA_SOURCE_CATALOG (src_07), SYSTEM_STORAGE_FILES และ Cache Busters (?v=20261030_1405) ครบถ้วนตามกฎ AGENTS.md',
      sourceFile: '07 พัสดุค้างเบิก CN52N.xlsx (30 ต.ค. 2569, 07:57 น.), 03 WBSงานคงเหลือเดือนล่าสุด.xlsx, 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง (เพิ่มระบบติดตามรายการพัสดุค้างเบิก CN52N ครบวงจร เชื่อมโยงฐานข้อมูล WBS 03 และ SAP ZBUDR064 04 แบบอัตโนมัติ)'
    },
    ...(Array.isArray(window.ARCHIVED_AUDIT_LOGS) ? window.ARCHIVED_AUDIT_LOGS : [])
  ];

  /**
   * Helper: Get all custom logs from localStorage
   */
  function getCustomLogs() {
    try {
      const saved = localStorage.getItem(STORAGE_CUSTOM_LOGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Error reading custom logs from localStorage:', e);
    }
    return [];
  }

  /**
   * Helper: Save custom logs
   */
  function saveCustomLog(entry) {
    try {
      const current = getCustomLogs();
      current.unshift(entry);
      localStorage.setItem(STORAGE_CUSTOM_LOGS_KEY, JSON.stringify(current));
      return true;
    } catch (e) {
      console.error('Error saving custom log:', e);
      return false;
    }
  }

  /**
   * Helper: Combine base logs + custom logs
   */
  function getAllAuditLogs() {
    const custom = getCustomLogs();
    const combined = [...custom, ...BASE_AUDIT_LOGS];
    // Sort descending by timestamp
    return combined.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  /**
   * Main Render Function for Tab: ประวัติการนำเข้า & แก้ไขข้อมูล
   */
  /**
   * Toggle visibility of rules summary inside file card
   */
  window.toggleDhCardRules = function (fileId) {
    const box = document.getElementById('rulesBox_' + fileId);
    const btn = document.getElementById('btnToggleRules_' + fileId);
    const textSpan = document.getElementById('btnToggleRulesText_' + fileId);
    const icon = document.getElementById('iconToggleRules_' + fileId);
    if (!box) return;
    const isHidden = box.style.display === 'none' || !box.style.display;
    if (isHidden) {
      box.style.display = 'block';
      if (textSpan) textSpan.textContent = 'ซ่อนเงื่อนไขสรุปการแสดงผล (คลิกเพื่อปิด)';
      if (icon) icon.innerHTML = '&#9650;';
      if (btn) {
        btn.style.background = 'rgba(14,165,233,0.24)';
        btn.style.borderColor = '#38BDF8';
        btn.style.boxShadow = '0 0 10px rgba(14,165,233,0.3)';
      }
    } else {
      box.style.display = 'none';
      if (textSpan) textSpan.textContent = 'เงื่อนไขสรุปการแสดง / ไม่แสดงข้อมูล (คลิกดู)';
      if (icon) icon.innerHTML = '&#9660;';
      if (btn) {
        btn.style.background = 'rgba(14,165,233,0.12)';
        btn.style.borderColor = 'rgba(14,165,233,0.4)';
        btn.style.boxShadow = 'none';
      }
    }
  };

  window.renderDataHistoryTab = function () {
    const container = document.getElementById('tab-data-history');
    if (!container) return;

    try {
      const allLogs = getAllAuditLogs();
      const totalFiles = DATA_SOURCE_CATALOG.length;
      const totalStorageFiles = SYSTEM_STORAGE_FILES.length;
      const lastImportTh = DATA_SOURCE_CATALOG[0].importDateTh;
      const lastEditTh = allLogs[0] ? allLogs[0].timestampTh : '17 ต.ค. 2569, 08:15 น.';

      container.innerHTML = `
      <div class="data-history-wrapper">
        
        <!-- Header Banner & Top Stats -->
        <div class="dh-header-card">
          <div class="dh-header-info">
            <div class="dh-badge-pill">
              <span class="dh-pulse-dot"></span>
              <span>ศูนย์บันทึกประวัติข้อมูล & แหล่งจัดเก็บ (Data Audit & Model View)</span>
            </div>
            <h2 class="dh-main-title">
              ประวัติการนำเข้าข้อมูล แหล่งจัดเก็บ และบันทึกการแก้ไขข้อมูล
            </h2>
            <p class="dh-subtitle">
              ตรวจสอบวัน-เวลาที่นำเข้าไฟล์ต้นฉบับ Excel 01 - 06, แหล่งที่ตั้งไฟล์จัดเก็บข้อมูลในระบบ, บันทึกการเปลี่ยนแปลง (Change Log), และผัง Model View การเชื่อมโยงข้อมูล
            </p>
          </div>
          <div class="dh-header-actions">
            <button class="btn btn-outline" id="btnDhAddManualLog" title="บันทึกโน้ตประวัติการแก้ไขข้อมูลเพิ่มเติม">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span>+ บันทึกประวัติการแก้ไข</span>
            </button>
            <button class="btn btn-gold" onclick="document.getElementById('excelFileInput').click()" title="นำเข้าไฟล์ Excel อัปเดตเข้าระบบ">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              <span>นำเข้าไฟล์ใหม่</span>
            </button>
          </div>
        </div>

        <!-- 4 Top KPI Stat Cards -->
        <div class="dh-stats-grid">
          <div class="dh-stat-card">
            <div class="dh-stat-icon" style="background:rgba(236,72,153,0.15); color:#F472B6;">📂</div>
            <div class="dh-stat-body">
              <div class="dh-stat-val">${totalFiles} ไฟล์หลัก</div>
              <div class="dh-stat-label">ไฟล์ Excel ต้นทางทั้งหมด (01 - 08)</div>
              <div class="dh-stat-sub">รายงาน AUC, KPI, WBS, SAP, CN41, พัสดุ 07-08</div>
            </div>
          </div>

          <div class="dh-stat-card">
            <div class="dh-stat-icon" style="background:rgba(139,92,246,0.15); color:#A78BFA;">📅</div>
            <div class="dh-stat-body">
              <div class="dh-stat-val">25 พ.ย. 2569</div>
              <div class="dh-stat-label">นำเข้าข้อมูล WBS &amp; พัสดุล่าสุด</div>
              <div class="dh-stat-sub">1,614 รายการ WBS (ผสานไฟล์ 03, 04, 05, 06, 07, 08)</div>
            </div>
          </div>

          <div class="dh-stat-card">
            <div class="dh-stat-icon" style="background:rgba(245,158,11,0.15); color:#FBBF24;">🛠️</div>
            <div class="dh-stat-body">
              <div class="dh-stat-val">25 พ.ย. 2569</div>
              <div class="dh-stat-label">แก้ไขข้อมูล / ตัวกรองล่าสุด</div>
              <div class="dh-stat-sub">อัปเดตไฟล์ 01 เดือน ต.ค. และไฟล์ 03 WBS คงเหลือ 1,614 งาน (25 พ.ย. 69)</div>
            </div>
          </div>

          <div class="dh-stat-card">
            <div class="dh-stat-icon" style="background:rgba(16,185,129,0.15); color:#34D399;">🗄️</div>
            <div class="dh-stat-body">
              <div class="dh-stat-val">${totalStorageFiles} แหล่งจัดเก็บ</div>
              <div class="dh-stat-label">ไฟล์จัดเก็บในระบบ (System Storage)</div>
              <div class="dh-stat-sub">js/data_wbs.js, js/data_oct.js, kpi_matrix.js</div>
            </div>
          </div>
        </div>

        <!-- View Mode Navigation Tabs -->
        <div class="dh-view-selector">
          <button class="dh-view-tab-btn active" data-dh-view="model-flow" id="dhBtnViewModelFlow">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
              <line x1="6" y1="6" x2="6.01" y2="6"></line>
              <line x1="6" y1="18" x2="6.01" y2="18"></line>
            </svg>
            <span>ผังการไหลของข้อมูล & แหล่งจัดเก็บ (Model View & Storage Map)</span>
          </button>

          <button class="dh-view-tab-btn" data-dh-view="timeline-log" id="dhBtnViewTimelineLog">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>ประวัติการนำเข้าและแก้ไขข้อมูล (Timeline & Change Log)</span>
            <span class="dh-counter-badge">${allLogs.length} รายการ</span>
          </button>

          <button class="dh-view-tab-btn" data-dh-view="storage-files" id="dhBtnViewStorageFiles">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
              <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
              <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
            </svg>
            <span>ไฟล์ที่จัดเก็บข้อมูลในระบบ (System Storage Inspector)</span>
          </button>
        </div>

        <!-- VIEW 1: DATA FLOW ARCHITECTURE & MODEL VIEW -->
        <div class="dh-view-content active" id="dhContentModelFlow">
          
          <!-- Interactive Architecture Diagram Flow -->
          <div class="dh-diagram-card">
            <div class="dh-diagram-header">
              <div class="dh-diagram-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
                <span>ผังจำลองสถาปัตยกรรม Model View การนำเข้า ผสาน และจัดเก็บข้อมูล</span>
              </div>
              <div class="dh-diagram-desc">คลิกที่การ์ดไฟล์หรือกล่องประมวลผลเพื่อเปิดดูรายละเอียดเชิงลึก (Model View Modal)</div>
            </div>

            <div class="dh-flow-container">
              
              <!-- Stage 1: Source Files -->
              <div class="dh-flow-stage">
                <div class="dh-stage-header">
                  <span class="dh-stage-num">1</span>
                  <span>ไฟล์ Excel ต้นฉบับ (Source Files)</span>
                </div>
                <div class="dh-stage-cards">
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_03', 'source')">
                    <div class="dh-node-badge" style="background:#EC4899;">ไฟล์ 03</div>
                    <div class="dh-node-title">WBS คงเหลือ (1,614 รายการ)</div>
                    <div class="dh-node-meta">นำเข้า: 25 พ.ย. 69 • 85.3 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_04', 'source')">
                    <div class="dh-node-badge" style="background:#8B5CF6;">ไฟล์ 04</div>
                    <div class="dh-node-title">ZBUDR064 (%พัสดุ/สถานะ SAP)</div>
                    <div class="dh-node-meta">นำเข้า: 18 ธ.ค. 69 • 265.8 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_06', 'source')">
                    <div class="dh-node-badge" style="background:#F59E0B;">ไฟล์ 06</div>
                    <div class="dh-node-title">CN41 (มูลค่า AUC บาท)</div>
                    <div class="dh-node-meta">นำเข้า: 14 ธ.ค. 69 • 126.7 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_07', 'source')">
                    <div class="dh-node-badge" style="background:#0EA5E9;">ไฟล์ 07</div>
                    <div class="dh-node-title">CN52N พัสดุ (Mvt 281 / รหัส 1*)</div>
                    <div class="dh-node-meta">นำเข้า: 15 ธ.ค. 69 • 3.74 MB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_08', 'source')">
                    <div class="dh-node-badge" style="background:#10B981;">ไฟล์ 08</div>
                    <div class="dh-node-title">MB52 พัสดุคงเหลือ (SLoc 0021/0022)</div>
                    <div class="dh-node-meta">นำเข้า: 18 ธ.ค. 69 • 210.9 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_sheet', 'source')">
                    <div class="dh-node-badge" style="background:#10B981;">G-Sheet</div>
                    <div class="dh-node-title">Google Sheet (แผนปิดงาน/หมายเหตุ)</div>
                    <div class="dh-node-meta">ซิงค์: 22 ต.ค. 69 • Live API</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_02', 'source')">
                    <div class="dh-node-badge" style="background:#3B82F6;">ไฟล์ 02</div>
                    <div class="dh-node-title">KPI Matrix (เกณฑ์วัด 8 ข้อ)</div>
                    <div class="dh-node-meta">นำเข้า: 3 ต.ค. 69 • 17.4 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_01_oct', 'source')">
                    <div class="dh-node-badge" style="background:#EC4899;">ไฟล์ 01</div>
                    <div class="dh-node-title">รายงาน AUC เดือน ต.ค. (ล่าสุด)</div>
                    <div class="dh-node-meta">นำเข้า: 25 พ.ย. 69 • 44.3 KB</div>
                  </div>
                </div>
              </div>

              <!-- Arrow Connector 1 -->
              <div class="dh-flow-arrow">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M5 12h14"></path>
                  <path d="M12 5l7 7-7 7"></path>
                </svg>
                <span>ผสาน & Normalize</span>
              </div>

              <!-- Stage 2: Processing Engine -->
              <div class="dh-flow-stage">
                <div class="dh-stage-header">
                  <span class="dh-stage-num">2</span>
                  <span>ระบบประมวลผล (Data Engine)</span>
                </div>
                <div class="dh-stage-cards">
                  <div class="dh-flow-node highlight">
                    <div class="dh-node-badge" style="background:var(--pea-gold-400); color:#000;">Merge Engine</div>
                    <div class="dh-node-title">Left Join ด้วยเลขที่ WBS</div>
                    <div class="dh-node-meta">ผสานไฟล์ 03+04+05+06 เป็น 41 คอลัมน์</div>
                  </div>
                  <div class="dh-flow-node highlight">
                    <div class="dh-node-badge" style="background:#10B981; color:#fff;">Status Parser</div>
                    <div class="dh-node-title">จัดกลุ่มสถานะ SAP อัจฉริยะ</div>
                    <div class="dh-node-meta">แยก REL, TECO, CLSD ย่อเหลือ 2 อักษร</div>
                  </div>
                  <div class="dh-flow-node highlight">
                    <div class="dh-node-badge" style="background:#0EA5E9; color:#fff;">Material Filter</div>
                    <div class="dh-node-title">กรอง Mvt 281 / รหัสพัสดุ 1*</div>
                    <div class="dh-node-meta">คำนวณค้างเบิก &amp; ผูก WBS ไฟล์ 03/04</div>
                  </div>
                  <div class="dh-flow-node highlight">
                    <div class="dh-node-badge" style="background:#3B82F6; color:#fff;">KPI Calculator</div>
                    <div class="dh-node-title">คำนวณคะแนน KPI & Gap</div>
                    <div class="dh-node-meta">ประเมินคะแนนสะสม 20 กฟฟ. รายเดือน</div>
                  </div>
                </div>
              </div>

              <!-- Arrow Connector 2 -->
              <div class="dh-flow-arrow">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M5 12h14"></path>
                  <path d="M12 5l7 7-7 7"></path>
                </svg>
                <span>จัดเก็บข้อมูล</span>
              </div>

              <!-- Stage 3: System Storage Files -->
              <div class="dh-flow-stage">
                <div class="dh-stage-header">
                  <span class="dh-stage-num">3</span>
                  <span>ไฟล์ที่จัดเก็บข้อมูลในระบบ (Storage)</span>
                </div>
                <div class="dh-stage-cards">
                  <div class="dh-flow-node storage-node" onclick="window.openModelViewModal('src_03', 'source')">
                    <div class="dh-node-badge" style="background:#10B981;">js/data_wbs.js</div>
                    <div class="dh-node-title">window.AUC_WBS_REMAINING_DATA</div>
                    <div class="dh-node-meta">1,614 รายการ WBS • 1.89 MB</div>
                  </div>
                  <div class="dh-flow-node storage-node" onclick="window.openModelViewModal('src_01_oct', 'source')">
                    <div class="dh-node-badge" style="background:#EC4899;">js/data_oct.js</div>
                    <div class="dh-node-title">window.AUC_DATA_OCT (ต.ค.)</div>
                    <div class="dh-node-meta">368 รายการ • 193.4 KB</div>
                  </div>
                  <div class="dh-flow-node storage-node" onclick="window.openModelViewModal('src_02', 'source')">
                    <div class="dh-node-badge" style="background:#3B82F6;">js/kpi_matrix.js</div>
                    <div class="dh-node-title">window.KPI_MATRIX</div>
                    <div class="dh-node-meta">8 เกณฑ์วัด • 12.5 KB</div>
                  </div>
                  <div class="dh-flow-node storage-node">
                    <div class="dh-node-badge" style="background:#EC4899;">localStorage</div>
                    <div class="dh-node-title">AUC_SAVED_KPI, Scenario, Cols</div>
                    <div class="dh-node-meta">บันทึกเครื่องผู้ใช้ • Real-time</div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- File Cards Grid (Model View Trigger Cards) -->
          <div class="dh-section-header">
            <h3 class="dh-section-title">
              <span>รายละเอียดไฟล์ต้นทางและไฟล์จัดเก็บข้อมูล (คลิกดู Model View)</span>
            </h3>
            <span class="dh-section-count">ทั้งหมด ${DATA_SOURCE_CATALOG.length} ไฟล์หลัก</span>
          </div>

          <div class="dh-cards-grid">
            ${DATA_SOURCE_CATALOG.map(file => `
              <div class="dh-file-card" onclick="window.openModelViewModal('${file.id}', 'source')">
                <div class="dh-file-card-top">
                  <div class="dh-file-badge" style="background:${file.badgeColor}22; color:${file.badgeColor}; border:1px solid ${file.badgeColor}44;">
                    <span>ไฟล์ ${file.groupNo}</span>
                  </div>
                  <div class="dh-file-status ${file.status === 'active' ? 'status-active' : 'status-ready'}">
                    <span>${file.statusText}</span>
                  </div>
                </div>

                <div class="dh-file-title-group">
                  <div class="dh-file-icon">${file.icon}</div>
                  <div>
                    <h4 class="dh-file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</h4>
                    <div class="dh-file-cat">${file.category}</div>
                  </div>
                </div>

                <p class="dh-file-desc">${escapeHtml(file.description)}</p>
                ${file.rulesHtml ? `
                  <div class="dh-card-rules-wrapper" style="margin:0.65rem 0;">
                    <button type="button" 
                            class="btn btn-sm dh-btn-toggle-rules" 
                            id="btnToggleRules_${file.id}" 
                            onclick="event.stopPropagation(); window.toggleDhCardRules('${file.id}')"
                            style="cursor:pointer; width:100%; display:flex; align-items:center; justify-content:space-between; padding:0.45rem 0.75rem; background:rgba(14,165,233,0.12); border:1px solid rgba(14,165,233,0.4); border-radius:8px; color:#38BDF8; font-size:0.79rem; font-weight:700; transition:all 0.2s ease;">
                      <span style="display:flex; align-items:center; gap:0.4rem;">
                        <span>📋</span>
                        <span id="btnToggleRulesText_${file.id}">เงื่อนไขสรุปการแสดง / ไม่แสดงข้อมูล (คลิกดู)</span>
                      </span>
                      <span id="iconToggleRules_${file.id}" style="font-size:0.75rem; transition:transform 0.2s ease;">▼</span>
                    </button>
                    <div id="rulesBox_${file.id}" class="dh-rules-hidden-box" style="display:none; margin-top:0.5rem;">
                      ${file.rulesHtml}
                    </div>
                  </div>
                ` : ''}

                <div class="dh-file-meta-list">
                  <div class="dh-meta-row">
                    <span class="dh-meta-label">📅 วันที่นำเข้าข้อมูล:</span>
                    <span class="dh-meta-val">${file.importDateTh}</span>
                  </div>
                  <div class="dh-meta-row">
                    <span class="dh-meta-label">✏️ แก้ไขล่าสุด:</span>
                    <span class="dh-meta-val highlight-gold">${file.lastModifiedTh}</span>
                  </div>
                  <div class="dh-meta-row">
                    <span class="dh-meta-label">💾 ไฟล์จัดเก็บในระบบ:</span>
                    <span class="dh-meta-val file-tag"><code>${file.storageFile}</code></span>
                  </div>
                  <div class="dh-meta-row">
                    <span class="dh-meta-label">📊 จำนวนแถว / ขนาด:</span>
                    <span class="dh-meta-val">${file.recordCount.toLocaleString('th-TH')} แถว (${file.sizeText})</span>
                  </div>
                </div>

                <div class="dh-file-card-footer">
                  <button type="button" class="btn btn-sm btn-outline dh-btn-view-model" onclick="event.stopPropagation(); window.openModelViewModal('${file.id}', 'source')" style="cursor:pointer; width:100%; justify-content:center; padding:0.5rem 0.85rem; border-color:rgba(245,158,11,0.45); color:var(--pea-gold-400); font-weight:700;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    <span>คลิกดู Model View &amp; ตัวอย่างข้อมูล</span>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>

        </div>

        <!-- VIEW 2: TIMELINE & CHANGE AUDIT LOG -->
        <div class="dh-view-content" id="dhContentTimelineLog">
          
          <!-- Filters & Search Toolbar for Logs -->
          <div class="dh-toolbar-card">
            <div class="dh-search-box">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input type="text" id="dhLogSearchInput" placeholder="ค้นหาประวัติการนำเข้า / แก้ไข / ชื่อไฟล์ / สิ่งที่แก้ไข..." />
            </div>

            <div class="dh-filter-group">
              <label>ประเภทประวัติ:</label>
              <select id="dhLogTypeFilter" class="form-select">
                <option value="ALL">ทั้งหมดทุกประเภท</option>
                <option value="EDIT">✏️ การแก้ไขข้อมูล (Data Modification)</option>
                <option value="IMPORT">📥 การนำเข้าข้อมูล (Data Import)</option>
                <option value="MERGE">🔄 การผสานรวมไฟล์ (Data Merge)</option>
                <option value="CONFIG">⚙️ การตั้งค่าระบบ (Configuration)</option>
              </select>
            </div>

            <div class="dh-toolbar-stats">
              แสดง <strong id="dhVisibleLogCount">${allLogs.length}</strong> จาก ${allLogs.length} รายการ
            </div>
          </div>

          <!-- Timeline Container -->
          <div class="dh-timeline-container" id="dhTimelineList">
            ${renderTimelineItemsHtml(allLogs)}
          </div>

        </div>

        <!-- VIEW 3: SYSTEM STORAGE FILES INSPECTOR -->
        <div class="dh-view-content" id="dhContentStorageFiles">
          <div class="content-card" style="margin-top:0;">
            <div class="card-header">
              <div class="card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
                  <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
                  <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
                </svg>
                <span>ตารางไฟล์ที่จัดเก็บข้อมูลในระบบ (System Storage Files Location)</span>
              </div>
              <div style="font-size:0.8rem; color:var(--text-muted);">
                โครงสร้างไฟล์ JavaScript ภายในโฟลเดอร์ <code style="color:var(--pea-gold-400);">js/</code> และหน่วยความจำ LocalStorage
              </div>
            </div>

            <div class="table-responsive">
              <table class="data-table dh-storage-table">
                <thead>
                  <tr>
                    <th style="width:50px; text-align:center;">ลำดับ</th>
                    <th style="min-width:220px;">ไฟล์ที่จัดเก็บข้อมูล (File Path)</th>
                    <th style="min-width:240px;">หน้าที่ & ข้อมูลที่จัดเก็บ</th>
                    <th style="min-width:180px;">ตัวแปรในระบบ (Variable)</th>
                    <th style="min-width:140px; text-align:center;">จำนวนข้อมูล</th>
                    <th style="min-width:100px; text-align:center;">ขนาด</th>
                    <th style="min-width:150px; text-align:center;">แก้ไขล่าสุด</th>
                    <th style="min-width:130px; text-align:center;">สถานะ</th>
                    <th style="min-width:100px; text-align:center;">การจัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${SYSTEM_STORAGE_FILES.map((f, idx) => `
                    <tr>
                      <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
                      <td>
                        <div style="display:flex; align-items:center; gap:0.4rem;">
                          <span style="font-size:1.1rem;">📄</span>
                          <strong style="color:var(--text-main); font-family:monospace; font-size:0.88rem;">${escapeHtml(f.path)}</strong>
                        </div>
                        <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(f.title)}</div>
                      </td>
                      <td style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(f.role)}</td>
                      <td><code style="font-size:0.78rem; background:rgba(0,0,0,0.35); padding:2px 6px; border-radius:4px; color:#A78BFA;">${escapeHtml(f.variable)}</code></td>
                      <td style="text-align:center; font-weight:700; color:var(--pea-gold-400); font-size:0.85rem;">${escapeHtml(f.recordsCount)}</td>
                      <td style="text-align:center; font-size:0.8rem; color:var(--text-muted);">${escapeHtml(f.fileSize)}</td>
                      <td style="text-align:center; font-size:0.8rem; color:var(--text-main);">${escapeHtml(f.updatedAt)}</td>
                      <td style="text-align:center;">
                        <span class="dh-status-badge ${f.status.includes('Active') || f.status.includes('100%') ? 'status-ok' : 'status-info'}">${escapeHtml(f.status)}</span>
                      </td>
                      <td style="text-align:center;">
                        <button class="btn btn-sm btn-outline" onclick="window.copyTextToClipboard('${f.path}', 'คัดลอกพาธไฟล์ ${f.path} สำเร็จ')" title="คัดลอก Path ไฟล์">
                          📋 คัดลอก
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    `;

      setupDhEventListeners();

      // Update badge on navigation tab dynamically to newest audit log date
      const newestLog = allLogs && allLogs.length > 0 ? allLogs[0] : null;
      const badgeEl = document.getElementById('dataHistoryBadge');
      if (badgeEl && newestLog && newestLog.timestampTh) {
        const match = newestLog.timestampTh.match(/^(\d{1,2}\s+[^\s,]+)/);
        if (match) {
          badgeEl.textContent = match[1];
        }
      }
    } catch (err) {
      console.error('Error rendering Data History Tab:', err);
      if (container) {
        container.innerHTML = `
          <div style="background:rgba(239,68,68,0.1); border:1px solid #EF4444; border-radius:12px; padding:2rem; text-align:center; color:#fff; margin:2rem;">
            <div style="font-size:2rem; margin-bottom:0.5rem;">⚠️</div>
            <h3 style="color:#F87171;">เกิดข้อผิดพลาดในการโหลดหน้าประวัติ</h3>
            <p style="color:#CBD5E1; font-family:monospace; margin-top:0.5rem;">${escapeHtml(err.message)}</p>
            <button class="btn btn-primary" onclick="window.renderDataHistoryTab()" style="margin-top:1rem;">ลองใหม่อีกครั้ง</button>
          </div>
        `;
      }
    }
  };

  /**
   * Helper: Render Timeline Items HTML
   */
  function renderTimelineItemsHtml(logs) {
    if (!logs || logs.length === 0) {
      return `
        <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted);">
          <div style="font-size:2.5rem; margin-bottom:0.5rem;">🔍</div>
          <div>ไม่พบรายการประวัติที่ตรงกับเงื่อนไขค้นหา</div>
        </div>
      `;
    }

    return logs.map((log, index) => {
      const typeIcons = {
        EDIT: '✏️',
        IMPORT: '📥',
        MERGE: '🔄',
        CONFIG: '⚙️'
      };
      const icon = typeIcons[log.type] || '📑';
      const badgeClass = log.badgeClass || (log.type === 'IMPORT' ? 'badge-type-import' : 'badge-type-edit');

      return `
        <div class="dh-timeline-item" id="dhLogItem_${log.id}">
          <div class="dh-tl-marker">
            <span class="dh-tl-dot"></span>
            <span class="dh-tl-line"></span>
          </div>

          <div class="dh-tl-card">
            <div class="dh-tl-header">
              <div class="dh-tl-meta-left">
                <span class="dh-tl-icon">${icon}</span>
                <span class="dh-type-badge ${badgeClass}">${escapeHtml(log.typeBadge || log.type)}</span>
                <span class="dh-tl-time">🕒 ${escapeHtml(log.timestampTh)}</span>
              </div>
              <div class="dh-tl-meta-right">
                <span class="dh-author-badge">👤 ${escapeHtml(log.author || 'ระบบ')}</span>
              </div>
            </div>

            <h4 class="dh-tl-title">${escapeHtml(log.title)}</h4>

            <div class="dh-tl-summary-box">
              <div class="dh-summary-row">
                <span class="dh-summary-label">🎯 สิ่งที่แก้ไข / นำเข้า:</span>
                <span class="dh-summary-content">${escapeHtml(log.changeSummary)}</span>
              </div>
              <div class="dh-summary-row">
                <span class="dh-summary-label">💾 ไฟล์ที่จัดเก็บข้อมูล:</span>
                <span class="dh-summary-file"><code>${escapeHtml(log.storageFile)}</code></span>
              </div>
              ${log.sourceFile ? `
                <div class="dh-summary-row">
                  <span class="dh-summary-label">📁 ไฟล์ต้นฉบับ:</span>
                  <span class="dh-summary-src">${escapeHtml(log.sourceFile)}</span>
                </div>
              ` : ''}
            </div>

            ${log.details ? `
              <div class="dh-tl-details-text">
                <strong>รายละเอียดเชิงลึก:</strong> ${escapeHtml(log.details)}
              </div>
            ` : ''}

            <div class="dh-tl-footer">
              <span class="dh-impact-pill">ผลกระทบ: ${escapeHtml(log.impactLevel || 'ข้อมูลได้รับการอัปเดต')}</span>
              <button class="btn btn-sm btn-outline dh-btn-model-trigger" onclick="window.openModelViewModal('${log.id}', 'log')">
                🔍 ดู Model View รายการนี้
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Open Model View Modal (for both Source File and Audit Log entry)
   */
  window.openModelViewModal = function (itemId, itemType) {
    const modalEl = document.getElementById('dhModelViewModal');
    const bodyEl = document.getElementById('dhModelModalBody');
    if (!modalEl || !bodyEl) return;

    if (itemType === 'source') {
      const file = DATA_SOURCE_CATALOG.find(f => f.id === itemId);
      if (!file) return;

      let sampleRows = [];
      try {
        if (typeof file.sampleProvider === 'function') {
          sampleRows = file.sampleProvider() || [];
        }
      } catch (err) {
        console.warn('Error in sampleProvider for', file.id, err);
        sampleRows = [];
      }
      const sampleHeaders = sampleRows.length > 0 ? Object.keys(sampleRows[0]) : [];

      bodyEl.innerHTML = `
        <div class="modal-header dh-model-header">
          <div class="dh-model-title-group">
            <div class="dh-model-avatar" style="background:${file.badgeColor}22; color:${file.badgeColor};">
              ${file.icon}
            </div>
            <div>
              <div class="dh-model-badge-top">MODEL VIEW • แหล่งข้อมูลกลุ่ม ${file.groupNo}</div>
              <h3 class="dh-model-title">${escapeHtml(file.name)}</h3>
              <div class="dh-model-cat">${file.category}</div>
            </div>
          </div>
          <button class="modal-btn-close" onclick="window.closeDhModelModal()">✕</button>
        </div>

        <div class="modal-body dh-model-body">
          
          <!-- Key Meta Properties -->
          <div class="dh-model-meta-grid">
            <div class="dh-meta-box">
              <div class="dh-mb-label">📅 วันที่นำเข้าข้อมูล</div>
              <div class="dh-mb-val">${file.importDateTh}</div>
            </div>
            <div class="dh-meta-box">
              <div class="dh-mb-label">✏️ แก้ไขข้อมูลล่าสุด</div>
              <div class="dh-mb-val highlight-gold">${file.lastModifiedTh}</div>
            </div>
            <div class="dh-meta-box">
              <div class="dh-mb-label">💾 ไฟล์ที่จัดเก็บข้อมูลในระบบ</div>
              <div class="dh-mb-val"><code>${file.storageFile}</code></div>
            </div>
            <div class="dh-meta-box">
              <div class="dh-mb-label">📊 จำนวนข้อมูล / ขนาด</div>
              <div class="dh-mb-val">${file.recordCount.toLocaleString('th-TH')} รายการ (${file.sizeText})</div>
            </div>
          </div>

          <!-- Description Box -->
          <div class="dh-model-desc-box">
            <div class="dh-box-title">📝 คำอธิบายบทบาทและข้อมูลในไฟล์:</div>
            <p>${escapeHtml(file.description)}</p>
            <div class="dh-var-mapping">
              <strong>ตัวแปรจัดเก็บในระบบ:</strong> <code>${escapeHtml(file.storageVar)}</code>
            </div>

          ${file.rulesHtml ? `
            <div class="dh-model-rules-box" style="margin-top:1rem; padding:0.85rem 1rem; background:rgba(14,165,233,0.08); border:1px solid rgba(14,165,233,0.3); border-radius:10px;">
              <div class="dh-box-title" style="color:#38BDF8; font-weight:700; margin-bottom:0.5rem; display:flex; align-items:center; gap:0.4rem;">
                <span>📋 สรุปเงื่อนไขการประมวลผล (แสดง / ไม่แสดง ข้อมูล):</span>
              </div>
              ${file.rulesHtml}
            </div>
          ` : ''}
          </div>

          <!-- Mapped Columns Structure -->
          <div style="margin-top:1rem;">
            <div class="dh-box-title">🏷️ โครงสร้างคอลัมน์สำคัญที่ผสานเข้าระบบ (${file.columns.length} ฟิลด์):</div>
            <div class="dh-columns-pill-container">
              ${file.columns.map(col => `<span class="dh-col-pill">${escapeHtml(col)}</span>`).join('')}
            </div>
          </div>

          <!-- Live Sample Data Preview Table -->
          <div style="margin-top:1.25rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
              <div class="dh-box-title" style="margin:0;">
                👀 ตัวอย่างข้อมูลจริงที่โหลดอยู่ในระบบ (Live Data Preview 5 รายการแรก):
              </div>
              <span style="font-size:0.75rem; color:var(--text-muted);">อ่านตรงจากตัวแปรหน่วยความจำ</span>
            </div>

            <div class="table-responsive dh-sample-table-wrap">
              ${sampleRows.length > 0 ? `
                <table class="data-table dh-preview-table">
                  <thead>
                    <tr>
                      <th style="width:40px; text-align:center;">#</th>
                      ${sampleHeaders.map(h => `<th>${escapeHtml(h)}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${sampleRows.map((row, idx) => `
                      <tr>
                        <td style="text-align:center; color:var(--text-muted); font-size:0.8rem;">${idx + 1}</td>
                        ${sampleHeaders.map(h => `<td>${escapeHtml(row[h] || '-')}</td>`).join('')}
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : `
                <div style="text-align:center; padding:1.5rem; color:var(--text-muted); font-size:0.85rem;">
                  ไม่มีตัวอย่างข้อมูลแสดงผล
                </div>
              `}
            </div>
          </div>

        </div>

        <div class="modal-footer dh-model-footer">
          <button class="btn btn-outline" onclick="window.copyTextToClipboard('${file.storageFile}', 'คัดลอกตำแหน่งจัดเก็บสำเร็จ')">
            📋 คัดลอกตำแหน่งไฟล์จัดเก็บ
          </button>
          <button class="btn btn-primary" onclick="window.closeDhModelModal()">ปิดหน้าต่าง Model View</button>
        </div>
      `;
    } else if (itemType === 'log') {
      const allLogs = getAllAuditLogs();
      const log = allLogs.find(l => l.id === itemId);
      if (!log) return;

      bodyEl.innerHTML = `
        <div class="modal-header dh-model-header">
          <div class="dh-model-title-group">
            <div class="dh-model-avatar" style="background:rgba(245,158,11,0.2); color:#FBBF24;">
              ✏️
            </div>
            <div>
              <div class="dh-model-badge-top">AUDIT LOG MODEL VIEW • รหัสประวัติ ${log.id}</div>
              <h3 class="dh-model-title">${escapeHtml(log.title)}</h3>
              <div class="dh-model-cat">${escapeHtml(log.typeBadge || log.type)}</div>
            </div>
          </div>
          <button class="modal-btn-close" onclick="window.closeDhModelModal()">✕</button>
        </div>

        <div class="modal-body dh-model-body">
          <div class="dh-model-meta-grid">
            <div class="dh-meta-box">
              <div class="dh-mb-label">🕒 วัน-เวลาที่มีการดำเนินการ</div>
              <div class="dh-mb-val highlight-gold">${log.timestampTh}</div>
            </div>
            <div class="dh-meta-box">
              <div class="dh-mb-label">👤 ผู้ดำเนินการ / ระบบ</div>
              <div class="dh-mb-val">${escapeHtml(log.author || 'ระบบ')}</div>
            </div>
            <div class="dh-meta-box">
              <div class="dh-mb-label">💾 ไฟล์ที่จัดเก็บข้อมูล</div>
              <div class="dh-mb-val"><code>${escapeHtml(log.storageFile)}</code></div>
            </div>
            <div class="dh-meta-box">
              <div class="dh-mb-label">📁 ไฟล์ต้นฉบับที่เกี่ยวข้อง</div>
              <div class="dh-mb-val">${escapeHtml(log.sourceFile || '-')}</div>
            </div>
          </div>

          <div class="dh-model-desc-box" style="margin-top:1rem;">
            <div class="dh-box-title">🎯 สรุปรายการสิ่งที่แก้ไข / นำเข้า:</div>
            <p style="font-size:0.95rem; font-weight:600; color:var(--text-main); margin-bottom:0.75rem;">
              ${escapeHtml(log.changeSummary)}
            </p>

            <div class="dh-box-title" style="margin-top:0.75rem;">🔍 รายละเอียดเชิงลึก:</div>
            <p style="color:var(--text-muted); line-height:1.6;">${escapeHtml(log.details)}</p>
          </div>

          <div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:8px; padding:0.85rem; margin-top:1rem;">
            <div style="font-size:0.8rem; font-weight:700; color:#34D399; margin-bottom:0.25rem;">
              🛡️ ผลกระทบและการตรวจสอบความสมบูรณ์:
            </div>
            <div style="font-size:0.85rem; color:var(--text-main);">
              ${escapeHtml(log.impactLevel || 'ข้อมูลได้รับการบันทึกและตรวจสอบเรียบร้อยแล้ว')}
            </div>
          </div>
        </div>

        <div class="modal-footer dh-model-footer">
          <button class="btn btn-outline" onclick="window.copyTextToClipboard('${log.storageFile}', 'คัดลอกตำแหน่งจัดเก็บสำเร็จ')">
            📋 คัดลอกตำแหน่งไฟล์จัดเก็บ
          </button>
          <button class="btn btn-primary" onclick="window.closeDhModelModal()">ปิดหน้าต่าง Model View</button>
        </div>
      `;
    }

    modalEl.classList.add('show');
    modalEl.style.display = 'flex';
  };

  window.closeDhModelModal = function () {
    const modalEl = document.getElementById('dhModelViewModal');
    if (modalEl) {
      modalEl.classList.remove('show');
      modalEl.style.display = 'none';
    }
  };

  window.openDhModelModal = function (itemId) {
    window.openModelViewModal(itemId, 'source');
  };

  window.openDhAddLogModal = function () {
    const modalEl = document.getElementById('dhAddLogModal');
    if (modalEl) {
      modalEl.classList.add('show');
      modalEl.style.display = 'flex';
    }
  };

  window.closeDhAddLogModal = function () {
    const modalEl = document.getElementById('dhAddLogModal');
    if (modalEl) {
      modalEl.classList.remove('show');
      modalEl.style.display = 'none';
    }
  };

  /**
   * Submit Custom Log from Modal
   */
  window.submitCustomLog = function () {
    const type = document.getElementById('dhInputLogType').value;
    const title = (document.getElementById('dhInputTitle').value || '').trim();
    const storageFile = (document.getElementById('dhInputStorageFile').value || '').trim();
    const changeSummary = (document.getElementById('dhInputSummary').value || '').trim();
    const details = (document.getElementById('dhInputDetails').value || '').trim();
    const author = (document.getElementById('dhInputAuthor').value || '').trim();

    if (!title || !changeSummary) {
      if (window.showToast) window.showToast('กรุณากรอกหัวข้อและสรุปสิ่งที่แก้ไข', 'warning');
      return;
    }

    const now = new Date();
    const monthsTh = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} น.`;
    const dateStr = `${now.getDate()} ${monthsTh[now.getMonth()]} ${now.getFullYear() + 543}, ${timeStr}`;

    const typeBadges = {
      EDIT: '✏️',
      IMPORT: '📥',
      MERGE: '🔄',
      CONFIG: '⚙️'
    };

    const newLog = {
      id: 'log_custom_' + Date.now(),
      timestamp: now.toISOString(),
      timestampTh: dateStr,
      type: type,
      typeBadge: typeBadges[type] || type,
      badgeClass: type === 'IMPORT' ? 'badge-type-import' : 'badge-type-edit',
      title: title,
      targetSubject: title,
      storageFile: storageFile || 'js/data_wbs.js',
      changeSummary: changeSummary,
      details: details || changeSummary,
      sourceFile: 'บันทึกด้วยตนเองผ่านแดชบอร์ด',
      author: author || 'ผู้ใช้งาน',
      impactLevel: 'บันทึกประวัติการแก้ไขข้อมูลเรียบร้อย'
    };

    if (saveCustomLog(newLog)) {
      window.closeDhAddLogModal();
      if (window.showToast) window.showToast('บันทึกประวัติการแก้ไขข้อมูลสำเร็จ', 'success');
      window.renderDataHistoryTab();
      // Switch to timeline view to see newly added log
      setTimeout(() => {
        const btn = document.getElementById('dhBtnViewTimelineLog');
        if (btn) btn.click();
      }, 50);
    }
  };

  /**
   * Setup Event Listeners for Tab
   */
  function setupDhEventListeners() {
    // 1. Sub-view Switcher (Model Flow vs Timeline vs Storage Files)
    const viewBtns = document.querySelectorAll('.dh-view-tab-btn');
    viewBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetView = btn.getAttribute('data-dh-view');
        viewBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        document.querySelectorAll('.dh-view-content').forEach(c => c.classList.remove('active'));
        if (targetView === 'model-flow') {
          const el = document.getElementById('dhContentModelFlow');
          if (el) el.classList.add('active');
        } else if (targetView === 'timeline-log') {
          const el = document.getElementById('dhContentTimelineLog');
          if (el) el.classList.add('active');
        } else if (targetView === 'storage-files') {
          const el = document.getElementById('dhContentStorageFiles');
          if (el) el.classList.add('active');
        }
      });
    });

    // 2. Search & Filter in Timeline Log
    const searchInput = document.getElementById('dhLogSearchInput');
    const typeSelect = document.getElementById('dhLogTypeFilter');

    function applyLogFilters() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const type = typeSelect ? typeSelect.value : 'ALL';
      const allLogs = getAllAuditLogs();

      const filtered = allLogs.filter(log => {
        if (type !== 'ALL' && log.type !== type) return false;
        if (q) {
          const str = `${log.title} ${log.changeSummary} ${log.details} ${log.storageFile} ${log.sourceFile} ${log.author} ${log.timestampTh}`.toLowerCase();
          if (!str.includes(q)) return false;
        }
        return true;
      });

      const listContainer = document.getElementById('dhTimelineList');
      const countEl = document.getElementById('dhVisibleLogCount');
      if (listContainer) listContainer.innerHTML = renderTimelineItemsHtml(filtered);
      if (countEl) countEl.innerText = filtered.length;
    }

    if (searchInput) searchInput.addEventListener('input', applyLogFilters);
    if (typeSelect) typeSelect.addEventListener('change', applyLogFilters);

    // 3. Add Manual Log Button
    const btnAddLog = document.getElementById('btnDhAddManualLog');
    if (btnAddLog) {
      btnAddLog.addEventListener('click', window.openDhAddLogModal);
    }

    // 4. Modal Backdrop Clicks
    const modelBackdrop = document.getElementById('dhModelViewModal');
    if (modelBackdrop) {
      modelBackdrop.addEventListener('click', (e) => {
        if (e.target === modelBackdrop) window.closeDhModelModal();
      });
    }

    const addLogBackdrop = document.getElementById('dhAddLogModal');
    if (addLogBackdrop) {
      addLogBackdrop.addEventListener('click', (e) => {
        if (e.target === addLogBackdrop) window.closeDhAddLogModal();
      });
    }
  }

  /**
   * Hook into Live File Import to automatically register new logs
   */
  window.recordLiveImportAuditLog = function (fileName, recordCount, storageFile) {
    const now = new Date();
    const monthsTh = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} น.`;
    const dateStr = `${now.getDate()} ${monthsTh[now.getMonth()]} ${now.getFullYear() + 543}, ${timeStr}`;

    const newLog = {
      id: 'log_live_' + Date.now(),
      timestamp: now.toISOString(),
      timestampTh: dateStr,
      type: 'IMPORT',
      typeBadge: 'นำเข้าไฟล์ใหม่',
      badgeClass: 'badge-type-import',
      title: `นำเข้าไฟล์ ${fileName} สู่ระบบเรียบร้อย`,
      targetSubject: fileName,
      storageFile: storageFile || 'js/data_wbs.js',
      changeSummary: `อ่านข้อมูลจากไฟล์ ${fileName} สำเร็จ ${recordCount ? recordCount.toLocaleString('th-TH') + ' รายการ' : ''}`,
      details: `ไฟล์ ${fileName} ถูกอัปโหลดผ่านหน้าเว็บและบันทึกประวัติการนำเข้าในระบบอัตโนมัติ`,
      sourceFile: fileName,
      author: 'ผู้นำเข้าข้อมูลผ่านหน้าเว็บ',
      impactLevel: 'ข้อมูลในระบบได้รับการอัปเดตเป็นชุดข้อมูลล่าสุด'
    };

    saveCustomLog(newLog);
  };

  // Auto-render on page load so tab content is already in the DOM
  function initDataHistoryOnLoad() {
    if (window.renderDataHistoryTab) {
      try {
        window.renderDataHistoryTab();
      } catch (err) {
        console.error('Error auto-rendering data history tab:', err);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(initDataHistoryOnLoad, 80);
    });
  } else {
    setTimeout(initDataHistoryOnLoad, 80);
  }

})();
