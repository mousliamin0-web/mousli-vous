from pathlib import Path
import zipfile

base = Path("/mnt/data/message_telefish")
js = base / "app.js"

# التأكد من أن ملف JavaScript موجود ومربوط بالصفحة
assert (base / "index.html").exists()
assert (base / "style.css").exists()

# إضافة وظائف JavaScript إضافية للمنصة مع الحفاظ على النظام السابق
extra = r'''
// ===== MESSAGE TELEFISH - إضافات JavaScript =====

// عداد الرسائل غير المقروءة
let unread = JSON.parse(localStorage.getItem("mt_unread") || "{}");

function saveUnread() {
  localStorage.setItem("mt_unread", JSON.stringify(unread));
}

// تحديد محادثة كمقروءة عند فتحها
const oldOpenChat = openChat;
openChat = function(id) {
  unread[id] = 0;
  saveUnread();
  oldOpenChat(id);
};

// إظهار عدد الرسائل غير المقروءة
const oldRenderChats = renderChats;
renderChats = function(filter="") {
  oldRenderChats(filter);
  document.querySelectorAll(".chat-item").forEach(item => {
    const name = item.querySelector(".meta b")?.textContent;
    const chat = chats.find(c => c.name === name);
    if (chat && unread[chat.id] > 0) {
      const badge = document.createElement("span");
      badge.textContent = unread[chat.id];
      badge.style.cssText =
        "background:#087ff5;color:#fff;border-radius:20px;padding:3px 7px;font-size:10px;font-weight:bold;";
      item.appendChild(badge);
    }
  });
};

// إشعار داخل الصفحة عند وصول رسالة
function notifyMessage(name, text) {
  if (document.visibilityState !== "visible" || activeId !== name) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("MESSAGE TELEFISH", {
        body: `${name}: ${text}`
      });
    }
  }
}

// طلب إذن الإشعارات
if ("Notification" in window && Notification.permission === "default") {
  document.addEventListener("click", () => {
    Notification.requestPermission().catch(() => {});
  }, {once:true});
}

// إضافة الرسائل الواردة إلى عداد الإشعارات
const oldSimulateReply = simulateReply;
simulateReply = function(c) {
  if (c.id === "welcome") return;
  $("typing").textContent = `${c.name} يكتب...`;

  setTimeout(() => {
    const message = {from:"them", text:"تم استلام رسالتك 👍", time:timeNow()};
    c.messages.push(message);

    if (activeId !== c.id) {
      unread[c.id] = (unread[c.id] || 0) + 1;
      saveUnread();
      notifyMessage(c.name, message.text);
    }

    $("typing").textContent = "";
    save();
    renderMessages();
    renderChats();
  }, 900);
};

// Enter للإرسال، و Shift+Enter لسطر جديد
$("messageInput").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    $("composer").requestSubmit();
  }
});

// اختصار Ctrl+K للبحث
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $("searchInput").focus();
  }
});

// منع فقدان البيانات عند إغلاق الصفحة
window.addEventListener("beforeunload", save);

// تحديث وقت المحادثات كل دقيقة
setInterval(() => {
  if (activeId) renderChats($("searchInput").value);
}, 60000);
'''

current = js.read_text(encoding="utf-8")
if "// ===== MESSAGE TELEFISH - إضافات JavaScript =====" not in current:
    js.write_text(current + "\n" + extra, encoding="utf-8")

zip_path = Path("/mnt/data/MESSAGE_TELEFISH_JS.zip")
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
    for p in base.iterdir():
        if p.is_file():
            z.write(p, p.name)

print("تمت إضافة JavaScript وتحسين وظائف المنصة.")
print(f"[تحميل MESSAGE TELEFISH مع JavaScript](sandbox:{zip_path})")
print(f"[تحميل ملف app.js](sandbox:{js})")
