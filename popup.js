const CHAT_URL = 'https://phishguard-i769.onrender.com/chat';

let chatHistory = [];

// ── Helpers ──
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

// ── Send chat message ──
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

// ── Load result and set up UI ──
chrome.storage.local.get(['lastResult', 'lastEmail'], (data) => {
  if (!data.lastResult) return;

  const r = data.lastResult;

  // Hide empty state, show result + chat
  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('resultWrap').style.display = 'block';
  document.getElementById('chatWrap').style.display = 'flex';

  // Apply color class to verdict bar
  document.getElementById('verdictBar').classList.add(`c-${r.color}`);

  // Score in header
  document.getElementById('headerScore').style.display = 'flex';
  const scoreBadge = document.getElementById('scoreBadge');
  scoreBadge.textContent = r.score;
  scoreBadge.style.color = {
    green: '#00ff88', yellow: '#ffd600',
    orange: '#ff8c00', red: '#ff3c6e'
  }[r.color] || '#c8d8f0';

  // Verdict
  document.getElementById('vlabel').textContent = r.verdict;
  document.getElementById('vsummary').textContent = r.summary;

  // Signals
  document.getElementById('signalsList').innerHTML = r.reasons
    .slice(0, 4)
    .map(reason => `<div class="sig">${reason.replace(/^[\u{1F000}-\u{1FFFF}⚠🔗📧🤖🧠·]\uFE0F?\s*/u, '')}</div>`)
    .join('');

  // Set up chat history with full context
  chatHistory = [
    {
      role: 'user',
      content: `I analyzed this email:\n\n${data.lastEmail}\n\nResult: ${r.verdict} (${r.score}/100). Signals: ${r.reasons.join('; ')}. ${r.ai_explanation ? 'AI explanation: ' + r.ai_explanation : ''}`
    },
    {
      role: 'assistant',
      content: `I've analyzed this email and found it to be ${r.verdict} with a score of ${r.score}/100. ${r.ai_explanation || r.summary} Ask me anything about it.`
    }
  ];

  // Initial AI message in chat
  appendMessage('ai', `This email is <strong style="color:${{green:'#00ff88',yellow:'#ffd600',orange:'#ff8c00',red:'#ff3c6e'}[r.color]}">${r.verdict}</strong> (${r.score}/100). Ask me anything about it.`);

  // Enable chat input
  document.getElementById('chatInput').disabled = false;
  document.getElementById('chatSend').disabled = false;
});

// ── Event listeners ──
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('chatSend')
    .addEventListener('click', sendChat);

  document.getElementById('chatInput')
    .addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendChat();
    });
});