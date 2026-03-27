// ═══════════════════════════════════════════════════════════════════
//  LKY TIMEBOOK — Google Apps Script Backend
//  Bound to: "LKY Ticket Log" Google Sheet
//  Bi-weekly tip distribution; flat-fee tasks = 0.25 hrs, full share
// ═══════════════════════════════════════════════════════════════════

const TICKET_SHEET = 'Ticket Log';
const FLAT_FEE_HRS = 0.25;

// ── Utility exposed to client ────────────────────────────────────────
function getSpreadsheetUrl() {
  return SpreadsheetApp.getActiveSpreadsheet().getUrl();
}

// ── PIN Authentication ────────────────────────────────────────────────
// PINs are stored server-side in Script Properties — never visible in HTML.
//
// TO SET PINS: open Apps Script editor, select each function below from
// the function dropdown, and click ▶ Run once:
//
//   SETUP_TechPin()      ← set PIN for all technician tablets
//   SETUP_ManagerPin()   ← set separate PIN for payroll manager page
//
// Change anytime without redeployment. No page reload needed on tablets.

function setTechPin(pin) {
  PropertiesService.getScriptProperties().setProperty('TECH_PIN', String(pin));
  Logger.log('Tech PIN set to: ' + pin);
}

function setManagerPin(pin) {
  PropertiesService.getScriptProperties().setProperty('MANAGER_PIN', String(pin));
  Logger.log('Manager PIN set to: ' + pin);
}

// ── ONE-TIME PIN SETUP HELPERS ────────────────────────────────────────
// These are the functions to run from the editor.
// 1. Edit the PIN value inside the quotes below
// 2. Select the function name from the dropdown at the top
// 3. Click ▶ Run — done. You can change them anytime the same way.

function SETUP_TechPin() {
  // ↓ Replace YOUR_PIN_HERE with your chosen tech PIN, then click Run
  setTechPin('YOUR_PIN_HERE');
}

function SETUP_ManagerPin() {
  // ↓ Replace YOUR_PIN_HERE with your chosen manager PIN, then click Run
  setManagerPin('YOUR_PIN_HERE');
}

function checkPin(pin, type) {
  var key    = (type === 'manager') ? 'MANAGER_PIN' : 'TECH_PIN';
  var stored = PropertiesService.getScriptProperties().getProperty(key);
  if (!stored) return { ok: true };          // no PIN set yet — allow through
  return { ok: (String(pin) === stored) };
}

// ── Page Router ──────────────────────────────────────────────────────
function doGet(e) {
  const page  = (e && e.parameter && e.parameter.page) || 'index';
  const isPayroll = page === 'payroll';
  return HtmlService
    .createHtmlOutputFromFile(isPayroll ? 'Payroll' : 'Index')
    .setTitle(isPayroll ? 'LKY – Payroll Manager' : 'Lice Knowing You – Timebook')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ── Sheet Bootstrap ──────────────────────────────────────────────────
function getTicketSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh   = ss.getSheetByName(TICKET_SHEET);
  if (!sh) {
    sh = ss.insertSheet(TICKET_SHEET);
    const hdr = [
      'Ticket ID','Saved At','Date',
      'Client Name','Client Email','Client Phone','Address',
      'Tech','Task Label','Flat Fee','Hours','Rate','Line Total',
      'Ticket Subtotal','Fee %','Fee $','Grand Total'
    ];
    sh.appendRow(hdr);
    const hr = sh.getRange(1, 1, 1, hdr.length);
    hr.setFontWeight('bold')
      .setBackground('#1a5276')
      .setFontColor('#ffffff')
      .setHorizontalAlignment('center');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 220);  // Ticket ID
    sh.setColumnWidth(2, 160);  // Saved At
    sh.setColumnWidth(3, 100);  // Date
    sh.setColumnWidth(4, 160);  // Client Name
    sh.setColumnWidth(5, 200);  // Email
    sh.setColumnWidth(6, 130);  // Phone
    sh.setColumnWidth(7, 200);  // Address
    sh.setColumnWidth(8, 110);  // Tech
    sh.setColumnWidth(9, 200);  // Task Label
    sh.setColumnWidth(10, 80);  // Flat Fee
    sh.setColumnWidth(11, 70);  // Hours
    sh.setColumnWidth(12, 80);  // Rate
    sh.setColumnWidth(13, 90);  // Line Total
    sh.setColumnWidth(14, 120); // Subtotal
    sh.setColumnWidth(15, 70);  // Fee %
    sh.setColumnWidth(16, 80);  // Fee $
    sh.setColumnWidth(17, 100); // Grand Total
  }
  return sh;
}

