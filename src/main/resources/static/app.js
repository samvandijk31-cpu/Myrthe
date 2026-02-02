const statusEl = document.getElementById("status");
const messagesEl = document.getElementById("messages");
const formEl = document.getElementById("form");
const promptEl = document.getElementById("prompt");
const sendBtn = document.getElementById("send");
const clearBtn = document.getElementById("clear");

const modelEl = document.getElementById("model");
const thinkingEl = document.getElementById("thinkingLevel");
const searchEl = document.getElementById("useSearch");

const dropEl = document.getElementById("drop");
const fileEl = document.getElementById("file");
const filesEl = document.getElementById("files");
const filesHintEl = document.getElementById("filesHint");
const chipsEl = document.getElementById("chips");
const pickBtn = document.getElementById("pick");
const removeAllBtn = document.getElementById("removeAll");
const fileCountEl = document.getElementById("fileCount");

/** @type {Array<{name:string,mimeType:string,text?:string,base64?:string,size:number}>} */
let attachments = [];

function setStatus(text, kind = "idle") {
  statusEl.textContent = text;
  statusEl.classList.remove("busy", "err");
  if (kind === "busy") statusEl.classList.add("busy");
  if (kind === "err") statusEl.classList.add("err");
}

function addBubble(text, cls, whoLabel) {
  const div = document.createElement("div");
  div.className = `bubble ${cls}`;
  const header = document.createElement("div");
  header.className = "bubbleHeader";

  const who = document.createElement("div");
  who.className = "bubbleWho";
  const dot = document.createElement("div");
  dot.className = `dot ${cls}`;
  const label = document.createElement("span");
  label.textContent = whoLabel || (cls === "user" ? "Jij" : cls === "ai" ? "AI" : "Systeem");
  who.appendChild(dot);
  who.appendChild(label);

  const actions = document.createElement("div");
  actions.className = "bubbleActions";
  if (cls === "ai") {
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "iconBtn";
    copyBtn.textContent = "Kopieer";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(body.textContent || "");
        setStatus("Gekopieerd");
        setTimeout(() => setStatus("Klaar"), 800);
      } catch {
        setStatus("Kopiëren mislukt", "err");
      }
    });
    actions.appendChild(copyBtn);
  }

  header.appendChild(who);
  header.appendChild(actions);

  const body = document.createElement("div");
  body.className = "bubbleBody";
  body.textContent = text;

  div.appendChild(header);
  div.appendChild(body);
  messagesEl.appendChild(div);
  div.scrollIntoView({ block: "end", behavior: "smooth" });
  return body; // return body element for appending streamed text
}

function appendToBubble(div, text) {
  div.textContent += text;
  div.scrollIntoView({ block: "end" });
}

