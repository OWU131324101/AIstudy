(function () {
  var LINKS = [
    ["index.html",   "🏠", "ホーム"],
    ["ai.html",      "✧",  "AIの学習提案"],
    ["task.html",    "📝", "課題を登録"],
    ["study.html",   "📚", "テスト対策"],
    ["setting.html", "⚙️", "得意・苦手の設定"]
  ];

  var header = document.querySelector(".app-header");
  if (!header) return;

  var current = location.pathname.split("/").pop() || "index.html";

  // ボタン
  var toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "menu-toggle";
  toggle.setAttribute("aria-label", "メニューを開く");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "sideMenu");
  toggle.innerHTML = "<span></span><span></span><span></span>";
  header.appendChild(toggle);

  // 暗い背景
  var overlay = document.createElement("div");
  overlay.className = "menu-overlay";

  // メニュー本体
  var nav = document.createElement("nav");
  nav.id = "sideMenu";
  nav.className = "side-menu";
  nav.setAttribute("aria-label", "メインメニュー");

  LINKS.forEach(function (item) {
    var a = document.createElement("a");
    a.href = item[0];
    a.className = "side-link";
    if (item[0] === current) {
      a.classList.add("current");
      a.setAttribute("aria-current", "page");
    }
    var icon = document.createElement("span");
    icon.className = "side-icon";
    icon.textContent = item[1];
    var text = document.createElement("span");
    text.textContent = item[2];
    a.append(icon, text);
    nav.appendChild(a);
  });

  document.body.append(overlay, nav);

  function setOpen(open) {
    nav.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    document.body.style.overflow = open ? "hidden" : "";
  }

  toggle.addEventListener("click", function () {
    setOpen(!nav.classList.contains("open"));
  });
  overlay.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
})();
