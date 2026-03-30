// ── Config ──
const API_URL = 'https://sac-red-phishguard.hf.space/analyze';

// ── State ──
let lastEmailId = null;
let bannerInjected = false;

// ── Main: watch Gmail for email opens ──
function watchForEmailOpen() {
  const observer = new MutationObserver(() => {
    // Stop observing if extension context is gone (e.g. after reload/update)
    if (!chrome?.runtime?.id) {
      observer.disconnect();
      return;
    }
    const emailId = getCurrentEmailId();
    if (emailId && emailId !== lastEmailId) {
      lastEmailId = emailId;
      bannerInjected = false;
      setTimeout(() => analyzeCurrentEmail(), 1500);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// ── Get unique email ID from Gmail URL ──
function getCurrentEmailId() {
  const match = window.location.hash.match(/#(?:inbox|sent|spam)\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

// ── Read email content from Gmail DOM ──
function getEmailContent() {
  const parts = [];

  const subject = document.querySelector('h2.hP');
  if (subject) parts.push('Subject: ' + subject.innerText);

  const sender = document.querySelector('.gD');
  if (sender) {
    parts.push('From: ' + (sender.getAttribute('name') || '') +
               ' <' + (sender.getAttribute('email') || '') + '>');
  }

  const body = document.querySelector('.a3s.aiL');
  if (body) parts.push(body.innerText);

  return parts.join('\n\n');
}

// ── Inject banner into Gmail UI ──
function injectBanner(result) {
  const existing = document.getElementById('phishguard-banner');
  if (existing) existing.remove();

  const colors = {
    green:  { bg: '#052e16', border: '#166534', text: '#4ade80' },
    yellow: { bg: '#1c1a05', border: '#854d0e', text: '#facc15' },
    orange: { bg: '#1c0f05', border: '#9a3412', text: '#fb923c' },
    red:    { bg: '#1c0505', border: '#991b1b', text: '#f87171' },
  };

  const c = colors[result.color] || colors.orange;

  const banner = document.createElement('div');
  banner.id = 'phishguard-banner';
  banner.style.cssText = `
    position: fixed;
    top: 16px; right: 16px; z-index: 99999;
    background: ${c.bg}; border: 1px solid ${c.border};
    border-radius: 4px; padding: 12px 16px;
    font-family: 'IBM Plex Mono', monospace; font-size: 12px;
    min-width: 280px; max-width: 340px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.4);
  `;

  // Header
  const header = document.createElement('div');
  header.style.cssText = 'display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;';

  const title = document.createElement('span');
  title.style.cssText = 'color:#00e5ff; font-size:10px; letter-spacing:0.15em;';
  title.textContent = '🛡 PHISHGUARD';

  const closeBtn = document.createElement('button');
  closeBtn.style.cssText = 'background:none; border:none; color:#555; cursor:pointer; font-size:14px; padding:0;';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => banner.remove());

  header.appendChild(title);
  header.appendChild(closeBtn);

  // Verdict
  const verdict = document.createElement('div');
  verdict.style.cssText = `color:${c.text}; font-size:15px; font-weight:700; letter-spacing:0.05em; margin-bottom:4px;`;
  verdict.textContent = result.verdict;

  // Score
  const score = document.createElement('div');
  score.style.cssText = 'color:#888; font-size:11px; margin-bottom:8px;';
  score.textContent = `Risk score: ${result.score}/100`;

  // Top 2 signals — prefer rule-based ones
  const signals = document.createElement('div');
  signals.style.cssText = 'color:#666; font-size:10px; line-height:1.6;';
  const topSignals = result.reasons
    .filter(r => !r.startsWith('🤖') && !r.startsWith('🧠'))
    .slice(0, 2);
  const displaySignals = topSignals.length > 0 ? topSignals : result.reasons.slice(0, 2);
  signals.innerHTML = displaySignals.map(r =>
    '· ' + r.replace(/^[\u{1F000}-\u{1FFFF}⚠🔗📧🤖🧠·]\uFE0F?\s*/u, '')
  ).join('<br>');

  // Hint
  const hint = document.createElement('div');
  hint.style.cssText = `margin-top:8px; padding-top:8px; border-top:1px solid ${c.border}; color:#4a6080; font-size:10px;`;
  hint.textContent = 'Click the PhishGuard icon to chat with AI →';

  banner.appendChild(header);
  banner.appendChild(verdict);
  banner.appendChild(score);
  if (displaySignals.length > 0) banner.appendChild(signals);
  banner.appendChild(hint);

  document.body.appendChild(banner);

  // Auto-dismiss after 10 seconds
  setTimeout(() => banner.remove(), 10000);
}

// ── Analyze the current open email ──
async function analyzeCurrentEmail() {
  if (bannerInjected) return;

  // Check if extension is enabled
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get(['enabled'], (data) => {
      if (data.enabled === false) return;
      runAnalysis();
    });
  } else {
    runAnalysis();
  }
}

async function runAnalysis() {
  const emailText = getEmailContent();
  if (!emailText || emailText.length < 50) return;

  showLoadingBanner();

  // Warm-up message after 5 seconds
  const warmupTimer = setTimeout(() => {
    const status = document.getElementById('phishguard-status');
    if (status) {
      status.innerHTML = `
        <div>Waking up server...</div>
        <div style="font-size:10px; color:#2a3a55; margin-top:4px;">First request may take ~30 seconds</div>
      `;
    }
  }, 5000);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailText })
    });

    const result = await response.json();
    bannerInjected = true;

    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ lastResult: result, lastEmail: emailText });
    }

    injectBanner(result);

  } catch (err) {
    // Silently ignore invalidated context — means extension was reloaded
    if (err.message && err.message.includes('Extension context invalidated')) {
      return;
    }
    console.error('PhishGuard error:', err);
    removeBanner();
  } finally {
    clearTimeout(warmupTimer);
  }
}

function showLoadingBanner() {
  const existing = document.getElementById('phishguard-banner');
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'phishguard-banner';
  banner.style.cssText = `
    position: fixed; top: 16px; right: 16px; z-index: 99999;
    background: #080d18; border: 1px solid #1a2540;
    border-radius: 4px; padding: 12px 16px;
    font-family: monospace; font-size: 12px;
    color: #4a6080; box-shadow: 0 4px 20px rgba(0,0,0,0.4);
    min-width: 260px;
  `;

  const title = document.createElement('span');
  title.style.color = '#00e5ff';
  title.textContent = '🛡 PHISHGUARD  ';

  const status = document.createElement('span');
  status.id = 'phishguard-status';
  status.textContent = 'Scanning email...';

  banner.appendChild(title);
  banner.appendChild(status);
  document.body.appendChild(banner);
}

function removeBanner() {
  const el = document.getElementById('phishguard-banner');
  if (el) el.remove();
}

// ── Start watching ──
watchForEmailOpen();