function formatBytes(n) {
  if (!Number.isFinite(n)) return "";
  if (n < 1024) return `${n} B`;
  const kb = n / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function extOf(name) {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

function isTextLike(file) {
  const ext = extOf(file.name);
  if ((file.type || "").startsWith("text/")) return true;
  return ["txt","md","markdown","json","csv","tsv","xml","yml","yaml","java","js","ts","jsx","tsx","html","css","py","go","rs","c","cc","cpp","h","hpp","sql","toml","ini","log"].includes(ext);
}

function isImageLike(file) {
  return (file.type || "").startsWith("image/");
}

function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function renderFiles() {
  filesEl.innerHTML = "";
  chipsEl.innerHTML = "";
  fileCountEl.textContent = String(attachments.length);

  if (!attachments.length) {
    filesHintEl.style.display = "block";
    return;
  }
  filesHintEl.style.display = "none";

  for (let idx = 0; idx < attachments.length; idx++) {
    const a = attachments[idx];

    const row = document.createElement("div");
    row.className = "fileRow";

    const left = document.createElement("div");
    left.className = "fileLeft";

    const thumb = document.createElement("div");
    thumb.className = "thumb";
    if ((a.mimeType || "").startsWith("image/") && a.base64) {
      const img = document.createElement("img");
      img.alt = a.name;
      img.src = `data:${a.mimeType};base64,${a.base64}`;
      thumb.appendChild(img);
    } else {
      thumb.textContent = extOf(a.name).slice(0, 4).toUpperCase() || "FILE";
    }

    const meta = document.createElement("div");
    meta.className = "fileMeta";
    const name = document.createElement("div");
    name.className = "fileName";
    name.textContent = a.name;
    const sub = document.createElement("div");
    sub.className = "fileSub";
    sub.textContent = `${a.mimeType} • ${formatBytes(a.size)}`;
    meta.appendChild(name);
    meta.appendChild(sub);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fileBtn";
    btn.textContent = "Verwijder";
    btn.addEventListener("click", () => {
      attachments = attachments.filter((_, i) => i !== idx);
      renderFiles();
    });

    left.appendChild(thumb);
    left.appendChild(meta);
    row.appendChild(left);
    row.appendChild(btn);
    filesEl.appendChild(row);

    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = `<strong>${a.name}</strong> <span>${formatBytes(a.size)}</span>`;
    const x = document.createElement("button");
    x.type = "button";
    x.textContent = "×";
    x.addEventListener("click", () => {
      attachments = attachments.filter((_, i) => i !== idx);
      renderFiles();
    });
    chip.appendChild(x);
    chipsEl.appendChild(chip);
  }
}

async function addFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;

  // Simple safety limits (client-side)
  const MAX_FILES = 8;
  const MAX_EACH = 2 * 1024 * 1024; // 2MB
  setStatus("Bestanden laden…", "busy");

  for (const f of files) {
    if (attachments.length >= MAX_FILES) {
      setStatus(`Max ${MAX_FILES} bestanden`, "err");
      break;
    }
    if (f.size > MAX_EACH) {
      setStatus(`Te groot: ${f.name} (${formatBytes(f.size)})`, "err");
      continue;
    }

    if (isTextLike(f)) {
      const text = await f.text();
      const trimmed = text.length > 200_000 ? (text.slice(0, 200_000) + "\n\n[...truncated...]") : text;
      attachments.push({
        name: f.name,
        mimeType: f.type || "text/plain",
        text: `---\n${f.name}\n---\n${trimmed}`,
        size: f.size,
      });
      continue;
    }

    if (isImageLike(f)) {
      const buf = await f.arrayBuffer();
      attachments.push({
        name: f.name,
        mimeType: f.type || "image/*",
        base64: arrayBufferToBase64(buf),
        size: f.size,
      });
      continue;
    }

    setStatus(`Bestandstype niet ondersteund: ${f.name}`, "err");
  }

  renderFiles();
  setStatus("Klaar");
}

async function sendMessage(message) {
  const payload = {
    message,
    model: (modelEl.value || "").trim() || "gemini-3-flash-preview",
    thinkingLevel: thinkingEl.value || "HIGH",
    useSearch: !!searchEl.checked,
    attachments,
  };

  addBubble(message || "(zonder tekst)", "user");
  const aiBubble = addBubble("", "ai");

  setStatus("Denken…", "busy");
  sendBtn.disabled = true;
  promptEl.disabled = true;
  fileEl.disabled = true;
  clearBtn.disabled = true;
  pickBtn.disabled = true;
  removeAllBtn.disabled = true;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} ${res.statusText}${errText ? `\n${errText}` : ""}`);
    }

    if (!res.body) {
      const txt = await res.text();
      appendToBubble(aiBubble, txt);
      setStatus("Klaar");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      appendToBubble(aiBubble, decoder.decode(value, { stream: true }));
    }

    setStatus("Klaar");
  } catch (e) {
    appendToBubble(aiBubble, `\n\n[Error] ${e?.message || String(e)}`);
    setStatus("Fout", "err");
  } finally {
    sendBtn.disabled = false;
    promptEl.disabled = false;
    fileEl.disabled = false;
    clearBtn.disabled = false;
    pickBtn.disabled = false;
    removeAllBtn.disabled = false;
    promptEl.focus();
  }
}

formEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const message = (promptEl.value || "").trim();
  if (!message && !attachments.length) return;
  promptEl.value = "";
  sendMessage(message);
});

promptEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    formEl.requestSubmit();
  }
});

clearBtn.addEventListener("click", () => {
  attachments = [];
  renderFiles();
  promptEl.value = "";
  promptEl.focus();
});

pickBtn.addEventListener("click", () => fileEl.click());
removeAllBtn.addEventListener("click", () => {
  attachments = [];
  renderFiles();
  setStatus("Klaar");
});

fileEl.addEventListener("change", async (e) => {
  await addFiles(e.target.files);
  fileEl.value = "";
});

// Drag & drop
["dragenter", "dragover"].forEach((evt) => {
  dropEl.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropEl.classList.add("drag");
  });
});
["dragleave", "drop"].forEach((evt) => {
  dropEl.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropEl.classList.remove("drag");
  });
});
dropEl.addEventListener("drop", async (e) => {
  await addFiles(e.dataTransfer.files);
});

renderFiles();
setStatus("Klaar");


