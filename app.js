const $ = (id) => document.getElementById(id);

const state = {
  cards: [],
  order: [],
  position: 0,
  round: 1,
  correct: 0,
  streak: 0,
  shuffled: false,
  selectedLevel: 'A1',
  recognition: null,
  advanceTimer: null,
};

const levelNotes = {
  A1: 'самые нужные слова для начала', A2: 'слова для повседневных ситуаций',
  B1: 'слова для свободного общения', B2: 'более точные и гибкие слова',
  C1: 'сложные слова и оттенки смысла', C2: 'редкие и выразительные слова',
};

const wordBank = {
  daily: {
    A1: ['morning', 'water', 'home', 'friend', 'today', 'family', 'food', 'small'],
    A2: ['appointment', 'neighbour', 'usually', 'comfortable', 'weather', 'weekend', 'early', 'message'],
    B1: ['decision', 'improve', 'habit', 'instead', 'prepare', 'probably', 'experience', 'although'],
    B2: ['convenient', 'maintain', 'occasionally', 'adjustment', 'responsibility', 'unexpected', 'independent', 'hesitate'],
    C1: ['overwhelming', 'subtle', 'inevitable', 'reluctant', 'perspective', 'consequently', 'remarkable', 'misleading'],
    C2: ['idiosyncratic', 'quintessential', 'inconsequential', 'unequivocally', 'ostensibly', 'meticulous', 'ubiquitous', 'ambivalent'],
  },
  travel: {
    A1: ['ticket', 'hotel', 'train', 'map', 'airport', 'bag', 'street', 'station'],
    A2: ['departure', 'luggage', 'platform', 'reservation', 'journey', 'entrance', 'passport', 'arrive'],
    B1: ['destination', 'itinerary', 'connection', 'delay', 'available', 'overseas', 'sightseeing', 'departure'],
    B2: ['accommodation', 'congestion', 'reliable', 'alternative', 'excursion', 'commute', 'customs', 'itinerary'],
    C1: ['detour', 'transit', 'secluded', 'bustling', 'unspoilt', 'prolonged', 'itinerary', 'pilgrimage'],
    C2: ['serendipitous', 'wayfarer', 'sojourn', 'meandering', 'transcontinental', 'unfettered', 'picturesque', 'expedition'],
  },
  food: {
    A1: ['bread', 'apple', 'cheese', 'coffee', 'hungry', 'soup', 'rice', 'sweet'],
    A2: ['ingredient', 'delicious', 'vegetable', 'dessert', 'order', 'spicy', 'recipe', 'fresh'],
    B1: ['flavour', 'portion', 'recommend', 'dietary', 'bitter', 'sour', 'homemade', 'crunchy'],
    B2: ['appetising', 'substitute', 'seasoning', 'nutritious', 'overcooked', 'savory', 'delicacy', 'garnish'],
    C1: ['palatable', 'aromatic', 'simmer', 'tangy', 'culinary', 'indulgent', 'fermented', 'consistency'],
    C2: ['gastronomy', 'confectionery', 'unctuous', 'delectable', 'mouthwatering', 'unctuous', 'savoury', 'sophisticated'],
  },
  work: {
    A1: ['job', 'team', 'office', 'call', 'money', 'email', 'busy', 'help'],
    A2: ['meeting', 'customer', 'project', 'schedule', 'colleague', 'deadline', 'salary', 'improve'],
    B1: ['negotiate', 'feedback', 'available', 'workload', 'achieve', 'promotion', 'skill', 'colleague'],
    B2: ['coordinate', 'efficient', 'strategy', 'prioritize', 'initiative', 'collaborate', 'revenue', 'outcome'],
    C1: ['accountability', 'implement', 'streamline', 'stakeholder', 'sustainable', 'delegate', 'acquisition', 'expertise'],
    C2: ['remuneration', 'entrepreneurial', 'discretionary', 'interoperability', 'incumbent', 'proprietary', 'reconciliation', 'jurisdiction'],
  },
  feelings: {
    A1: ['happy', 'sad', 'tired', 'kind', 'angry', 'afraid', 'calm', 'funny'],
    A2: ['excited', 'worried', 'proud', 'surprised', 'lonely', 'nervous', 'hopeful', 'disappointed'],
    B1: ['confident', 'embarrassed', 'grateful', 'frustrated', 'curious', 'relieved', 'concerned', 'ashamed'],
    B2: ['overwhelmed', 'apprehensive', 'compassionate', 'resentful', 'enthusiastic', 'skeptical', 'content', 'vulnerable'],
    C1: ['ambivalent', 'indignant', 'dismayed', 'elated', 'contemptuous', 'apprehensive', 'empathetic', 'disheartened'],
    C2: ['disconcerted', 'ebullient', 'nonchalant', 'trepidation', 'magnanimous', 'dispassionate', 'wistful', 'equanimity'],
  },
};

