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
  mode: 'pronunciation',
  reversed: false,
  listening: false,
  holdActive: false,
  pendingTranscript: '',
  suppressMicClick: false,
  progress: {},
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
const onlineVocabularyUrl = 'https://raw.githubusercontent.com/dnizfor/vocabulary-flashcard-dataset/main/data/data.json';
const speechLocaleByTranslation = { de: 'de-DE', es: 'es-ES', pl: 'pl-PL', ja: 'ja-JP', ko: 'ko-KR', tr: 'tr-TR', hi: 'hi-IN', vi: 'vi-VN', 'zh-CN': 'zh-CN' };
const translationBySpeechLocale = Object.fromEntries(Object.entries(speechLocaleByTranslation).map(([code, locale]) => [locale, code]));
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
    mode: state.mode,
    reversed: state.reversed,
    frontLanguage: $('frontLanguage').value,
  };
  try { localStorage.setItem('slovo-trainer-v1', JSON.stringify(snapshot)); } catch { /* Private mode may disable storage. */ }
}

function answerFor(card) {
  if (!card) return '';
  if (state.mode !== 'translation' || !card.paired) return card?.word || '';
  if (state.reversed) return card.word;
  return translationForLocale(card, $('speechLanguage').value);
}

function visibleWord(card) {
  return state.mode === 'translation' && card?.paired && state.reversed
    ? translationForLocale(card, $('frontLanguage').value)
    : card?.word || '';
}

function translationForLocale(card, locale) {
  if (Array.isArray(card.translations) && card.translations.length) {
    const code = translationBySpeechLocale[locale];
    return card.translations.find((item) => item.language === code)?.translation || '';
  }
  return locale === card.answerLanguage ? card.answer || '' : '';
}

function progressKey(card) {
  return [card.word, card.answer || ''].map(normalise).sort().join('::');
}

function saveProgress() {
  try { localStorage.setItem('slovo-progress-v1', JSON.stringify(state.progress)); } catch { /* Private mode may disable storage. */ }
  renderProgress();
}

function recordAttempt(card, hit) {
  const key = progressKey(card);
  const item = state.progress[key] || { word: card.word, answer: card.answer || '', attempts: 0, correct: 0, wrong: 0, last: 0 };
  item.attempts += 1;
  item[hit ? 'correct' : 'wrong'] += 1;
  item.last = Date.now();
  state.progress[key] = item;
  saveProgress();
}

function renderProgress() {
  const entries = Object.values(state.progress).sort((a, b) => b.last - a.last);
  const attempts = entries.reduce((sum, item) => sum + item.attempts, 0);
  const correct = entries.reduce((sum, item) => sum + item.correct, 0);
  $('progressAttempts').textContent = attempts;
  $('progressAccuracy').textContent = `${attempts ? Math.round(correct / attempts * 100) : 0}%`;
  $('progressWordCount').textContent = entries.length;
  const list = $('progressWordList');
  if (!entries.length) {
    list.innerHTML = '<p class="empty-list">Начни тренировку — здесь появятся результаты.</p>';
    return;
  }
  list.replaceChildren();
  entries.slice(0, 20).forEach((item) => {
    const row = document.createElement('div');
    row.className = 'progress-word-row';
    const label = document.createElement('strong');
    label.textContent = item.answer ? `${item.word} ↔ ${item.answer}` : item.word;
    const detail = document.createElement('span');
    detail.textContent = `${item.correct}/${item.attempts} верно`;
    const bar = document.createElement('i');
    bar.style.setProperty('--accuracy', `${Math.round(item.correct / item.attempts * 100)}%`);
    row.append(label, detail, bar); list.append(row);
  });
}

function languageName(value) {
  return $('speechLanguage').selectedOptions[0]?.textContent || value;
}

