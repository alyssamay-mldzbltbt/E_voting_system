// ════════════════════════════════════════════════
//  E-VOTING SYSTEM — script.js
// ════════════════════════════════════════════════

// ── DATA: Candidates ──
const CANDIDATES = {
  president: [
    { id: 'p1', name: 'Alexandra Reyes', party: 'Progressive Alliance', color: 'color-a', initials: 'AR' },
    { id: 'p2', name: 'Marcus Chen',     party: 'National Unity Party', color: 'color-b', initials: 'MC' },
    { id: 'p3', name: 'Sofia Delgado',   party: 'Citizens First',       color: 'color-c', initials: 'SD' },
  ],
  vicepresident: [
    { id: 'vp1', name: 'James Okonkwo',   party: 'Progressive Alliance', color: 'color-d', initials: 'JO' },
    { id: 'vp2', name: 'Elena Vasquez',   party: 'National Unity Party', color: 'color-e', initials: 'EV' },
    { id: 'vp3', name: 'Daniel Torres',   party: 'Citizens First',       color: 'color-f', initials: 'DT' },
  ],
  secretary: [
    { id: 's1', name: 'Priya Nair',       party: 'Progressive Alliance', color: 'color-b', initials: 'PN' },
    { id: 's2', name: 'Robert Kim',       party: 'National Unity Party', color: 'color-a', initials: 'RK' },
    { id: 's3', name: 'Laura Fernandez',  party: 'Citizens First',       color: 'color-c', initials: 'LF' },
  ],
};

const POSITIONS = [
  { key: 'president',     label: 'President',      icon: '🏛️' },
  { key: 'vicepresident', label: 'Vice President',  icon: '⚖️' },
  { key: 'secretary',     label: 'Secretary',       icon: '📋' },
];

const DEMO_VOTERS = ['V001', 'V002', 'V003', 'V004', 'V005', 'V006', 'V007', 'V008', 'V009', 'V010'];
const ADMIN_PASSWORD = 'admin123';

// ── STORAGE HELPERS ──
function getVotedVoters()   { return JSON.parse(localStorage.getItem('evs_voted_voters') || '[]'); }
function getVoteData()      { return JSON.parse(localStorage.getItem('evs_vote_data') || '{}'); }
function getRegisteredVoters() { return JSON.parse(localStorage.getItem('evs_registered_voters') || JSON.stringify(DEMO_VOTERS)); }

function saveVotedVoters(v) { localStorage.setItem('evs_voted_voters', JSON.stringify(v)); }
function saveVoteData(d)    { localStorage.setItem('evs_vote_data', JSON.stringify(d)); }

function hasVoted(voterId) { return getVotedVoters().includes(voterId.trim().toUpperCase()); }

function isRegistered(voterId) {
  const all = getRegisteredVoters().map(v => v.toUpperCase());
  return all.includes(voterId.trim().toUpperCase());
}

function recordVote(voterId, votes) {
  const voted = getVotedVoters();
  voted.push(voterId.trim().toUpperCase());
  saveVotedVoters(voted);

  const data = getVoteData();
  for (const [position, candidateId] of Object.entries(votes)) {
    if (!data[position]) data[position] = {};
    data[position][candidateId] = (data[position][candidateId] || 0) + 1;
  }
  saveVoteData(data);
}

function resetElection() {
  localStorage.removeItem('evs_voted_voters');
  localStorage.removeItem('evs_vote_data');
}

// ══════════════════════════════════════
//  LOGIN PAGE
// ══════════════════════════════════════
function initLoginPage() {
  const form    = document.getElementById('loginForm');
  const alertEl = document.getElementById('loginAlert');
  if (!form) return;

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    const id = document.getElementById('voterId').value.trim().toUpperCase();
    alertEl.className = 'alert';

    if (!id) {
      showAlert(alertEl, 'error', 'Please enter your Voter ID.');
      return;
    }
    if (!isRegistered(id)) {
      showAlert(alertEl, 'error', 'Voter ID not found in the registry. Please check and try again.');
      return;
    }
    if (hasVoted(id)) {
      showAlert(alertEl, 'error', 'This Voter ID has already cast a ballot in this election.');
      return;
    }
    sessionStorage.setItem('evs_current_voter', id);
    window.location.href = 'vote.html';
  });

  // Demo IDs click-to-fill
  document.querySelectorAll('.demo-id').forEach(el => {
    el.addEventListener('click', function() {
      document.getElementById('voterId').value = this.dataset.id;
      document.getElementById('voterId').focus();
    });
  });
}

// ══════════════════════════════════════
//  VOTE PAGE
// ══════════════════════════════════════
let currentSelections = {};
let currentVoterId = '';