const topicNames = { daily: 'Каждый день', travel: 'Путешествия', food: 'Еда и кафе', work: 'Работа', feelings: 'Чувства и мнения' };
const status = (message, kind = '') => {
  $('statusText').textContent = message;
  $('statusLine').className = `status-line ${kind}`.trim();
};

function toast(message) {
  const box = $('toast');
  box.textContent = message;
  box.classList.add('visible');
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => box.classList.remove('visible'), 2600);
}

function saveState() {
  const snapshot = {
    cards: state.cards,
    deckName: $('deckName').textContent,
    language: $('speechLanguage').value,
    repeat: $('repeatToggle').checked,
    shuffled: state.shuffled,
    level: state.selectedLevel,
  };
  try { localStorage.setItem('slovo-trainer-v1', JSON.stringify(snapshot)); } catch { /* Private mode may disable storage. */ }
}

function normalise(value) {
  return String(value || '').toLocaleLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
}

function makeOrder() {
  const order = state.cards.map((_, index) => index);
  if (state.shuffled) {
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  return order;
}

function activeCard() {
  const cardIndex = state.order[state.position];
  return Number.isInteger(cardIndex) ? state.cards[cardIndex] : null;
}

function renderCard() {
  const card = activeCard();
  $('flashcard').classList.remove('flipped');
  $('heardResult').hidden = true;
  $('heardResult').textContent = '';
  $('answerInput').value = '';
  if (!card) {
    $('wordText').innerHTML = state.cards.length ? 'Круг<br><span>закончен</span>' : 'Твои слова<br><span>ожидают здесь</span>';
    $('wordHint').textContent = state.cards.length ? 'Отличная работа!' : 'Загрузи список или выбери тему';
    $('cardCategory').textContent = state.cards.length ? 'ФИНИШ' : 'ГОТОВ К СТАРТУ';
    $('cardLevel').textContent = state.cards.length ? 'МОЖНО НАЧАТЬ ЗАНОВО' : 'ПО ТВОИМ ПРАВИЛАМ';
    $('cardPosition').textContent = state.cards.length ? 'На сегодня достаточно' : 'Добавь слова, чтобы начать';
    $('micButton').disabled = true;
    status(state.cards.length ? 'Круг завершён. Можешь начать новый круг или добавить слова.' : 'Нажми «Мой список», чтобы добавить слова.');
  } else {
    $('wordText').textContent = card.word;
    $('wordHint').textContent = card.aliases.length ? 'Произнеси слово с карточки' : 'Произнеси это слово вслух';
    $('cardCategory').textContent = card.topic ? card.topic.toLocaleUpperCase() : 'ТВОЯ КАРТОЧКА';
    $('cardLevel').textContent = card.level ? `${card.level} · ТВОЙ УРОВЕНЬ` : 'ПРОИЗНЕСИ СЛОВО';
    $('cardPosition').textContent = `${String(state.position + 1).padStart(2, '0')} / ${String(state.order.length).padStart(2, '0')}`;
    $('micButton').disabled = false;
    status('Нажми на микрофон и произнеси слово');
  }
  $('correctCount').textContent = state.correct;
  $('streakCount').textContent = state.streak;
  $('roundCount').textContent = String(state.round).padStart(2, '0');
  $('deckCount').textContent = `${state.cards.length} ${wordForm(state.cards.length)}`;
  $('savedDeckCount').textContent = state.cards.length;
  $('savedDeckTitle').childNodes[0].textContent = `${$('deckName').textContent} `;
  renderWordPills();
}

function wordForm(count) {
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return 'карточка';
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'карточки';
  return 'карточек';
}

function renderWordPills() {
  const box = $('savedWords');
  if (!state.cards.length) {
    box.innerHTML = '<p class="empty-list">Здесь пока нет слов.</p>';
    return;
  }
  box.replaceChildren();
  state.cards.forEach((card, index) => {
    const pill = document.createElement('span');
    pill.className = 'word-pill';
    const label = document.createElement('span');
    label.textContent = card.word;
    const remove = document.createElement('button');
    remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Удалить ${card.word}`);
    remove.addEventListener('click', () => {
      state.cards.splice(index, 1);
      state.order = makeOrder(); state.position = 0;
      saveState(); renderCard();
    });
    pill.append(label, remove); box.append(pill);
  });
}

function parseLines(text, meta = {}) {
  const lines = String(text || '').split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\d+\s*[.)]|[-*•▪])\s*/, '').trim())
    .filter(Boolean);
  const found = [];
  const seen = new Set();
  for (const line of lines) {
    const parts = line.split('|').map((item) => item.trim()).filter(Boolean);
    const word = parts[0];
    const key = normalise(word);
    if (!word || !key || seen.has(key)) continue;
    seen.add(key);
    found.push({ word, aliases: parts.slice(1), topic: meta.topic || '', level: meta.level || '' });
  }
  return found;
}

function setDeck(cards, name) {
  if (!cards.length) { toast('Список пустой. Добавь хотя бы одно слово.'); return; }
  state.cards = cards;
  state.shuffled = $('shuffleButton').getAttribute('aria-pressed') === 'true';
  state.order = makeOrder();
  state.position = 0; state.round = 1; state.correct = 0; state.streak = 0;
  $('deckName').textContent = name;
  saveState(); renderCard(); showScreen('practiceScreen');
  toast(`Готово: ${cards.length} ${wordForm(cards.length)}. Произноси по одной.`);
}

function checkAnswer(answer, source = 'голос') {
  const card = activeCard();
  if (!card) return;
  const transcript = String(answer || '').trim();
  $('heardResult').hidden = false;
  $('heardResult').textContent = source === 'голос' ? `Я услышал: «${transcript || 'ничего'}»` : `Твой ответ: «${transcript}»`;
  const accepted = [card.word, ...card.aliases].map(normalise).filter(Boolean);
  const said = normalise(transcript);
  const hit = Boolean(said && accepted.includes(said));
  if (!hit) {
    state.streak = 0;
    $('streakCount').textContent = '0';
    status(transcript ? 'Не совпало. Скажи ещё раз или введи ответ вручную.' : 'Я не расслышал слово. Попробуй ещё раз.', 'error');
    $('micButton').classList.remove('listening');
    $('micLabel').textContent = 'Попробовать ещё раз';
    return;
  }
  state.correct += 1; state.streak += 1;
  $('recognizedText').textContent = `Я услышал: «${transcript}»`;
  $('correctCount').textContent = state.correct;
  $('streakCount').textContent = state.streak;
  $('flashcard').classList.add('flipped');
  $('micButton').classList.remove('listening');
  $('micLabel').textContent = 'Верно!';
  status('Точно! Карточка переворачивается.', 'success');
  playSuccessTone();
  window.clearTimeout(state.advanceTimer);
  state.advanceTimer = window.setTimeout(advanceCard, 1150);
}

function advanceCard() {
  if (state.position + 1 < state.order.length) {
    state.position += 1;
  } else if ($('repeatToggle').checked) {
    state.round += 1;
    state.position = 0;
    if (state.shuffled) state.order = makeOrder();
  } else {
    state.position = state.order.length;
  }
  renderCard();
}

function playSuccessTone() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    const context = new Audio();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(740, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(990, context.currentTime + 0.11);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.11, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.22);
    oscillator.connect(gain); gain.connect(context.destination);
    oscillator.start(); oscillator.stop(context.currentTime + 0.23);
    oscillator.onended = () => context.close();
  } catch { /* Audio is a small extra; the visual success state still works. */ }
}

function startListening() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    toast('В этом браузере нет распознавания речи. Нажми кнопку с буквами и напиши слово.');
    $('answerForm').hidden = false; $('answerInput').focus();
    return;
  }
  if (!activeCard()) { toast('Сначала добавь слова.'); return; }
  if (state.recognition) { try { state.recognition.abort(); } catch { /* Already stopped. */ } }
  const recognition = new SpeechRecognition();
  state.recognition = recognition;
  recognition.lang = $('speechLanguage').value;
  recognition.interimResults = false;
  recognition.maxAlternatives = 4;
  recognition.continuous = false;
  recognition.onstart = () => {
    $('micButton').classList.add('listening');
    $('micLabel').textContent = 'Слушаю тебя…';
    $('micSubLabel').textContent = 'Произнеси слово один раз';
    status('Говори сейчас', 'success');
  };
  recognition.onresult = (event) => {
    const alternatives = Array.from(event.results[0] || []).map((result) => result.transcript);
    const card = activeCard();
    const accepted = card ? [card.word, ...card.aliases].map(normalise) : [];
    const matching = alternatives.find((item) => accepted.includes(normalise(item)));
    checkAnswer(matching || alternatives[0] || '', 'голос');
  };
  recognition.onerror = (event) => {
    $('micButton').classList.remove('listening');
    $('micLabel').textContent = 'Скажи слово';
    const messages = { 'not-allowed': 'Разреши доступ к микрофону в браузере.', 'no-speech': 'Я не услышал речь. Попробуй чуть громче.', 'network': 'Распознавание сейчас недоступно. Попробуй ещё раз или напиши ответ.' };
    status(messages[event.error] || 'Не получилось распознать. Попробуй ещё раз.', 'error');
    $('micSubLabel').textContent = 'Можно также ввести ответ текстом';
  };
  recognition.onend = () => {
    $('micButton').classList.remove('listening');
    if ($('micLabel').textContent === 'Слушаю тебя…') $('micLabel').textContent = 'Скажи слово';
    if ($('micSubLabel').textContent === 'Произнеси слово один раз') $('micSubLabel').textContent = 'Нажми, когда будешь готов';
  };
  try { recognition.start(); }
  catch { status('Микрофон ещё занят. Подожди секунду и попробуй снова.', 'error'); }
}

function showScreen(id) {
  for (const screen of document.querySelectorAll('.screen')) {
    const active = screen.id === id;
    screen.classList.toggle('active', active);
    screen.hidden = !active;
  }
  document.querySelectorAll('.bottom-nav-button[data-open]').forEach((button) => button.classList.toggle('active', button.dataset.open === id));
  if (id === 'libraryScreen') renderWordPills();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setLibraryTab(id) {
  const tabs = { pastePanel: 'pasteTab', photoPanel: 'photoTab', topicPanel: 'topicTab' };
  for (const [panelId, tabId] of Object.entries(tabs)) {
    const selected = panelId === id;
    $(panelId).hidden = !selected;
    $(tabId).classList.toggle('active', selected);
    $(tabId).setAttribute('aria-selected', String(selected));
  }
}

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem('slovo-trainer-v1') || 'null');
    if (!saved || !Array.isArray(saved.cards)) return;
    state.cards = saved.cards.filter((card) => card && typeof card.word === 'string' && card.word.trim());
    $('deckName').textContent = saved.deckName || 'Мои слова';
    $('speechLanguage').value = saved.language || 'en-US';
    $('repeatToggle').checked = saved.repeat !== false;
    state.shuffled = Boolean(saved.shuffled);
    state.selectedLevel = saved.level || 'A1';
    $('shuffleButton').setAttribute('aria-pressed', String(state.shuffled));
    state.order = makeOrder();
    document.querySelectorAll('[data-level]').forEach((button) => button.classList.toggle('selected', button.dataset.level === state.selectedLevel));
    updateLevelNote();
  } catch { /* An invalid or unavailable local save does not block practice. */ }
}

function updateLevelNote() {
  $('levelNote').textContent = `${state.selectedLevel} · ${levelNotes[state.selectedLevel]}`;
}

function toggleShuffle() {
  state.shuffled = !state.shuffled;
  $('shuffleButton').setAttribute('aria-pressed', String(state.shuffled));
  state.order = makeOrder(); state.position = 0;
  saveState(); renderCard();
  toast(state.shuffled ? 'Слова перемешаны.' : 'Слова снова идут по порядку.');
}

async function recognisePhoto(file) {
  if (!file) return;
  if (!window.Tesseract) {
    toast('Не загрузился модуль чтения фото. Проверь интернет и открой страницу заново.');
    return;
  }
  const progress = $('ocrProgress');
  progress.hidden = false;
  $('ocrProgressBar').style.width = '3%';
  $('ocrProgressText').textContent = 'Готовлю распознавание… При первом запуске загрузится языковой пакет.';
  $('choosePhotoButton').disabled = true;
  let worker;
  try {
    worker = await window.Tesseract.createWorker($('ocrLanguage').value, 1, {
      logger: (event) => {
        if (event.status) $('ocrProgressText').textContent = event.status === 'recognizing text' ? 'Читаю слова на фотографии…' : 'Загружаю распознавание…';
        if (typeof event.progress === 'number') $('ocrProgressBar').style.width = `${Math.max(4, Math.round(event.progress * 100))}%`;
      },
    });
    const result = await worker.recognize(file);
    const extracted = (result.data.text || '').split(/\r?\n/)
      .map((line) => line.replace(/[|¦]/g, 'I').replace(/^\s*[-•▪]+\s*/, '').trim())
      .filter((line) => /[\p{L}\p{N}]/u.test(line));
    $('ocrWords').value = extracted.join('\n');
    $('ocrProgressBar').style.width = '100%';
    $('ocrProgressText').textContent = extracted.length ? `Нашёл строк: ${extracted.length}. Проверь текст ниже.` : 'Не нашёл читаемых слов. Попробуй более чёткое фото.';
    if (extracted.length) toast('Проверь распознанные слова и нажми «Использовать эти слова».');
  } catch (error) {
    $('ocrProgressText').textContent = 'Не удалось прочитать фото. Попробуй другой снимок.';
    toast('Ошибка чтения фото. Список можно вставить вручную.');
    console.error('OCR failed:', error?.name || 'unknown');
  } finally {
    if (worker) await worker.terminate().catch(() => {});
    $('choosePhotoButton').disabled = false;
  }
}

document.querySelectorAll('[data-open]').forEach((button) => button.addEventListener('click', () => showScreen(button.dataset.open)));
$('micButton').addEventListener('click', startListening);
$('speakButton').addEventListener('click', () => {
  const card = activeCard();
  if (!card || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(card.word);
  utterance.lang = $('speechLanguage').value;
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
});
$('typeToggle').addEventListener('click', () => { $('answerForm').hidden = !$('answerForm').hidden; if (!$('answerForm').hidden) $('answerInput').focus(); });
$('answerForm').addEventListener('submit', (event) => { event.preventDefault(); if ($('answerInput').value.trim()) checkAnswer($('answerInput').value, 'текст'); });
$('loadTextButton').addEventListener('click', () => {
  const cards = parseLines($('wordInput').value);
  setDeck(cards, 'Мой список');
});
$('loadOcrButton').addEventListener('click', () => {
  const cards = parseLines($('ocrWords').value);
  setDeck(cards, 'Список с фотографии');
});
$('choosePhotoButton').addEventListener('click', () => $('photoInput').click());
$('photoInput').addEventListener('change', (event) => recognisePhoto(event.target.files?.[0]));
$('photoTab').addEventListener('click', () => setLibraryTab('photoPanel'));
$('pasteTab').addEventListener('click', () => setLibraryTab('pastePanel'));
$('topicTab').addEventListener('click', () => setLibraryTab('topicPanel'));
$('shuffleButton').addEventListener('click', toggleShuffle);
$('navShuffleButton').addEventListener('click', toggleShuffle);
$('repeatToggle').addEventListener('change', saveState);
$('speechLanguage').addEventListener('change', saveState);
$('stopButton').addEventListener('click', () => {
  window.clearTimeout(state.advanceTimer);
  if (state.recognition) { try { state.recognition.abort(); } catch { /* Already stopped. */ } }
  state.position = state.order.length;
  renderCard();
  toast('Тренировка остановлена.');
});
$('clearDeckButton').addEventListener('click', () => {
  if (!state.cards.length) return;
  state.cards = []; state.order = []; state.position = 0; state.round = 1; state.correct = 0; state.streak = 0;
  $('deckName').textContent = 'Мои слова';
  saveState(); renderCard(); toast('Список очищен.');
});
$('levelPicker').addEventListener('click', (event) => {
  const button = event.target.closest('[data-level]');
  if (!button) return;
  state.selectedLevel = button.dataset.level;
  document.querySelectorAll('[data-level]').forEach((item) => item.classList.toggle('selected', item === button));
  updateLevelNote(); saveState();
});
$('generateButton').addEventListener('click', () => {
  const topic = $('topicSelect').value;
  const list = wordBank[topic]?.[state.selectedLevel] || [];
  const unique = [...new Set(list)];
  $('speechLanguage').value = 'en-US';
  saveState();
  setDeck(unique.map((word) => ({ word, aliases: [], topic: topicNames[topic], level: state.selectedLevel })), `${topicNames[topic]} · ${state.selectedLevel}`);
});
$('installButton').addEventListener('click', async () => {
  if (!window.installPrompt) return;
  window.installPrompt.prompt();
  await window.installPrompt.userChoice;
  window.installPrompt = null; $('installButton').hidden = true;
});
window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); window.installPrompt = event; $('installButton').hidden = false; });
window.addEventListener('appinstalled', () => { $('installButton').hidden = true; toast('Приложение установлено на устройство.'); });
window.addEventListener('beforeunload', () => { if (state.recognition) { try { state.recognition.abort(); } catch { /* Ignore cleanup errors. */ } } });

loadSaved();
renderCard();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
