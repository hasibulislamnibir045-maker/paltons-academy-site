// স্টুডেন্ট (login.html) ও অ্যাডমিন (admin/index.html) দুই লগইনই এখানে
const isAdminPage = /\/admin\//.test(location.pathname);
const msg = (t, ok) => { $("#msg").textContent = t; $("#msg").className = "msg" + (ok ? " ok" : ""); };
const ERR = { "Invalid login credentials": "ইমেইল/মোবাইল বা পাসওয়ার্ড ভুল।", "Email not confirmed": "আগে ইমেইলে পাঠানো লিংকে ক্লিক করে অ্যাকাউন্ট নিশ্চিত করুন।", "User already registered": "এই ইমেইলে আগেই অ্যাকাউন্ট আছে।" };
const NEXT = (() => { if (isAdminPage) return "dashboard.html"; const n = param("next") || ""; return /^[\w-]+\.html([?#][\w=&.#-]*)?$/.test(n) ? n : "dashboard.html"; })();
const here = (p) => new URL(p, location.href).href;
// মোবাইল নম্বর দিলে ভেতরে একটি অদৃশ্য ইমেইল (01XXXXXXXXX@phone.polton.academy) দিয়ে অ্যাকাউন্ট চলে
const who = (v) => { const d = String(v || "").replace(/[\s\-()]/g, ""), m = d.match(/^(?:\+?88)?(01[3-9]\d{8})$/); return m ? { email: m[1] + "@phone.polton.academy", phone: m[1] } : { email: String(v || "").trim(), phone: null }; };
let mode = "in"; // in | up | forgot | reset

async function enter() {
  if (isAdminPage) {
    const m = await me();
    if (!ADMIN.includes(m?.profile.role)) {
      await sb.auth.signOut();
      return msg("এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই। (" + (m?.user.email || "") + ")");
    }
  }
  location.replace(NEXT);
}
function setMode(m) {
  mode = m; msg("");
  $("#ttl").textContent = { in: "লগইন", up: "নতুন অ্যাকাউন্ট", forgot: "পাসওয়ার্ড রিসেট", reset: "নতুন পাসওয়ার্ড দিন" }[m];
  $("#go").textContent = { in: "লগইন করুন", up: "অ্যাকাউন্ট খুলুন", forgot: "রিসেট লিংক পাঠান", reset: "পাসওয়ার্ড সেভ করুন" }[m];
  $("#gName").hidden = m !== "up"; $("#gPw").hidden = m === "forgot"; $("#gEmail").hidden = m === "reset";
  $("#gg").hidden = m === "forgot" || m === "reset"; $("#forgot").hidden = m !== "in"; $("#sw").hidden = m === "reset";
  $("#sw").textContent = m === "in" ? "অ্যাকাউন্ট নেই? নতুন খুলুন" : "লগইনে ফিরে যান";
}
if (!isAdminPage) { $("#sw").onclick = () => setMode(mode === "in" ? "up" : "in"); $("#forgot").onclick = () => setMode("forgot"); }

$("#f").onsubmit = async (e) => {
  e.preventDefault();
  const id = who($("#em").value), email = id.email, password = $("#pw").value;
  if (mode !== "reset" && !email) return msg("ইমেইল বা মোবাইল নম্বর দিন।");
  if (mode !== "reset" && !id.phone && !/^\S+@\S+\.\S+$/.test(email)) return msg("সঠিক ইমেইল বা ১১ সংখ্যার মোবাইল নম্বর (01XXXXXXXXX) দিন।");
  if (mode === "forgot" && id.phone) return msg("মোবাইল নম্বরের অ্যাকাউন্টে রিসেট লিংক যায় না। পাসওয়ার্ড ভুলে গেলে WhatsApp-এ আমাদের জানান।");
  if (mode !== "forgot" && password.length < 6) return msg("কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।");
  if (mode === "up" && !$("#nm").value.trim()) return msg("আপনার নাম দিন।");
  $("#go").disabled = true; msg("অপেক্ষা করুন...", true);
  const r = mode === "up" ? await sb.auth.signUp({ email, password, options: { data: { full_name: $("#nm").value.trim(), phone: id.phone || undefined }, emailRedirectTo: here("login.html") } })
    : mode === "forgot" ? await sb.auth.resetPasswordForEmail(email, { redirectTo: here("login.html?reset=1") })
    : mode === "reset" ? await sb.auth.updateUser({ password })
    : await sb.auth.signInWithPassword({ email, password });
  $("#go").disabled = false;
  if (r.error) return msg(ERR[r.error.message] || r.error.message);
  if (mode === "forgot") return msg("ইমেইলে রিসেট লিংক পাঠানো হয়েছে।", true);
  if (mode === "up" && !r.data.session) return msg(id.phone ? "অ্যাকাউন্ট তৈরি হয়েছে, এখন লগইন করুন।" : "ইমেইলে নিশ্চিতকরণ লিংক পাঠানো হয়েছে।", true);
  if (mode === "up" && id.phone) { try { await sb.rpc("update_my_profile", { p_name: $("#nm").value.trim(), p_phone: id.phone, p_address: "", p_institution: "", p_guardian: "", p_avatar: "" }); } catch (e) { /* ঐচ্ছিক */ } }
  enter();
};
$("#gg").onclick = async () => {
  const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: here(isAdminPage ? "index.html" : "login.html?next=" + encodeURIComponent(NEXT)) } });
  if (error) msg(error.message);
};
if (param("reset")) setMode("reset");
else sb.auth.getSession().then(({ data }) => { if (data.session) enter(); });
sb.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY" && !isAdminPage) setMode("reset"); });
