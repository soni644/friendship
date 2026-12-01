const $ = (id) => document.getElementById(id);
const CFG = window.CONFIG;
const db = CFG.SUPABASE_URL && CFG.SUPABASE_KEY && window.supabase
  ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY, { auth: { persistSession: false, storageKey: "visitor" } }) : null;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const niceDate = (d) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
const fileUrl = (path) => db.storage.from("memories").getPublicUrl(path).data.publicUrl;

/* Sparkle burst on every button */
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const r = b.getBoundingClientRect();
  FX.burst(e.clientX || r.x + r.width / 2, e.clientY || r.y + r.height / 2, 24);
});

/* Opening */
$("openBtn").addEventListener("click", () => {
  $("openBtn").disabled = true;
  $("intro").classList.add("opening");
  [0, 450, 900, 1300].forEach((t) => setTimeout(() => FX.burst(innerWidth * (.2 + Math.random() * .6), innerHeight * (.25 + Math.random() * .45), 90, 9), t));
  setTimeout(() => {
    $("site").hidden = false; document.body.classList.remove("locked");
    scrollTo({ top: 0, behavior: "instant" }); $("intro").classList.add("gone");
    watch();
  }, FX.calm ? 0 : 1700);
  setTimeout(() => { $("intro").hidden = true; }, FX.calm ? 20 : 3000);
});

/* Word-by-word reveal */
const typed = $("typed");
if (!FX.calm) {
  const words = typed.textContent.trim().split(/\s+/);
  typed.textContent = ""; typed.classList.add("typing");
  words.forEach((word) => typed.append(el("span", { className: "word", textContent: word }), " "));
}

/* Scroll effects (started after the surprise opens) */
function watch() {
  const once = (target, fn, threshold) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { fn(); o.disconnect(); } }, { threshold }).observe(target);
  document.querySelectorAll(".reveal").forEach((s) => once(s, () => s.classList.add("visible"), .03));
  once(typed, () => typed.querySelectorAll(".word").forEach((w, i) => setTimeout(() => w.classList.add("on"), i * 110)), .4);
  const links = [...document.querySelectorAll(".nav a")];
  const spy = new IntersectionObserver((list) => list.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.hash === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section").forEach((s) => spy.observe(s));
  new IntersectionObserver(([e]) => FX.finale(e.isIntersecting), { threshold: .15 }).observe($("surprise"));
}
addEventListener("scroll", () => $("topBtn").classList.toggle("show", scrollY > 600), { passive: true });
$("topBtn").addEventListener("click", () => scrollTo({ top: 0, behavior: FX.calm ? "auto" : "smooth" }));
$("bigHeart").addEventListener("click", () => { const r = $("bigHeart").getBoundingClientRect(); FX.burst(r.x + r.width / 2, r.y + r.height / 2, 160, 11); });

/* Love cards */
["Thank you for always showing up.", "Thank you for being YOU.", "Thank you for checking on me.", "Thank you for making time.",
 "Thank you for understanding me.", "Thank you for being patient with me.", "Thank you for being my friend."].forEach((text, i) => {
  const front = el("span", { className: "face front glass ring" }, el("b", { textContent: ["🫶🏽", "💛", "🥹", "✨", "💕", "💖", "❤️"][i] }), el("small", { textContent: "Reveal me" }));
  const back = el("span", { className: "face back ring" }, text, el("i", { textContent: "✦ ♡ ✦" }));
  const card = el("button", { type: "button", className: "card" }, el("span", { className: "inner" }, front, back));
  card.setAttribute("aria-label", text);
  card.addEventListener("click", () => card.classList.toggle("flipped"));
  $("cards").append(card);
});

/* Photos */
let photos = [], current = 0, lastFocus;
function placeholder() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="#241b0d"/><text x="400" y="510" font-size="46" fill="#e5c77a" font-family="Georgia" text-anchor="middle">Photo coming soon</text></svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
function picture(src, alt) {
  const img = el("img", { alt, loading: "lazy", decoding: "async" });
  img.onerror = () => { img.onerror = null; img.src = placeholder(); };
  img.src = src; return img;
}
const isVideo = (src) => /\.(mp4|webm|mov)$/i.test(src);
function clip(src, label) {
  // "#t=0.1" makes phones show the first frame as the cover
  const v = el("video", { src: src + "#t=0.1", muted: true, playsInline: true, preload: "metadata" });
  v.setAttribute("aria-label", label); return v;
}
function drawGallery() {
  $("gallery").replaceChildren(...photos.map((p, i) => {
    const label = p.caption || "Our memory", video = isVideo(p.src);
    const media = video ? clip(p.src, label) : picture(p.src, label);
    const b = el("button", { type: "button", className: video ? "photo video" : "photo" }, media, el("span", { textContent: p.caption || "♡" }));
    b.addEventListener("click", () => openBox(i));
    return el("div", { className: "float" }, b);
  }));
}
function show(i) {
  current = (i + photos.length) % photos.length;
  const p = photos[current], video = isVideo(p.src), v = $("lbVideo");
  v.pause();
  v.hidden = !video; $("lbImg").hidden = video;
  if (video) {
    if (playing) $("musicBtn").click(); // pause the music so the video can be heard
    v.src = p.src; v.play().catch(() => {});
  } else {
    v.removeAttribute("src");
    $("lbImg").src = $("gallery").children[current].querySelector("img").getAttribute("src");
    $("lbImg").alt = p.caption || "Our memory";
  }
  $("lbCap").textContent = p.caption;
}
function openBox(i) { lastFocus = document.activeElement; show(i); $("lightbox").hidden = false; document.body.classList.add("locked"); document.querySelector(".lb-close").focus(); }
function closeBox() { $("lbVideo").pause(); $("lightbox").hidden = true; document.body.classList.remove("locked"); lastFocus?.focus({ preventScroll: true }); }
document.querySelector(".lb-close").onclick = closeBox;
document.querySelector(".lb-prev").onclick = () => show(current - 1);
document.querySelector(".lb-next").onclick = () => show(current + 1);
$("lightbox").addEventListener("click", (e) => { if (e.target === $("lightbox")) closeBox(); });
addEventListener("keydown", (e) => {
  if ($("lightbox").hidden) return;
  if (e.key === "Escape") closeBox();
  if (e.key === "ArrowLeft") show(current - 1);
  if (e.key === "ArrowRight") show(current + 1);
  if (e.key === "Tab") {
    const b = [...$("lightbox").querySelectorAll("button, video:not([hidden])")], n = b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
    e.preventDefault(); b[(n + b.length) % b.length].focus();
  }
});
let touch = 0;
$("lightbox").addEventListener("touchstart", (e) => { touch = e.touches[0].clientX; }, { passive: true });
$("lightbox").addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - touch; if (Math.abs(d) > 50) show(current + (d < 0 ? 1 : -1)); });

