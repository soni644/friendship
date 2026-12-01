/* Private dashboard. Real protection comes from the database rules in supabase-setup.sql:
   only accounts listed in the "admins" table can change anything. */
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const say = (text) => { $("msg").textContent = text; };
const CFG = window.CONFIG;
let db, editing = null;

const check = ({ data, error }) => { if (error) throw error; return data; };
const url = (path) => db.storage.from("memories").getPublicUrl(path).data.publicUrl;
async function run(task, done) {
  const buttons = document.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true)); say("Working...");
  try { await task(); say(done); } catch (err) { say("Something went wrong: " + err.message); }
  buttons.forEach((b) => (b.disabled = false));
}
/* Resize large phone photos so the website loads quickly */
async function shrink(file) {
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(`${file.name} can't be read here. Save it as JPG or PNG and try again.`); }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const c = el("canvas", { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Could not process " + file.name))), "image/jpeg", .85));
}
const VIDEO_TYPES = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
async function store(file) {
  const ext = VIDEO_TYPES[file.type];
  if (ext) {
    if (file.size > 50 * 1024 * 1024) throw new Error(`${file.name} is over 50 MB. Trim or compress it and try again.`);
    const name = `${crypto.randomUUID()}.${ext}`;
    check(await db.storage.from("memories").upload(name, file, { contentType: file.type, cacheControl: "31536000" }));
    return name;
  }
  const path = `${crypto.randomUUID()}.jpg`;
  check(await db.storage.from("memories").upload(path, await shrink(file), { contentType: "image/jpeg", cacheControl: "31536000" }));
  return path;
}
const unstore = async (path) => { if (path) check(await db.storage.from("memories").remove([path])); };
/* .select() lets us notice when the security rules blocked a change */
async function change(query) { if (!check(await query.select()).length) throw new Error("Nothing was changed. Check that you are signed in as the admin."); }
const button = (text, fn) => el("button", { type: "button", className: "small", textContent: text, onclick: fn });

async function refresh() {
  const photos = check(await db.from("photos").select("*").order("sort_order").order("created_at"));
  $("photoList").replaceChildren(...photos.map((p) => {
    const caption = el("input", { value: p.caption, maxLength: 120, ariaLabel: "Caption" });
    const order = el("input", { type: "number", value: p.sort_order, ariaLabel: "Order number" });
    return el("div", { className: "item" }, /\.(mp4|webm|mov)$/i.test(p.path) ? el("video", { src: url(p.path) + "#t=0.1", controls: true, preload: "metadata" }) : el("img", { src: url(p.path), alt: "" }), el("div", {}, caption, order,
      button("Save", () => run(async () => { await change(db.from("photos").update({ caption: caption.value.trim(), sort_order: parseInt(order.value, 10) || 0 }).eq("id", p.id)); await refresh(); }, "Saved ♡")),
      button("Remove", () => confirm("Remove this from the gallery?") && run(async () => { await change(db.from("photos").delete().eq("id", p.id)); await unstore(p.path); await refresh(); }, "Removed"))));
  }));
  const memories = check(await db.from("memories").select("*").order("event_date", { nullsFirst: false }).order("created_at"));
  $("memoryList").replaceChildren(...memories.map((m) => el("div", { className: "item" },
    ...(m.photo_path ? [el("img", { src: url(m.photo_path), alt: "" })] : []),
    el("div", {}, el("strong", { textContent: m.title }), el("p", { textContent: [m.event_date, m.description].filter(Boolean).join(" · ") }),
      button("Edit", () => {
        editing = m; $("mDate").value = m.event_date || ""; $("mTitle").value = m.title; $("mDesc").value = m.description;
        $("memoryHeading").textContent = "Edit memory"; $("cancelEdit").hidden = false; $("memory").scrollIntoView();
      }),
      button("Remove", () => confirm("Remove this memory?") && run(async () => { await change(db.from("memories").delete().eq("id", m.id)); await unstore(m.photo_path); resetMemory(); await refresh(); }, "Memory removed"))))));
  const notes = check(await db.from("notes").select("*").order("created_at", { ascending: false }));
  $("noteList").replaceChildren(...(notes.length ? notes.map((n) => el("div", { className: "item" }, el("div", {}, el("strong", { textContent: n.name }), el("p", { textContent: n.message }),
    button("Delete", () => confirm("Delete this note?") && run(async () => { await change(db.from("notes").delete().eq("id", n.id)); await refresh(); }, "Note deleted"))))) : [el("p", { textContent: "No notes yet." })]));
}
function resetMemory() { editing = null; $("memory").reset(); $("memoryHeading").textContent = "Add a timeline memory"; $("cancelEdit").hidden = true; }

async function showView() {
  const { data: { session } } = await db.auth.getSession();
  let admin = false;
  if (session) {
    admin = (await db.rpc("is_admin")).data === true;
    if (!admin) { await db.auth.signOut(); say("This account is not allowed to manage the website."); }
  }
  $("login").hidden = admin; $("panel").hidden = !admin;
  if (admin) await run(refresh, "");
}

if (!CFG.SUPABASE_URL || !CFG.SUPABASE_KEY) $("setup").hidden = false;
else if (!window.supabase) say("Couldn't load Supabase. Check your internet connection and refresh.");
else {
  db = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
  $("login").onsubmit = (e) => { e.preventDefault(); run(async () => {
    check(await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value }));
    $("password").value = "";
  }, "").then(() => db.auth.getSession()).then(({ data }) => data.session && showView()); };
  $("logout").onclick = async () => { await db.auth.signOut(); location.reload(); };
  $("upload").onsubmit = (e) => { e.preventDefault(); run(async () => {
    const caption = $("caption").value.trim();
    for (const file of $("files").files) {
      const path = await store(file);
      const { error } = await db.from("photos").insert({ path, caption });
      if (error) { await unstore(path); throw error; }
    }
    $("upload").reset(); await refresh();
  }, "Uploaded ♡"); };
  $("memory").onsubmit = (e) => { e.preventDefault(); run(async () => {
    const old = editing, file = $("mFile").files[0];
    const row = { event_date: $("mDate").value || null, title: $("mTitle").value.trim(), description: $("mDesc").value.trim() };
    if (file) row.photo_path = await store(file);
    try { await change(old ? db.from("memories").update(row).eq("id", old.id) : db.from("memories").insert(row)); }
    catch (err) { await unstore(row.photo_path); throw err; }
    if (file && old) await unstore(old.photo_path);
    resetMemory(); await refresh();
  }, "Memory saved ♡"); };
  $("cancelEdit").onclick = resetMemory;
  showView();
}