function updateModeUI() {
  const translating = state.mode === 'translation';
  $('pronunciationMode').classList.toggle('active', !translating);
  $('translationMode').classList.toggle('active', translating);
  $('pronunciationMode').setAttribute('aria-pressed', String(!translating));
  $('translationMode').setAttribute('aria-pressed', String(translating));
  $('translationOptions').hidden = !translating;
  $('answerLanguageName').textContent = languageName($('speechLanguage').value);
  const hasPairs = state.cards.some((card) => card.paired && card.answer);
  const card = activeCard();
  $('modeHint').textContent = !translating
    ? 'Произнеси слово с карточки на выбранном языке.'
    : !hasPairs
      ? 'Для перевода добавляй пары строкой: hello — привет.'
      : card?.paired && !answerFor(card)
        ? `У этой пары нет перевода на «${languageName($('speechLanguage').value)}». Выбери язык, который есть в наборе.`
        : `Назови перевод на языке «${languageName($('speechLanguage').value)}».`;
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
  $('flashcard').classList.remove('flipped', 'wrong');
  $('micButton').classList.remove('listening');
  $('micLabel').textContent = 'Скажи слово';
  $('micSubLabel').textContent = 'Удерживай, пока говоришь';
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
    $('wordText').textContent = visibleWord(card);
    const translationUnavailable = state.mode === 'translation' && (!card.paired || !answerFor(card) || !visibleWord(card));
    $('wordHint').textContent = translationUnavailable
      ? card.paired ? 'Перевод на выбранный язык отсутствует' : 'У этой карточки пока нет перевода'
      : state.mode === 'translation' ? `Произнеси перевод на языке «${languageName($('speechLanguage').value)}»` : 'Произнеси это слово вслух';
    $('cardCategory').textContent = card.topic ? card.topic.toLocaleUpperCase() : 'ТВОЯ КАРТОЧКА';
    $('cardLevel').textContent = card.level ? `${card.level} · ТВОЙ УРОВЕНЬ` : 'ПРОИЗНЕСИ СЛОВО';
    $('cardPosition').textContent = `${String(state.position + 1).padStart(2, '0')} / ${String(state.order.length).padStart(2, '0')}`;
    $('micButton').disabled = translationUnavailable;
    status(translationUnavailable
      ? card.paired ? 'Выбери язык, перевод на который есть в этом наборе.' : 'Добавь пары «слово — перевод», чтобы проверять перевод.'
      : 'Удерживай микрофон, говори и отпусти, чтобы проверить');
  }
  $('correctCount').textContent = state.correct;
  $('streakCount').textContent = state.streak;
  $('roundCount').textContent = String(state.round).padStart(2, '0');
  $('deckCount').textContent = `${state.cards.length} ${wordForm(state.cards.length)}`;
  $('savedDeckCount').textContent = state.cards.length;
  $('savedDeckTitle').childNodes[0].textContent = `${$('deckName').textContent} `;
  updateModeUI();
  renderWordPills();
  renderProgress();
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
    label.textContent = card.answer ? `${card.word} — ${card.answer}` : card.word;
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
    const pairParts = parts[0].split(/\s*(?:—|–|->|→|=)\s*/, 2).map((part) => part.trim());
    const word = pairParts[0];
    const answer = pairParts.length > 1 ? pairParts[1] : '';
    const key = normalise(word);
    if (!word || !key || seen.has(key)) continue;
    seen.add(key);
    found.push({ word, answer, paired: Boolean(answer), aliases: parts.slice(1), topic: meta.topic || '', level: meta.level || '' });
  }
  return found;
}

function parseDelimitedRows(text) {
  const rows = [];
  let row = [], value = '', quoted = false;
  const input = String(text || '').replace(/^\uFEFF/, '');
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === '"' && quoted && input[index + 1] === '"') { value += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (!quoted && (char === ',' || char === '\t' || char === ';')) { row.push(value.trim()); value = ''; }
    else if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(value.trim()); value = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else value += char;
  }
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function cardsFromWordFile(text, filename) {
  const extension = String(filename || '').split('.').pop().toLowerCase();
  if (extension === 'json' || String(text).trim().startsWith('[') || String(text).trim().startsWith('{')) {
    const parsed = JSON.parse(String(text).replace(/^\uFEFF/, ''));
    const rows = Array.isArray(parsed) ? parsed : (parsed.cards || parsed.words || parsed.pairs || parsed.items);
    if (!Array.isArray(rows)) throw new Error('JSON должен содержать список карточек.');
    return rows.map((item) => {
      if (typeof item === 'string') return parseLines(item)[0];
      if (Array.isArray(item)) return { word: String(item[0] || '').trim(), answer: String(item[1] || '').trim(), paired: Boolean(item[1]), aliases: [] };
      if (!item || typeof item !== 'object') return null;
      const word = String(item.word ?? item.front ?? item.term ?? item.ro ?? item.ru ?? '').trim();
      const answer = String(item.answer ?? item.back ?? item.translation ?? item.translate ??
        (item.ro && item.ru ? (word === item.ro ? item.ru : item.ro) : '')).trim();
      const aliases = Array.isArray(item.aliases) ? item.aliases.map(String) : [];
      return word ? { word, answer, paired: Boolean(answer), aliases, topic: String(item.topic || ''), level: String(item.level || '') } : null;
    }).filter((card) => card?.word);
  }
  const rows = parseDelimitedRows(text);
  if (rows.length > 1) {
    const header = rows[0].map((cell) => cell.toLowerCase());
    const wordColumn = ['word', 'front', 'слово', 'слово 1', 'source'].find((name) => header.includes(name));
    const answerColumn = ['answer', 'back', 'translation', 'перевод', 'слово 2', 'target'].find((name) => header.includes(name));
    const hasHeader = Boolean(wordColumn && answerColumn) || rows[0].every((cell) => /^[a-z]{2,3}(?:-[a-z0-9]+)?$/i.test(cell));
    const left = hasHeader ? header.indexOf(wordColumn) : 0;
    const right = hasHeader ? header.indexOf(answerColumn) : 1;
    const data = hasHeader ? rows.slice(1) : rows;
    if (data.some((entry) => entry.length > 1)) {
      return data.map((entry) => {
        const word = String(entry[left] || '').trim();
        const answer = String(entry[right] || '').trim();
        return word ? { word, answer, paired: Boolean(answer), aliases: [] } : null;
      }).filter(Boolean);
    }
  }
  return parseLines(text);
}

