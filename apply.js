sb.from("courses").select("id,title").eq("status", "published").then(({ data }) => (data || []).forEach((c) => $("#c").add(new Option(c.title, c.id))));
$("#f").onsubmit = async (e) => {
  e.preventDefault();
  const v = (i) => $("#" + i).value.trim() || null, m = $("#msg");
  m.className = "msg";
  if (!v("n") || !/^(\+?88)?01\d{9}$/.test((v("p") || "").replace(/[\s-]/g, ""))) { m.textContent = "নাম ও সঠিক মোবাইল নম্বর দিন।"; return; }
  $("#s").disabled = true;
  const { error } = await sb.from("admissions").insert({ full_name: v("n"), father_name: v("fa"), mother_name: v("mo"), phone: v("p"), email: v("e"), address: v("a"), qualification: v("q"), course_id: v("c") });
  $("#s").disabled = false;
  if (error) { m.textContent = error.message; return; }
  e.target.reset(); m.className = "msg ok"; m.textContent = "আবেদন জমা হয়েছে। অনুমোদনের পর আপনার সাথে যোগাযোগ করা হবে।";
};