function initVotePage() {
  const container = document.getElementById('votingContainer');
  if (!container) return;

  const voter = sessionStorage.getItem('evs_current_voter');
  if (!voter) { window.location.href = 'index.html'; return; }
  currentVoterId = voter;

  document.getElementById('voterBadge').textContent = 'Voter: ' + voter;
  renderVotingForm();
  updateProgress();

  document.getElementById('submitVoteBtn').addEventListener('click', openConfirmModal);
  document.getElementById('cancelVoteBtn').addEventListener('click', function() {
    if (confirm('Cancel voting and return to login?')) {
      sessionStorage.clear();
      window.location.href = 'index.html';
    }
  });
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('modalConfirm').addEventListener('click', submitVote);
  document.getElementById('logoutBtn').addEventListener('click', function() {
    sessionStorage.clear();
    window.location.href = 'index.html';
  });
}

function renderVotingForm() {
  const container = document.getElementById('votingContainer');
  container.innerHTML = '';

  POSITIONS.forEach(pos => {
    const section = document.createElement('div');
    section.className = 'position-section';
    section.innerHTML = `
      <div class="position-heading">
        <div class="position-icon">${pos.icon}</div>
        <div>
          <div class="position-name">${pos.label}</div>
          <div class="position-sub">Select one candidate</div>
        </div>
      </div>
      <div class="candidates-grid" id="grid-${pos.key}"></div>
    `;
    container.appendChild(section);

    const grid = document.getElementById('grid-' + pos.key);
    CANDIDATES[pos.key].forEach(candidate => {
      const card = createCandidateCard(candidate, pos.key);
      grid.appendChild(card);
    });
  });
}

function createCandidateCard(candidate, position) {
  const card = document.createElement('div');
  card.className = 'candidate-card';
  card.dataset.candidateId = candidate.id;
  card.dataset.position = position;
  card.innerHTML = `
    <div class="check-badge">✓</div>
    <div class="candidate-photo ${candidate.color}">${candidate.initials}</div>
    <div class="candidate-name">${candidate.name}</div>
    <div class="candidate-party">${candidate.party}</div>
  `;
  card.addEventListener('click', function() {
    selectCandidate(position, candidate.id);
  });
  return card;
}

function selectCandidate(position, candidateId) {
  currentSelections[position] = candidateId;
  document.querySelectorAll(`.candidate-card[data-position="${position}"]`).forEach(c => {
    c.classList.toggle('selected', c.dataset.candidateId === candidateId);
  });
  updateProgress();
}

function updateProgress() {
  const total    = POSITIONS.length;
  const selected = Object.keys(currentSelections).length;
  const pct      = (selected / total) * 100;
  const fill = document.getElementById('progressFill');
  const label = document.getElementById('progressLabel');
  if (fill)  fill.style.width = pct + '%';
  if (label) label.textContent = selected + ' of ' + total + ' positions selected';
}

function openConfirmModal() {
  const total    = POSITIONS.length;
  const selected = Object.keys(currentSelections).length;

  if (selected < total) {
    const missing = POSITIONS.filter(p => !currentSelections[p.key]).map(p => p.label).join(', ');
    alert('Please select a candidate for: ' + missing);
    return;
  }

  // Build summary
  const summaryEl = document.getElementById('voteSummary');
  summaryEl.innerHTML = '';
  POSITIONS.forEach(pos => {
    const cid  = currentSelections[pos.key];
    const cand = CANDIDATES[pos.key].find(c => c.id === cid);
    const row  = document.createElement('div');
    row.className = 'summary-row';
    row.innerHTML = `<span class="position">${pos.label}</span><span class="candidate">${cand ? cand.name : '—'}</span>`;
    summaryEl.appendChild(row);
  });

  document.getElementById('confirmModal').classList.add('active');
}

function closeModal() {
  document.getElementById('confirmModal').classList.remove('active');
}

function submitVote() {
  recordVote(currentVoterId, currentSelections);
  closeModal();
  showSuccessPage();
}

function showSuccessPage() {
  const successDiv = document.getElementById('successPage');
  const mainDiv    = document.getElementById('mainVotePage');
  mainDiv.classList.add('hidden');
  successDiv.classList.remove('hidden');

  // receipt
  const receiptEl = document.getElementById('receiptRows');
  receiptEl.innerHTML = `<div class="receipt-row"><span>Voter ID</span><span>${currentVoterId}</span></div>
    <div class="receipt-row"><span>Time</span><span>${new Date().toLocaleString()}</span></div>`;
  POSITIONS.forEach(pos => {
    const cid  = currentSelections[pos.key];
    const cand = CANDIDATES[pos.key].find(c => c.id === cid);
    receiptEl.innerHTML += `<div class="receipt-row"><span>${pos.label}</span><span>${cand ? cand.name : '—'}</span></div>`;
  });
  sessionStorage.removeItem('evs_current_voter');
}