async function importWordFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const cards = cardsFromWordFile(text, file.name);
    if (!cards.length) throw new Error('В файле не нашёл слов. Проверь формат и попробуй ещё раз.');
    setDeck(cards, file.name.replace(/\.[^.]+$/, '') || 'Слова из файла');
    toast(`Загружено карточек: ${cards.length}.`);
  } catch (error) {
    toast(error?.message || 'Не получилось прочитать файл.');
  } finally {
    $('wordFileInput').value = '';
  }
}

function setDeck(cards, name) {
  if (!cards.length) { toast('Список пустой. Добавь хотя бы одно слово.'); return; }
  const pairedCount = cards.filter((card) => card.paired && card.answer).length;
  if (pairedCount && pairedCount !== cards.length) {
    toast('В одном наборе должны быть либо только слова, либо пары «слово — перевод». Поправь список и попробуй ещё раз.');
    return;
  }
  const currentSpeechLanguage = $('speechLanguage').value;
  state.cards = cards.map((card) => card.paired && !card.translations?.length
    ? { ...card, answerLanguage: card.answerLanguage || currentSpeechLanguage }
    : card);
  state.shuffled = $('shuffleButton').getAttribute('aria-pressed') === 'true';
  state.order = makeOrder();
  state.position = 0; state.round = 1; state.correct = 0; state.streak = 0;
  state.mode = cards.some((card) => card.paired) ? 'translation' : 'pronunciation';
  state.reversed = false;
  $('deckName').textContent = name;
  saveState(); renderCard(); showScreen('practiceScreen');
  toast(`Готово: ${cards.length} ${wordForm(cards.length)}. Произноси по одной.`);
}

function checkAnswer(answer, source = 'голос') {
  const card = activeCard();
  if (!card) return;
  if (state.mode === 'translation' && !card.paired) { toast('У этой карточки нет перевода. Добавь строку «слово — перевод».'); return; }
  if (state.mode === 'translation' && !answerFor(card)) { toast('Для этой пары нет перевода на выбранный язык.'); return; }
  const transcript = String(answer || '').trim();
  $('heardResult').hidden = false;
  $('heardResult').textContent = source === 'голос' ? `Я услышал: «${transcript || 'ничего'}»` : `Твой ответ: «${transcript}»`;
  const expected = answerFor(card);
  const accepted = (state.mode === 'translation' && card.paired ? [expected] : [card.word, ...card.aliases]).map(normalise).filter(Boolean);
  const said = normalise(transcript);
  const hit = Boolean(said && accepted.includes(said));
  state.listening = false;
  state.holdActive = false;
  state.pendingTranscript = '';
  recordAttempt(card, hit);
  if (!hit) {
    state.streak = 0;
    $('streakCount').textContent = '0';
    $('flashcard').classList.remove('flipped');
    $('flashcard').classList.add('wrong');
    status(transcript ? `Не совпало. Правильный ответ: «${expected}». Попробуй ещё раз.` : 'Я не расслышал слово. Попробуй ещё раз.', 'error');
    $('micButton').classList.remove('listening');
    $('micLabel').textContent = 'Попробовать ещё раз';
    playFeedbackTone(false);
    if (navigator.vibrate) navigator.vibrate([70, 45, 70]);
    window.setTimeout(() => $('flashcard').classList.remove('wrong'), 550);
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
  playFeedbackTone(true);
  if (navigator.vibrate) navigator.vibrate(35);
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

function unlockAudio() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!state.audioContext || state.audioContext.state === 'closed') state.audioContext = new AudioContextClass();
    if (state.audioContext.state === 'suspended') state.audioContext.resume().catch(() => {});
  } catch { /* Visual feedback still works if audio is blocked. */ }
}