/* Timeline */
function drawTimeline(items) {
  $("line").replaceChildren(...items.map((m) => {
    const card = el("div", { className: "entry glass" });
    if (m.date) card.append(el("time", { dateTime: m.date, textContent: niceDate(m.date + "T00:00:00") }));
    card.append(el("h3", { textContent: m.title }), el("p", { textContent: m.description || "" }));
    if (m.src) card.append(picture(m.src, m.title));
    return el("li", {}, card);
  }));
}

/* Load content: Supabase first, local placeholders until you upload */
async function loadContent() {
  photos = window.LOCAL_PHOTOS; let line = window.LOCAL_TIMELINE;
  if (db) {
    try {
      const [p, m] = await Promise.all([
        db.from("photos").select("*").order("sort_order").order("created_at"),
        db.from("memories").select("*").order("event_date", { nullsFirst: false }).order("created_at")
      ]);
      if (p.data?.length) photos = p.data.map((x) => ({ src: fileUrl(x.path), caption: x.caption }));
      if (m.data?.length) line = m.data.map((x) => ({ date: x.event_date, title: x.title, description: x.description, src: x.photo_path ? fileUrl(x.photo_path) : "" }));
    } catch (err) { console.warn("Showing local content.", err); }
  }
  drawGallery(); drawTimeline(line);
}
loadContent();

/* Notes */
async function loadNotes() {
  if (!db) return;
  const { data, error } = await db.from("notes").select("name,message,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) { $("notesList").textContent = "The notes couldn't load just now. Please refresh in a moment."; return; }
  $("notesList").replaceChildren(...data.map((n) => el("article", { className: "note" }, el("p", { textContent: n.message }), el("small", { textContent: `— ${n.name}, ${niceDate(n.created_at)}` }))));
}
if (!db) $("sendBtn").textContent = "SEND ON WHATSAPP ♡";
$("noteForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("noteName").value.trim(), message = $("noteMessage").value.trim(), status = $("noteStatus");
  if (!name || !message) { status.textContent = "Please write your name and a message."; return; }
  if (!db) {
    open(`https://wa.me/${CFG.MY_WHATSAPP}?text=${encodeURIComponent(`A note from ${name} ♡\n\n${message}`)}`, "_blank", "noopener");
    status.textContent = "Now press send in WhatsApp to deliver your note."; return;
  }
  $("sendBtn").disabled = true; status.textContent = "Sending...";
  const { error } = await db.from("notes").insert({ name, message });
  if (error) status.textContent = "That didn't send. Your message is still here, so please try again.";
  else { $("noteMessage").value = ""; status.textContent = "Your note is saved. Thank you 💛"; await loadNotes(); }
  $("sendBtn").disabled = false;
});
loadNotes();

/* Music: off until tapped */
let playing = false, audio, synth, loop;
function musicState(on) {
  playing = on; const b = $("musicBtn");
  b.textContent = on ? "❚❚ Pause" : "▶ Music"; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Pause music" : "Play music");
}
$("musicBtn").addEventListener("click", () => {
  musicState(!playing); clearInterval(loop);
  if (CFG.MUSIC_FILE) {
    if (!audio) { audio = new Audio(CFG.MUSIC_FILE); audio.loop = true; audio.volume = .5; }
    if (playing) audio.play().catch(() => musicState(false)); else audio.pause();
  } else if (playing) {
    synth ||= new (window.AudioContext || window.webkitAudioContext)(); synth.resume();
    const notes = [261.6, 329.6, 392, 493.9, 523.3, 493.9, 392, 329.6, 220, 261.6, 329.6, 440]; let i = 0;
    const play = () => {
      const o = synth.createOscillator(), g = synth.createGain(), t = synth.currentTime;
      o.frequency.value = notes[i++ % notes.length]; g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(.07, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4);
      o.connect(g).connect(synth.destination); o.start(t); o.stop(t + 2.5);
    };
    play(); loop = setInterval(play, 650);
  } else synth?.suspend();
});
