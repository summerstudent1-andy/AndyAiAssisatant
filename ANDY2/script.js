// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { GoogleAuthProvider, signInWithPopup, signOut, getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, limit, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBVU7txrLYVJRmkhc0XJ0OEW9aiwNHqzfg",
  authDomain: "ai-project-lab-6bbce.firebaseapp.com",
  projectId: "ai-project-lab-6bbce",
  storageBucket: "ai-project-lab-6bbce.firebasestorage.app",
  messagingSenderId: "129286925081",
  appId: "1:129286925081:web:cf7a9b0e3accca1cb87388",
  measurementId: "G-07M7X6XVCR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

const loginScreen = document.getElementById('loginScreen');
const googleSignInBtn = document.getElementById('googleSignInBtn');
const mainContent = document.getElementById('mainContent');
const userBar = document.getElementById('userBar');
const userName = document.getElementById('userName');
const signOutBtn = document.getElementById('signOutBtn');

googleSignInBtn.addEventListener('click', async () => {
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    console.error(error);
  }
});

signOutBtn.addEventListener('click', async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
  }
});

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    loginScreen.style.display = 'none';
    mainContent.style.display = 'flex';
    userBar.style.display = 'flex';
    userName.textContent = user.displayName || 'Signed in user';
    try {
      await loadHistory(user.uid);
    } catch (error) {
      console.error('Failed to load history:', error);
      responseArea.innerHTML = '<p class="placeholder">Ask me anything about coding.</p>';
    }
  } else {
    currentUser = null;
    conversationHistory = [];
    loginScreen.style.display = 'flex';
    mainContent.style.display = 'none';
    userBar.style.display = 'none';
    userName.textContent = '';
    responseArea.innerHTML = '<p class="placeholder">Ask me anything about coding.</p>';
  }
});

const OPENROUTER_API_KEY = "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";

const input = document.getElementById('userImput');
const sendBtn = document.getElementById('askBtn');
const responseArea = document.getElementById('aiResponse');
const form = document.getElementById('chat-form');
const clearBtn = document.getElementById('clearChat');
let currentUser = null;
let conversationHistory = [];

function trimConversationHistory(history) {
  return history.slice(-20);
}

function renderMessage(role, text) {
  const message = document.createElement('div');
  message.className = role === 'user' ? 'msg-user' : 'msg-ai';

  const bubble = document.createElement('p');
  bubble.textContent = text;
  message.appendChild(bubble);
  responseArea.appendChild(message);
}

function setThinkingState() {
  const existingPlaceholder = responseArea.querySelector('.placeholder');
  if (existingPlaceholder) {
    existingPlaceholder.remove();
  }

  const thinking = document.createElement('div');
  thinking.className = 'thinking';
  thinking.setAttribute('aria-live', 'polite');

  const dots = document.createElement('div');
  dots.className = 'dots';

  ['dot-1', 'dot-2', 'dot-3'].forEach((className) => {
    const dot = document.createElement('span');
    dot.className = className;
    dots.appendChild(dot);
  });

  const loadingText = document.createElement('span');
  loadingText.id = 'loadingText';
  loadingText.textContent = 'Thinking...';

  thinking.appendChild(dots);
  thinking.appendChild(loadingText);
  responseArea.appendChild(thinking);

  sendBtn.disabled = true;
  input.disabled = true;
}

function removeThinkingState() {
  const thinking = responseArea.querySelector('.thinking');
  if (thinking) {
    thinking.remove();
  }
}

function showResponse(message) {
  removeThinkingState();
  renderMessage('assistant', message);
}

function showError(message = 'Something went wrong. Please try again.') {
  removeThinkingState();
  renderMessage('assistant', message);
}

function resetControls() {
  sendBtn.disabled = false;
  input.disabled = false;
  input.focus();
}

function clearChat() {
  responseArea.innerHTML = '<p class="placeholder">Ask me anything about coding.</p>';
  input.value = '';
  resetControls();
}

async function saveMessage(role, text) {
  if (!currentUser) {
    return;
  }

  try {
    await addDoc(collection(db, 'users', currentUser.uid, 'messages'), {
      role,
      text,
      createdAt: serverTimestamp()
    });

    const messagesRef = collection(db, 'users', currentUser.uid, 'messages');
    const historyQuery = query(messagesRef, orderBy('createdAt', 'asc'));
    const snapshot = await getDocs(historyQuery);

    if (snapshot.size > 20) {
      const docsToDelete = snapshot.docs.slice(0, snapshot.size - 20);
      await Promise.all(docsToDelete.map((doc) => deleteDoc(doc.ref)));
    }
  } catch (error) {
    console.error('Failed to save message:', error);
  }
}

async function loadHistory(uid) {
  const messagesRef = collection(db, 'users', uid, 'messages');
  const historyQuery = query(messagesRef, orderBy('createdAt', 'desc'), limit(20));
  const snapshot = await getDocs(historyQuery);

  responseArea.innerHTML = '';
  conversationHistory = [];

  const historyDocs = snapshot.docs.slice().reverse();

  historyDocs.forEach((doc) => {
    const data = doc.data();
    const role = data.role;
    const text = data.text;
    renderMessage(role, text);
    conversationHistory.push({ role, content: text });
  });

  conversationHistory = trimConversationHistory(conversationHistory);

  if (conversationHistory.length === 0) {
    responseArea.innerHTML = '<p class="placeholder">Ask me anything about coding.</p>';
  }
}

async function handleSend() {
  const question = input.value.trim();

  if (!question) {
    return;
  }

  input.value = '';
  setThinkingState();

  if (!currentUser) {
    showError('Please sign in before sending a message.');
    resetControls();
    return;
  }

  if (OPENROUTER_API_KEY === 'PASTE_YOUR_API_KEY_HERE') {
    showError('Please replace the API key in script.js with a real OpenRouter key.');
    resetControls();
    return;
  }

  try {
    if (!navigator.onLine) {
      showError('You appear to be offline. Check your internet connection.');
      resetControls();
      return;
    }

    renderMessage('user', question);
    const currentUserMessage = { role: 'user', content: question };
    const historyForApi = trimConversationHistory([...conversationHistory, currentUserMessage]);

    // add a timeout to avoid long hangs when the network is unreachable
    const controller = new AbortController();
    const timeoutMs = 15000; // 15s
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [
          {
            role: 'system',
            content: 'You are a polite and helpful AI assistant. Your goal is to assist people who want to create websites or coding projects but cannot code. Focus on HTML and CSS guidance, offer simple explanations, and keep the tone friendly and encouraging.'
          },
          ...historyForApi
        ]
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    const finalReply = reply || 'Something went wrong. Please try again.';

    conversationHistory.push(currentUserMessage);
    conversationHistory.push({ role: 'assistant', content: finalReply });
    conversationHistory = trimConversationHistory(conversationHistory);
    await saveMessage('user', question);
    await saveMessage('assistant', finalReply);
    showResponse(finalReply);
  } catch (error) {
    console.error(error);
    if (error.name === 'AbortError') {
      showError('Request timed out. Check your connection and try again.');
    } else {
      showError(error.message || 'Something went wrong. Please try again.');
    }
  } finally {
    resetControls();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  handleSend();
});

sendBtn.addEventListener('click', () => {
  handleSend();
});

clearBtn.addEventListener('click', () => {
  clearChat();
});

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    if (!sendBtn.disabled) {
      handleSend();
    }
  }
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
});
