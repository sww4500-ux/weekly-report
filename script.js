/**
 * 주간보고 시스템 - Script
 *
 * [중요] 아래 URL을 Google Apps Script 배포 URL로 교체하세요.
 */
const APPS_SCRIPT_URL = 'YOUR_APPS_SCRIPT_URL_HERE';
const ACCESS_CODE = 'schroders2026';

// ===== 비밀번호 잠금 =====
function checkPassword(e) {
  e.preventDefault();
  const input = document.getElementById('loginPassword').value;
  if (input === ACCESS_CODE) {
    document.getElementById('loginScreen').classList.add('hidden');
    sessionStorage.setItem('authenticated', 'true');
  } else {
    document.getElementById('loginError').style.display = 'block';
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginPassword').focus();
  }
  return false;
}

// ===== 초기화 =====
document.addEventListener('DOMContentLoaded', function () {
  // 세션 내 인증 유지
  if (sessionStorage.getItem('authenticated') === 'true') {
    document.getElementById('loginScreen').classList.add('hidden');
  }

  setDates();
  calcKPI();

  const form = document.getElementById('weeklyReportForm');
  if (form) {
    form.addEventListener('submit', handleSubmit);
  }
});

// ===== 날짜 자동 설정 =====
function setDates() {
  const today = new Date();
  const day = today.getDay();
  // 이번 주 월요일
  const monday = new Date(today);
  monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));
  // 이번 주 금요일
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);

  const fmt = (d) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

  const periodEl = document.getElementById('reportPeriod');
  if (periodEl) {
    periodEl.value = `${fmt(monday)} (${dayNames[monday.getDay()]}) ~ ${fmt(friday)} (${dayNames[friday.getDay()]})`;
  }

  const submitEl = document.getElementById('submitDate');
  if (submitEl) {
    submitEl.value = `${fmt(today)} (${dayNames[today.getDay()]})`;
  }
}

// ===== 동적 행 추가 =====
function addMeetingRow() {
  const tbody = document.querySelector('#meetingTable tbody');
  const rowNum = tbody.rows.length + 1;
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="row-num">${rowNum}</td>
    <td><input type="date" name="m_date"></td>
    <td>
      <select name="m_type">
        <option value="">선택</option>
        <option value="대면">대면</option>
        <option value="콜">콜</option>
        <option value="이메일">이메일</option>
        <option value="화상">화상</option>
      </select>
    </td>
    <td><input type="text" name="m_institution" placeholder="기관명"></td>
    <td><input type="text" name="m_contact" placeholder="담당자"></td>
    <td><input type="text" name="m_purpose" placeholder="목적"></td>
    <td><input type="text" name="m_result" placeholder="결과"></td>
    <td><button type="button" class="btn-remove" onclick="removeRow(this)">-</button></td>
  `;
  tbody.appendChild(tr);
}

function addDocRow() {
  const tbody = document.querySelector('#docTable tbody');
  const rowNum = tbody.rows.length + 1;
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="row-num">${rowNum}</td>
    <td><input type="text" name="d_institution" placeholder="기관명"></td>
    <td>
      <select name="d_type">
        <option value="">선택</option>
        <option value="제안서">제안서</option>
        <option value="피치북">피치북</option>
        <option value="DDQ">DDQ</option>
        <option value="RFP">RFP</option>
        <option value="기타">기타</option>
      </select>
    </td>
    <td>
      <select name="d_status">
        <option value="">선택</option>
        <option value="작성 중">작성 중</option>
        <option value="검토 중">검토 중</option>
        <option value="발송 완료">발송 완료</option>
      </select>
    </td>
    <td><input type="text" name="d_note" placeholder="비고"></td>
    <td><button type="button" class="btn-remove" onclick="removeRow(this)">-</button></td>
  `;
  tbody.appendChild(tr);
}

