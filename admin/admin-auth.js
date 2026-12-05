(async () => {
  if (new URLSearchParams(location.search).get("denied")) { const e = $("#er"); e.hidden = false; e.textContent = "This account does not have admin access."; }
  if (await guard(true)) { location.replace("dashboard.html"); return; }
  const go = async () => {
    const b = $("#go"), e = $("#er"); e.hidden = true; b.disabled = true; b.textContent = "Signing in...";
    const { error } = await sb.auth.signInWithPassword({ email: $("#em").value.trim(), password: $("#pw").value });
    if (error) { e.hidden = false; e.textContent = error.message === "Invalid login credentials" ? "Incorrect email or password." : error.message; b.disabled = false; b.textContent = "Sign in"; return; }
    if (await guard(true)) { location.replace("dashboard.html"); return; }
    await sb.auth.signOut(); e.hidden = false; e.textContent = "This account does not have admin access."; b.disabled = false; b.textContent = "Sign in";
  };
  $("#go").onclick = go; $("#pw").onkeydown = (e) => { if (e.key === "Enter") go(); };
  $("#gg").onclick = async () => { const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/admin/dashboard.html" } }); if (error) { $("#er").hidden = false; $("#er").textContent = error.message; } };
})();
