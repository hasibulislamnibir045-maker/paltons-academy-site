Admin.boot({ title: "Settings", crumbs: [["System"], ["Settings"]], render: async (el, { user, profile }) => {
  const TABS = [["general", "General"], ["profile", "Admin Profile"], ["preferences", "Preferences"], ["notifications", "Notifications"], ["status", "Connection Status"]];
  el.innerHTML = `<div class="ph"><div><h1>Settings</h1><p class="mu">Academy information, your profile and interface preferences.</p></div></div><div class="tabs" id="st">${TABS.map((t) => `<button data-t="${t[0]}">${t[1]}</button>`).join("")}</div><div id="sp"></div>`;
  const S = {};
  const { data: rows, error: se } = await sb.from("site_settings").select("key,value");
  (rows || []).forEach((r) => { S[r.key] = r.value; });
  const inp = (id, l, v, ty = "text", x = "") => `<label for="${id}">${l}</label><input id="${id}" type="${ty}" value="${esc(v)}" ${x}>`;
  const msg = (t, ok) => `<div class="err ${ok ? "ok" : ""}">${esc(t)}</div>`;
  const P = {
    general: () => `<div class="card f">${se ? msg("Settings table not found. Run admin/sql/admin-schema.sql in Supabase to enable saving.") : ""}<div class="fg"><div>${inp("a_name", "Academy Name", S.academy_name ?? "Polton's Academy")}${inp("a_mail", "Contact Email", S.contact_email ?? "", "email")}${inp("a_web", "Website URL", S.website_url ?? "", "url", 'placeholder="https://"')}</div><div>${inp("a_phone", "Phone Number", S.phone ?? "", "tel")}${inp("a_logo", "Academy Logo (image URL)", S.logo_url ?? "", "url", 'placeholder="https://"')}<p class="hint">Direct logo upload comes in a later phase. Paste an image link for now.</p></div></div><div id="gm"></div><button class="btn p" id="gs" style="margin-top:18px">Save changes</button></div>`,
    profile: () => `<div class="g2"><div class="card f"><h3>Admin Profile</h3>${inp("p_name", "Name", profile.full_name ?? "")}${inp("p_mail", "Email", profile.email ?? user.email, "email", "disabled")}${inp("p_phone", "Phone", profile.phone ?? "", "tel")}${inp("p_av", "Profile Photo (image URL)", profile.avatar_url ?? "", "url", 'placeholder="https://"')}<div id="pm"></div><button class="btn p" id="ps" style="margin-top:18px">Save profile</button></div>
<div class="card f"><h3>Change Password</h3>${inp("w1", "New password (min. 8 characters)", "", "password", 'autocomplete="new-password"')}${inp("w2", "Confirm new password", "", "password", 'autocomplete="new-password"')}<div id="wm"></div><button class="btn p" id="pw" style="margin-top:18px">Update password</button></div></div>`,
    preferences: () => `<div class="card f"><h3>Interface Preferences</h3><label for="th">Theme</label><select id="th">${["light", "dark", "system"].map((v) => `<option value="${v}" ${LS.get("adm_theme", "light") === v ? "selected" : ""}>${v[0].toUpperCase() + v.slice(1)}</option>`).join("")}</select><label for="sd">Sidebar on desktop</label><select id="sd"><option value="open" ${LS.get("adm_side", "open") === "open" ? "selected" : ""}>Expanded</option><option value="col" ${LS.get("adm_side", "open") === "col" ? "selected" : ""}>Collapsed</option></select><p class="hint">Preferences are saved on this device.</p><button class="btn p" id="pf" style="margin-top:18px">Save preferences</button></div>`,
    notifications: () => `<div class="card f"><h3>Notification Preference</h3>${[["n_app", "New admission application"], ["n_pay", "Payment awaiting verification"], ["n_week", "Weekly summary"]].map(([k, l]) => `<div class="tg"><label for="${k}" style="margin:0">${l}</label><input type="checkbox" id="${k}" ${LS.get("adm_" + k, "1") === "1" ? "checked" : ""}></div>`).join("")}<p class="hint">Saved on this device. Email and push delivery are planned for a later phase.</p><button class="btn p" id="nf" style="margin-top:18px">Save</button></div>`,
    status: () => `<div class="card"><div class="rh"><h3>Supabase Connection Status</h3><button class="btn" id="rc"><i class="fa-solid fa-rotate"></i> Re-check</button></div><div class="tw"><table class="tb" id="sc"></table></div></div>`,
  };
  const save = async (id, fn, ok) => { const b = $(id); b.disabled = true; const r = await fn(); b.disabled = false; return r; };
  const W = {
    general() { $("#gs").onclick = () => save("#gs", async () => {
      const r = [["academy_name", "a_name"], ["contact_email", "a_mail"], ["website_url", "a_web"], ["phone", "a_phone"], ["logo_url", "a_logo"]].map(([k, i]) => ({ key: k, value: $("#" + i).value.trim(), updated_at: new Date().toISOString() }));
      const { error } = await sb.from("site_settings").upsert(r, { onConflict: "key" });
      $("#gm").innerHTML = msg(error ? error.message : "Saved.", !error); if (!error) r.forEach((x) => { S[x.key] = x.value; });
    }); },
    profile() {
      $("#ps").onclick = () => save("#ps", async () => {
        const { error } = await sb.from("profiles").update({ full_name: $("#p_name").value.trim(), phone: $("#p_phone").value.trim(), avatar_url: $("#p_av").value.trim() }).eq("id", user.id);
        $("#pm").innerHTML = msg(error ? error.message : "Profile saved.", !error); if (!error) { profile.full_name = $("#p_name").value.trim(); toast("Profile saved"); }
      });
      $("#pw").onclick = () => save("#pw", async () => {
        const a = $("#w1").value, b = $("#w2").value;
        if (a.length < 8) { $("#wm").innerHTML = msg("Password must be at least 8 characters."); return; }
        if (a !== b) { $("#wm").innerHTML = msg("Passwords do not match."); return; }
        const { error } = await sb.auth.updateUser({ password: a });
        $("#wm").innerHTML = msg(error ? error.message : "Password updated.", !error); if (!error) { $("#w1").value = ""; $("#w2").value = ""; }
      });
    },
    preferences() { $("#pf").onclick = () => { LS.set("adm_theme", $("#th").value); LS.set("adm_side", $("#sd").value); applyTheme(); $("#app").classList.toggle("col", $("#sd").value === "col"); toast("Preferences saved"); }; },
    notifications() { $("#nf").onclick = () => { ["n_app", "n_pay", "n_week"].forEach((k) => LS.set("adm_" + k, $("#" + k).checked ? "1" : "0")); toast("Saved"); }; },
    status() {
      const run = async () => {
        const t = $("#sc"); t.innerHTML = '<tr><td class="mu">Checking...</td></tr>';
        const t0 = performance.now(), db = await sb.from("courses").select("id", { count: "exact", head: true }), ms = Math.round(performance.now() - t0);
        const { data: { session } } = await sb.auth.getSession();
        const row = (a, ok, b) => `<tr><td>${a}</td><td><span class="chip ${ok ? "" : "dn"}">${ok ? "OK" : "Problem"}</span></td><td class="mu">${esc(b)}</td></tr>`;
        t.innerHTML = row("Project", true, new URL(SUPABASE_URL).host) + row("Auth session", !!session, session ? "Signed in as " + session.user.email : "No session") + row("Database read", !db.error, db.error ? db.error.message : `Reached in ${ms} ms`) + row("Admin role", ADMIN_ROLES.includes(profile.role), "Role: " + profile.role) + row("Settings table", !se, se ? "Run admin-schema.sql" : "Available") + row("Key type", !SUPABASE_KEY.includes("service_role"), "Publishable key in use; RLS enforced");
      };
      $("#rc").onclick = run; run();
    },
  };
  function show(t) {
    if (!P[t]) t = "general";
    $$("#st button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
    $("#sp").innerHTML = P[t](); W[t]();
  }
  $("#st").onclick = (e) => { const b = e.target.closest("button"); if (b) { history.replaceState(null, "", "#" + b.dataset.t); show(b.dataset.t); markActive(); } };
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1) || "general");
} });