// ── Save Ticket ──────────────────────────────────────────────────────
// Called from client; t = ticket object (see Index.html snapshotForm)
function saveTicket(t) {
  try {
    const sh    = getTicketSheet();
    const id    = t.id || Utilities.getUuid();
    const stamp = new Date();

    (t.rows || []).forEach(function(r) {
      const flat   = !!r.flat;
      const hrs    = flat ? FLAT_FEE_HRS : (parseFloat(r.hours) || 0);
      const rate   = parseFloat(r.rate)  || 0;
      const lTotal = flat ? rate : parseFloat(r.lineTotal) || (hrs * rate);
      sh.appendRow([
        id,
        stamp,
        t.date          || '',
        t.clientName    || '',
        t.clientEmail   || '',
        t.clientPhone   || '',
        t.address       || '',
        r.tech          || '',
        r.taskLabel     || '',
        flat,
        hrs,
        rate,
        lTotal,
        parseFloat(t.subtotal)   || 0,
        parseFloat(t.feePct)     || 0,
        parseFloat(t.feeAmount)  || 0,
        parseFloat(t.grandTotal) || 0
      ]);
    });

    return { ok: true, id: id };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// ── Load Ticket List ─────────────────────────────────────────────────
// Returns array of ticket objects grouped by Ticket ID, newest first.
// Pass no arguments for all tickets, or ISO date strings to filter.
function listTickets(startDate, endDate) {
  const sh   = getTicketSheet();
  const data = sh.getDataRange().getValues();
  if (data.length < 2) return [];

  var tStart = startDate ? new Date(startDate) : null;
  var tEnd   = endDate   ? new Date(endDate)   : null;
  if (tEnd) tEnd.setHours(23, 59, 59);

  var map = {};
  for (var i = 1; i < data.length; i++) {
    var r  = data[i];
    var id = r[0];
    if (!id) continue;

    var d = r[2] instanceof Date ? r[2] : new Date(r[2]);
    if (tStart && d < tStart) continue;
    if (tEnd   && d > tEnd)   continue;

    if (!map[id]) {
      map[id] = {
        id:          id,
        savedAt:     r[1] instanceof Date ? r[1].toISOString() : r[1],
        date:        r[2] instanceof Date ? r[2].toLocaleDateString('en-CA') : r[2],
        clientName:  r[3],
        clientEmail: r[4],
        clientPhone: r[5],
        address:     r[6],
        subtotal:    r[13],
        feePct:      r[14],
        feeAmount:   r[15],
        grandTotal:  r[16],
        rows:        []
      };
    }
    map[id].rows.push({
      tech:      r[7],
      taskLabel: r[8],
      flat:      r[9],
      hours:     r[10],
      rate:      r[11],
      lineTotal: r[12]
    });
  }

  return Object.values(map).sort(function(a, b) {
    return new Date(b.date) - new Date(a.date);
  });
}

// ── Generate Payroll Report ──────────────────────────────────────────
// Creates a new sheet in this workbook with the tip breakdown.
// startDate / endDate: 'YYYY-MM-DD' strings (inclusive).
function generatePayrollReport(startDate, endDate) {
  var tickets = listTickets(startDate, endDate);
  if (!tickets.length) {
    return { ok: false, error: 'No tickets found for that date range.' };
  }

  // ── Tip calculation ────────────────────────────────────────────────
  // Flat-fee line items: tech gets 100% of that line's fee share.
  // Hourly line items: fee distributed by proportion of hours worked.
  var techMap = {};  // { name: { tips: 0, hours: 0 } }

  tickets.forEach(function(t) {
    var feeAmt  = parseFloat(t.feeAmount) || 0;
    var sub     = parseFloat(t.subtotal)  || 0;
    if (sub === 0 || feeAmt === 0) return;

    var flatRows   = (t.rows || []).filter(function(r) { return r.flat; });
    var hourlyRows = (t.rows || []).filter(function(r) { return !r.flat; });

    var flatRev    = flatRows.reduce(function(s, r) { return s + (parseFloat(r.lineTotal) || 0); }, 0);
    var hourlyRev  = sub - flatRev;
    var flatFee    = feeAmt * (flatRev   / sub);
    var hourlyFee  = feeAmt * (hourlyRev / sub);
    var totalHours = hourlyRows.reduce(function(s, r) { return s + (parseFloat(r.hours) || 0); }, 0);

    // Flat-fee rows — tech gets full proportional share of flat revenue fee
    flatRows.forEach(function(r) {
      var tech    = r.tech || 'Unknown';
      var lineRev = parseFloat(r.lineTotal) || 0;
      var tip     = flatRev > 0 ? flatFee * (lineRev / flatRev) : 0;
      if (!techMap[tech]) techMap[tech] = { tips: 0, hours: 0 };
      techMap[tech].tips  += tip;
      techMap[tech].hours += FLAT_FEE_HRS;
    });

    // Hourly rows — proportional by hours worked
    if (totalHours > 0) {
      hourlyRows.forEach(function(r) {
        var tech = r.tech || 'Unknown';
        var hrs  = parseFloat(r.hours) || 0;
        var tip  = hourlyFee * (hrs / totalHours);
        if (!techMap[tech]) techMap[tech] = { tips: 0, hours: 0 };
        techMap[tech].tips  += tip;
        techMap[tech].hours += hrs;
      });
    }
  });

  // ── Build report sheet ─────────────────────────────────────────────
  var ss      = SpreadsheetApp.getActiveSpreadsheet();
  var tabName = 'Tips ' + startDate + ' to ' + endDate;
  var old     = ss.getSheetByName(tabName);
  if (old) ss.deleteSheet(old);
  var rsh = ss.insertSheet(tabName);

  var GREEN    = '#1a5276';
  var WHITE    = '#ffffff';
  var LTGREEN  = '#d6eaf8';

  // Title block
  rsh.getRange(1,1).setValue('Lice Knowing You')
     .setFontSize(16).setFontWeight('bold').setFontColor(GREEN);
  rsh.getRange(2,1).setValue('Technician Tip Report')
     .setFontSize(12).setFontColor('#555');
  rsh.getRange(3,1).setValue('Pay Period: ' + startDate + '  →  ' + endDate)
     .setFontSize(11);
  rsh.getRange(4,1).setValue('Generated: ' + new Date().toLocaleString())
     .setFontSize(9).setFontStyle('italic').setFontColor('#888');

  // Column headers (row 6)
  var cols = ['Technician', 'Client Hours', 'Tips Earned'];
  var hdrRange = rsh.getRange(6, 1, 1, cols.length);
  hdrRange.setValues([cols])
    .setFontWeight('bold')
    .setBackground(GREEN)
    .setFontColor(WHITE)
    .setHorizontalAlignment('center');

  // Data rows
  var techs   = Object.entries(techMap).sort(function(a,b){ return a[0].localeCompare(b[0]); });
  var dataRow = 7;
  techs.forEach(function(entry, idx) {
    var name = entry[0];
    var d    = entry[1];
    var row  = dataRow + idx;
    var bg   = idx % 2 === 0 ? '#ffffff' : LTGREEN;
    rsh.getRange(row, 1).setValue(name);
    rsh.getRange(row, 2).setValue(Math.round(d.hours * 100) / 100).setNumberFormat('0.00');
    rsh.getRange(row, 3).setValue(d.tips).setNumberFormat('$#,##0.00');
    rsh.getRange(row, 1, 1, 3).setBackground(bg);
  });

  // Totals row
  var totRow = dataRow + techs.length;
  rsh.getRange(totRow, 1, 1, 3).setBackground('#d5d8dc').setFontWeight('bold');
  rsh.getRange(totRow, 1).setValue('TOTALS');
  rsh.getRange(totRow, 2).setFormula('=SUM(B' + dataRow + ':B' + (totRow-1) + ')').setNumberFormat('0.00');
  rsh.getRange(totRow, 3).setFormula('=SUM(C' + dataRow + ':C' + (totRow-1) + ')').setNumberFormat('$#,##0.00');

  // Summary block
  var sumRow   = totRow + 2;
  var totalFee = tickets.reduce(function(s,t){ return s + (parseFloat(t.feeAmount)||0); }, 0);
  rsh.getRange(sumRow,   1).setValue('Total Tickets:').setFontWeight('bold');
  rsh.getRange(sumRow,   2).setValue(tickets.length);
  rsh.getRange(sumRow+1, 1).setValue('Total Service Fees:').setFontWeight('bold');
  rsh.getRange(sumRow+1, 2).setValue(totalFee).setNumberFormat('$#,##0.00');

  // Column widths & borders
  rsh.setColumnWidth(1, 200);
  rsh.setColumnWidth(2, 140);
  rsh.setColumnWidth(3, 150);
  rsh.getRange(6, 1, totRow - 5, 3)
     .setBorder(true, true, true, true, true, true, '#aaaaaa', SpreadsheetApp.BorderStyle.SOLID);

  // Return summary to client
  var result = {};
  techs.forEach(function(e){ result[e[0]] = { tips: e[1].tips, hours: e[1].hours }; });
  return { ok: true, sheetName: tabName, techs: result, ticketCount: tickets.length };
}