// ══════════════════════════════════════
//  ADMIN PAGE
// ══════════════════════════════════════
function initAdminPage() {
  const loginSection  = document.getElementById('adminLogin');
  const dashSection   = document.getElementById('adminDash');
  if (!loginSection) return;

  document.getElementById('adminLoginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const pw = document.getElementById('adminPassword').value;
    const alertEl = document.getElementById('adminLoginAlert');
    if (pw === ADMIN_PASSWORD) {
      loginSection.classList.add('hidden');
      dashSection.classList.remove('hidden');
      renderAdminDashboard();
    } else {
      showAlert(alertEl, 'error', 'Incorrect password. Please try again.');
    }
  });

  document.getElementById('resetBtn').addEventListener('click', function() {
    if (confirm('⚠️ Are you sure you want to RESET all election data? This cannot be undone.')) {
      resetElection();
      renderAdminDashboard();
      alert('Election data has been reset successfully.');
    }
  });

  document.getElementById('adminLogoutBtn').addEventListener('click', function() {
    loginSection.classList.remove('hidden');
    dashSection.classList.add('hidden');
    document.getElementById('adminPassword').value = '';
  });
}

function renderAdminDashboard() {
  const voteData  = getVoteData();
  const votedList = getVotedVoters();
  const total     = votedList.length;
  const registered = getRegisteredVoters().length;

  document.getElementById('statTotal').textContent    = total;
  document.getElementById('statRegistered').textContent = registered;
  document.getElementById('statTurnout').textContent  = registered > 0 ? Math.round((total / registered) * 100) + '%' : '0%';

  renderResultCards(voteData, total);
  renderVotersTable(votedList);
  renderCharts(voteData);
}

function renderResultCards(voteData, totalVotes) {
  const container = document.getElementById('resultCards');
  container.innerHTML = '';

  POSITIONS.forEach(pos => {
    const card = document.createElement('div');
    card.className = 'result-card';
    const posVotes = voteData[pos.key] || {};
    const maxVotes = Math.max(...CANDIDATES[pos.key].map(c => posVotes[c.id] || 0), 1);
    const leadId   = CANDIDATES[pos.key].reduce((best, c) => (posVotes[c.id] || 0) > (posVotes[best.id] || 0) ? c : best).id;

    card.innerHTML = `
      <div class="result-card-header">
        <span class="result-pos-badge">${pos.label}</span>
      </div>
    `;
    CANDIDATES[pos.key].forEach(cand => {
      const votes   = posVotes[cand.id] || 0;
      const pct     = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
      const leading = cand.id === leadId && votes > 0;
      card.innerHTML += `
        <div class="result-row">
          <div class="result-avatar ${cand.color}">${cand.initials}</div>
          <div class="result-info">
            <div class="result-name">${cand.name}</div>
            <div class="result-bar-wrap">
              <div class="result-bar ${leading ? 'leading' : ''}" style="width:${Math.round((votes/maxVotes)*100)}%"></div>
            </div>
          </div>
          <div class="result-count">${votes}</div>
        </div>
      `;
    });
    container.appendChild(card);
  });
}

function renderVotersTable(votedList) {
  const tbody = document.getElementById('votersTableBody');
  tbody.innerHTML = '';
  if (!votedList.length) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-light);padding:2rem">No votes cast yet.</td></tr>';
    return;
  }
  votedList.forEach((id, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${i + 1}</td><td>${id}</td><td><span style="color:var(--success);font-weight:600">✓ Vote Cast</span></td>`;
    tbody.appendChild(tr);
  });
}

function renderCharts(voteData) {
  if (typeof Chart === 'undefined') return;

  POSITIONS.forEach(pos => {
    const canvasId = 'chart-' + pos.key;
    const canvas   = document.getElementById(canvasId);
    if (!canvas) return;

    const posVotes = voteData[pos.key] || {};
    const labels   = CANDIDATES[pos.key].map(c => c.name);
    const data     = CANDIDATES[pos.key].map(c => posVotes[c.id] || 0);
    const colors   = ['#0a1628', '#c9a84c', '#2d7d4f'];

    if (canvas._chartInstance) canvas._chartInstance.destroy();

    canvas._chartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Votes',
          data,
          backgroundColor: colors,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ' ' + ctx.raw + ' votes' } }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, font: { family: 'DM Sans' } },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          x: {
            ticks: { font: { family: 'DM Sans', size: 11 } },
            grid: { display: false }
          }
        }
      }
    });
  });
}

// ── UTILS ──
function showAlert(el, type, msg) {
  el.textContent = msg;
  el.className   = 'alert alert-' + type + ' show';
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', function() {
  const path = window.location.pathname;
  if (path.includes('vote.html'))  initVotePage();
  else if (path.includes('admin.html')) initAdminPage();
  else initLoginPage();
});