function playFeedbackTone(success) {
  try {
    unlockAudio();
    const context = state.audioContext;
    if (!context) return;
    const play = () => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(success ? 740 : 300, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(success ? 990 : 220, context.currentTime + 0.11);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.11, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + (success ? 0.22 : 0.32));
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + (success ? 0.23 : 0.33));
    };
    if (context.state === 'suspended') context.resume().then(play).catch(() => {});
    else play();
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
    if (state.recognition !== recognition) return;
    state.listening = true;
    $('micButton').classList.add('listening');
    $('micLabel').textContent = 'Слушаю тебя…';
    $('micSubLabel').textContent = 'Отпусти, когда закончишь';
    status('Говори сейчас', 'success');
  };
  recognition.onresult = (event) => {
    if (state.recognition !== recognition || recognition.__handled) return;
    const alternatives = Array.from(event.results[0] || []).map((result) => result.transcript);
    const card = activeCard();
    const accepted = card ? (state.mode === 'translation' && card.paired ? [normalise(answerFor(card))] : [card.word, ...card.aliases].map(normalise)) : [];
    const matching = alternatives.find((item) => accepted.includes(normalise(item)));
    const transcript = matching || alternatives[0] || '';
    if (state.holdActive) {
      state.pendingTranscript = transcript;
      $('micLabel').textContent = 'Отпусти для проверки';
      $('micSubLabel').textContent = 'Ответ услышан';
      status('Я услышал ответ. Отпусти кнопку, чтобы проверить.', 'success');
      return;
    }
    recognition.__handled = true;
    checkAnswer(transcript, 'голос');
  };
  recognition.onerror = (event) => {
    if (state.recognition !== recognition) return;
    state.listening = false;
    $('micButton').classList.remove('listening');
    $('micLabel').textContent = 'Скажи слово';
    const messages = { 'not-allowed': 'Разреши доступ к микрофону в браузере.', 'no-speech': 'Я не услышал речь. Попробуй чуть громче.', 'network': 'Распознавание сейчас недоступно. Попробуй ещё раз или напиши ответ.' };
    status(messages[event.error] || 'Не получилось распознать. Попробуй ещё раз.', 'error');
    $('micSubLabel').textContent = 'Можно также ввести ответ текстом';
  };
  recognition.onend = () => {
    if (state.recognition !== recognition) return;
    state.listening = false;
    $('micButton').classList.remove('listening');
    if (state.holdActive && state.pendingTranscript) {
      $('micButton').classList.add('listening');
      $('micLabel').textContent = 'Отпусти для проверки';
      $('micSubLabel').textContent = 'Ответ услышан';
      return;
    }
    if ($('micLabel').textContent === 'Слушаю тебя…') $('micLabel').textContent = 'Скажи слово';
    if ($('micSubLabel').textContent === 'Отпусти, когда закончишь') $('micSubLabel').textContent = 'Удерживай, пока говоришь';
  };
  state.listening = true;
  $('micButton').classList.add('listening');
  $('micLabel').textContent = 'Слушаю тебя…';
  $('micSubLabel').textContent = 'Отпусти, когда закончишь';
  try { recognition.start(); }
  catch { state.listening = false; $('micButton').classList.remove('listening'); status('Микрофон ещё занят. Подожди секунду и попробуй снова.', 'error'); }
}

function stopListening() {
  if (!state.holdActive) return;
  state.holdActive = false;
  const transcript = state.pendingTranscript;
  state.pendingTranscript = '';
  if (transcript && state.recognition) {
    state.recognition.__handled = true;
    try { state.recognition.stop(); } catch { /* The browser may already be stopping it. */ }
    checkAnswer(transcript, 'голос');
    return;
  }
  if (!state.recognition || !state.listening) return;
  state.listening = false;
  $('micLabel').textContent = 'Проверяю…';
  $('micSubLabel').textContent = 'Сверяю твой ответ';
  status('Проверяю ответ…');
  try { state.recognition.stop(); } catch { /* The browser may already be stopping it. */ }
}

