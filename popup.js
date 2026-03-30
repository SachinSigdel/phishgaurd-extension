const CHAT_URL = 'https://sac-red-phishguard.hf.space/chat';
let chatHistory = [];

// ── Signal helpers ──
function getSigType(t) {
  if (t.startsWith('🤖')) return 'ml';
  if (t.startsWith('🧠')) return 'ai';
  return 'rule';
}

function getSigTag(type) {
  if (type === 'ml') return '<span class="sig-tag t-ml">ML</span>';
  if (type === 'ai') return '<span class="sig-tag t-ai">LLM</span>';
  return '<span class="sig-tag t-rule">Rule</span>';
}

// ── Chat helpers ──
function appendMessage(role, text) {
  const container = document.getElementById('chatMessages');
  const isAI = role === 'ai';
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `
    <div class="msg-avatar">${isAI ? 'AI' : 'ME'}</div>
    <div class="msg-bubble">
      <div class="msg-label">${isAI ? 'PhishGuard AI' : 'You'}</div>
      ${text}
    </div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function showTyping() {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'msg ai';
  div.id = 'typingIndicator';
  div.innerHTML = `
    <div class="msg-avatar">AI</div>
    <div class="msg-bubble">
      <div class="msg-label">PhishGuard AI</div>
      <div class="typing-dots"><span></span><span></span><span></span></div>
    </div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

// ── Send chat ──
async function sendChat() {
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('chatSend');
  const question = input.value.trim();
  if (!question) return;

  input.value = '';
  input.disabled = true;
  sendBtn.disabled = true;

  appendMessage('user', question);
  chatHistory.push({ role: 'user', content: question });
  showTyping();

  try {
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history: chatHistory })
    });
    const data = await res.json();
    removeTyping();
    const reply = data.reply || 'Sorry, I could not generate a response.';
    appendMessage('ai', reply);
    chatHistory.push({ role: 'assistant', content: reply });
  } catch (e) {
    removeTyping();
    appendMessage('ai', 'Connection error. Is the server running?');
  } finally {
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

// ── Render result ──
function renderResult(r) {
  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('resultWrap').style.display = 'block';
  document.getElementById('chatWrap').style.display = 'flex';

  document.getElementById('verdictBar').className = `verdict-bar c-${r.color}`;

  document.getElementById('headerScore').style.display = 'flex';
  const scoreBadge = document.getElementById('scoreBadge');
  scoreBadge.textContent = r.score;
  scoreBadge.style.color = {
    green: '#00ff88', yellow: '#ffd600',
    orange: '#ff8c00', red: '#ff3c6e'
  }[r.color] || '#c8d8f0';

  document.getElementById('vlabel').textContent = r.verdict;
  document.getElementById('vsummary').textContent = r.summary;

  // Always show ALL signals with type tags
  const signalsList = document.getElementById('signalsList');
  if (r.reasons && r.reasons.length > 0) {
    signalsList.innerHTML = r.reasons.map(reason => {
      const type = getSigType(reason);
      const clean = reason.replace(/^[\u{1F000}-\u{1FFFF}⚠🔗📧🤖🧠·]\uFE0F?\s*/u, '');
      return `<div class="sig">${getSigTag(type)}<span>${clean}</span></div>`;
    }).join('');
  } else {
    signalsList.innerHTML = `<div class="no-signals">No specific signals detected</div>`;
  }
}

// ── Toggle enable/disable ──
function applyEnabledState(enabled) {
  const label = document.getElementById('toggleLabel');
  const disabledState = document.getElementById('disabledState');
  const emptyState = document.getElementById('emptyState');
  const resultWrap = document.getElementById('resultWrap');
  const chatWrap = document.getElementById('chatWrap');
  const headerScore = document.getElementById('headerScore');

  label.textContent = enabled ? 'ON' : 'OFF';
  label.style.color = enabled ? '#00e5ff' : '#4a6080';

  if (!enabled) {
    disabledState.style.display = 'flex';
    emptyState.style.display = 'none';
    resultWrap.style.display = 'none';
    chatWrap.style.display = 'none';
    headerScore.style.display = 'none';
  } else {
    disabledState.style.display = 'none';
    // Re-check if there's a result to show
    chrome.storage.local.get(['lastResult', 'lastEmail'], (data) => {
      if (data.lastResult) {
        renderResult(data.lastResult);
        setupChat(data.lastResult, data.lastEmail);
      } else {
        emptyState.style.display = 'flex';
      }
    });
  }
}

// ── Set up chat history ──
function setupChat(r, emailText) {
  chatHistory = [
    {
      role: 'user',
      content: `I analyzed this email:\n\n${emailText}\n\nResult: ${r.verdict} (${r.score}/100). Signals: ${r.reasons.join('; ')}. ${r.ai_explanation ? 'AI explanation: ' + r.ai_explanation : ''}`
    },
    {
      role: 'assistant',
      content: `I've analyzed this email and found it to be ${r.verdict} with a score of ${r.score}/100. ${r.ai_explanation || r.summary} Ask me anything about it.`
    }
  ];

  const colorMap = { green: '#00ff88', yellow: '#ffd600', orange: '#ff8c00', red: '#ff3c6e' };
  appendMessage('ai',
    `This email is <strong style="color:${colorMap[r.color]}">${r.verdict}</strong> (${r.score}/100). Ask me anything about it.`
  );

  document.getElementById('chatInput').disabled = false;
  document.getElementById('chatSend').disabled = false;
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {

  // Load enabled state
  chrome.storage.local.get(['enabled', 'lastResult', 'lastEmail'], (data) => {
    const enabled = data.enabled !== false; // default ON
    document.getElementById('enableToggle').checked = enabled;
    applyEnabledState(enabled);

    if (enabled && data.lastResult) {
      renderResult(data.lastResult);
      setupChat(data.lastResult, data.lastEmail);
    }
  });

  // Toggle listener
  document.getElementById('enableToggle').addEventListener('change', (e) => {
    const enabled = e.target.checked;
    chrome.storage.local.set({ enabled });
    applyEnabledState(enabled);
  });

  // Chat listeners
  document.getElementById('chatSend').addEventListener('click', sendChat);
  document.getElementById('chatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChat();
  });
});