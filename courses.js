(async () => {
  const { data, error } = await allCourses();
  const list = data || [];
  $("#wingCards").innerHTML = wingCards(error ? null : list);
  const draw = () => {
    const s = $("#find").value.toLowerCase(), rows = list.filter((c) => `${c.title} ${c.short_description}`.toLowerCase().includes(s));
    $("#courseGrid").innerHTML = rows.length ? rows.map(card).join("") : empty(error ? "কোর্স লোড করা যায়নি।" : "কোনো কোর্স পাওয়া যায়নি।");
  };
  $("#find").oninput = draw; draw(); reveal();
})();
calendar($("#cal"));