function showScreen(id) {
  for (const screen of document.querySelectorAll('.screen')) {
    const active = screen.id === id;
    screen.classList.toggle('active', active);
    screen.hidden = !active;
  }
  document.querySelectorAll('.bottom-nav-button[data-open]').forEach((button) => button.classList.toggle('active', button.dataset.open === id));
  if (id === 'libraryScreen') renderWordPills();
  if (id === 'progressScreen') renderProgress();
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
    state.cards = saved.cards.filter((card) => card && typeof card.word === 'string' && card.word.trim())
      .map((card) => ({ ...card, answer: card.answer || '', paired: Boolean(card.paired || card.answer), aliases: Array.isArray(card.aliases) ? card.aliases : [] }));
    $('deckName').textContent = saved.deckName || 'Мои слова';
    $('speechLanguage').value = saved.language || 'en-US';
    $('repeatToggle').checked = saved.repeat !== false;
    state.shuffled = Boolean(saved.shuffled);
    state.selectedLevel = saved.level || 'A1';
    state.mode = saved.mode === 'translation' ? 'translation' : 'pronunciation';
    state.reversed = Boolean(saved.reversed);
    if (saved.frontLanguage) $('frontLanguage').value = saved.frontLanguage;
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

async function downloadOnlineWords() {
  const button = $('downloadWordsButton');
  const level = state.selectedLevel;
  const target = $('onlineLanguage').value;
  if (level === 'C2') { toast('В открытом наборе есть уровни A1–C1. Для C2 выбери встроенную тему или свой список.'); return; }
  button.disabled = true;
  button.dataset.original = button.textContent;
  button.textContent = 'Загружаю слова…';
  try {
    let dataset = null;
    try {
      const response = await fetch(onlineVocabularyUrl, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw = await response.json();
      if (!Array.isArray(raw)) throw new Error('Unexpected dataset format');
      dataset = raw.filter((item) => item && typeof item.word === 'string').map((item) => ({
        word: item.word.trim(), level: item.level, type: String(item.type || '').toLowerCase(),
        translations: Array.isArray(item.translations) ? item.translations.map((entry) => ({ language: entry.language, translation: String(entry.translation || '').trim() })) : [],
      }));
      try { localStorage.setItem('slovo-online-dataset-v1', JSON.stringify(dataset)); } catch { /* Keep using downloaded words if storage is full. */ }
    } catch (networkError) {
      const saved = localStorage.getItem('slovo-online-dataset-v1');
      if (!saved) throw networkError;
      dataset = JSON.parse(saved);
      toast('Интернет не ответил — использую ранее скачанные слова.');
    }
    const matches = dataset.filter((item) => {
      const translation = item.translations.find((entry) => entry.language === target)?.translation;
      return item.level === level && Boolean(item.word && translation);
    });
    for (let i = matches.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [matches[i], matches[j]] = [matches[j], matches[i]];
    }
    const cards = matches.slice(0, 50).map((item) => ({
      word: item.word,
      answer: item.translations.find((entry) => entry.language === target).translation,
      paired: true, aliases: [], translations: item.translations, topic: 'Открытый набор · GitHub', level: item.level,
    }));
    if (!cards.length) throw new Error('Для этого сочетания уровня и языка нет слов.');
    $('frontLanguage').value = 'en-US';
    $('speechLanguage').value = speechLocaleByTranslation[target];
    state.mode = 'translation';
    state.reversed = false;
    saveState();
    setDeck(cards, `Онлайн · ${level} · ${languageName($('speechLanguage').value)}`);
    toast(`Скачано слов: ${cards.length}. Источник подписан на экране карточек.`);
  } catch (error) {
    toast(error?.message === 'Failed to fetch' ? 'Не удалось подключиться к GitHub. Проверь интернет и попробуй ещё раз.' : 'Не получилось загрузить набор. Проверь интернет и попробуй ещё раз.');
    console.warn('Online vocabulary unavailable:', error?.message || 'unknown');
  } finally {
    button.disabled = false;
    button.innerHTML = 'Скачать до 50 слов <span>↓</span>';
  }
}

async function loadRomanianRussianDeck() {
  const button = $('loadRoRuButton');
  const [sourceCode, targetCode] = $('roRuDirection').value.split('-');
  const localeByCode = { ro: 'ro-RO', ru: 'ru-RU' };
  button.disabled = true;
  button.textContent = 'Загружаю карточки…';
  try {
    const response = await fetch('./data/ro-ru-basics.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const pairs = await response.json();
    if (!Array.isArray(pairs) || pairs.length !== 72) throw new Error('Набор карточек повреждён.');
    const cards = pairs.map((pair) => ({
      word: pair[sourceCode],
      answer: pair[targetCode],
      paired: true,
      aliases: [],
      answerLanguage: localeByCode[targetCode],
      topic: 'Română ↔ Русский',
    }));
    $('frontLanguage').value = localeByCode[sourceCode];
    $('speechLanguage').value = localeByCode[targetCode];
    setDeck(cards, `Română ↔ Русский · ${sourceCode === 'ro' ? 'Română первой' : 'Русский первым'}`);
    toast(`Загружено пар: ${cards.length}. Направление можно поменять кнопкой ↔.`);
  } catch (error) {
    toast(error?.message === 'Failed to fetch' ? 'Не удалось загрузить набор. Проверь интернет и попробуй ещё раз.' : 'Не удалось открыть румынско-русский набор.');
    console.warn('Romanian-Russian deck unavailable:', error?.message || 'unknown');
  } finally {
    button.disabled = false;
    button.innerHTML = 'Загрузить 72 пары <span>↓</span>';
  }
}

document.querySelectorAll('[data-open]').forEach((button) => button.addEventListener('click', () => showScreen(button.dataset.open)));
$('micButton').addEventListener('pointerdown', (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  state.suppressMicClick = true;
  window.setTimeout(() => { state.suppressMicClick = false; }, 600);
  state.holdActive = true;
  state.pendingTranscript = '';
  try { $('micButton').setPointerCapture(event.pointerId); } catch { /* Pointer capture is not supported everywhere. */ }
  unlockAudio();
  startListening();
});
$('micButton').addEventListener('pointerup', stopListening);
$('micButton').addEventListener('pointercancel', stopListening);
$('micButton').addEventListener('lostpointercapture', stopListening);
$('micButton').addEventListener('click', (event) => {
  if (state.suppressMicClick) { state.suppressMicClick = false; event.preventDefault(); return; }
  if (event.detail === 0) startListening();
});
$('speakButton').addEventListener('click', () => {
  const card = activeCard();
  if (!card || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(visibleWord(card));
  utterance.lang = state.mode === 'translation' ? $('frontLanguage').value : $('speechLanguage').value;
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
$('chooseWordFileButton').addEventListener('click', () => $('wordFileInput').click());
$('wordFileInput').addEventListener('change', (event) => importWordFile(event.target.files?.[0]));
$('photoTab').addEventListener('click', () => setLibraryTab('photoPanel'));
$('pasteTab').addEventListener('click', () => setLibraryTab('pastePanel'));
$('topicTab').addEventListener('click', () => setLibraryTab('topicPanel'));
$('shuffleButton').addEventListener('click', toggleShuffle);
$('repeatToggle').addEventListener('change', saveState);
$('speechLanguage').addEventListener('change', () => { updateModeUI(); saveState(); renderCard(); });
$('frontLanguage').addEventListener('change', () => { updateModeUI(); saveState(); renderCard(); });
$('pronunciationMode').addEventListener('click', () => { state.mode = 'pronunciation'; state.reversed = false; saveState(); renderCard(); });
$('translationMode').addEventListener('click', () => {
  state.mode = 'translation'; state.reversed = false;
  saveState(); renderCard();
  if (!state.cards.some((card) => card.paired)) toast('Для перевода добавь пары, например: hello — привет.');
});
$('swapDirection').addEventListener('click', () => {
  const front = $('frontLanguage').value;
  $('frontLanguage').value = $('speechLanguage').value;
  $('speechLanguage').value = front;
  state.reversed = !state.reversed;
  saveState(); renderCard();
});
$('clearProgressButton').addEventListener('click', () => {
  state.progress = {};
  saveProgress();
  toast('История успехов очищена. Список слов остался.');
});
$('downloadWordsButton').addEventListener('click', downloadOnlineWords);
$('loadRoRuButton').addEventListener('click', loadRomanianRussianDeck);
$('stopButton').addEventListener('click', () => {
  window.clearTimeout(state.advanceTimer);
  state.listening = false;
  state.holdActive = false;
  state.pendingTranscript = '';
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
try { state.progress = JSON.parse(localStorage.getItem('slovo-progress-v1') || '{}') || {}; } catch { state.progress = {}; }
updateModeUI();
renderCard();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
