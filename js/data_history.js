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
      importDate: '2026-12-29 08:54:00',
      importDateTh: '29 ธ.ค. 2569, 08:54 น.',
      lastModifiedTh: '29 ธ.ค. 2569, 08:48 น. (ไฟล์ล่าสุด)',
      sizeText: '202.5 KB',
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
        'cn41ActualCost (ต้นทุนจริง ไฟล์ 06 ล่าสุด 29 ธ.ค. 69)'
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
      importDate: '2026-12-29 08:56:00',
      importDateTh: '29 ธ.ค. 2569, 08:56 น.',
      lastModifiedTh: '29 ธ.ค. 2569, 08:49 น. (ไฟล์ล่าสุด)',
      sizeText: '97.4 KB',
      recordCount: 1205,
      status: 'active',
      statusText: 'ผสานข้อมูลสำเร็จ',
      storageFile: 'js/data_wbs.js',
      storageVar: 'window.AUC_WBS_REMAINING_DATA.cn41ActualCost',
      icon: '📑',
      badgeColor: '#F59E0B',
      description: 'รายงาน SAP CN41 ระบุต้นทุนจริงและมูลค่า AUC สะสม (บาท) ของแต่ละโครงการ ล่าสุด 29 ธ.ค. 69 ยอดรวม 463,084,569.69 บาท (เพิ่มขึ้น +618,652.15 บาทจากฐาน 14 ธ.ค. 69)',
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
      importDate: '2026-12-25 11:34:00',
      importDateTh: '25 ธ.ค. 2569, 11:34 น.',
      lastModifiedTh: '25 ธ.ค. 2569, 11:32 น.',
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
      updatedAt: '29 ธ.ค. 2569, 08:56 น.',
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
      updatedAt: '25 ธ.ค. 2569, 11:34 น.',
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
      id: 'log_000_line_view_sent_at_line_dec29',
      timestamp: '2026-12-29 08:58:00',
      timestampTh: '29 ธ.ค. 2569, 08:58 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มวันและเวลา "ส่งเมื่อ" ในส่วนหัว line_view.html',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มบรรทัด "ส่งเมื่อ: DD ด.ด. YY เวลา HH:mm น." ใต้ "สถานะ SAP:" บนส่วนหัว line_view.html ให้ตรงกับการ์ด LINE',
      targetSubject: 'ส่วนหัว #topMetaText ใน line_view.html',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'แสดง #topMetaText เป็น 2 บรรทัด ("สถานะ SAP: ..." และ "ส่งเมื่อ: ...") โดยดึงเวลาจากพารามิเตอร์ sv ของการ์ด LINE (หรือ syncedAt ของ GAS เมื่อเปิดตรง) แปลงเป็นรูปแบบไทยสั้นตามกรอบแดงรูปที่ 65',
      details: 'แก้ไข line_view.html: 1) เพิ่ม formatThaiShortDateTime() และ getSentAtDisplayLabel() รองรับทั้ง ?sv=<epoch_ms> จากปุ่มของการ์ด LINE และ aucData.syncedAt จาก GAS 2) อัปเดต renderView() แสดงผล 2 บรรทัดใน #topMetaText (#EDE9FE / #DDD6FE) 3) อัปเดต LV_BUILD_VERSION = 20261229_0858 และ ?v=20261229_0858 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — หน้านี้ให้เพิ่ม วันส่งเมื่อและเวลา ตามกรอบแดงรูปที่ 65',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f06_dec29',
      timestamp: '2026-12-29 08:56:00',
      timestampTh: '29 ธ.ค. 2569, 08:56 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 WBS CN41 (29 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลมูลค่า AUC จากไฟล์ 06 WBS CN41 ล่าสุด (29 ธ.ค. 69, 08:49 น.) และซิงก์ LINE DB อัตโนมัติ',
      targetSubject: 'มูลค่า AUC จริง (cn41ActualCost) และส่วนต่างเทียบฐานไฟล์ 05 (cn41CostInc) ใน js/data_wbs.js',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไข 29 ธ.ค. 2569 08:49:55 น., 97.4 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนแปลงมูลค่า AUC 9 งาน | ยอดรวม AUC ปรับจาก 463,245,279.07 -> 463,084,569.69 บ. (-160,709.38 บ.) และส่วนเพิ่มสุทธิเทียบฐาน 14 ธ.ค. เป็น +618,652.15 บ. พร้อม Auto-Sync เข้า GAS (0 โควตา)',
      details: 'นำเข้าจาก 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (99,757 ไบต์, แก้ไขล่าสุด 2026-12-29 08:49:55) จับคู่ครบ 1,205/1,205 งาน (Fallback 5 งานใหม่ใช้ค่าไฟล์ 06 = ไฟล์ 05) | ยอดรวมไฟล์ 05 คงเดิม 462,465,917.54 บ. | CLSD F4 (106 งาน): 38,243,849.05 -> 38,244,059.71 บ. (+210.66 บ.) | CLSD F2 (19 งาน): 5,263,914.71 -> 5,397,371.54 บ. (+133,456.83 บ.) | ผลลัพธ์ data_wbs.js 1,474,325 ไบต์ (1.41 MB) อัปเดตเวลาไฟล์ 06 เป็น 29 ธ.ค. 69 08:49 น. ครบทุกจุด พร้อม Cache Busters ?v=20261229_0856 และซิงก์ GAS (0 โควตา)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (29 ธ.ค. 2569, 08:49 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec29',
      timestamp: '2026-12-29 08:54:00',
      timestampTh: '29 ธ.ค. 2569, 08:54 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (29 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด (29 ธ.ค. 69, 08:48 น.) และซิงก์ LINE DB อัตโนมัติ',
      targetSubject: 'สถานะ SAP, งบประมาณ, % เบิกพัสดุ/คชจ. ของงาน WBS คงเหลือ (1,205 รายการ) ใน js/data_wbs.js',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, line_view.html, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 29 ธ.ค. 2569 08:48:11 น., 202.5 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 15 งาน | CLSD F4 เพิ่มจาก 105 เป็น 106 งาน (+1 งาน, 38,243,849.05 บ., +611,368.89 บ.) | CLSD F2 เพิ่มจาก 16 เป็น 19 งาน (+3 งาน, 5,263,914.71 บ., +1,806,553.71 บ.) และ Auto-Sync เข้า GAS (0 โควตา)',
      details: 'นำเข้าจาก 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (1,206 แถว x 23 คอลัมน์, 207,323 ไบต์, แก้ไขล่าสุด 2026-12-29 08:48:11) | การเปลี่ยนแปลงสถานะ SAP 15 งาน: TECO D2 -> CLSD F2 (3), REL D1 -> TECO D2 (3), REL C1 -> TECO D2 (2), TECO D2 -> REL D1 (2), REL C1 -> REL D1 (2), TECO D9 -> CLSD E2 (1), TECO D3 -> CLSD F4 (1), REL C1 -> REL D2 (1) | เปลี่ยน % เบิกพัสดุ 5 งาน, % เบิก คชจ. 3 งาน, คชจ.หน้างานอื่นๆ 2 งาน | ผลลัพธ์ data_wbs.js 1,474,282 ไบต์ (1.41 MB) อัปเดตเวลา SAP 29 ธ.ค. 69 08:48 น. ครบทุกจุด พร้อม Cache Busters ?v=20261229_0854 และซิงก์ฐานข้อมูล GAS อัตโนมัติแบบไม่ส่งการ์ดเข้ากลุ่ม (0 โควตา)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (29 ธ.ค. 2569, 08:48 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_wbs_total_text_indigo_dec29',
      timestamp: '2026-12-29 08:52:00',
      timestampTh: '29 ธ.ค. 2569, 08:52 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีอักษรกล่องภาพรวมมูลค่าเป็นสีเดียวกับแท่งกราฟ (สว่างขึ้น)',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสีอักษรในกล่อง "ภาพรวมมูลค่าทั้งหมด" เป็นสีฟ้าอมม่วงสว่าง #C4CEFF ให้สีเดียวกับแท่งกราฟและอ่านสว่างคมชัด (css/styles.css)',
      targetSubject: 'ข้อความ หัวข้อ ป้ายจำนวนงาน มูลค่า และป้าย ล้านบาท ใน .wbs-metric-card-box.box-total',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสีตัวอักษรทั้งหมดในกล่อง "ภาพรวมมูลค่าทั้งหมด" เป็นสีฟ้าอมม่วงสว่าง #C4CEFF พร้อมเงาเรืองนุ่ม (และ #4F46E5 ใน Light Theme) ให้ตรงโทนแท่งกราฟหลักและสว่างคมชัดยิ่งขึ้น พร้อมอัปเดต ?v=20261229_0852',
      details: 'แก้ไข css/styles.css: ปรับ .wbs-metric-card-box.box-total .wbs-box-title-wrap, .wbs-val-prefix, .wbs-card-metric-job-badge, .wbs-val-number และ .wbs-val-mb-pill เป็น color: #C4CEFF พร้อม text-shadow และพื้น rgba(165, 180, 252, 0.2) ขอบ rgba(196, 206, 255, 0.6) และอัปเดต Cache Busters ?v=20261229_0852 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้ไขอักษรใน กรอบแดง ให้สีเดียวกับ กรอบเหลือง และเพิ่มความสว่างสีอักษร',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_wbs_mobile_single_line_dec29',
      timestamp: '2026-12-29 08:40:00',
      timestampTh: '29 ธ.ค. 2569, 08:40 น.',
      type: 'EDIT',
      typeBadge: 'ปรับรหัส WBS บนมือถือให้อยู่บรรทัดเดียว',
      badgeClass: 'badge-type-edit',
      title: 'ปรับตาราง #wbsDetailModal บนมือถือ (<=540px) ให้รหัส WBS แสดงใน 1 บรรทัดเดียวโดยไม่ตัดบรรทัด (line_view.html)',
      targetSubject: 'คอลัมน์ WBS บนหน้าจอมือถือของ #wbsDetailModal ใน line_view.html',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับสัดส่วน 5 คอลัมน์บนมือถือเป็น 31% / 23% / 13% / 17% / 16% ตั้ง .wbs-code และ td:nth-child(1) ให้ white-space: nowrap พร้อมปรับขนาดอักษรและ letter-spacing ให้พอดีหน้าจอมือถือในบรรทัดเดียวครบทุกคอลัมน์',
      details: 'แก้ไข line_view.html (@media max-width: 540px): 1) ลด padding .wbs-modal-backdrop และ .wbs-modal-body เป็น 4px 2) ขยายความกว้างคอลัมน์ WBS เป็น 31% และตั้ง white-space: nowrap 3) เปลี่ยน .wbs-code บนมือถือใช้ font-family: inherit; letter-spacing: -0.35px; font-size: 7.4px เพื่อให้แสดงครบทั้งรหัสและลำดับในบรรทัดเดียวโดยไม่ล้นจอ 4) อัปเดต LV_BUILD_VERSION = 20261229_0840 และ ?v=20261229_0840 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้ไข WBS ใน โทรศัพท์ ให้อยู่บรรทัดเดียว',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_wbs_header_bold_center_dec29',
      timestamp: '2026-12-29 08:32:00',
      timestampTh: '29 ธ.ค. 2569, 08:32 น.',
      type: 'EDIT',
      typeBadge: 'ปรับหัวตารางดูงานคงเหลือให้หนา ใหญ่ และกึ่งกลาง',
      badgeClass: 'badge-type-edit',
      title: 'ปรับหัวตาราง (#wbsDetailModal thead th) ใน line_view.html ให้ตัวหนาขึ้น ขนาดใหญ่ขึ้น และจัดกึ่งกลางทุกคอลัมน์',
      targetSubject: 'หัวตาราง .wbs-detail-table th และส่วนหัวตารางใน PDF (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มขนาดอักษรและน้ำหนักตัวหนาของหัวตารางหน้าต่างดูงานคงเหลือ (.wbs-detail-table th เป็น 13.5px weight 900 สี #0F172A บนเดสก์ท็อป และ 10px weight 900 บนมือถือ) จัดกึ่งกลางทุกคอลัมน์ทั้งบนเว็บและไฟล์ PDF ที่ส่งออก',
      details: 'แก้ไข line_view.html: 1) เปลี่ยน inline style ของ <th> ทั้ง 5 คอลัมน์เป็น text-align:center 2) ปรับ .wbs-detail-table th และ .wbs-th-auc-total ให้ตัวใหญ่และหนาขึ้นทั้งเดสก์ท็อปและมือถือ 3) จัดกึ่งกลางหัวคอลัมน์ทั้ง 5 ใน generateWbsPdfBlob() พร้อมขนาดอักษร 19px 4) อัปเดต LV_BUILD_VERSION = 20261229_0832 และ ?v=20261229_0832 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้กรอบแดง หัวตารางตัวหนา ตัวใหญ่เพิ่มขึ้น และ กึ่งกลางตาราง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_wbs_engineer_col_dec29',
      timestamp: '2026-12-29 08:25:00',
      timestampTh: '29 ธ.ค. 2569, 08:25 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มคอลัมน์ช่างคุมงานในหน้ารายการ WBS (LINE)',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มคอลัมน์ "ช่างคุมงาน" ในหน้าต่างดูงานคงเหลือ (line_view.html) พร้อมซิงก์เข้า LINE DB (js/line_sync.js)',
      targetSubject: 'หน้าต่าง #wbsDetailModal และ PDF ส่งออกใน line_view.html + wbsPack ใน js/line_sync.js',
      storageFile: 'js/line_sync.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มพจนานุกรม engs และดัชนี r[6] ใน wbsPack ของ buildLineBotSyncPayload() พร้อมเพิ่มคอลัมน์ "ช่างคุมงาน" ขวาสุดในตารางหน้าต่างดูงานคงเหลือ (ทั้งเดสก์ท็อป/มือถือ) และในไฟล์ PDF ที่ส่งออก',
      details: '1) js/line_sync.js: เก็บชื่อ w.engineer แบบตัดซ้ำใน wbsPack.engs พร้อม index r[6] (-1 เมื่อว่าง) เพื่อคงขนาดข้อมูลซิงก์ขนาดเล็ก 2) line_view.html: อ่าน engineer ใน getSyncedWbsList(), ขยายความกว้างโมดัลเดสก์ท็อปเป็น 860px และปรับสัดส่วน 5 คอลัมน์มือถือ (22%/24%/14%/21%/19%) ไม่ให้ล้นจอ รวมถึงเพิ่มคอลัมน์ "ช่างคุมงาน" ใน generateWbsPdfBlob() 3) อัปเดต LV_BUILD_VERSION และ ?v=20261229_0825 พร้อมรันซิงก์เข้า GAS ทันที',
      sourceFile: 'คำสั่งผู้ใช้งาน — หน้านี้ ให้เพิ่มคอลัมน์ ช่างคุมงาน ตามรูป 211 กรอบแดง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'กลาง'
    },
    {
      id: 'log_000_wbs_kpi_gold_headers_dec29',
      timestamp: '2026-12-29 08:20:00',
      timestampTh: '29 ธ.ค. 2569, 08:20 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีหัวข้อ KPI เป็นสีเหลืองทองอร่าม',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสีอักษร "ภาพรวมมูลค่า & งาน AUC", "% ปิดงานมูลค่า AUC" และ "% ปิดจำนวนงาน" เป็นสีเหลืองทองอร่าม (#FFD700) (css/styles.css)',
      targetSubject: 'หัวข้อการ์ดภาพรวมและป้าย % ใน #wbsExecutiveDonutKpiCard',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสี .exec-summary-title และ .exec-progress-label-wrap (รวมไอคอน SVG) ใน #wbsExecutiveDonutKpiCard เป็นสีเหลืองทองอร่าม #FFD700 พร้อมเงาเรืองทอง และอัปเดต Cache Busters ?v=20261229_0820',
      details: 'แก้ไข css/styles.css: 1) #wbsExecutiveDonutKpiCard .exec-summary-title ใช้ color: #FFD700 และ text-shadow ทอง 2) #wbsExecutiveDonutKpiCard .exec-progress-label-wrap (และ svg) ใช้ color: #FFD700 พร้อม drop-shadow ทอง และปรับรองรับ Light Theme เป็น #B45309 3) อัปเดต ?v=20261229_0820 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้ไขสีเหลืองทองอร่าม กรอบแดง (หัวข้อ KPI และ % ปิดงาน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_total_card_orange_text_dec28',
      timestamp: '2026-12-28 16:09:00',
      timestampTh: '28 ธ.ค. 2569, 16:09 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีอักษรการ์ดภาพรวมเป็นสีส้ม',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนสีตัวอักษร "ภาพรวมมูลค่าทั้งหมด", "มูลค่า:" และ "งาน: 10,201 งาน" เป็นสีส้ม (#FFB81C) ให้ตรงกับตัวเลขมูลค่ารวม (css/styles.css)',
      targetSubject: 'การ์ดภาพรวมมูลค่าทั้งหมด (.wbs-metric-card-box.box-total)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'กำหนดสี #FFB81C ให้ .wbs-box-title-wrap, .wbs-val-prefix และ .wbs-card-metric-job-badge ภายใน .box-total และอัปเดต Cache Busters ?v=20261228_1609',
      details: 'แก้ไข css/styles.css เพิ่ม rule สำหรับ .wbs-metric-card-box.box-total ให้หัวข้อ "ภาพรวมมูลค่าทั้งหมด", คำนำหน้า "มูลค่า:" และป้าย "งาน: 10,201 งาน" ใช้สีส้มทอง #FFB81C สีเดียวกับตัวเลขมูลค่ารวม และอัปเดต ?v=20261228_1609 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — เปลี่ยนเป็นสีส้มเหมือนกับตัวเลข ในกรอบแดง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_wbs_closed_jobs_badge_green_dec28',
      timestamp: '2026-12-28 16:05:00',
      timestampTh: '28 ธ.ค. 2569, 16:05 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีอักษรป้ายงานปิดแล้วเป็นสีเขียว',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนสีตัวอักษรป้ายจำนวนงานปิดแล้ว (งาน: 9,101 งาน) ในการ์ดสรุป KPI ด้านซ้ายเป็นสีเขียว (css/styles.css)',
      targetSubject: 'ป้ายจำนวนงานในการ์ด มูลค่าปิดงานแล้ว (#wbsKpiClosedJobsSubBadge)',
      storageFile: 'css/styles.css, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสีตัวอักษรของ .wbs-card-metric-job-badge.badge-green จากขาว (#F8FAFC) เป็นสีเขียว (#34D399 ร่วมกับตัวเลข #00FF88) และอัปเดต Cache Busters ?v=20261228_1605',
      details: 'แก้ไข css/styles.css (.wbs-card-metric-job-badge.badge-green) จาก color: #F8FAFC เป็น color: #34D399 เพื่อให้คำว่า "งาน:" และ "งาน" แสดงเป็นสีเขียวกลมกลืนกับตัวเลข #00FF88 และการ์ดมูลค่าปิดงานแล้ว พร้อมอัปเดต ?v=20261228_1605 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — เปลี่ยนอักษร สีเขียว กรอบแดง (งาน: 9,101 งาน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f04_dec28_pm',
      timestamp: '2026-12-28 15:06:00',
      timestampTh: '28 ธ.ค. 2569, 15:06 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (28 ธ.ค. 69 รอบบ่าย)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด (28 ธ.ค. 69, 14:42 น.) และซิงก์ LINE DB อัตโนมัติ',
      targetSubject: 'ฐานข้อมูล WBS คงเหลือ (js/data_wbs.js), สถานะ SAP, วันที่ UI, line_view.html และฐานข้อมูล GAS LINE Bot',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/materials.js, line_view.html, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 28 ธ.ค. 2569 14:42:08 น., 202.3 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 23 งาน | CLSD F4 เพิ่มจาก 102 เป็น 105 งาน (+3 งาน, 37,632,480.16 บ., +550,865.65 บ.) | CLSD F2 เพิ่มจาก 14 เป็น 16 งาน (+2 งาน, 3,457,361.00 บ., +1,558,632.41 บ.) และ Auto-Sync เข้า GAS (0 โควตา)',
      details: 'นำเข้าจาก 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (1,206 แถว x 23 คอลัมน์, 207,123 ไบต์, แก้ไขล่าสุด 2026-12-28 14:42:08) | การเปลี่ยนแปลงสถานะ SAP 23 งาน: REL D1 -> TECO D2 (7), REL C1 -> TECO D2 (6), TECO D9 -> TECO D2 (2), TECO D2 -> CLSD F4 (2), TECO D2 -> CLSD F2 (1), TECO D2 -> TECO F1 (1), REL D1 -> CLSD F4 (1), REL C1 -> REL C5 (1), REL C3 -> CLSD F2 (1), TECO D2 -> TECO D9 (1) | เปลี่ยน % เบิกพัสดุ 14 งาน, % เบิก คชจ. 7 งาน, คชจ.หน้างานอื่นๆ 7 งาน | ผลลัพธ์ data_wbs.js 1,474,307 ไบต์ (1.41 MB) อัปเดตเวลา SAP 28 ธ.ค. 69 14:42 น. ครบทุกจุด พร้อม Cache Busters ?v=20261228_1506 และซิงก์ฐานข้อมูล GAS อัตโนมัติแบบไม่ส่งการ์ดเข้ากลุ่ม (0 โควตา)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (28 ธ.ค. 2569, 14:42 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_trigger_both_phrases_dec28',
      timestamp: '2026-12-28 14:35:00',
      timestampTh: '28 ธ.ค. 2569, 14:35 น.',
      type: 'EDIT',
      typeBadge: 'รองรับคำสั่งทั้ง 2 รูปแบบ',
      badgeClass: 'badge-type-edit',
      title: 'รองรับทั้ง "รายงานสถานะAUCล่าสุด" และ "สถานะรายงานAUCล่าสุด" สำหรับ Admin ในเทมเพลต Code.gs (js/line_sync.js)',
      targetSubject: 'เงื่อนไขคำสั่งใน handleLineEvent_() ของ js/line_sync.js',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่มเงื่อนไขรับทั้ง "รายงานสถานะAUCล่าสุด" และ "สถานะรายงานAUCล่าสุด" เฉพาะ ADMIN_USER_IDS และอัปเดต Cache Busters ?v=20261228_1435',
      details: 'แก้ไข handleLineEvent_() ใน getLineBotGasCodeTemplate() ของ js/line_sync.js ให้รับได้ทั้ง txt === "รายงานสถานะAUCล่าสุด" || txt === "สถานะรายงานAUCล่าสุด" เฉพาะผู้ดูแลระบบ และอัปเดต Cache Busters ?v=20261228_1435 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — พิมพ์ สถานะรายงานAUCล่าสุด แล้วรายงานไม่เด้ง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_view_sap_datetime_only_dec28',
      timestamp: '2026-12-28 14:02:00',
      timestampTh: '28 ธ.ค. 2569, 14:02 น.',
      type: 'EDIT',
      typeBadge: 'แสดงสถานะ SAP พร้อมเวลา (line_view)',
      badgeClass: 'badge-type-edit',
      title: 'ปรับส่วนหัวหน้า LINE (line_view.html) ให้แสดงเฉพาะ "สถานะ SAP: วันที่และเวลาล่าสุด" โดยตัดคำว่า ซิงก์เมื่อ ออก',
      targetSubject: 'ส่วนหัวรายงานหน้าเดียว (#topMetaText ใน line_view.html) และ action=get_data ในเทมเพลต Code.gs',
      storageFile: 'line_view.html, js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไข renderView() ใน line_view.html ให้แสดงเฉพาะ "สถานะ SAP: 28 ธ.ค. 69 เวลา 08:44 น." ตัด "ซิงก์เมื่อ ..." ออก พร้อมเพิ่ม sapUpdateLabel ใน doGet (?action=get_data) ของเทมเพลต Code.gs และอัปเดต LV_BUILD_VERSION = 20261228_1402',
      details: 'แก้ไข 1) renderView() ใน line_view.html ใช้ aucData.sapUpdateLabel (พร้อม fallback 28 ธ.ค. 69 เวลา 08:44 น.) แสดงเฉพาะข้อความ "สถานะ SAP: ..." ใน #topMetaText 2) เพิ่ม sapUpdateLabel: saved.sapUpdateLabel || "" ใน action=get_data ของ getLineBotGasCodeTemplate() ใน js/line_sync.js 3) อัปเดต LV_BUILD_VERSION และ Cache Busters เป็น 20261228_1402',
      sourceFile: 'คำสั่งผู้ใช้งาน — ให้แสดงเฉพาะ แสดงสถานะ SAP วันที่และเวลาล่าสุด (line_view.html)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_card_header_2lines_sap_and_sent_dec28',
      timestamp: '2026-12-28 13:50:00',
      timestampTh: '28 ธ.ค. 2569, 13:50 น.',
      type: 'EDIT',
      typeBadge: 'จัด 2 บรรทัดหัวการ์ด LINE',
      badgeClass: 'badge-type-edit',
      title: 'จัดหัวการ์ด LINE Bot เป็น 2 บรรทัด: บรรทัด 1 สถานะ SAP วัน/เวลาล่าสุด และบรรทัด 2 ส่งเมื่อ วัน/เวลาล่าสุด (js/line_sync.js)',
      targetSubject: 'เทมเพลต Flex Card ใน Google Apps Script (buildSinglePageLauncherFlex_ / js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม formatThaiNowForFlex_() ในเทมเพลต Code.gs และจัด header ของ buildSinglePageLauncherFlex_() เป็น 2 บรรทัด: "สถานะ SAP: ..." และ "ส่งเมื่อ: ..." พร้อมอัปเดต Cache Busters ?v=20261228_1350',
      details: 'แก้ไข 1) เพิ่มฟังก์ชัน formatThaiNowForFlex_() แปลงเวลาปัจจุบัน Asia/Bangkok เป็นรูปแบบไทยสั้น (เช่น 28 ธ.ค. 69 เวลา 13:50 น.) 2) ปรับ buildSinglePageLauncherFlex_() แสดง headerSub1 = "สถานะ SAP: " + sapUpdateLabel และ headerSub2 = "ส่งเมื่อ: " + formatThaiNowForFlex_() 3) อัปเดต ?v=20261228_1350 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้ไขกรอบแดง 1.สถานะ SAP วันเวลาล่าสุด 2.ส่งเมื่อ วันเวลาล่าสุด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_card_header_sap_datetime_dec28',
      timestamp: '2026-12-28 11:58:00',
      timestampTh: '28 ธ.ค. 2569, 11:58 น.',
      type: 'EDIT',
      typeBadge: 'แสดงวันเวลา SAP บนการ์ด LINE',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนหัวการ์ด LINE Bot จาก "ส่งเมื่อ" เป็นวัน/เวลาอัปเดตสถานะ SAP (js/line_sync.js)',
      targetSubject: 'Payload การซิงก์และหัวการ์ด Flex Message (buildSinglePageLauncherFlex_)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม getCurrentSapUpdateDateTimeLabel() ส่งฟิลด์ sapUpdateLabel (เช่น 28 ธ.ค. 69 เวลา 08:44 น.) ขึ้น GAS และปรับเทมเพลต Code.gs ให้แสดง "อัปเดตสถานะ SAP ..." แทน "ส่งเมื่อ ..."',
      details: 'แก้ไข 1) เพิ่ม getCurrentSapUpdateDateTimeLabel() ใน js/line_sync.js ดึงวันเวลาล่าสุดของไฟล์ 04 ZBUDR064 จาก #wbsHeaderDatesPlain / .pill-file-04 / #wbsKpiSapDateText 2) ส่งค่า sapUpdateLabel ใน window.buildLineBotSyncPayload() 3) ปรับ buildSinglePageLauncherFlex_() ในเทมเพลต Code.gs แสดง headerSub = "อัปเดตสถานะ SAP " + sapUpdateLabel 4) อัปเดต Cache Busters ?v=20261228_1158',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้ไข วันที่ส่งเมื่อ เป็น วันที่ update สถานะ sap พร้อมเวลาที่ update',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_trigger_keyword_auc_latest_dec28',
      timestamp: '2026-12-28 11:40:00',
      timestampTh: '28 ธ.ค. 2569, 11:40 น.',
      type: 'EDIT',
      typeBadge: 'เปลี่ยนคำสั่ง "รายงานสถานะAUCล่าสุด"',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนคำสั่งเรียกดูการ์ดใน LINE Bot จาก "รายงาน" เป็น "รายงานสถานะAUCล่าสุด" (js/line_sync.js)',
      targetSubject: 'เทมเพลต Code.gs และข้อความสถานะใน js/line_sync.js',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ปรับคำสั่ง Reply ฟรีสำหรับ Admin จาก "รายงาน" เป็น "รายงานสถานะAUCล่าสุด" พร้อมอัปเดตข้อความสถานะและ Cache Busters ?v=20261228_1140',
      details: 'แก้ไข 1) getLineBotGasCodeTemplate() ใน js/line_sync.js เปลี่ยนเงื่อนไข handleLineEvent_() เป็น txt === "รายงานสถานะAUCล่าสุด" && isAllowedReportAdmin_(uid) 2) อัปเดตข้อความสถานะซิงก์ 0 โควตาให้แนะนำคำสั่งใหม่ 3) อัปเดต Cache Busters ?v=20261228_1140 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้พิมจาก รายงาน เป็น รายงานสถานะAUCล่าสุด',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_auto_db_sync_pipeline_dec28',
      timestamp: '2026-12-28 11:35:00',
      timestampTh: '28 ธ.ค. 2569, 11:35 น.',
      type: 'CONFIG',
      typeBadge: 'Auto Sync ฐานข้อมูล LINE Bot',
      badgeClass: 'badge-type-config',
      title: 'เพิ่มระบบอัปเดตฐานข้อมูล LINE Bot แบบ Auto (0 โควตา / ไม่รกแชท) และเอาติ๊กถูกส่งการ์ดออกเป็นค่าเริ่มต้น',
      targetSubject: 'สคริปต์ซิงก์อัตโนมัติ (scratch/sync_line_gas_auto.ps1), js/line_sync.js, AGENTS.md',
      storageFile: 'scratch/sync_line_gas_auto.ps1, js/line_sync.js, index.html, AGENTS.md, js/data_history.js',
      changeSummary: 'สร้าง scratch/sync_line_gas_auto.ps1 สำหรับอัปเดตฐานข้อมูลใน Google Apps Script แบบอัตโนมัติทุกครั้งที่อัปเดตไฟล์ข้อมูล (notifyLine = false, เสียโควตา 0) พร้อมปรับค่าเริ่มต้นใน js/line_sync.js ไม่ติ๊กถูกส่งการ์ดเข้าแชทอัตโนมัติ และเพิ่มข้อกำหนดใน AGENTS.md',
      details: 'แก้ไข 1) สร้าง scratch/sync_line_gas_auto.ps1 รัน window.buildLineBotSyncPayload() ผ่าน Headless Edge CDP แล้ว POST ขึ้น GAS (notifyLine: false) โดยตรง 2) เปลี่ยน STORAGE_LINE_NOTIFY_KEY เป็น V2 และ default false ใน isNotifyLineEnabled() ของ js/line_sync.js พร้อมข้อความยืนยัน 0 โควตาเมื่อซิงก์ฐานข้อมูลอย่างเดียว 3) เพิ่มข้อกำหนดใน AGENTS.md ให้ซิงก์ GAS อัตโนมัติทุกครั้งหลังอัปเดตไฟล์ 4) อัปเดต Cache Busters ?v=20261228_1135',
      sourceFile: 'คำสั่งผู้ใช้งาน — แก้เป็น update ฐานข้อมูลแบบ auto หากมีการ update ไฟล์ต่างๆ โดยไม่ต้องติ๊กถูก',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_code_gs_admin_reply_report_dec28',
      timestamp: '2026-12-28 11:15:00',
      timestampTh: '28 ธ.ค. 2569, 11:15 น.',
      type: 'EDIT',
      typeBadge: 'คำสั่ง "รายงาน" ฟรีเฉพาะ Admin',
      badgeClass: 'badge-type-edit',
      title: 'อัปเดตเทมเพลต Code.gs รองรับคำสั่ง "รายงาน" ด้วย Reply ฟรีในกลุ่มเฉพาะผู้ดูแลระบบ (ADMIN_USER_IDS)',
      targetSubject: 'เทมเพลต Google Apps Script ใน js/line_sync.js (getLineBotGasCodeTemplate)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม ADMIN_USER_IDS, isAllowedReportAdmin_(), คำสั่ง myid ในแชทส่วนตัว และให้คำสั่ง "รายงาน" ตอบกลับฟรีด้วย replyLine_() เฉพาะ User ID ของผู้ดูแลระบบเท่านั้น (คนอื่นพิมพ์บอทจะเงียบ ไม่รกแชทและไม่เสียโควตา Push)',
      details: 'แก้ไข getLineBotGasCodeTemplate() ใน js/line_sync.js: 1) เพิ่ม var ADMIN_USER_IDS และ isAllowedReportAdmin_() 2) เมื่อพิมพ์ "myid" ในแชทส่วนตัวกับบอท บอทจะตอบกลับ LINE User ID (U...) ฟรี 3) เมื่อ admin พิมพ์ "รายงาน" ในกลุ่มหรือแชทส่วนตัว บอทจะส่งการ์ด buildSinglePageLauncherFlex_(aucData, "", "", true) ด้วย replyToken (ฟรี 0 โควตา) ส่วนสมาชิกอื่นพิมพ์บอทจะไม่ตอบกลับ 4) อัปเดต Cache Busters ?v=20261228_1115',
      sourceFile: 'คำสั่งผู้ใช้งาน — เปิดคำสั่ง รายงาน ด้วย Reply ฟรีในกลุ่ม เฉพาะผู้ดูแลระบบคนเดียว',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_sync_group_ratio_error_display_dec25',
      timestamp: '2026-12-28 10:59:00',
      timestampTh: '28 ธ.ค. 2569, 10:59 น.',
      type: 'EDIT',
      typeBadge: 'แสดงสัดส่วนกลุ่มและ Error LINE',
      badgeClass: 'badge-type-edit',
      title: 'แสดงจำนวนกลุ่มที่ส่งผ่าน/ทั้งหมด (groupsSent/groupCount) และรายละเอียด Error จริงจาก LINE API ในหน้าต่างซิงก์ (js/line_sync.js)',
      targetSubject: 'ข้อความสถานะผลลัพธ์ในหน้าต่าง LINE Bot Sync (#lineBotModalSyncMeta)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ปรับปรุงข้อความสถานะใน syncDataToLineBot() ให้แสดงสัดส่วนกลุ่มที่ส่งสำเร็จเทียบกลุ่มทั้งหมด (เช่น 1/2 กลุ่ม) และแสดงข้อความแจ้งเตือนจาก nr.errors หากส่งเข้าบางกลุ่มไม่ผ่าน พร้อมอัปเดต Cache Busters ?v=20261228_1059',
      details: 'แก้ไข syncDataToLineBot() ใน js/line_sync.js อ่าน res.groupCount และ res.notifyResult.errors ที่ GAS คืนกลับมาแสดงใน #lineBotModalSyncMeta (เดิมซ่อน error ไว้ทำให้ดูไม่ออกว่ากลุ่มใดส่งไม่ผ่านเพราะเหตุใด) พร้อม escape HTML และอัปเดต ?v=20261228_1059 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — ตรวจสอบปัญหาส่งข้อความเข้ากลุ่ม LINE (groupCount = 2)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f04_dec28',
      timestamp: '2026-12-28 08:46:00',
      timestampTh: '28 ธ.ค. 2569, 08:46 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (28 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด (28 ธ.ค. 69, 08:44 น.)',
      targetSubject: 'ฐานข้อมูล WBS คงเหลือ (js/data_wbs.js), สถานะ SAP, % เบิกพัสดุ/% เบิก คชจ. และวันที่ UI ทุกจุด',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/materials.js, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 28 ธ.ค. 2569 08:44:45 น., 202.4 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 18 งาน | CLSD F4 เพิ่มจาก 100 เป็น 102 งาน (+2 งาน, 37,081,614.51 บ., +509,186.61 บ.) | CLSD F2 คงเดิม 14 งาน (1,898,728.59 บ.)',
      details: 'นำเข้าจาก 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (1,206 แถว x 23 คอลัมน์, 207,264 ไบต์, แก้ไขล่าสุด 2026-12-28 08:44:45) | การเปลี่ยนแปลงสถานะ SAP 18 งาน: REL C1 -> TECO D3 (5), REL D1 -> TECO D2 (5), REL C1 -> TECO D2 (4), TECO D2 -> CLSD F4 (1), REL C9 -> TECO D2 (1), TECO D2 -> TECO F2 (1), TECO F1 -> CLSD F4 (1) | เปลี่ยน % เบิกพัสดุ 4 งาน, % เบิก คชจ. 7 งาน, คชจ.หน้างานอื่นๆ 7 งาน | ผลลัพธ์ data_wbs.js 1,474,335 ไบต์ (1.41 MB) และอัปเดตวันที่ SAP 28 ธ.ค. 69 ครบทุกจุด พร้อม Cache Busters ?v=20261228_0846',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (28 ธ.ค. 2569, 08:44 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_sync_cloud_timestamp_dec25',
      timestamp: '2026-12-25 15:18:00',
      timestampTh: '25 ธ.ค. 2569, 15:18 น.',
      type: 'EDIT',
      typeBadge: 'ซิงก์เวลา LINE Bot จากคลาวด์',
      badgeClass: 'badge-type-edit',
      title: 'ดึงเวลา "ซิงก์ล่าสุด" ของปุ่ม LINE Bot จาก Google Apps Script โดยตรงให้ตรงกันทุกหน้า/ทุกเครื่อง (js/line_sync.js)',
      targetSubject: 'ปุ่ม LINE Bot บน Header Action Bar (#btnLineBotSync, #lineBotLastSyncText)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม DEFAULT_LINE_GAS_URL, formatCloudSyncedAtTh() และ fetchCloudLineSyncStatus() ใน js/line_sync.js เพื่อดึง syncedAt จริงจาก Google Apps Script มาอัปเดต #lineBotLastSyncText และ localStorage อัตโนมัติเมื่อเปิดหน้าเว็บ แก้ปัญหาเวลาบน GitHub Pages ค้างค่าเก่าจาก localStorage คนละ Origin กับ file://',
      details: 'แก้ไข 1) เพิ่ม DEFAULT_LINE_GAS_URL และใช้เป็นค่าเริ่มต้นใน getSavedLineUrl() 2) เพิ่ม formatCloudSyncedAtTh() แปลง syncedAt (DD/MM/YYYY HH:mm:ss) เป็นรูปแบบไทยสั้น เช่น 25 ธ.ค. 69, 11:37 น. 3) เพิ่ม fetchCloudLineSyncStatus() เรียก GET ไปยัง GAS เมื่อโหลดหน้าเว็บ เพื่ออัปเดต #lineBotLastSyncText และ localStorage (AUC_LINE_BOT_LAST_SYNC_V1) ให้ตรงกับคลาวด์จริงทั้ง file:// และ github.io 4) อัปเดต Cache Busters ?v=20261225_1518 ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — ทำไมกรอบแดง วันที่และเวลาไม่ตรงกัน (ต้องการดึงเวลาจริงจากคลาวด์ให้ตรงกัน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f06_dec25',
      timestamp: '2026-12-25 14:38:00',
      timestampTh: '25 ธ.ค. 2569, 14:38 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 WBS CN41 (25 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลมูลค่า AUC จากไฟล์ 06 WBS CN41 ล่าสุด (25 ธ.ค. 69, 14:35 น.)',
      targetSubject: 'ฐานข้อมูล WBS คงเหลือ (js/data_wbs.js: cn41ActualCost, cn41CostInc), มูลค่า AUC และวันที่ UI ทุกจุด',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไข 25 ธ.ค. 2569 14:35:17 น., 97.4 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนแปลงมูลค่า AUC 12 งาน | ยอดรวม AUC เพิ่มจาก 463,140,261.97 -> 463,245,279.07 บ. (+105,017.10 บ.) และส่วนเพิ่มสุทธิเทียบฐาน 14 ธ.ค. เป็น +779,361.53 บ.',
      details: 'นำเข้าจาก 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (99,745 ไบต์, แก้ไขล่าสุด 2026-12-25 14:35:17) จับคู่ครบ 1,205/1,205 งาน (Fallback 5 งานใหม่ใช้ค่าไฟล์ 06 = ไฟล์ 05) | ยอด CLSD F4 (100 งาน) เพิ่มจาก 36,469,564.77 -> 36,572,427.90 บ. (+102,863.13 บ.) | ยอด CLSD F2 (14 งาน) เพิ่มจาก 1,897,865.40 -> 1,898,728.59 บ. (+863.19 บ.) | อัปเดตวันที่ไฟล์ 06 เป็น 25 ธ.ค. 69 (14:35 น.) ครบทุกจุดใน index.html, wbs.js, data_history.js พร้อม Cache Busters ?v=20261225_1438 และสำรองไฟล์เดิมที่ scratch/data_wbs.bak_before_f06_dec25.js',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (25 ธ.ค. 2569, 14:35 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec25_pm',
      timestamp: '2026-12-25 14:32:00',
      timestampTh: '25 ธ.ค. 2569, 14:32 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (25 ธ.ค. 69 รอบบ่าย)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด (25 ธ.ค. 69, 14:30 น.)',
      targetSubject: 'ฐานข้อมูล WBS คงเหลือ (js/data_wbs.js), สถานะ SAP, % เบิกพัสดุ/% เบิก คชจ. และวันที่ UI ทุกจุด',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/materials.js, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 25 ธ.ค. 2569 14:30:41 น., 202.4 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 8 งาน | CLSD F4 เพิ่มจาก 98 เป็น 100 งาน (+2 งาน, 36,469,564.77 บ., +1,491,930.25 บ.) | CLSD F2 เปลี่ยนจาก 16 เป็น 14 งาน (-2 งาน, 1,897,865.40 บ.)',
      details: 'นำเข้าจาก 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (1,206 แถว x 23 คอลัมน์, 207,209 ไบต์, แก้ไขล่าสุด 2026-12-25 14:30:41) | การเปลี่ยนแปลงสถานะ SAP 8 งาน (สถานะเต็ม 9 งาน): REL C1 -> TECO D2 (3), CLSD F2 -> CLSD F4 (2), TECO D2 -> TECO F1 (1), REL D1 -> TECO D2 (1), REL C4 -> TECO D2 (1) | เปลี่ยน % เบิกพัสดุ 19 งาน, % เบิก คชจ. 23 งาน, คชจ.หน้างานอื่นๆ 23 งาน | ผลลัพธ์ data_wbs.js 1,474,203 ไบต์ (1.41 MB) และอัปเดตเวลา SAP 25 ธ.ค. 69 14:30 น. ครบทุกจุด พร้อม Cache Busters ?v=20261225_1432',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (25 ธ.ค. 2569, 14:30 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f01_nov_dec25',
      timestamp: '2026-12-25 11:34:00',
      timestampTh: '25 ธ.ค. 2569, 11:34 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 01 เดือน พ.ย. 69 (25 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลไฟล์ 01 รายงาน AUC เดือน 11พ.ย. 69 ล่าสุด (25 ธ.ค. 69, 11:32 น.)',
      targetSubject: 'ฐานข้อมูลสรุปรายเดือน พ.ย. 2569 (js/data_nov.js) และประวัติระบบ (js/data_history.js)',
      storageFile: 'js/data_nov.js, index.html, js/data_history.js',
      changeSummary: 'นำเข้าและสร้างไฟล์ js/data_nov.js จาก "01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx" (แก้ไข 25 ธ.ค. 2569 11:32:27 น., 43.8 KB, 368 แถว) พบแก้ไขค่าที่เปลี่ยน 1 รายการ คือ ข้อ 1.2 งบ I,P ก่อนปี 68 กฟส.ศรีประจันต์ ปรับ totalValue และ closedValue จาก -149,193.47 เป็น +149,193.47 บาท',
      details: 'แหล่งข้อมูล: 01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx (44,852 ไบต์ / 43.8 KB, แก้ไขล่าสุด 2026-12-25 11:32:27) | สร้างไฟล์ js/data_nov.js (197,781 ไบต์ / 193.1 KB, 368 รายการ, 328 แถว กฟฟ. + 40 แถวสรุป) | ยอดรวม กฟฟ. ปิดแล้ว 8,996/10,201 งาน (1,893,386,251.33/2,355,329,703.59 บ.), คงเหลือ 1,205 งาน (461,939,519.26 บ.) | รายการเปลี่ยนแปลง: id 58 ข้อ 1.2 งบ I , P ก่อนปี 68 (สุพรรณบุรี / กฟส.ศรีประจันต์) เปลี่ยน totalValue และ closedValue จาก -149,193.47 เป็น 149,193.47 บ. (remainingValue คงเดิม 0 บ.) | สำรองเดิมที่ scratch/data_nov.bak_before_dec25.js และอัปเดต Cache Busters ?v=20261225_1134',
      sourceFile: '01 รายงาน AUC เดือน 11พ.ย. 69 (3.3teco).xlsx (25 ธ.ค. 2569, 11:32 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_wbs_sap_pill_job_unit_dec25',
      timestamp: '2026-12-25 10:28:00',
      timestampTh: '25 ธ.ค. 2569, 10:28 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มหน่วย (งาน) ในปุ่ม SAP',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มคำว่า "งาน" ในวงเล็บจำนวนของปุ่มกรองสถานะ SAP เช่น REL D1(2งาน) (line_view.html)',
      targetSubject: 'ปุ่มกรองสถานะ SAP ในหน้าต่าง WBS คงเหลือ (line_view.html)',
      storageFile: 'line_view.html',
      changeSummary: 'ปรับรูปแบบข้อความในปุ่ม .wbs-sap-filter-pill จาก (${count}) เป็น (${count}งาน) และอัปเดตเวอร์ชัน 20261225_1028',
      details: 'แก้ไข renderWbsModalFilteredView() ใน line_view.html ให้แสดงจำนวนพร้อมหน่วย "งาน" เช่น REL D1(2งาน), REL C6(1งาน), REL C1(5งาน) และอัปเดต LV_BUILD_VERSION = 20261225_1028 พร้อม cache buster ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — เพิ่ม งาน เช่น (2งาน) ในปุ่มด้วย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_update_f04_dec25',
      timestamp: '2026-12-25 10:24:00',
      timestampTh: '25 ธ.ค. 2569, 10:24 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (25 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลไฟล์ 04 WBS ZBUDR064 ล่าสุด (25 ธ.ค. 69, 08:43 น.)',
      targetSubject: 'ฐานข้อมูล WBS คงเหลือ (js/data_wbs.js), สถานะ SAP, % เบิกพัสดุ/% เบิก คชจ. และวันที่ UI ทุกจุด',
      storageFile: 'js/data_wbs.js, index.html, js/wbs.js, js/materials.js, js/data_history.js',
      changeSummary: 'ผสานไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 25 ธ.ค. 2569 08:43:06 น., 202.3 KB, จับคู่ 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 48 งาน | CLSD F4 เพิ่มจาก 72 เป็น 98 งาน (+26 งาน, 34,977,634.52 บ., +17,561,507.22 บ.) | CLSD F2 เพิ่มจาก 12 เป็น 16 งาน (+4 งาน, 3,389,795.65 บ.)',
      details: 'นำเข้าจาก 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (1,206 แถว x 23 คอลัมน์, 207,131 ไบต์, แก้ไขล่าสุด 2026-12-25 08:43:06) | การเปลี่ยนแปลงสถานะ SAP 48 งาน: TECO D2 -> CLSD F4 (15), REL C1 -> TECO D2 (13), TECO D3 -> CLSD F4 (8), TECO D2 -> CLSD F2 (5), TECO F4 -> CLSD F4 (2), REL D1 -> TECO D2 (2), CLSD F2 -> CLSD F4 (1), TECO D2 -> TECO D3 (1), REL C9 -> TECO D2 (1) | เปลี่ยน % เบิกพัสดุ 29 งาน, % เบิก คชจ. 12 งาน, คชจ.หน้างานอื่นๆ 11 งาน | ผลลัพธ์ data_wbs.js 1,474,168 ไบต์ (1.41 MB) และอัปเดตวันที่ SAP 25 ธ.ค. 69 ครบทุกจุดใน index.html, wbs.js, materials.js, data_history.js พร้อม Cache Busters ?v=20261225_1024',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (25 ธ.ค. 2569, 08:43 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_wbs_modal_mobile_proportions_dec25',
      timestamp: '2026-12-25 09:32:00',
      timestampTh: '25 ธ.ค. 2569, 09:32 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสัดส่วนหน้าจอมือถือ',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสัดส่วนหน้าต่าง WBS คงเหลือบนมือถือให้พอดีหน้าเดียว ไม่บีบคอลัมน์ (line_view.html)',
      targetSubject: 'หน้าต่างรายการ WBS คงเหลือบนมือถือ (#wbsDetailModal ใน line_view.html)',
      storageFile: 'line_view.html',
      changeSummary: 'จัดสัดส่วนคอลัมน์ตาราง WBS บนมือถือด้วย table-layout: fixed (28%/32%/16%/24%), แยกบรรทัด (ลบ.) ในหัวคอลัมน์มูลค่า, กระชับแถบกรอง SAP และเพิ่มความสูงการ์ด 92dvh',
      details: 'แก้ไข 1) ขยาย media query มือถือเป็น @media (max-width: 540px) 2) ปรับ .wbs-modal-card สูง 92dvh ให้พอดีหน้าจอมือถือและลดช่องว่าง header/summary/filter bar 3) ตั้งค่า table-layout: fixed แบ่งสัดส่วนคอลัมน์ 28% / 32% / 16% / 24% เพื่อไม่ให้คอลัมน์มูลค่าบีบ WBS และคำอธิบายจนตัดคำผิด 4) แยก .wbs-th-auc-mb ขึ้นบรรทัดใหม่บนมือถือ และอัปเดตเวอร์ชัน 20261225_0932',
      sourceFile: 'คำสั่งผู้ใช้งาน — ปรับแก้มือถือ ให้อยู่แบบหน้าเดียว เป็นสัดส่วน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_wbs_sap_light_inactive_dark_active_dec25',
      timestamp: '2026-12-25 09:25:00',
      timestampTh: '25 ธ.ค. 2569, 09:25 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีปุ่มสถานะ SAP (อ่อน/เข้ม)',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสีปุ่มกรองสถานะ SAP ให้ไม่กดเป็นสีอ่อน และกดแล้วเป็นสีเข้ม (line_view.html)',
      targetSubject: 'ปุ่มกรองสถานะ SAP ในหน้าต่าง WBS คงเหลือ (line_view.html)',
      storageFile: 'line_view.html',
      changeSummary: 'เพิ่ม getSapFilterLightInlineStyle ใช้สีพาสเทลอ่อนเมื่อยังไม่กดเลือก และเปลี่ยนเป็นสีเข้มจาก getSapBadgeInlineStyle เมื่อถูกคลิกเลือก พร้อมอัปเดตเวอร์ชัน 20261225_0925',
      details: 'แก้ไข 1) เพิ่มฟังก์ชัน getSapFilterLightInlineStyle() ใน line_view.html สำหรับปุ่ม .wbs-sap-filter-pill ที่ยังไม่ถูกเลือก (CLSD พาสเทลเขียว, TECO พาสเทลเหลือง, REL พาสเทลแดงอ่อน + ตัวอักษรสีเข้ม) 2) เมื่อคลิกเลือกปุ่ม (active) ใช้สีเข้มจาก getSapBadgeInlineStyle() เหมือนแพทเทิร์นปุ่มเลือก กฟฟ. 3) ปรับ .wbs-sap-filter-pill.dimmed เป็น opacity: 0.85 และ hover brightness(0.97) 4) อัปเดต LV_BUILD_VERSION = 20261225_0925 และ cache buster ใน index.html',
      sourceFile: 'คำสั่งผู้ใช้งาน — ปรับสีปุ่มกรองสถานะ SAP (ไม่กดสีอ่อน / กดแล้วสีเข้ม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_wbs_sap_reset_purple_dec25',
      timestamp: '2026-12-25 09:10:00',
      timestampTh: '25 ธ.ค. 2569, 09:10 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีปุ่ม ↺ คืนค่า เป็นสีม่วงตามรูป 44',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม "↺ คืนค่า" (#btnResetWbsSapFilter) ใน line_view.html ให้เป็นสีม่วงขอบม่วงอ่อนทรงเดียวกับปุ่ม "↺ คืนค่าเดิม" ด้านบน (รูป 44)',
      targetSubject: 'ปุ่ม #btnResetWbsSapFilter ในหน้าต่างงานคงเหลือ WBS (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนสไตล์ปุ่ม "↺ คืนค่า" จากสีไวน์แดงเป็นสีม่วงไล่เฉด (#6D28D9 -> #5B21B6 ขอบ #A78BFA รัศมี 8px ตัวอักษรขาว และ #7C3AED -> #6D28D9 ขอบ #C4B5FD เมื่อกรอง/ชี้เมาส์) ให้ตรงกับปุ่ม "↺ คืนค่าเดิม" บนส่วนหัวของ LINE View ตามรูป 44 พร้อมตั้ง LV_BUILD_VERSION = \'20261225_0910\'',
      details: '• line_view.html: ปรับสไตล์ .wbs-sap-reset-btn ให้เข้ากับปุ่มหัว LINE View (รูป 44) และตั้ง LV_BUILD_VERSION = \'20261225_0910\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261225_0910',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้ไขปุ่มคืนค่า ตามรูป 44 กรอบแดง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_wbs_move_auc_sum_to_th_dec25',
      timestamp: '2026-12-25 08:56:00',
      timestampTh: '25 ธ.ค. 2569, 08:56 น.',
      type: 'EDIT',
      typeBadge: 'ย้ายสรุปมูลค่า AUC ไปที่หัวคอลัมน์ตาราง WBS',
      badgeClass: 'badge-type-edit',
      title: 'ย้ายยอดรวมมูลค่า AUC จากแถบสรุปด้านบนลงไปแสดงในหัวคอลัมน์ "มูลค่า AUC (บ.)" ใน line_view.html',
      targetSubject: 'ตารางรายการงาน WBS คงเหลือ (#wbsDetailModal ใน line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ย้ายสรุปมูลค่า AUC รวม (บาท และ ล้านบาท) จาก #wbsModalSummary ลงไปแสดงในหัวคอลัมน์ "มูลค่า AUC (บ.)" (.wbs-th-auc-total) เพื่อให้อ่านตรงกับตัวเลขรายแถวทันทีและอัปเดตตามสถานะ SAP ที่เลือก พร้อมตั้ง LV_BUILD_VERSION = \'20261225_0856\'',
      details: '• line_view.html: เพิ่ม .wbs-th-auc-total / .wbs-th-auc-mb ในหัวคอลัมน์มูลค่า AUC, นำยอดรวมออกจาก #wbsModalSummary, และตั้ง LV_BUILD_VERSION = \'20261225_0856\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261225_0856',
      sourceFile: 'คำสั่งผู้ใช้งาน: ย้ายสรุป มูลค่า AUC ไปที่หัวตารางเลย',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_wbs_sap_reset_btn_bg_dec25',
      timestamp: '2026-12-25 08:54:00',
      timestampTh: '25 ธ.ค. 2569, 08:54 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีพื้นหลังปุ่ม ↺ คืนค่า ตามหน้าแรก (#6A1B29)',
      badgeClass: 'badge-type-edit',
      title: 'ปรับสีพื้นหลังปุ่ม "↺ คืนค่า" (#btnResetWbsSapFilter) ใน line_view.html เป็นสีไวน์แดงตามปุ่มคืนค่าทั้งหมดหน้าแรก',
      targetSubject: 'ปุ่ม #btnResetWbsSapFilter ในหน้าต่างงานคงเหลือ WBS (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับสีพื้นหลังปุ่ม "↺ คืนค่า" ใน line_view.html ให้ตรงกับปุ่ม .btn-reset-filter-top บนหน้าแรก (#6A1B29 ขอบ #A83246 รัศมี 12px ตัวอักษรขาว และ #801F31 ขอบ #C23B54 เมื่อมีตัวกรองหรือ hover) พร้อมอัปเดต LV_BUILD_VERSION = \'20261225_0854\'',
      details: '• line_view.html: ปรับสไตล์ .wbs-sap-reset-btn ใช้สี #6A1B29 ขอบ #A83246 ตาม css/styles.css ของหน้าแรก และตั้ง LV_BUILD_VERSION = \'20261225_0854\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261225_0854',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มสีพื้นหลังปุ่มคืนค่าด้วย / สีตามหน้าแรก',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_wbs_sap_colors_order_single_fixed_h_dec25',
      timestamp: '2026-12-25 08:48:00',
      timestampTh: '25 ธ.ค. 2569, 08:48 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสี-การเรียงปุ่ม SAP และล็อกความสูงหน้าต่างใน LINE View',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่มกรองสถานะ SAP ใน line_view.html เป็นเลือกทีละค่า สีพื้นหลังและลำดับตามการ์ด SAP รูป 41 พร้อมล็อกความสูงหน้าต่างคงเดิม',
      targetSubject: 'หน้าต่างรายการงาน WBS คงเหลือ (#wbsDetailModal ใน line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับปรุงหน้าต่างรายการงาน WBS คงเหลือใน line_view.html 4 ข้อ: 1) ปุ่มสถานะ SAP เลือกได้ทีละ 1 ค่า (กดซ้ำหรือกด ↺ คืนค่าเพื่อล้าง) 2) สีพื้นหลังปุ่มและป้าย SAP ตรงตามการ์ดรูป 41 (รวมลายเฉียง TECO D2, REL C3 และโทนสีไล่ระดับ CLSD/TECO/REL) 3) ล็อกความสูงหน้าต่าง .wbs-modal-card คงเดิมตลอด (height: min(84vh, 620px)) แม้เหลืองานน้อย 4) เรียงลำดับปุ่มสถานะ SAP ตามรูป 41 (CLSD -> TECO -> REL, อักษร F..B, เลขมาก..น้อย)',
      details: '• line_view.html: เพิ่ม getSapSegmentStyle(), getSapBadgeInlineStyle(), compareSapStatusLikeChart(), ปรับ .wbs-modal-card เป็น height: min(84vh, 620px), ปรับ __toggleWbsSapFilter() เป็น single-select และตั้ง LV_BUILD_VERSION = \'20261225_0848\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261225_0848',
      sourceFile: 'คำสั่งผู้ใช้งาน: 4 ข้อ (เลือกทีละค่า, สีพื้นหลังรูป 41, fix ความยาวหน้าต่างรูป 42, เรียงสถานะ SAP รูป 41)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_wbs_sap_filter_pills_dec25',
      timestamp: '2026-12-25 08:38:00',
      timestampTh: '25 ธ.ค. 2569, 08:38 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มตัวกรองสถานะ SAP ในหน้าต่างงานคงเหลือ LINE View',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่มเลือกดูสถานะ SAP พร้อมจำนวนในวงเล็บ เช่น TECO D2(2), ยอดรวม AUC ตามที่เลือก และปุ่มคืนค่าใน line_view.html',
      targetSubject: 'หน้าต่างรายการงาน WBS คงเหลือ (#wbsDetailModal ใน line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มแถบปุ่มสถานะ SAP (#wbsSapFilterBar) ในหน้าต่างรายการงาน WBS คงเหลือของ line_view.html แสดงจำนวนงานในวงเล็บ (เช่น REL C1(5), TECO D2(2)) กดเลือกกรองทีละหลายสถานะได้ พร้อมคำนวณจำนวนงานและมูลค่า AUC รวมใหม่ตามที่กดเลือก, ปุ่ม "↺ คืนค่า" ล้างตัวกรองกลับทั้งหมด, และซิงก์รายการที่กรองไปยังปุ่ม "📤 แชร์ไฟล์ PDF" อัตโนมัติ',
      details: '• line_view.html: เพิ่ม CSS .wbs-sap-filter-bar / .wbs-sap-filter-pill / .wbs-sap-reset-btn, เพิ่ม __toggleWbsSapFilter(), __resetWbsSapFilter(), renderWbsModalFilteredView(), และอัปเดต LV_BUILD_VERSION = \'20261225_0838\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261225_0838 และ #dataHistoryBadge เป็น 25 ธ.ค.',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มปุ่มกดดูสถานะ SAP พร้อมจำนวนในวงเล็บ, แสดงมูลค่ารวม AUC ตามที่เลือก, ปุ่มคืนค่า',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_wbs_pc_download_pdf_dec24',
      timestamp: '2026-12-24 16:12:00',
      timestampTh: '24 ธ.ค. 2569, 16:12 น.',
      type: 'EDIT',
      typeBadge: 'แก้ปุ่มแชร์ PDF บนคอมพิวเตอร์ให้ดาวน์โหลดไฟล์ทันที',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม "📤 แชร์ไฟล์ PDF" ใน line_view.html ให้เรียก navigator.share เฉพาะมือถือ และดาวน์โหลด .pdf ทันทีบนคอมพิวเตอร์',
      targetSubject: 'ปุ่ม #btnExportWbsPdf ในหน้าต่างงานคงเหลือ WBS (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'แก้ไขปัญหาการกดปุ่ม "📤 แชร์ไฟล์ PDF" บนคอมพิวเตอร์ (Windows Edge/Chrome) แล้วเด้งหน้าต่าง Windows Share ที่ไม่มีแอป LINE ให้ส่งต่อ โดยจำกัด navigator.share({ files }) เฉพาะมือถือ ส่วนบนคอมพิวเตอร์ให้ดาวน์โหลดไฟล์ .pdf ลงเครื่องทันทีเพื่อลากวางส่งเข้า LINE PC ได้สะดวก พร้อมตั้ง LV_BUILD_VERSION = \'20261224_1612\'',
      details: '• line_view.html: เพิ่มเงื่อนไข isMobile ใน __exportWbsPdf() ก่อนเรียก navigator.share({ files }) และตั้ง LV_BUILD_VERSION = \'20261224_1612\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1612',
      sourceFile: 'คำสั่งผู้ใช้งาน: กดแชร์ในคอมแล้ว ส่งไม่ได้',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_fix_line_view_ver_syntax_dec24',
      timestamp: '2026-12-24 15:42:00',
      timestampTh: '24 ธ.ค. 2569, 15:42 น.',
      type: 'EDIT',
      typeBadge: 'แก้ SyntaxError ใน line_view.html',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขบรรทัด const LV_BUILD_VERSION ใน line_view.html ที่ขาดหายจนหน้าค้าง "กำลังดึงข้อมูลล่าสุดจาก Google Apps Script..."',
      targetSubject: 'หน้า LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'แก้ไข SyntaxError ที่บรรทัด 933 ใน line_view.html (const LV_BUILD_VER261224_1445\';) กลับมาเป็น const LV_BUILD_VERSION = \'20261224_1542\'; และตรวจสอบ Syntax ผ่านครบทั้งสคริปต์แล้ว',
      details: '• line_view.html: แก้บรรทัด 933 เป็น const LV_BUILD_VERSION = \'20261224_1542\';\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1542',
      sourceFile: 'คำสั่งผู้ใช้งาน: ภาพอาการค้างหน้ากำลังดึงข้อมูลล่าสุดจาก Google Apps Script (เกิดอะไรขึ้น)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต'
    },
    {
      id: 'log_000_line_wbs_direct_share_pdf_dec24',
      timestamp: '2026-12-24 14:45:00',
      timestampTh: '24 ธ.ค. 2569, 14:45 น.',
      type: 'EDIT',
      typeBadge: 'นำหน้าตัวอย่าง PDF ออกและใช้ปุ่มแชร์ PDF ตรง',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกหน้าตัวอย่าง PDF (#wbsPdfPreviewModal) และให้ปุ่ม "📤 แชร์ไฟล์ PDF" ในหน้าต่างงานคงเหลือเรียกแชร์/ดาวน์โหลดทันที',
      targetSubject: 'ปุ่ม #btnExportWbsPdf ในหน้าต่างงานคงเหลือ WBS (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'นำหน้าต่าง #wbsPdfPreviewModal และ CSS/HTML ที่เกี่ยวข้องออกตามคำสั่งผู้ใช้งาน แล้วนำคำสั่งจากปุ่มแชร์ (navigator.share({ files }) พร้อม fallback triggerBlobDownload) มาทำงานตรงจากปุ่ม "📤 แชร์ไฟล์ PDF" บนหน้าต่างงานคงเหลือทันทีโดยไม่รอ async ก่อนเรียก navigator.share เพื่อรักษา User Gesture บนมือถือ พร้อมตั้ง LV_BUILD_VERSION = \'20261224_1445\'',
      details: '• line_view.html: ลบ #wbsPdfPreviewModal และ __sharePreviewPdf/__downloadPreviewPdf, ปรับ __exportWbsPdf() ให้สร้าง PDF แบบ synchronous แล้วเรียก navigator.share({ files: [pdfFile] }) ทันที (fallback ดาวน์โหลดไฟล์เมื่อไม่รองรับ), ตั้ง LV_BUILD_VERSION = \'20261224_1445\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1445',
      sourceFile: 'คำสั่งผู้ใช้งาน: หน้านี้ไม่ต้องมีแล้ว ให้ใช้ปุ่มแชร์แทนตามคำสั่งแบบหน้านี้ที่กดแชร์',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_wbs_share_pdf_btn_dec24',
      timestamp: '2026-12-24 14:40:00',
      timestampTh: '24 ธ.ค. 2569, 14:40 น.',
      type: 'EDIT',
      typeBadge: 'เปลี่ยนปุ่มในหน้าต่างงานคงเหลือเป็น 📤 แชร์ไฟล์ PDF',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนปุ่ม #btnExportWbsPdf ในหน้าต่างงานคงเหลือ WBS (line_view.html) เป็นปุ่มสีเขียว "📤 แชร์ไฟล์ PDF"',
      targetSubject: 'ปุ่ม #btnExportWbsPdf ในหน้าต่างงานคงเหลือ WBS (#wbsDetailModal)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับปุ่มมุมขวาบนของหน้าต่างงานคงเหลือ WBS จาก "📄 แปลงเป็น PDF" สีเหลือง เป็น "📤 แชร์ไฟล์ PDF" สีเขียวไล่เฉด (#10B981 -> #059669 ขอบ #6EE7B7) ให้สอดคล้องกับปุ่มแชร์ในหน้าตัวอย่าง PDF พร้อมเปิดหน้าต่างตัวอย่าง PDF (#wbsPdfPreviewModal) ให้ตรวจสอบก่อนแชร์/ดาวน์โหลดตามเดิม',
      details: '• line_view.html: ปรับสไตล์ .wbs-modal-pdf-btn เป็นสีเขียวไล่เฉด, เปลี่ยนข้อความเป็น "📤 แชร์ไฟล์ PDF" และตั้ง LV_BUILD_VERSION = \'20261224_1440\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1440',
      sourceFile: 'คำสั่งผู้ใช้งาน: กรอบแดงรูป 35 เปลี่ยนเป็นปุ่มแชร์ไฟล์ pdf แทน ตามรูป 36',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_pdf_preview_before_share_dec24',
      timestamp: '2026-12-24 14:32:00',
      timestampTh: '24 ธ.ค. 2569, 14:32 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มหน้าต่างแสดงตัวอย่าง PDF ก่อนแชร์/ดาวน์โหลด',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม "📄 แปลงเป็น PDF" ใน line_view.html ให้แสดงหน้าต่างตัวอย่างไฟล์ PDF ครบทุกหน้าก่อนกดแชร์หรือดาวน์โหลด',
      targetSubject: 'หน้าต่างตัวอย่าง PDF (#wbsPdfPreviewModal ใน line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มหน้าต่างแสดงตัวอย่างไฟล์ PDF (#wbsPdfPreviewModal) เมื่อกดปุ่ม "📄 แปลงเป็น PDF" เพื่อแสดงภาพทุกหน้าของไฟล์ PDF ที่สร้างจริงให้ตรวจสอบก่อน พร้อมปุ่ม "📤 แชร์ไฟล์ PDF" และ "⬇️ ดาวน์โหลด" ในส่วนหัว (รองรับทั้งมือถือและคอมพิวเตอร์)',
      details: '• line_view.html: เพิ่ม CSS/HTML #wbsPdfPreviewModal, คืนค่า pageDataUrls จาก generateWbsPdfBlob(), แยก __sharePreviewPdf() และ __downloadPreviewPdf(), พร้อมอัปเดต LV_BUILD_VERSION = \'20261224_1432\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1432',
      sourceFile: 'คำสั่งผู้ใช้งาน: กดแปลง pdf แล้ว อยากให้แสดงเป็นไฟล์ pdf ก่อนแชร์',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_open_external_browser_dec24',
      timestamp: '2026-12-24 14:25:00',
      timestampTh: '24 ธ.ค. 2569, 14:25 น.',
      type: 'EDIT',
      typeBadge: 'ปรับการ์ด LINE เปิดในเบราว์เซอร์ภายนอก (แบบที่ 2)',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกแถบแนะนำแบบที่ 1 ใน line_view.html และเปลี่ยนไปใช้แบบที่ 2 (เปิด Chrome/Safari อัตโนมัติด้วย openExternalBrowser=1)',
      targetSubject: 'เทมเพลต Code.gs (js/line_sync.js) และ line_view.html',
      storageFile: 'js/line_sync.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'ดำเนินการตามคำสั่งผู้ใช้งาน ("ลองแบบที่ 2 ให้ยกเลิกแบบที่ 1"): คืนค่า line_view.html กลับสู่รุ่น 194937c (ปุ่มแปลง PDF สีเหลือง ไม่มีแถบแนะนำแบบที่ 1) พร้อมอัปเดต LV_BUILD_VERSION = \'20261224_1425\' และเพิ่ม q.push(\'openExternalBrowser=1\') ใน buildSinglePageLauncherFlex_ ของเทมเพลต Code.gs เพื่อให้กดเปิดจากการ์ดใน LINE เข้าเบราว์เซอร์ Chrome/Safari ของมือถือโดยตรง',
      details: '• line_view.html: คืนโค้ดจาก 194937c (นำ #wbsLineBrowserHelp, showLineExternalTip, ?crit auto-open ออก) และตั้ง LV_BUILD_VERSION = \'20261224_1425\'\n• js/line_sync.js: เพิ่ม q.push(\'openExternalBrowser=1\') ใน buildSinglePageLauncherFlex_\n• index.html: อัปเดต Cache Buster js/data_history.js และ js/line_sync.js เป็น ?v=20261224_1425',
      sourceFile: 'คำสั่งผู้ใช้งาน: ลองแบบที่ 2 ให้ยกเลิกแบบที่ 1',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_inapp_pdf_ext_browser_dec24',
      timestamp: '2026-12-24 14:20:00',
      timestampTh: '24 ธ.ค. 2569, 14:20 น.',
      type: 'EDIT',
      typeBadge: 'แก้ปัญหาโหลด PDF ในแอป LINE บนมือถือ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มตัวช่วยเปิดเบราว์เซอร์ภายนอก (?openExternalBrowser=1) อัตโนมัติเมื่อกดแปลงเป็น PDF ใน LINE In-App Browser',
      targetSubject: 'ปุ่ม 📄 แปลงเป็น PDF บนหน้า LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'แก้ไขปัญหาแอป LINE บนมือถือบล็อกการดาวน์โหลดไฟล์ blob/PDF ("ไม่สามารถดาวน์โหลดไฟล์ได้ โปรดดาวน์โหลดด้วยเบราว์เซอร์...") โดยตรวจจับ LINE In-App Browser และป้องกันไม่ให้ Fallback ไปดาวน์โหลด blob: แต่แสดงแถบปุ่ม 1 คลิก "🌐 เปิดในเบราว์เซอร์เพื่อโหลด PDF" (openExternalBrowser=1 พร้อมส่งค่า prov, office, crit ไปเปิดหน้ารายการงานเดิมใน Chrome/Safari อัตโนมัติ) พร้อมปุ่มคัดลอกลิงก์สำรอง',
      details: '• line_view.html: เพิ่ม #wbsLineBrowserHelp, showLineExternalTip(), buildExtBrowserPdfUrl(), __copyExtBrowserPdfLink(), รองรับพารามิเตอร์ ?crit=... ให้เปิดหน้ารายการงาน WBS คงเหลืออัตโนมัติในเบราว์เซอร์ภายนอก และอัปเดต LV_BUILD_VERSION = \'20261224_1420\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1420',
      sourceFile: 'คำสั่งผู้ใช้งาน: แปลง pdf ในมือถือไม่ได้ (ทดลองแบบที่ 1)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_view_wbs_pdf_yellow_btn_dec24',
      timestamp: '2026-12-24 12:00:00',
      timestampTh: '24 ธ.ค. 2569, 12:00 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีพื้นหลังปุ่มแปลงเป็น PDF เป็นสีเหลือง',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม "📄 แปลงเป็น PDF" (.wbs-modal-pdf-btn) ใน line_view.html เป็นพื้นหลังสีเหลืองทอง',
      targetSubject: 'ปุ่ม #btnExportWbsPdf ในหน้าต่างงานคงเหลือ WBS (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนพื้นหลังปุ่ม "📄 แปลงเป็น PDF" เป็นสีเหลืองไล่เฉด (#FACC15 -> #EAB308 ขอบ #FEF08A ตัวอักษร #422006) ให้ตัดกับแถบหัวสีม่วงเด่นชัดและอ่านง่าย พร้อมอัปเดต LV_BUILD_VERSION = \'20261224_1200\'',
      details: '• line_view.html: ปรับสไตล์ .wbs-modal-pdf-btn เป็นสีเหลืองไล่เฉด พร้อม hover (#FDE047 -> #CA8A04) และอัปเดต LV_BUILD_VERSION = \'20261224_1200\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1200',
      sourceFile: 'คำสั่งผู้ใช้งาน: แก้พื้นหลังสีเหลือง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_view_wbs_pdf_red_btn_dec24',
      timestamp: '2026-12-24 11:58:00',
      timestampTh: '24 ธ.ค. 2569, 11:58 น.',
      type: 'EDIT',
      typeBadge: 'ปรับสีพื้นหลังปุ่มแปลงเป็น PDF เป็นสีแดง',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม "📄 แปลงเป็น PDF" (.wbs-modal-pdf-btn) ใน line_view.html ให้มีพื้นหลังสีแดงไล่เฉดชัดเจน',
      targetSubject: 'ปุ่ม #btnExportWbsPdf ในหน้าต่างงานคงเหลือ WBS (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนพื้นหลังปุ่ม "📄 แปลงเป็น PDF" จากแบบโปร่งแสงเป็นสีแดงไล่เฉด (#EF4444 -> #DC2626 ขอบ #FCA5A5 และสี #DC2626 -> #B91C1C เมื่อชี้เมาส์) เพื่อให้มองเห็นและกดใช้งานได้เด่นชัด พร้อมอัปเดต LV_BUILD_VERSION = \'20261224_1158\'',
      details: '• line_view.html: ปรับสไตล์ .wbs-modal-pdf-btn เป็นพื้นหลังสีแดงไล่เฉด พร้อมเงาและสถานะ hover และอัปเดต LV_BUILD_VERSION = \'20261224_1158\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1158',
      sourceFile: 'คำสั่งผู้ใช้งาน: ปุ่มแปลงเป็น pdf ให้พื้นสีพื้นหลังหน่อย สีแดง',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_line_view_wbs_pdf_export_dec24',
      timestamp: '2026-12-24 11:55:00',
      timestampTh: '24 ธ.ค. 2569, 11:55 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มปุ่มแปลงเป็น PDF ในหน้ารายการงาน WBS คงเหลือ',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่ม "📄 แปลงเป็น PDF" บนหน้าต่างงานคงเหลือ WBS ใน line_view.html สำหรับดาวน์โหลดและแชร์',
      targetSubject: 'หน้าต่างรายการงาน WBS คงเหลือ (#wbsDetailModal ใน line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มปุ่ม "📄 แปลงเป็น PDF" (#btnExportWbsPdf) มุมขวาบนของหน้าต่างรายการงาน WBS คงเหลือใน line_view.html เพื่อสร้างไฟล์ PDF ขนาด A4 หลายหน้าอัตโนมัติ (รองรับภาษาไทยครบถ้วนโดยไม่ต้องพึ่งไลบรารีภายนอก) พร้อมดาวน์โหลดเป็นไฟล์ .pdf บนคอมพิวเตอร์ หรือแชร์ส่งไฟล์ PDF เข้า LINE ผ่าน Share Sheet บนมือถือได้ทันที',
      details: '• line_view.html: เพิ่ม .wbs-modal-actions, .wbs-modal-pdf-btn, ตัวสร้าง PDF 1.4 หลายหน้า (wrapCanvasLines, generateWbsPdfBlob, buildPdfFromJpegPages) และ __exportWbsPdf() ที่ส่งออกตรงตามหน่วยงาน เกณฑ์ ลำดับมูลค่า และวันที่ SAP ที่แสดงอยู่ในหน้าต่าง พร้อมอัปเดต LV_BUILD_VERSION = \'20261224_1155\'\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261224_1155',
      sourceFile: 'คำสั่งผู้ใช้งาน: เพิ่มปุ่มแปลงเป็นไฟล์ pdf เพื่อแชร์ให้คนอื่น (ภาพหน้าต่างงานคงเหลือ WBS)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_update_f06_dec24',
      timestamp: '2026-12-24 11:28:00',
      timestampTh: '24 ธ.ค. 2569, 11:28 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 06 WBS CN41 (24 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลมูลค่า AUC จากไฟล์ 06 WBS CN41 ล่าสุด (24 ธ.ค. 69, 11:25 น.)',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่มูลค่า AUC ครบทุกจุด',
      storageFile: 'js/data_wbs.js, js/wbs.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'ผสานข้อมูลไฟล์ 06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (แก้ไข 24 ธ.ค. 2569 11:25 น., 97.4 KB, จับคู่ตรง 1,205/1,205 งาน) พบเปลี่ยนแปลงมูลค่า AUC 6 งาน | ยอดรวม AUC เพิ่มจาก 462,491,224.01 -> 463,140,261.97 บาท (+649,037.96 บ.) และส่วนเพิ่มสุทธิเทียบฐาน 14 ธ.ค. เป็น +674,344.43 บาท',
      details: '• สำรองข้อมูลเดิมที่ scratch/data_wbs.bak_before_f06_dec24.js\n• จับคู่ WBS ไฟล์ 06: 1,205/1,205 งาน (เปลี่ยนแปลงมูลค่า 6 งาน)\n• จับคู่ WBS ไฟล์ 05: 1,200/1,205 งาน และใช้ค่าไฟล์ 06 แทน 5 งานใหม่ที่ขาด\n• มูลค่า AUC รวม: 462,491,224.01 -> 463,140,261.97 บาท (cn41CostInc รวม: +674,344.43 บาท)\n• CLSD F4 (72 งาน): 17,411,755.99 -> 17,416,127.30 บ. (+4,371.31 บ.) | CLSD F2 (12 งาน): 3,564,986.64 -> 4,245,472.64 บ. (+680,486.00 บ.)\n• อัปเดตวันที่ไฟล์ 06 เป็น 24 ธ.ค. 69 / 11:25 น. ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiAucDateText, .th-sub-date-text (cn41ActualCost), .pill-file-05, Model View (src_06) และ Cache Buster (?v=20261224_1128)',
      sourceFile: '06 WBS CN41 มูลค่า AUC วันดึงข้อมูลล่าสุด.xlsx (24 ธ.ค. 2569 11:25 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec24',
      timestamp: '2026-12-24 10:03:00',
      timestampTh: '24 ธ.ค. 2569, 10:03 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (24 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลสถานะ SAP & % เบิกจ่ายจากไฟล์ 04 WBS ZBUDR064 ล่าสุด (24 ธ.ค. 69, 09:46 น.)',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ครบทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'ผสานข้อมูลไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 24 ธ.ค. 2569 09:46 น., 202.5 KB, 1,206 แถว จับคู่ตรง 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 32 งาน (สถานะเต็ม 33 งาน) | CLSD F4 เพิ่มจาก 49 -> 72 งาน (+23 งาน / +3.58 ลบ.) | CLSD F2 เพิ่มจาก 10 -> 12 งาน (+2 งาน / +1.98 ลบ.)',
      details: '• สำรองข้อมูลเดิมที่ scratch/data_wbs.bak_before_f4_dec24.js\n• จับคู่ WBS 1,205/1,205 (Unmatched=0), สถานะย่อเปลี่ยน 32 งาน (สถานะเต็ม 33 งาน), %เบิกพัสดุเปลี่ยน 45 งาน, %เบิก คชจ. เปลี่ยน 21 งาน, คชจ.หน้างานอื่นๆ เปลี่ยน 21 งาน\n• การเปลี่ยนสถานะ: TECO D2->CLSD F4 (14), TECO D3->CLSD F4 (9), REL C1->TECO D2 (2), TECO D2->TECO D3 (2), TECO D2->TECO F4 (2), TECO D3->CLSD F2 (1), TECO D3->TECO D2 (1), REL C1->CLSD F2 (1)\n• รวม CLSD F4: 72 งาน (17,411,755.99 บ.) | CLSD F2: 12 งาน (3,564,986.64 บ.)\n• อัปเดตวันที่ไฟล์ 04 เป็น 24 ธ.ค. 69 / 09:46 น. ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js, #dataHistoryBadge (24 ธ.ค.), Model View และ Cache Buster (?v=20261224_1003)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (24 ธ.ค. 2569 09:46 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_line_wbs_from_index_sync_dec23',
      timestamp: '2026-12-23 11:50:00',
      timestampTh: '23 ธ.ค. 2569, 11:50 น.',
      type: 'EDIT',
      typeBadge: 'ให้ปุ่มดูงานคงเหลือใน LINE ดึงข้อมูลจากหน้า Index',
      badgeClass: 'badge-type-edit',
      title: 'ซิงก์รายชื่อ WBS คงเหลือจากหน้า Index เข้า Google Apps Script เพื่อใช้ใน line_view.html โดยตรง',
      targetSubject: 'ปุ่มดูงานคงเหลือใน LINE View (line_view.html) และระบบซิงก์ (js/line_sync.js)',
      storageFile: 'js/line_sync.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับให้การกดส่งข้อมูลเข้า LINE Bot (buildLineBotSyncPayload) แนบข้อมูล WBS งานคงเหลือแบบบีบอัด (wbsPack: ตารางอ้างอิง offs/crits + เฉพาะงานที่ยังไม่ปิด CLSD) ส่งไปเก็บใน Google Apps Script พร้อมปรับ saveAucData_ ใน Code.gs เป็น chunkSize = 2500 เพื่อความปลอดภัยของ UTF-8 และให้ line_view.html อ่านรายการ WBS จาก Index ที่ซิงก์ก่อนเป็นอันดับแรก (ยังคงไฟล์ GitHub js/data_wbs.js เป็นตัวสำรอง)',
      details: '• js/line_sync.js: เพิ่ม wbsPack (offs, crits, rows) ใน buildLineBotSyncPayload(), ส่ง wbsPack ผ่าน doGet?action=get_data ใน Code.gs template, และปรับ chunkSize เป็น 2500 ตัวอักษร\n• line_view.html: เพิ่ม getSyncedWbsList() ใน ensureWbsDataLoaded() อ่านจาก aucData.wbsPack ก่อนและแสดงแหล่งข้อมูลในสรุปหัวตาราง, อัปเดต LV_BUILD_VERSION = \'20261223_1150\'\n• index.html: อัปเดต Cache Buster line_sync.js และ data_history.js เป็น ?v=20261223_1150',
      sourceFile: 'คำสั่งผู้ใช้งาน: รายการ WBS เมื่อกดปุ่ม "ดูงานคงเหลือ" ให้ดึงจาก index (ทำเลย)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_shared_five_pct_github_sync_dec23',
      timestamp: '2026-12-23 11:36:00',
      timestampTh: '23 ธ.ค. 2569, 11:36 น.',
      type: 'EDIT',
      typeBadge: 'เชื่อม Save การ์ด +5% เข้ากับการอัปเดต GitHub',
      badgeClass: 'badge-type-edit',
      title: 'เชื่อมปุ่มบันทึกตั้งค่า +5% คงเหลือเข้าไฟล์ js/data_five_pct_config.js เพื่อเผยแพร่ให้ทุกคนผ่าน Update to Github',
      targetSubject: 'การ์ดตั้งค่า +5% คงเหลือ & ปุ่ม Update to Github',
      storageFile: 'js/data_five_pct_config.js, js/app.js, scratch/serve.ps1, index.html, js/data_history.js',
      changeSummary: 'เพิ่มระบบบันทึกค่าตั้งค่า +5% คงเหลือจากปุ่ม 💾 บันทึกการตั้งค่า (Save) บนหน้าหลักผ่าน Local Sync Server (localhost:8089/api/save-five-pct-config) ลงไฟล์ js/data_five_pct_config.js พร้อมอัปเดต ?v= Cache Buster ใน index.html อัตโนมัติ เพื่อให้เมื่อกดปุ่ม Update to Github ทุกคนที่เปิดลิงก์เว็บสาธารณะจะเห็นค่าตั้งค่าและเวลาบันทึกล่าสุดตรงกันทันที',
      details: '• js/data_five_pct_config.js: สร้างไฟล์เก็บค่ามาตรฐาน window.DEFAULT_TARGET_FIVE_PCT_CONFIG (versionEpoch, savedAtTh, config)\n• scratch/serve.ps1: เพิ่ม endpoint POST /api/save-five-pct-config เขียนไฟล์ js/data_five_pct_config.js และอัปเดต ?v= ใน index.html\n• js/app.js: ปรับ getDefaultTargetFivePctConfig(), loadTargetFivePctConfig(), getTargetFivePctSavedAt() ให้ซิงก์ค่าที่เผยแพร่ใหม่กว่าด้วย versionEpoch และปรับ saveTargetFivePctConfigFromUI() / triggerUpdateToGithubDesktop() ให้ส่งค่าและรอคิวบันทึกก่อน Push\n• index.html: โหลด js/data_five_pct_config.js ก่อน js/app.js พร้อมอัปเดต Cache Buster ?v=20261223_1136',
      sourceFile: 'คำสั่งผู้ใช้งาน: เชื่อม Save ตั้งค่า +5% คงเหลือกับปุ่ม Update to Github (แบบที่ 1)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_fix_line_view_syntax_dec23',
      timestamp: '2026-12-23 11:16:00',
      timestampTh: '23 ธ.ค. 2569, 11:16 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขอาการค้างหน้ากำลังโหลดใน line_view.html',
      badgeClass: 'badge-type-edit',
      title: 'กู้คืน line_view.html จากเวอร์ชัน a284f1f แก้ SyntaxError (LV_BUILD_VERSION & textCo ntent) ให้โหลดข้อมูล GAS ได้ทันที',
      targetSubject: 'หน้า LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'แก้ไขอาการ line_view.html ค้างที่หน้าจอ "กำลังดึงข้อมูลล่าสุดจาก Google Apps Script..." โดยพบว่าในรอบ commit c9b2be6 ไฟล์ถูกจัดรูปแบบใหม่จนเกิด SyntaxError ที่บรรทัด 879 (LV_BUILD_VERSION = 1055\';) และ textCo ntent จึงกู้คืนจาก commit a284f1f ที่สมบูรณ์พร้อมตั้ง LV_BUILD_VERSION = \'20261223_1116\'',
      details: '• line_view.html: คืนโค้ดจาก a284f1f และอัปเดต LV_BUILD_VERSION = \'20261223_1116\' พร้อมทดสอบเปิดกับ Google Apps Script URL จริงจนแสดงข้อมูล SAP ครบ 100%\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261223_1116',
      sourceFile: 'ภาพอาการค้างหน้ากำลังดึงข้อมูลล่าสุดจาก Google Apps Script (เกิดอะไร)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต'
    },
    {
      id: 'log_000_line_save_btn_auto_revert_dec23',
      timestamp: '2026-12-23 11:12:00',
      timestampTh: '23 ธ.ค. 2569, 11:12 น.',
      type: 'EDIT',
      typeBadge: 'ปรับปุ่ม Save ให้คืนสีเดิมอัตโนมัติใน 2 วินาที',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม #btnSaveLineUrlOnly ใน js/line_sync.js ให้แสดงสีฟ้า "✓ Save แล้ว" เพียง 2 วินาทีแล้วคืนค่าเดิม',
      targetSubject: 'ปุ่ม 💾 บันทึก URL ใน Modal LINE Bot (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่ม setTimeout(() => setSaveUrlBtnState(false), 2000) พร้อม clearTimeout ใน setSaveUrlBtnState() ของ js/line_sync.js ให้ปุ่มแสดงสีฟ้า "✓ Save แล้ว" เพียงชั่วครู่ (2 วินาที) แล้วกลับเป็นปุ่ม "💾 บันทึก URL" ปกติ ขณะที่ข้อความ "Save ล่าสุด: ..." ยังคงแสดงอยู่ พร้อมอัปเดต Cache Buster ?v=20261223_1112',
      details: '• js/line_sync.js: เพิ่ม _saveResetTimer คืนสถานะปุ่ม #btnSaveLineUrlOnly หลัง 2,000 ms\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1112',
      sourceFile: 'คำสั่งผู้ใช้งาน (ปุ่ม save ขึ้นค้างตลอด ใ้หขึ้นแปปเดียวพอ)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_line_save_btn_feedback_dec23',
      timestamp: '2026-12-23 11:08:00',
      timestampTh: '23 ธ.ค. 2569, 11:08 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มสถานะปุ่ม Save & เวลา Save ล่าสุดใน LINE Bot',
      badgeClass: 'badge-type-edit',
      title: 'ปรับปุ่ม "💾 บันทึก URL" (#btnSaveLineUrlOnly) ให้เปลี่ยนสีเป็น "✓ Save แล้ว" และแสดงวันเวลาที่ Save ล่าสุด',
      targetSubject: 'หน้าต่างตั้งค่า & ซิงก์ LINE Bot (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เพิ่มปุ่ม #btnSaveLineUrlOnly และป้าย #lineBotSaveTimeMeta ใน Modal LINE Bot: เมื่อกดปุ่ม "💾 บันทึก URL" ปุ่มจะเปลี่ยนสีเป็นฟ้าสว่างพร้อมข้อความ "✓ Save แล้ว" และบันทึก/แสดง "Save ล่าสุด: วัน เดือน ปี, เวลา น." เก็บถาวรใน localStorage (AUC_LINE_BOT_LAST_SAVE_V1) พร้อมอัปเดต Cache Buster ?v=20261223_1108',
      details: '• js/line_sync.js: เพิ่ม STORAGE_LINE_LAST_SAVE_KEY, ฟังก์ชัน setSaveUrlBtnState(), updateSaveTimeMeta() และอัปเดต saveLineBotSettingsOnly()\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1108',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขวงแดง ให้กดปุ่มแล้วเปลี่ยนสีว่า save และแสดง วันที่/เวลาล่าสุดการ save)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_rename_line_push_card_header_dec23',
      timestamp: '2026-12-23 11:05:00',
      timestampTh: '23 ธ.ค. 2569, 11:05 น.',
      type: 'EDIT',
      typeBadge: 'เปลี่ยนหัวการ์ด LINE Push เป็น รายงานสถานะ AUC C3',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขหัวข้อการ์ดที่ส่งเข้า LINE (buildSinglePageLauncherFlex_) จาก "อัปเดตข้อมูลงาน AUC ล่าสุด" เป็น "รายงานสถานะ AUC C3"',
      targetSubject: 'เทมเพลต Flex Message การ์ดแจ้งเตือนใน LINE (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยน headerTitle และ altText ของการ์ด Push ใน buildSinglePageLauncherFlex_() (js/line_sync.js) จาก "📢 อัปเดตข้อมูลงาน AUC ล่าสุด" เป็น "📢 รายงานสถานะ AUC C3" พร้อมอัปเดต Cache Buster ?v=20261223_1105',
      details: '• js/line_sync.js: headerTitle = "📢 รายงานสถานะ AUC C3" และ altText = "📢 รายงานสถานะ AUC C3 | SAP ..." เมื่อ isPushUpdate = true\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1105',
      sourceFile: 'คำสั่งผู้ใช้งาน (ในไลน์ แก้หัวเป็น รายงานสถานะ AUC C3)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_default_line_broadcast_dec23',
      timestamp: '2026-12-23 11:00:00',
      timestampTh: '23 ธ.ค. 2569, 11:00 น.',
      type: 'CONFIG',
      typeBadge: 'ตั้งค่าเริ่มต้น LINE Bot เป็น เฉพาะเพื่อนบอท',
      badgeClass: 'badge-type-config',
      title: 'กำหนดค่าเริ่มต้น (Default) การส่งการ์ด LINE Bot เป็น "เฉพาะเพื่อนบอท" (broadcast)',
      targetSubject: 'หน้าต่างตั้งค่า & ซิงก์ LINE Bot (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนค่าเริ่มต้นของ getNotifyLineMode(), เทมเพลต Code.gs และตัวเลือก #lineBotNotifyModeSelect จาก "เพื่อนบอท + กลุ่มที่เชิญ" (all) เป็น "เฉพาะเพื่อนบอท" (broadcast) พร้อมอัปเดต Cache Buster ?v=20261223_1100',
      details: '• js/line_sync.js: getNotifyLineMode() fallback = "broadcast", Code.gs default mode = "broadcast", ย้าย <option value="broadcast" selected>เฉพาะเพื่อนบอท</option> ขึ้นตัวแรก\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1100',
      sourceFile: 'คำสั่งผู้ใช้งาน (ให้ default เฉพาะเพื่อนบอท)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_rename_line_header_title_dec23',
      timestamp: '2026-12-23 10:55:00',
      timestampTh: '23 ธ.ค. 2569, 10:55 น.',
      type: 'EDIT',
      typeBadge: 'เปลี่ยนชื่อหัวข้อ LINE View เป็น รายงานสถานะ AUC C3',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขหัวข้อส่วนหัว LINE View และ Flex Message จาก "ติดตามงาน AUC" เป็น "รายงานสถานะ AUC C3"',
      targetSubject: 'ส่วนหัว LINE View (line_view.html) และเทมเพลตการ์ด (js/line_sync.js)',
      storageFile: 'line_view.html, js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'เปลี่ยนข้อความหัวข้อบนแถบสีม่วงใน line_view.html (และชื่อการแชร์ + headerTitle ใน js/line_sync.js) จาก "⚡ PEA กฟก.3 • ติดตามงาน AUC" เป็น "⚡ PEA กฟก.3 • รายงานสถานะ AUC C3" พร้อมอัปเดต LV_BUILD_VERSION = 20261223_1055 และ Cache Buster',
      details: '• line_view.html: อัปเดต .top-title, ข้อความ shareLineViewLink และ LV_BUILD_VERSION = 20261223_1055\n• js/line_sync.js: อัปเดต headerTitle ใน buildSinglePageLauncherFlex_\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1055',
      sourceFile: 'คำสั่งผู้ใช้งาน (แก้ไขหัว จาก ติดตามงาน AUC เป็น รายงานสถานะ AUC C3)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_fix_code_gs_line206_newline_dec23',
      timestamp: '2026-12-23 10:48:00',
      timestampTh: '23 ธ.ค. 2569, 10:48 น.',
      type: 'EDIT',
      typeBadge: 'แก้บั๊ก SyntaxError บรรทัด 206 ใน Code.gs',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไข SyntaxError บรรทัด 206 ในเทมเพลต Code.gs (js/line_sync.js) ให้ \\n ถูก escape ถูกต้อง',
      targetSubject: 'เทมเพลต Code.gs (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'แก้ไข SyntaxError: Invalid or unexpected token ที่บรรทัด 206 ของไฟล์ รหัส.gs ใน Google Apps Script เนื่องจากข้อความ "✓ บรรลุ\\nKPI = 5" อยู่ใน Template Literal จึงเปลี่ยน \\n เป็น \\\\n เพื่อให้คัดลอกเป็นสตริงบรรทัดเดียวที่ถูกต้อง 100% พร้อมทดสอบ Compile โค้ด Code.gs จริงทั้งไฟล์และอัปเดต Cache Buster ?v=20261223_1048',
      details: '• js/line_sync.js: เปลี่ยน \'✓ บรรลุ\\nKPI = 5\' เป็น \'✓ บรรลุ\\\\nKPI = 5\' ใน getLineBotGasCodeTemplate()\n• ทดสอบ compileScript บนข้อความ Code.gs ที่สร้างจริงได้ COMPILE_GAS=True (0 errors)\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1048',
      sourceFile: 'ภาพแจ้ง SyntaxError บรรทัด: 206 ไฟล์: รหัส.gs จากผู้ใช้งาน',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต'
    },
    {
      id: 'log_000_disable_line_text_commands_dec23',
      timestamp: '2026-12-23 10:42:00',
      timestampTh: '23 ธ.ค. 2569, 10:42 น.',
      type: 'EDIT',
      typeBadge: 'ปิดการพิมพ์คำสั่งใน LINE (ส่งจาก Dashboard เท่านั้น)',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกการตอบกลับคำสั่งพิมพ์ในแชท LINE (handleLineEvent_) ให้เหลือเฉพาะการกดส่งจากหน้า Dashboard เท่านั้น',
      targetSubject: 'เทมเพลต Code.gs ของบอท LINE (js/line_sync.js)',
      storageFile: 'js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ปรับฟังก์ชัน handleLineEvent_() ในเทมเพลต Code.gs ของ js/line_sync.js ให้ยังคงบันทึก Group/Room ID เงียบๆ เมื่ออยู่/เข้ากลุ่ม (เพื่อให้กดส่งจาก Dashboard เข้ากลุ่มได้ครบ) แต่ยกเลิกการตอบกลับคำสั่งพิมพ์ข้อความ, follow, join และ postback ทั้งหมด เพื่อไม่ให้บอทแสดงการ์ดจากการพิมพ์ในแชท เหลือเพียงการกด "ส่งข้อมูลล่าสุดเข้า LINE Bot" จากหน้า Dashboard เท่านั้น',
      details: '• js/line_sync.js (handleLineEvent_): คง saveJoinedGroup_/removeJoinedGroup_ และตัด logic ตอบกลับด้วย replyLine_ ออกทั้งหมด\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1042',
      sourceFile: 'คำสั่งผู้ใช้งาน (ให้ยกเลิกการพิมพ์คำสั่งใน LINE ให้คงเหลือ กดส่งจากผมอย่างเดียว ถึงจะแสดงขึ้นมา)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_add_kpi5_label_line_view_dec23',
      timestamp: '2026-12-23 10:25:00',
      timestampTh: '23 ธ.ค. 2569, 10:25 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มข้อความ KPI = 5 ในช่องบรรลุเป้า LINE View',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มป้ายข้อความ "KPI = 5" ใต้คำว่า "✓ บรรลุ" ในคอลัมน์คงเหลือของ line_view.html และ Flex Message ใน js/line_sync.js',
      targetSubject: 'คอลัมน์คงเหลือจากเป้า (line_view.html, js/line_sync.js)',
      storageFile: 'line_view.html, js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'ปรับการแสดงผลในคอลัมน์ "คงเหลือ จากเป้า" เมื่อเกณฑ์วัดบรรลุเป้าหมาย (hit = true): แสดง "✓ บรรลุ" พร้อมป้าย "KPI = 5" (.gap-kpi-badge) ทั้งในหน้าเว็บ line_view.html และในเทมเพลต Flex Message (Code.gs) ของ js/line_sync.js พร้อมอัปเดต LV_BUILD_VERSION = 20261223_1025 และ Cache Buster',
      details: '• line_view.html: เพิ่ม .gap-kpi-badge แสดงป้าย "KPI = 5" ใต้ "✓ บรรลุ" และอัปเดต LV_BUILD_VERSION เป็น 20261223_1025\n• js/line_sync.js: ปรับ gapText ในเทมเพลต Flex Message เป็น "✓ บรรลุ\\nKPI = 5" พร้อม wrap: true\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1025',
      sourceFile: 'คำสั่งผู้ใช้งาน (ในไลน์ ในคอลัมคงเหลือ หากบรรลุเป้า ให้เพิ่มข้อความ KPI = 5)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_auto_refresh_line_view_dec23',
      timestamp: '2026-12-23 10:10:00',
      timestampTh: '23 ธ.ค. 2569, 10:10 น.',
      type: 'EDIT',
      typeBadge: 'อัปเดตและรีเฟรชอัตโนมัติใน LINE View',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มระบบตรวจสอบเวอร์ชันและรีเฟรชข้อมูลอัตโนมัติ (Auto-Update & Auto-Refresh) ใน line_view.html และ js/line_sync.js',
      targetSubject: 'LINE View (line_view.html) และลิงก์การ์ด LINE Bot (js/line_sync.js)',
      storageFile: 'line_view.html, js/line_sync.js, index.html, js/data_history.js',
      changeSummary: 'แก้ปัญหาต้องกดปุ่ม Refresh/Ctrl+F5 เองเมื่อมีการแก้ไขเว็บหรือซิงก์ข้อมูลใหม่: 1) เพิ่ม Cache-Control meta tags + ฟังก์ชัน checkLineViewAutoUpdate() ตรวจ LV_BUILD_VERSION เทียบกับเซิร์ฟเวอร์อัตโนมัติและรีโหลดเข้าเวอร์ชันล่าสุดทันที 2) เพิ่ม Auto-Refresh ดึงข้อมูล GAS ใหม่ทุก 60 วินาทีและทันทีที่สลับกลับมาดูแท็บ (พร้อมล้างแคช data_wbs.js เมื่อพบรอบซิงก์ใหม่) 3) แนบพารามิเตอร์ &sv=timestamp ในลิงก์การ์ด LINE Bot',
      details: '• line_view.html: เพิ่ม <meta Cache-Control no-cache>, LV_BUILD_VERSION = 20261223_1010, checkLineViewAutoUpdate() (กันลูปด้วย sessionStorage), loadLatestData(true) ตรวจ lastSyncStamp อัปเดตตารางและรีเซ็ตแคช WBS อัตโนมัติ, ตรวจทุก 60s และเมื่อ visibilitychange/focus\n• js/line_sync.js: เพิ่ม &sv=timestamp ใน buildSinglePageLauncherFlex_ เพื่อเลี่ยงแคช LINE In-App Browser\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261223_1010',
      sourceFile: 'คำสั่งผู้ใช้งาน (ทำแบบ auto ได้ไหม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_update_f04_dec23',
      timestamp: '2026-12-23 09:55:00',
      timestampTh: '23 ธ.ค. 2569, 09:55 น.',
      type: 'IMPORT',
      typeBadge: 'อัปเดตไฟล์ 04 WBS (23 ธ.ค. 69)',
      badgeClass: 'badge-type-import',
      title: 'อัปเดตข้อมูลสถานะ SAP & % เบิกจ่ายจากไฟล์ 04 WBS ZBUDR064 ล่าสุด (23 ธ.ค. 69, 09:47 น.)',
      targetSubject: 'ฐานข้อมูลงาน WBS คงเหลือ (js/data_wbs.js) และป้ายวันที่สถานะ SAP ครบทุกจุดในระบบ',
      storageFile: 'js/data_wbs.js, js/wbs.js, js/materials.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'ผสานข้อมูลไฟล์ 04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (แก้ไข 23 ธ.ค. 2569 09:47 น., 202.5 KB, 1,206 แถว จับคู่ตรง 1,205/1,205 งาน) พบเปลี่ยนสถานะ SAP 10 งาน (สถานะเต็ม 12 งาน) | CLSD F4 เพิ่มจาก 43 -> 49 งาน (+6 งาน / +1.35 ลบ.) | CLSD F2 เปลี่ยนจาก 11 -> 10 งาน (-1 งาน ย้ายไป F4)',
      details: '• สำรองข้อมูลเดิมที่ scratch/data_wbs.bak_before_f4_dec23.js\n• จับคู่ WBS 1,205/1,205 (Unmatched=0), สถานะย่อเปลี่ยน 10 งาน (สถานะเต็ม 12 งาน), %เบิกพัสดุเปลี่ยน 26 งาน, %เบิก คชจ. เปลี่ยน 12 งาน, คชจ.หน้างานอื่นๆ เปลี่ยน 12 งาน\n• การเปลี่ยนสถานะ: TECO D3->CLSD F4 (4), TECO D2->CLSD F4 (1), CLSD F2->CLSD F4 (1), REL C1->TECO D2 (1), REL C3->REL D1 (1), REL B1->TECO D2 (1), REL D1->TECO D2 (1)\n• รวม CLSD F4: 49 งาน (13,834,048.25 บ.) | CLSD F2: 10 งาน (1,584,858.61 บ.)\n• อัปเดตวันที่ไฟล์ 04 เป็น 23 ธ.ค. 69 / 09:47 น. ครบทุกจุด: #wbsHeaderDatesPlain, #wbsKpiSapDateText, .bar-sap-date-plain, .th-sub-date-text, .pill-file-04, js/materials.js (3 จุด), #dataHistoryBadge (23 ธ.ค.), Model View และ Cache Buster (?v=20261223_0955)',
      sourceFile: '04 WBS ZBUDR064 %พัสดุและค่าแรงและสถานะsap.xlsx (23 ธ.ค. 2569 09:47 น.)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_revert_share_card_to_link_dec23',
      timestamp: '2026-12-23 09:50:00',
      timestampTh: '23 ธ.ค. 2569, 09:50 น.',
      type: 'EDIT',
      typeBadge: 'ยกเลิกปุ่มแชร์การ์ด กลับเป็นปุ่มแชร์ลิงก์',
      badgeClass: 'badge-type-edit',
      title: 'ยกเลิกคำสั่งล่าสุด: คืนค่าปุ่ม "🔗 แชร์ลิงก์" ใน line_view.html กลับสู่เวอร์ชันก่อนเพิ่มปุ่มแชร์การ์ดรูปภาพ (b09c5f0)',
      targetSubject: 'ส่วนหัว LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ตามคำสั่งผู้ใช้งาน: "ยกเลิกคำสังล่าสุด" คืนค่า line_view.html กลับเป็นปุ่ม "🔗 แชร์ลิงก์" (shareLineViewLink) ร่วมกับ "↺ คืนค่าเดิม" และ "🔄 รีเฟรช" ตามเดิม นำฟังก์ชันสร้างการ์ดรูปภาพ PNG และหน้าต่าง #shareCardModal ออกทั้งหมด พร้อมอัปเดต Cache Buster ?v=20261223_0950',
      details: '• line_view.html: คืนไฟล์ตรงตาม commit b09c5f0 (44,145 bytes, มีปุ่ม 🔗 แชร์ลิงก์ + ↺ คืนค่าเดิม + 🔄 รีเฟรช)\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261223_0950',
      sourceFile: 'คำสั่งผู้ใช้งาน (ยกเลิกคำสังล่าสุด)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_share_card_image_line_view_dec23',
      timestamp: '2026-12-23 09:45:00',
      timestampTh: '23 ธ.ค. 2569, 09:45 น.',
      type: 'EDIT',
      typeBadge: 'อัปเกรดปุ่มแชร์เป็นการ์ดรูปภาพ',
      badgeClass: 'badge-type-edit',
      title: 'อัปเกรดปุ่มแชร์ใน line_view.html ให้สร้างรูปภาพการ์ดสรุป (PNG) และคัดลอก/แชร์เข้าแชทได้ทันทีโดยไม่ต้องส่งลิงก์',
      targetSubject: 'ปุ่ม 🖼️ แชร์การ์ด และหน้าต่างแสดงตัวอย่างภาพ (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'ปรับปุ่มแชร์บนหัวเว็บ line_view.html เป็น "🖼️ แชร์การ์ด" เมื่อกดแล้วจะสร้างรูปภาพการ์ดตารางสรุป 8 เกณฑ์วัดความละเอียดสูง (2x PNG) ให้อัตโนมัติ พร้อมคัดลอกภาพลงคลิปบอร์ด (กด Ctrl+V วางลงแชท LINE PC ได้ทันที) และบนมือถือเรียกเมนูแชร์ไฟล์รูปภาพเข้า LINE โดยตรง รวมถึงมีปุ่มดาวน์โหลด PNG และคัดลอกสรุปเป็นข้อความในหน้าต่างเดียวกัน',
      details: '• line_view.html: เพิ่ม renderResultCardToPngBlob() วาดการ์ดสรุปหัวม่วง + ตาราง 5 คอลัมน์ด้วย Canvas 2x, ฟังก์ชัน shareLineViewCard(), หน้าต่าง #shareCardModal พร้อมปุ่ม แชร์รูปเข้า LINE, คัดลอกรูป (Ctrl+V), บันทึกรูป PNG, คัดลอกข้อความสรุป และ คัดลอกลิงก์\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261223_0945',
      sourceFile: 'คำสั่งผู้ใช้งาน (กดแชรแล้วให้ขึ้นหน้านี้เลยได้ไหม ไม่เป็นต้องลิง แล้วกดถึงจะแสดง)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'สูง'
    },
    {
      id: 'log_000_add_share_link_btn_line_view_dec23',
      timestamp: '2026-12-23 09:02:00',
      timestampTh: '23 ธ.ค. 2569, 09:02 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มปุ่มแชร์ลิงก์ภายนอกใน LINE View',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่ม "🔗 แชร์ลิงก์" (.btn-share-link) ข้างปุ่ม "↺ คืนค่าเดิม" บนส่วนหัวของ line_view.html',
      targetSubject: 'ส่วนหัว LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มปุ่ม "🔗 แชร์ลิงก์" หน้าปุ่ม "↺ คืนค่าเดิม" บนแถบหัวสีม่วงของ line_view.html พร้อมฟังก์ชัน buildShareableLineViewUrl() และ shareLineViewLink() สำหรับคัดลอกลิงก์พร้อมพารามิเตอร์ ?gas=...&office=... ลงคลิปบอร์ด (และเปิดเมนู Share บนมือถืออัตโนมัติ) เพื่อส่งต่อให้คนภายนอกเปิดดูได้ทันที',
      details: '• line_view.html: เพิ่มปุ่ม #btnShareLineView (.btn-share-link) ใน .top-actions, ฟังก์ชัน buildShareableLineViewUrl() (แนบ gas และ office ที่เลือกอยู่), shareLineViewLink() (รองรับ Clipboard API + execCommand fallback + Web Share API บนมือถือ + เปลี่ยนสถานะเป็น ✓ คัดลอกแล้ว 2.2 วินาที)\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261223_0902',
      sourceFile: 'คำสั่งผู้ใช้งาน (เพิ่มปุ่มแชร์ลิ้งค์ กรอบเหลืองได้ไหม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_add_reset_btn_line_view_dec22',
      timestamp: '2026-12-22 16:30:00',
      timestampTh: '22 ธ.ค. 2569, 16:30 น.',
      type: 'EDIT',
      typeBadge: 'เพิ่มปุ่มคืนค่าเดิมข้างปุ่มรีเฟรช',
      badgeClass: 'badge-type-edit',
      title: 'เพิ่มปุ่ม "↺ คืนค่าเดิม" ข้างปุ่ม "🔄 รีเฟรช" บนส่วนหัวของ line_view.html',
      targetSubject: 'ส่วนหัว LINE View (line_view.html)',
      storageFile: 'line_view.html, index.html, js/data_history.js',
      changeSummary: 'เพิ่มปุ่ม "↺ คืนค่าเดิม" (.btn-reset-def) ข้างปุ่ม "🔄 รีเฟรช" ในกล่อง .top-actions และแยกฟังก์ชัน applyDefaultSelection() + resetToDefaultSelection() เพื่อให้กดคืนค่าพื้นที่และหน่วยงานเริ่มต้น (นครปฐม / กฟจ.นครปฐม) ได้ทันทีโดยไม่กระทบขนาดหน้าจอมือถือ 360px',
      details: '• line_view.html: เพิ่ม .top-actions ครอบปุ่ม "↺ คืนค่าเดิม" และ "🔄 รีเฟรช" พร้อมฟังก์ชัน window.resetToDefaultSelection()\n• index.html: อัปเดต Cache Buster js/data_history.js เป็น ?v=20261222_1630',
      sourceFile: 'คำสั่งผู้ใช้งาน (เพิ่มปุ่มคืนค่าเดิม ข้างๆ ปุ่ม refresh)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ต่ำ'
    },
    {
      id: 'log_000_add_wbs_rem_count_line_view_dec22',
      timestamp: '2026-12-22 16:22:00',
      timestampTh: '22 ธ.ค. 2569, 16:22 น.',
      type: 'EDIT',
      typeBadge: 'ปรับคอลัมน์ดูงานคงเหลือ + จำนวนงานในปุ่ม',
      badgeClass: 'badge-type-edit',
      title: 'เปลี่ยนหัวคอลัมน์เป็น "ดูงานคงเหลือ" และเพิ่มจำนวนงานคงเหลือ (wJ) ในปุ่มดูงานของ line_view.html',
      targetSubject: 'ตารางสรุป LINE View (line_view.html) และตัวสร้างข้อมูลซิงค์ (js/line_sync.js)',
      storageFile: 'js/line_sync.js, line_view.html, index.html, js/data_history.js',
      changeSummary: '1) เปลี่ยนหัวคอลัมน์ขวาสุดใน line_view.html จาก "ดูงาน" เป็น "ดูงาน คงเหลือ" ให้ชัดเจนและไม่ล้นจอ\n2) เพิ่มการนับจำนวนงาน WBS คงเหลือที่ยังไม่ปิดใน SAP (wJ = !CLSD F4 หรือ !CLSD F2 สำหรับข้อ 4) ทั้งระดับราย กฟฟ. และ กฟก.3 (ทั้งหมด) ใน buildLineBotSyncPayload() (js/line_sync.js)\n3) แสดงจำนวนงานคงเหลือใต้ปุ่ม 📋 ดูงาน (เช่น 48 งาน) โดยคงความกว้างพอดีหน้าจอมือถือ 360px ไม่ต้องเลื่อนซ้ายขวา',
      details: '• js/line_sync.js: นับ remWbsCount (!isClosedSap) ระหว่างสแกน AUC_WBS_REMAINING_DATA ส่งออกในฟิลด์ wJ ทั้งราย กฟฟ. และ กฟก.3 (ทั้งหมด)\n• line_view.html: อัปเดตหัวตารางเป็น ดูงาน / คงเหลือ, เพิ่ม .btn-wbs-cnt แสดงจำนวนงานคงเหลือในปุ่มดูงาน, ปรับ col-act เป็น 18% และเพิ่ม wJ ใน buildAllRegionFallback()\n• index.html: อัปเดต Cache Buster js/line_sync.js และ js/data_history.js เป็น ?v=20261222_1622',
      sourceFile: 'คำสั่งผู้ใช้งาน (วงแดแก้ไข ดูงานคงเหลือ / วงเหลือง เพิ่มจำนวนงานคงเหลือด้วย)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'ปานกลาง'
    },
    {
      id: 'log_000_fix_line_22_c02_collision_dec22',
      timestamp: '2026-12-22 16:05:00',
      timestampTh: '22 ธ.ค. 2569, 16:05 น.',
      type: 'EDIT',
      typeBadge: 'แก้บั๊กตัวเลขเกณฑ์ 2.2 บน LINE View',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขเงื่อนไขจับคู่เกณฑ์ 2.2 I,P ปี 69 ใน js/line_sync.js และ line_view.html ไม่ให้ดึงข้อ 4 C02.2 มารวมซ้ำ',
      targetSubject: 'ตัวเลขเกณฑ์ 2.2 I,P ปี 69 และปุ่มดูงานบน LINE View (js/line_sync.js, line_view.html)',
      storageFile: 'js/line_sync.js, line_view.html, index.html, js/data_history.js',
      changeSummary: 'แก้ไขสาเหตุที่เกณฑ์ 2.2 I,P ปี 69 บน LINE View แสดงผลผิดเป็น 63.25% / เป้า 0.00 ลบ. ทุกหน่วยงาน เพราะ c.includes("2.2") ไปจับคู่คำว่า "C02.2" ใน "ข้อ 4 งบ C02.2 ปี 69" (ปิดแล้ว 98%) มารวมกับข้อ 2.2 (ปิดแล้ว 46.74%) จึงเพิ่มเงื่อนไขตัด C02 / ข้อ 4 ออกทั้งใน LINE_CRITERIA_DEFS (js/line_sync.js) และ matchWbsCriteria (line_view.html) ให้ยอด 2.2 กลับมาตรงกับ Dashboard (พ.ย. 46.74% / +SAP 47.58%)',
      details: '• js/line_sync.js (LINE_CRITERIA_DEFS ข้อ 2.2): เปลี่ยน c.includes("2.2") เป็น c.includes("2.2") && !c.toUpperCase().includes("C02") && !c.includes("ข้อ 4") && !c.includes("ข้อ4")\n• line_view.html (matchWbsCriteria ข้อ 2.2): เปลี่ยน wc.includes("2.2") เป็น wc.includes("2.2") && !wcUp.includes("C02") && !wc.includes("ข้อ 4") && !wc.includes("ข้อ4") เพื่อไม่ให้งานข้อ 4 ปนในหน้าต่างดูงานข้อ 2.2\n• อัปเดต Cache Buster js/line_sync.js และ js/data_history.js ใน index.html เป็น ?v=20261222_1605',
      sourceFile: 'คำสั่งผู้ใช้งาน (ข้อ 2.2 ตัวเลขไม่ตรงกับ dasboard เกิดอะไรขึ้น ทุกอัน)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต'
    },
    {
      id: 'log_000_fix_pin_redirect_and_dh_dec22',
      timestamp: '2026-12-22 15:56:00',
      timestampTh: '22 ธ.ค. 2569, 15:56 น.',
      type: 'EDIT',
      typeBadge: 'แก้ไขบั๊กปลดล็อค PIN & กู้คืนประวัติในเครื่อง',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไขการเปิดแท็บอัตโนมัติหลังกรอก Admin PIN และกู้คืน js/data_history.js ในเครื่องให้ตรงกับ GitHub',
      targetSubject: 'ระบบปลดล็อค 3 เมนู (js/app.js) และเมนูประวัติการนำเข้า & แก้ไขข้อมูล (js/data_history.js)',
      storageFile: 'js/app.js, js/data_history.js, index.html',
      changeSummary: '1) แก้บั๊กใน verifyAdminPin() (js/app.js): เดิม closeAdminPinModal() ล้าง window.pendingNavTargetTab เป็น null ก่อนที่จะสั่ง switchTab ทำให้เมื่อคลิกเมนูที่ล็อคแล้วกรอกรหัสผ่าน เมนูจะไม่เปิดอัตโนมัติ (ต้องคลิกซ้ำ) จึงเก็บค่า pendingNavTab ไว้ก่อนปิด Modal\n2) กู้คืนไฟล์ js/data_history.js (219 KB) ในโฟลเดอร์เครื่องที่ถูกเขียนทับกลับเป็นไฟล์ตัดท้าย ให้ตรงกับเวอร์ชันสมบูรณ์บน GitHub และอัปเดต Cache Buster ?v=20261222_1556',
      details: '• js/app.js: เก็บ pendingNavTab = window.pendingNavTargetTab || pinExtraAction ก่อนเรียก closeAdminPinModal() เพื่อพาเข้าแท็บเป้าหมายทันทีหลังยืนยัน PIN 225588\n• js/data_history.js: กู้คืนโครงสร้างสมบูรณ์ (ไม่มี "... [truncated for diff preview]") และยืนยันการทำงานทั้งบน GitHub Pages และไฟล์ในเครื่อง\n• index.html: อัปเดต Cache Buster js/data_history.js และ js/app.js เป็น ?v=20261222_1556',
      sourceFile: 'คำสั่งผู้ใช้งาน (ไม่ได้ เหมือนเดิม)',
      author: 'ผู้ดูแลระบบ (System Admin)',
      impactLevel: 'วิกฤต'
    },
    {
      id: 'log_000_restore_data_history_tail_dec22',
      timestamp: '2026-12-22 15:48:00',
      timestampTh: '22 ธ.ค. 2569, 15:48 น.',
      type: 'EDIT',
      typeBadge: 'กู้คืนหน้าประวัติการนำเข้า & แก้ไขข้อมูล',
      badgeClass: 'badge-type-edit',
      title: 'แก้ไข SyntaxError ท้ายไฟล์ js/data_history.js และย้ายประวัติเก่าลง Archive ให้หน้าประวัติแสดงผลครบ 100%',
      targetSubject: 'เมนูประวัติการนำเข้า & แก้ไขข้อมูล (js/data_history.js, js/data_history_archive.js)',
      storageFile: 'js/data_history.js, js/data_history_archive.js, index.html',
      changeSummary: 'ย้ายบันทึกประวัติเก่า (ต.ค.-พ.ย. 69) ไปเก็บใน window.ARCHIVED_AUDIT_LOGS (js/data_history_archive.js) และกู้คืนฟังก์ชันเรนเดอร์หน้าประวัติ/แค็ตตาล็อก/Model View ท้ายไฟล์ js/data_history.js (ลดขนาดเหลือ ~214 KB ปลอดภัยจากการถูก Diff Truncation) พร้อมแก้จุดปิด Object ที่ขาดหาย และอัปเดตการ์ดสรุป KPI + ผัง Model View เป็นข้อมูล 22 ธ.ค. 2569 (1,205 รายการ WBS / เดือน พ.ย.)',
      details: '• สำรองไฟล์ที่เสียหายไว้ที่ scratch/data_history.bak_broken_truncated.js และ archive เดิมที่ scratch/data_history_archive.bak_before_dec22.js\n• คงบันทึกเดือน ธ.ค. 69 + โค้ดเรนเดอร์ทั้งหมดใน js/data_history.js และย้ายบันทึก พ.ย.-ต.ค. ไปรวมใน js/data_history_archive.js ครบถ้วนไม่ตกหล่น\n• อัปเดตการ์ดสรุป KPI ด้านบนและการ์ดผัง Model View ใน renderDataHistoryTab() จาก 25 พ.ย. 69 / 1,614 / เดือน ต.ค. เป็น 22 ธ.ค. 2569 / 1,205 งาน / เดือน พ.ย. (js/data_nov.js)\n• อัปเดต Cache Buster js/data_history.js ใน index.html เป็น ?v=20261222_1548',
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
              <div class="dh-stat-val">24 ธ.ค. 2569</div>
              <div class="dh-stat-label">นำเข้าข้อมูล WBS &amp; พัสดุล่าสุด</div>
              <div class="dh-stat-sub">1,205 รายการ WBS (ผสานไฟล์ 03, 04, 05, 06, 07, 08)</div>
            </div>
          </div>

          <div class="dh-stat-card">
            <div class="dh-stat-icon" style="background:rgba(245,158,11,0.15); color:#FBBF24;">🛠️</div>
            <div class="dh-stat-body">
              <div class="dh-stat-val">24 ธ.ค. 2569</div>
              <div class="dh-stat-label">แก้ไขข้อมูล / ตัวกรองล่าสุด</div>
              <div class="dh-stat-sub">อัปเดตไฟล์ 01 เดือน พ.ย. และไฟล์ 03-08 (1,205 งาน / 33,212 รายการพัสดุ)</div>
            </div>
          </div>

          <div class="dh-stat-card">
            <div class="dh-stat-icon" style="background:rgba(16,185,129,0.15); color:#34D399;">🗄️</div>
            <div class="dh-stat-body">
              <div class="dh-stat-val">${totalStorageFiles} แหล่งจัดเก็บ</div>
              <div class="dh-stat-label">ไฟล์จัดเก็บในระบบ (System Storage)</div>
              <div class="dh-stat-sub">js/data_wbs.js, js/data_nov.js, js/data_materials_07.js</div>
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
                    <div class="dh-node-title">WBS คงเหลือ (1,205 รายการ)</div>
                    <div class="dh-node-meta">นำเข้า: 22 ธ.ค. 69 • 68.8 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_04', 'source')">
                    <div class="dh-node-badge" style="background:#8B5CF6;">ไฟล์ 04</div>
                    <div class="dh-node-title">ZBUDR064 (%พัสดุ/สถานะ SAP)</div>
                    <div class="dh-node-meta">นำเข้า: 29 ธ.ค. 69 • 202.5 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_06', 'source')">
                    <div class="dh-node-badge" style="background:#F59E0B;">ไฟล์ 06</div>
                    <div class="dh-node-title">CN41 (มูลค่า AUC บาท)</div>
                    <div class="dh-node-meta">นำเข้า: 29 ธ.ค. 69 • 97.4 KB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_07', 'source')">
                    <div class="dh-node-badge" style="background:#0EA5E9;">ไฟล์ 07</div>
                    <div class="dh-node-title">CN52N พัสดุ (Mvt 281 / รหัส 1*)</div>
                    <div class="dh-node-meta">นำเข้า: 22 ธ.ค. 69 • 3.57 MB</div>
                  </div>
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_08', 'source')">
                    <div class="dh-node-badge" style="background:#10B981;">ไฟล์ 08</div>
                    <div class="dh-node-title">MB52 พัสดุคงเหลือ (SLoc 0021/0022)</div>
                    <div class="dh-node-meta">นำเข้า: 22 ธ.ค. 69 • 211.2 KB</div>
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
                  <div class="dh-flow-node" onclick="window.openModelViewModal('src_01_nov', 'source')">
                    <div class="dh-node-badge" style="background:#EC4899;">ไฟล์ 01</div>
                    <div class="dh-node-title">รายงาน AUC เดือน พ.ย. (ล่าสุด)</div>
                    <div class="dh-node-meta">นำเข้า: 22 ธ.ค. 69 • 43.8 KB</div>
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
                    <div class="dh-node-meta">1,205 รายการ WBS • 1.41 MB</div>
                  </div>
                  <div class="dh-flow-node storage-node" onclick="window.openModelViewModal('src_01_nov', 'source')">
                    <div class="dh-node-badge" style="background:#EC4899;">js/data_nov.js</div>
                    <div class="dh-node-title">window.AUC_DATA_NOV (พ.ย.)</div>
                    <div class="dh-node-meta">368 รายการ • 193.1 KB</div>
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