function addPipelineRow() {
  const tbody = document.querySelector('#pipelineTable tbody');
  const rowNum = tbody.rows.length + 1;
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="row-num">${rowNum}</td>
    <td><input type="text" name="p_institution" placeholder="기관명"></td>
    <td><input type="text" name="p_product" placeholder="상품/전략"></td>
    <td><input type="number" name="p_aum" placeholder="억 원" onchange="calcPipelineTotal()"></td>
    <td>
      <select name="p_stage">
        <option value="">선택</option>
        <option value="초기접촉">초기접촉</option>
        <option value="관심표명">관심표명</option>
        <option value="제안">제안</option>
        <option value="실사(DD)">실사(DD)</option>
        <option value="내부승인">내부승인</option>
        <option value="계약체결">계약체결</option>
      </select>
    </td>
    <td><input type="text" name="p_change" placeholder="변동사항"></td>
    <td><input type="month" name="p_closing"></td>
    <td><button type="button" class="btn-remove" onclick="removeRow(this)">-</button></td>
  `;
  tbody.appendChild(tr);
}

function removeRow(btn) {
  const tr = btn.closest('tr');
  const tbody = tr.parentElement;
  if (tbody.rows.length > 1) {
    tr.remove();
    renumberRows(tbody);
  }
}

function renumberRows(tbody) {
  Array.from(tbody.rows).forEach((row, i) => {
    const numCell = row.querySelector('.row-num');
    if (numCell) numCell.textContent = i + 1;
  });
}

// ===== KPI 자동 계산 =====
function calcKPI() {
  const meeting = parseInt(document.getElementById('kpi_meeting')?.value) || 0;
  const call = parseInt(document.getElementById('kpi_call')?.value) || 0;
  const newContact = parseInt(document.getElementById('kpi_newContact')?.value) || 0;

  const rateMeeting = Math.round((meeting / 3) * 100);
  const rateCall = Math.round((call / 10) * 100);
  const rateNewContact = Math.round((newContact / 1.5) * 100);

  setRate('rate_meeting', rateMeeting);
  setRate('rate_call', rateCall);
  setRate('rate_newContact', rateNewContact);

  // 가중 평균 (미팅 40%, 콜 30%, 신규 30%)
  const total = Math.round(rateMeeting * 0.4 + rateCall * 0.3 + rateNewContact * 0.3);
  const totalEl = document.getElementById('kpi_total');
  if (totalEl) {
    totalEl.textContent = total + '%';
    totalEl.style.color = total >= 80 ? '#27AE60' : total >= 60 ? '#F39C12' : '#E74C3C';
  }
}

function setRate(id, rate) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = rate + '%';
  el.className = 'center kpi-rate ' + (rate >= 80 ? 'good' : rate >= 60 ? 'warn' : 'bad');
}

// ===== 파이프라인 합계 =====
function calcPipelineTotal() {
  const inputs = document.querySelectorAll('#pipelineTable input[name="p_aum"]');
  let total = 0;
  inputs.forEach(input => { total += parseFloat(input.value) || 0; });
  const el = document.getElementById('pipelineTotal');
  if (el) el.textContent = total.toLocaleString();
}

// ===== 데이터 수집 =====
function collectFormData() {
  const data = {};

  data.author = document.getElementById('author')?.value || '';
  data.reportPeriod = document.getElementById('reportPeriod')?.value || '';
  data.submitDate = document.getElementById('submitDate')?.value || '';

  // KPI
  data.kpi_meeting = parseInt(document.getElementById('kpi_meeting')?.value) || 0;
  data.kpi_call = parseInt(document.getElementById('kpi_call')?.value) || 0;
  data.kpi_newContact = parseInt(document.getElementById('kpi_newContact')?.value) || 0;
  data.kpi_rfp = parseInt(document.getElementById('kpi_rfp')?.value) || 0;
  data.kpi_pipeline = parseInt(document.getElementById('kpi_pipeline')?.value) || 0;
  data.kpi_total = document.getElementById('kpi_total')?.textContent || '0%';

  // Pipeline total
  data.pipelineTotal = document.getElementById('pipelineTotal')?.textContent || '0';

  // Meetings
  data.meetings = [];
  const meetingRows = document.querySelectorAll('#meetingTable tbody tr');
  meetingRows.forEach(row => {
    const date = row.querySelector('input[name="m_date"]')?.value;
    const type = row.querySelector('select[name="m_type"]')?.value;
    const institution = row.querySelector('input[name="m_institution"]')?.value;
    if (date || type || institution) {
      data.meetings.push({
        date: date || '',
        type: type || '',
        institution: institution || '',
        contact: row.querySelector('input[name="m_contact"]')?.value || '',
        purpose: row.querySelector('input[name="m_purpose"]')?.value || '',
        result: row.querySelector('input[name="m_result"]')?.value || ''
      });
    }
  });

  // Pipelines
  data.pipelines = [];
  const pipeRows = document.querySelectorAll('#pipelineTable tbody tr');
  pipeRows.forEach(row => {
    const inst = row.querySelector('input[name="p_institution"]')?.value;
    if (inst) {
      data.pipelines.push({
        institution: inst,
        product: row.querySelector('input[name="p_product"]')?.value || '',
        aum: row.querySelector('input[name="p_aum"]')?.value || '',
        stage: row.querySelector('select[name="p_stage"]')?.value || '',
        change: row.querySelector('input[name="p_change"]')?.value || '',
        closing: row.querySelector('input[name="p_closing"]')?.value || ''
      });
    }
  });

  // Evaluation
  data.eval_good = document.getElementById('eval_good')?.value || '';
  data.eval_bad = document.getElementById('eval_bad')?.value || '';
  data.eval_improve = document.getElementById('eval_improve')?.value || '';

  // Next week plan
  data.nextWeekPlan = [];
  const days = ['mon', 'tue', 'wed', 'thu', 'fri'];
  const dayLabels = ['월', '화', '수', '목', '금'];
  days.forEach((d, i) => {
    const schedule = document.getElementById(`plan_${d}_schedule`)?.value;
    if (schedule) {
      data.nextWeekPlan.push({
        day: dayLabels[i],
        schedule: schedule,
        institution: document.getElementById(`plan_${d}_inst`)?.value || '',
        goal: document.getElementById(`plan_${d}_goal`)?.value || ''
      });
    }
  });

  // Goals
  data.nextGoal1 = document.getElementById('nextGoal1')?.value || '';
  data.nextGoal2 = document.getElementById('nextGoal2')?.value || '';
  data.nextGoal3 = document.getElementById('nextGoal3')?.value || '';

  // Issues
  data.issues = document.getElementById('issues')?.value || '';
  data.supportNeeded = document.getElementById('supportNeeded')?.value || '';

  return data;
}

// ===== 폼 제출 =====
async function handleSubmit(e) {
  e.preventDefault();

  const author = document.getElementById('author')?.value;
  if (!author) {
    alert('작성자를 입력해 주세요.');
    return;
  }

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = '제출 중...';

  const data = collectFormData();

  if (APPS_SCRIPT_URL === 'YOUR_APPS_SCRIPT_URL_HERE') {
    // Demo mode: Google Sheets 미연동 시
    console.log('제출 데이터:', JSON.stringify(data, null, 2));
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = '주간보고 제출';
      document.getElementById('successModal').style.display = 'flex';
    }, 1000);
    return;
  }

  try {
    const response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    btn.disabled = false;
    btn.textContent = '주간보고 제출';
    document.getElementById('successModal').style.display = 'flex';
  } catch (error) {
    console.error('제출 오류:', error);
    alert('제출 중 오류가 발생했습니다. 다시 시도해 주세요.');
    btn.disabled = false;
    btn.textContent = '주간보고 제출';
  }
}

function closeModal() {
  document.getElementById('successModal').style.display = 'none';
}

// ===== History Page =====
async function loadHistory() {
  const container = document.getElementById('historyContainer');
  if (!container) return;

  if (APPS_SCRIPT_URL === 'YOUR_APPS_SCRIPT_URL_HERE') {
    container.innerHTML = `
      <div class="empty-state">
        <p>Google Sheets 연동이 필요합니다</p>
        <p style="font-size:13px">apps-script.js의 설정 방법을 따라<br>Google Apps Script를 배포한 후<br>script.js의 APPS_SCRIPT_URL을 교체하세요.</p>
      </div>`;
    return;
  }

  container.innerHTML = '<div class="loading">불러오는 중...</div>';

  try {
    const response = await fetch(APPS_SCRIPT_URL);
    const data = await response.json();

    if (!data || data.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>제출된 보고가 없습니다</p></div>';
      return;
    }

    // 최신순 정렬
    data.reverse();

    container.innerHTML = data.map(item => {
      const kpiVal = parseInt(item.kpiTotal) || 0;
      const badgeClass = kpiVal >= 80 ? 'badge-good' : kpiVal >= 60 ? 'badge-warn' : 'badge-bad';
      const badgeText = kpiVal >= 80 ? '양호' : kpiVal >= 60 ? '주의' : '경고';

      return `
        <div class="history-card">
          <div class="history-header">
            <div>
              <span class="history-author">${item.author || '-'}</span>
              <span class="badge ${badgeClass}">${badgeText}</span>
            </div>
            <div>
              <div class="history-date">${item.reportPeriod || '-'}</div>
              <div class="history-date">제출: ${item.submitDate || '-'}</div>
            </div>
          </div>
          <div class="history-kpi">
            <div class="kpi-item">
              <div class="kpi-item-label">미팅(대면)</div>
              <div class="kpi-item-value">${item.meeting || 0}건</div>
            </div>
            <div class="kpi-item">
              <div class="kpi-item-label">콜/이메일</div>
              <div class="kpi-item-value">${item.call || 0}건</div>
            </div>
            <div class="kpi-item">
              <div class="kpi-item-label">신규접촉</div>
              <div class="kpi-item-value">${item.newContact || 0}건</div>
            </div>
            <div class="kpi-item">
              <div class="kpi-item-label">KPI 달성률</div>
              <div class="kpi-item-value" style="color:${kpiVal >= 80 ? '#27AE60' : kpiVal >= 60 ? '#F39C12' : '#E74C3C'}">${item.kpiTotal || '0%'}</div>
            </div>
            <div class="kpi-item">
              <div class="kpi-item-label">파이프라인</div>
              <div class="kpi-item-value">${item.pipelineTotal || 0}억</div>
            </div>
          </div>
        </div>`;
    }).join('');
  } catch (error) {
    console.error('이력 조회 오류:', error);
    container.innerHTML = '<div class="empty-state"><p>데이터를 불러올 수 없습니다</p></div>';
  }
}
