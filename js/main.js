(function ($) {
    "use strict";

    // Spinner
    var spinner = function () {
        setTimeout(function () {
            if ($('#spinner').length > 0) {
                $('#spinner').removeClass('show');
            }
        }, 1);
    };
    spinner();
    
    
    // Initiate the wowjs
    new WOW().init();


    // Sticky Navbar
    $(window).scroll(function () {
        if ($(this).scrollTop() > 45) {
            $('.navbar').addClass('sticky-top shadow-sm');
        } else {
            $('.navbar').removeClass('sticky-top shadow-sm');
        }
    });
    
    
    // Dropdown on mouse hover
    const $dropdown = $(".dropdown");
    const $dropdownToggle = $(".dropdown-toggle");
    const $dropdownMenu = $(".dropdown-menu");
    const showClass = "show";
    
    $(window).on("load resize", function() {
        if (this.matchMedia("(min-width: 992px)").matches) {
            $dropdown.hover(
            function() {
                const $this = $(this);
                $this.addClass(showClass);
                $this.find($dropdownToggle).attr("aria-expanded", "true");
                $this.find($dropdownMenu).addClass(showClass);
            },
            function() {
                const $this = $(this);
                $this.removeClass(showClass);
                $this.find($dropdownToggle).attr("aria-expanded", "false");
                $this.find($dropdownMenu).removeClass(showClass);
            }
            );
        } else {
            $dropdown.off("mouseenter mouseleave");
        }
    });
    
    
    // Back to top button
    $(window).scroll(function () {
        if ($(this).scrollTop() > 300) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({scrollTop: 0}, 1500, 'easeInOutExpo');
        return false;
    });


    // Facts counter
    $('[data-toggle="counter-up"]').counterUp({
        delay: 10,
        time: 2000
    });


    // Modal Video
    $(document).ready(function () {
        var $videoSrc;
        $('.btn-play').click(function () {
            $videoSrc = $(this).data("src");
        });
        console.log($videoSrc);

        $('#videoModal').on('shown.bs.modal', function (e) {
            $("#video").attr('src', $videoSrc + "?autoplay=1&amp;modestbranding=1&amp;showinfo=0");
        })

        $('#videoModal').on('hide.bs.modal', function (e) {
            $("#video").attr('src', $videoSrc);
        })
    });


    // Testimonials carousel
    $(".testimonial-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1000,
        center: true,
        margin: 24,
        dots: true,
        loop: true,
        nav : false,
        responsive: {
            0:{
                items:1
            },
            768:{
                items:2
            },
            992:{
                items:3
            }
        }
    });
    
})(jQuery);

/* =========================
   ORDER CHAT WIDGET (all pages)
   Builds its own markup, keeps the order while the visitor moves
   between pages (sessionStorage), and sends the final order to WhatsApp.
========================= */
var WS_MENU = {
  Sweets: ["Gulab Jamun","Barfi","Ras Gula","Jalebi","Kheer","Gajar Halwa",
    "Moti Chor Lado","Kalakand","Mixed Sweets","Soan Papdi","Cham Cham",
    "Besan Ladoo","Milk Cake","Coconut Barfi","Imarti"],
  Food: ["Chicken Karai","Goat Karai","Beef Karai","Chicken Tandoori Leg",
    "Chicken Chapli Kabab","Shami Kabab","Lamb Chops 3pc","Chicken Kabab",
    "Chicken Biryani","Beef Biryani","Mutton Biryani","Chicken Fried Rice",
    "Beef Burger","Chicken Burger","Naan","Roti","Paratha","Fish Fry","Haleem"]
};
var WS_OTHER = "Something else ✏️";
var WS_KEY = "wsChatState";

var ws = null;        // current state
var wsHistory = [];   // snapshots for the Back button

function wsNewState() {
  return { step: "category", msgs: [], cart: [], pending: {}, order: {}, sent: false };
}

function wsSave() {
  try { sessionStorage.setItem(WS_KEY, JSON.stringify({ ws: ws, hist: wsHistory })); } catch (e) {}
}

function wsLoad() {
  try {
    var saved = JSON.parse(sessionStorage.getItem(WS_KEY));
    if (saved && saved.ws && saved.ws.step) { ws = saved.ws; wsHistory = saved.hist || []; return true; }
  } catch (e) {}
  return false;
}

/* ---------- markup ---------- */
function wsBuildWidget() {
  if (document.getElementById("wsChatWidget")) return;

  var btn = document.createElement("div");
  btn.className = "ws-toggle-btn";
  btn.setAttribute("role", "button");
  btn.setAttribute("aria-label", "Order on WhatsApp");
  btn.innerHTML = '<i class="fab fa-whatsapp"></i>';
  btn.onclick = wsToggleChat;

  var w = document.createElement("div");
  w.className = "ws-chat-widget";
  w.id = "wsChatWidget";
  w.innerHTML =
    '<div class="ws-header">' +
      '<button type="button" class="ws-hbtn" id="wsBackBtn" title="Back" aria-label="Back">&#8592;</button>' +
      '<span class="ws-title">Gourmet Sweets &amp; Restaurant</span>' +
      '<button type="button" class="ws-hbtn" title="Start over" aria-label="Start over" onclick="wsRestart()">&#8635;</button>' +
      '<button type="button" class="ws-hbtn" title="Close" aria-label="Close" onclick="wsToggleChat()">&#10005;</button>' +
    '</div>' +
    '<div id="wsChatBox" aria-live="polite"></div>' +
    '<div id="wsOptions"></div>' +
    '<form id="wsInputBox" autocomplete="off" novalidate>' +
      '<div class="ws-input-wrap"><input id="wsInput"><div id="wsSuggestBox"></div></div>' +
      '<div class="ws-input-row">' +
        '<button type="submit" class="ws-btn" id="wsInputSubmit">Next</button>' +
        '<button type="button" class="ws-btn ws-btn-light" id="wsInputSkip">Skip</button>' +
      '</div>' +
      '<div class="ws-error" id="wsInputError"></div>' +
    '</form>';

  document.body.appendChild(btn);
  document.body.appendChild(w);

  document.getElementById("wsBackBtn").onclick = wsGoBack;
  document.getElementById("wsInputBox").onsubmit = function (e) { e.preventDefault(); wsSubmitInput(); };
  document.getElementById("wsInputSkip").onclick = function () { wsSubmitInput(true); };
  wsInitAddressSuggest();
}

/* ---------- open / close ---------- */
function wsToggleChat() {
  wsBuildWidget();
  var widget = document.getElementById("wsChatWidget");
  var open = widget.style.display !== "block";
  widget.style.display = open ? "block" : "none";
  document.body.classList.toggle("ws-open", open);
  if (open) {
    if (!ws) { ws = wsNewState(); wsHistory = []; wsEnterStep(); }
    else wsRender();
    try { sessionStorage.setItem(WS_KEY + "Open", "1"); } catch (e) {}
  } else {
    try { sessionStorage.removeItem(WS_KEY + "Open"); } catch (e) {}
  }
}

function wsRestart() {
  ws = wsNewState();
  wsHistory = [];
  wsEnterStep();
}

/* ---------- helpers ---------- */
function wsBot(text) { ws.msgs.push({ t: text, c: "ws-bot" }); }
function wsUser(text) { ws.msgs.push({ t: text, c: "ws-user" }); }

function wsCartText() {
  return ws.cart.map(function (it, i) {
    return (i + 1) + ". " + it.item + " × " + it.qty;
  }).join("\n");
}

function wsSnapshot() {
  wsHistory.push(JSON.parse(JSON.stringify(ws)));
  if (wsHistory.length > 40) wsHistory.shift();
}

function wsGo(step) {
  ws.step = step;
  wsEnterStep();
}

/* Each step: what the bot says and what controls are shown */
var WS_STEPS = {
  category: {
    say: function () {
      return ws.cart.length ? "What would you like to add?" :
        "Hi! 👋 What would you like to order today?";
    },
    options: function () {
      var o = ["Sweets 🍩", "Food 🍽️"];
      if (!ws.cart.length) o.push("Book a table 📅");
      else o.push("Back to my order 🛒");
      return o;
    }
  },
  item: {
    say: function () { return "Choose your " + ws.pending.category.toLowerCase() + ":"; },
    options: function () { return WS_MENU[ws.pending.category].concat([WS_OTHER]); }
  },
  custom: {
    say: function () { return "Please type what you'd like:"; },
    input: { type: "text", placeholder: "e.g. Rasmalai, 1 lb", min: 2 }
  },
  qty: {
    say: function () { return "How many " + ws.pending.item + "?"; },
    options: function () { return ["1","2","3","4","5","6","7","8","9","10+"]; }
  },
  qtyCustom: {
    say: function () { return "Please type the quantity (10 or more):"; },
    input: { type: "number", placeholder: "e.g. 25", qty: true }
  },
  cart: {
    say: function () { return "🛒 Your order so far:\n" + wsCartText(); },
    options: function () {
      return ["➕ Add another item", "✅ Checkout", "🗑️ Remove an item"];
    }
  },
  remove: {
    say: function () { return "Which item should I remove?"; },
    options: function () {
      return ws.cart.map(function (it) { return "❌ " + it.item + " × " + it.qty; }).concat(["Keep everything"]);
    }
  },
  method: {
    say: function () { return "Pickup or delivery?"; },
    options: function () { return ["🏪 Pickup", "🚗 Delivery"]; }
  },
  name: {
    say: function () { return "What's your name?"; },
    input: { type: "text", placeholder: "Your name", min: 2, autocomplete: "name" }
  },
  phone: {
    say: function () { return "Your phone number, so we can confirm the order:"; },
    input: { type: "tel", placeholder: "+1 000-000-0000", phone: true, autocomplete: "tel-national" }
  },
  address: {
    say: function () { return "Your delivery address:"; },
    input: { type: "text", placeholder: "Start typing your address…", min: 6, address: true, autocomplete: "street-address" }
  },
  note: {
    say: function () { return "Any special request? (optional)"; },
    input: { type: "text", placeholder: "e.g. less spicy, call on arrival", skip: true }
  },
  confirm: {
    say: function () {
      var o = ws.order;
      return "Please check your order:\n" + wsCartText() +
        "\n\n" + (o.method === "Delivery" ? "🚗 Delivery to: " + o.address : "🏪 Pickup") +
        "\n👤 " + o.name + " · 📞 " + o.phone +
        (o.note ? "\n📝 " + o.note : "");
    },
    options: function () { return ["📲 Send on WhatsApp", "✏️ Change something"]; }
  },
  done: {
    say: function () {
      return "Thank you! 🎉 WhatsApp has opened with your order — just press Send there. " +
        "We'll confirm it shortly.";
    },
    options: function () { return ["🆕 Start a new order", "📲 Open WhatsApp again"]; }
  }
};

function wsEnterStep() {
  wsBot(WS_STEPS[ws.step].say());
  wsRender();
}

/* ---------- render ---------- */
function wsRender() {
  var box = document.getElementById("wsChatBox");
  if (!box) return;
  box.innerHTML = "";
  ws.msgs.forEach(function (m) {
    var d = document.createElement("div");
    d.className = "ws-msg " + m.c;
    d.innerText = m.t;
    box.appendChild(d);
  });
  box.scrollTop = box.scrollHeight;

  var step = WS_STEPS[ws.step];
  var opts = document.getElementById("wsOptions");
  var form = document.getElementById("wsInputBox");
  var input = document.getElementById("wsInput");
  opts.innerHTML = "";
  document.getElementById("wsInputError").innerText = "";
  document.getElementById("wsSuggestBox").innerHTML = "";

  if (step.options) {
    opts.style.display = "flex";
    form.style.display = "none";
    var list = step.options();
    opts.classList.toggle("ws-options-long", list.length > 6);
    list.forEach(function (text) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ws-btn";
      b.innerText = text;
      b.onclick = function () { wsChoose(text); };
      opts.appendChild(b);
    });
  } else {
    opts.style.display = "none";
    form.style.display = "block";
    var cfg = step.input;
    input.type = cfg.type;
    input.placeholder = cfg.placeholder || "";
    input.setAttribute("autocomplete", cfg.autocomplete || "off");
    if (cfg.type === "number") { input.min = 10; input.max = 500; input.step = 1; input.inputMode = "numeric"; }
    else { input.removeAttribute("min"); input.removeAttribute("max"); input.removeAttribute("step"); input.inputMode = cfg.type === "tel" ? "tel" : "text"; }
    var prefill = { name: ws.order.name, phone: ws.order.phone, address: ws.order.address, note: ws.order.note };
    input.value = prefill[ws.step] || (cfg.phone ? "+1 " : "");
    document.getElementById("wsInputSkip").style.display = cfg.skip ? "block" : "none";
    setTimeout(function () { input.focus(); }, 50);
  }

  document.getElementById("wsBackBtn").style.visibility = wsHistory.length ? "visible" : "hidden";
  wsSave();
}

/* ---------- button choices ---------- */
function wsChoose(text) {
  var s = ws.step;

  // Steps where the choice opens a link only, without moving the chat on
  if (s === "category" && text.indexOf("Book a table") === 0) {
    window.location.href = "booking.html";
    return;
  }
  if (s === "done" && text.indexOf("Open WhatsApp") > -1) { wsOpenWhatsApp(); return; }
  if (s === "done") { wsRestart(); return; }

  wsSnapshot();
  wsUser(text);

  if (s === "category") {
    if (text.indexOf("Back to my order") === 0) return wsGo("cart");
    ws.pending = { category: text.indexOf("Sweets") === 0 ? "Sweets" : "Food" };
    return wsGo("item");
  }
  if (s === "item") {
    if (text === WS_OTHER) return wsGo("custom");
    ws.pending.item = text;
    return wsGo("qty");
  }
  if (s === "qty") {
    if (text === "10+") return wsGo("qtyCustom");
    return wsAddToCart(text);
  }
  if (s === "cart") {
    if (text.indexOf("Add another") > -1) return wsGo("category");
    if (text.indexOf("Remove an item") > -1) return wsGo("remove");
    return wsGo("method");
  }
  if (s === "remove") {
    var idx = ws.cart.map(function (it) { return "❌ " + it.item + " × " + it.qty; }).indexOf(text);
    if (idx > -1) {
      var removed = ws.cart.splice(idx, 1)[0];
      wsBot("Removed " + removed.item + ".");
    }
    return wsGo(ws.cart.length ? "cart" : "category");
  }
  if (s === "method") {
    ws.order.method = text.indexOf("Delivery") > -1 ? "Delivery" : "Pickup";
    return wsGo("name");
  }
  if (s === "confirm") {
    if (text.indexOf("Send") > -1) {
      wsOpenWhatsApp();
      ws.sent = true;
      return wsGo("done");
    }
    return wsGo("cart");
  }
}

function wsAddToCart(qty) {
  var p = ws.pending;
  var same = ws.cart.filter(function (it) { return it.item === p.item; })[0];
  if (same) same.qty = String(Number(same.qty) + Number(qty));
  else ws.cart.push({ category: p.category, item: p.item, qty: String(qty) });
  ws.pending = {};
  wsBot("Added ✓");
  wsGo("cart");
}

/* ---------- typed answers ---------- */
function wsSubmitInput(skipped) {
  var cfg = WS_STEPS[ws.step].input;
  var input = document.getElementById("wsInput");
  var err = document.getElementById("wsInputError");
  var val = skipped ? "" : input.value.trim().replace(/\s+/g, " ");

  if (!skipped) {
    if (cfg.phone && val === "+1") val = "";
    if (!val) { err.innerText = "Please type an answer" + (cfg.skip ? " or press Skip." : "."); return; }
    if (cfg.min && val.length < cfg.min) { err.innerText = "That looks too short."; return; }
    if (val.length > 200) { err.innerText = "Please keep it under 200 characters."; return; }
    if (cfg.qty) {
      var n = Number(val);
      if (!Number.isInteger(n) || n < 10 || n > 500) { err.innerText = "Please enter a number from 10 to 500."; return; }
      val = String(n);
    }
    if (cfg.phone) {
      if (!wsPhoneValid(val)) { err.innerText = "Please enter a 10-digit US number: +1 000-000-0000"; return; }
    }
  }

  wsSnapshot();
  wsUser(skipped ? "Skip" : val);
  input.value = "";

  switch (ws.step) {
    case "custom": ws.pending.item = val; return wsGo("qty");
    case "qtyCustom": return wsAddToCart(val);
    case "name": ws.order.name = val; return wsGo("phone");
    case "phone": ws.order.phone = val; return wsGo(ws.order.method === "Delivery" ? "address" : "note");
    case "address": ws.order.address = val; return wsGo("note");
    case "note": ws.order.note = val; return wsGo("confirm");
  }
}

/* ---------- back ---------- */
function wsGoBack() {
  if (!wsHistory.length) return;
  ws = wsHistory.pop();
  wsRender();
}

/* ---------- WhatsApp ---------- */
function wsOpenWhatsApp() {
  var o = ws.order;
  var lines = ["🍽️ *New Order*", ""];
  ws.cart.forEach(function (it, i) {
    lines.push((i + 1) + ". " + it.item + " × " + it.qty + " (" + it.category + ")");
  });
  lines.push("");
  lines.push("Type: " + o.method);
  if (o.method === "Delivery") lines.push("Address: " + o.address);
  lines.push("Name: " + o.name);
  lines.push("Phone: " + o.phone);
  if (o.note) lines.push("Note: " + o.note);
  lines.push("", "Please confirm my order.");
  window.open("https://wa.me/19174884497?text=" + encodeURIComponent(lines.join("\n")), "_blank");
}

/* ---------- address suggestions (OpenStreetMap) ---------- */
function wsInitAddressSuggest() {
  var input = document.getElementById("wsInput");
  var box = document.getElementById("wsSuggestBox");
  var timer = null;
  var lastQuery = "";

  input.addEventListener("input", function () {
    clearTimeout(timer);
    if (!ws || ws.step !== "address") { box.innerHTML = ""; return; }
    // Wait until the customer pauses typing (OpenStreetMap allows ~1 lookup per second)
    timer = setTimeout(lookup, 700);
  });

  async function lookup() {
    var query = input.value.trim();
    if (query.length < 4 || query === lastQuery) { if (query.length < 4) box.innerHTML = ""; return; }
    lastQuery = query;
    try {
      var res = await fetch("https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&limit=5&q=" + encodeURIComponent(query));
      var data = await res.json();
      if (ws.step !== "address" || input.value.trim() !== query) return;
      box.innerHTML = "";
      data.forEach(function (place) {
        var d = document.createElement("div");
        d.className = "ws-suggest";
        d.innerText = place.display_name;
        d.onclick = function () { input.value = place.display_name; box.innerHTML = ""; input.focus(); };
        box.appendChild(d);
      });
    } catch (e) {
      box.innerHTML = "";
    }
  }
}

/* ---------- start on every page ---------- */
document.addEventListener("DOMContentLoaded", function () {
  wsBuildWidget();
  if (wsLoad()) {
    // Keep the chat open if the visitor had it open on the previous page
    var wasOpen = false;
    try { wasOpen = sessionStorage.getItem(WS_KEY + "Open") === "1"; } catch (e) {}
    if (wasOpen) { document.getElementById("wsChatWidget").style.display = "block"; document.body.classList.add("ws-open"); wsRender(); }
  }
});

/* =========================
   BOOKING & CONTACT FORMS → WHATSAPP
   Any <form class="js-wa-form" data-wa-type="booking|contact">
========================= */
var WS_PHONE = "19174884497";

function wsFormatDate(value) {
  if (!value) return "";
  var d = new Date(value + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

function wsFormatTime(value) {
  if (!value) return "";
  var parts = value.split(":");
  var h = parseInt(parts[0], 10);
  var suffix = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return h + ":" + parts[1] + " " + suffix;
}

document.addEventListener("DOMContentLoaded", function () {
  // Date fields: no past dates
  var today = new Date();
  var iso = today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0") + "-" +
    String(today.getDate()).padStart(2, "0");
  document.querySelectorAll(".js-min-today").forEach(function (el) { el.min = iso; });
});

document.addEventListener("submit", function (e) {
  var form = e.target.closest ? e.target.closest(".js-wa-form") : null;
  if (!form) return;
  e.preventDefault();
  if (!form.reportValidity()) return;

  var d = {};
  new FormData(form).forEach(function (v, k) { d[k] = String(v).trim(); });

  var lines;
  if (form.dataset.waType === "booking") {
    lines = [
      "📅 Table Booking Request",
      "Name: " + d.name,
      "Phone: " + d.phone,
      "Date: " + wsFormatDate(d.date),
      "Time: " + wsFormatTime(d.time),
      "People: " + d.people
    ];
    if (d.email) lines.push("Email: " + d.email);
    if (d.message) lines.push("Special request: " + d.message);
    lines.push("", "Please confirm my booking.");
  } else {
    lines = [
      "✉️ Message from website",
      "Name: " + d.name,
      "Phone: " + d.phone
    ];
    if (d.email) lines.push("Email: " + d.email);
    if (d.subject) lines.push("Subject: " + d.subject);
    lines.push("", d.message);
  }

  window.open("https://wa.me/" + WS_PHONE + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");

  var status = form.querySelector(".js-wa-status");
  if (status) {
    status.textContent = "✅ WhatsApp opened — press Send there to finish. Didn't open? Call us at (718) 421-4100.";
  }
});

/* =========================
   NEWSLETTER SIGN-UP → WHATSAPP
========================= */
document.addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest(".js-newsletter-btn") : null;
  if (!btn) return;
  var input = btn.parentNode.querySelector(".js-newsletter-email");
  if (!input) return;
  var email = input.value.trim();
  if (!email || !input.checkValidity()) {
    input.reportValidity();
    input.focus();
    return;
  }
  var text = "📰 Newsletter sign-up\nPlease add me to your offers & deals list.\nEmail: " + email;
  window.open("https://wa.me/" + WS_PHONE + "?text=" + encodeURIComponent(text), "_blank");
  input.value = "";
  input.placeholder = "Thanks! Press Send in WhatsApp ✓";
});

/* =========================
   BOOKING TIMES: 10 AM – 10 PM, no past times today
========================= */
function wsUpdateTimeSlots(form) {
  var dateEl = form.querySelector('input[name="date"]');
  var timeEl = form.querySelector(".js-time-slots");
  if (!dateEl || !timeEl) return;

  var now = new Date();
  var todayIso = now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0") + "-" +
    String(now.getDate()).padStart(2, "0");
  var isToday = dateEl.value === todayIso;
  var earliest = now.getHours() * 60 + now.getMinutes() + 30; // 30 min notice

  var available = 0;
  Array.prototype.forEach.call(timeEl.options, function (opt) {
    if (!opt.value) return;
    var p = opt.value.split(":");
    var mins = parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
    opt.disabled = isToday && mins < earliest;
    if (!opt.disabled) available++;
  });

  if (timeEl.selectedOptions[0] && timeEl.selectedOptions[0].disabled && timeEl.value) {
    timeEl.value = "";
  }

  var status = form.querySelector(".js-wa-status");
  if (status && isToday && available === 0) {
    status.textContent = "⚠️ No more tables today — please choose another date.";
  }
}

document.addEventListener("change", function (e) {
  if (e.target && e.target.name === "date") {
    var form = e.target.closest(".js-wa-form");
    if (form) wsUpdateTimeSlots(form);
  }
});

/* =========================
   US PHONE FIELDS: "+1 " always shown, typed as 000-000-0000
   Works on every <input type="tel"> (booking, contact, chat)
========================= */
function wsPhoneFormat(value) {
  var v = String(value || "");
  var digits = v.replace(/\D/g, "");
  if (/^\s*\+?1/.test(v) && v.replace(/\s/g, "").indexOf("+1") === 0) digits = digits.slice(1);
  else if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
  digits = digits.slice(0, 10);
  var out = "+1 " + digits.slice(0, 3);
  if (digits.length > 3) out += "-" + digits.slice(3, 6);
  if (digits.length > 6) out += "-" + digits.slice(6);
  return out;
}

function wsPhoneValid(value) {
  return /^\+1 \d{3}-\d{3}-\d{4}$/.test(value);
}

function wsPhoneCheck(el) {
  var empty = el.value === "+1 " || el.value === "";
  el.setCustomValidity(empty || wsPhoneValid(el.value) ? "" : "Please enter a 10-digit US number: +1 000-000-0000");
}

document.addEventListener("input", function (e) {
  var el = e.target;
  if (!el.matches || !el.matches('input[type="tel"]')) return;
  el.value = wsPhoneFormat(el.value);
  el.setSelectionRange(el.value.length, el.value.length);
  wsPhoneCheck(el);
});

document.addEventListener("focusin", function (e) {
  var el = e.target;
  if (!el.matches || !el.matches('input[type="tel"]')) return;
  if (!el.value) el.value = "+1 ";
  setTimeout(function () { el.setSelectionRange(el.value.length, el.value.length); }, 0);
});

document.addEventListener("focusout", function (e) {
  var el = e.target;
  if (!el.matches || !el.matches('input[type="tel"]')) return;
  // Leave the field empty if nothing was typed, so "required" still catches it
  if (el.value.trim() === "+1" && el.form && el.form.id !== "wsInputBox") el.value = "";
  wsPhoneCheck(el);
});

// Stop the "+1 " from being deleted with Backspace
document.addEventListener("keydown", function (e) {
  var el = e.target;
  if (!el.matches || !el.matches('input[type="tel"]')) return;
  if ((e.key === "Backspace" && el.selectionStart <= 3 && el.selectionEnd <= 3) ||
      (e.key === "Delete" && el.selectionStart < 3)) e.preventDefault();
});


/* =========================
   RAMADAN & EID PRE-ORDER (ramadan.html) → WHATSAPP
========================= */
(function () {
  var form = document.querySelector(".js-ramadan-form");
  if (!form) return;
  var items = Array.prototype.slice.call(form.querySelectorAll(".rmd-item"));
  var list = form.querySelector(".rmd-list");
  var totalEl = form.querySelector(".rmd-total-val");
  var status = form.querySelector(".js-rmd-status");
  var addrBox = form.querySelector(".rmd-address");
  var addr = form.querySelector("#rmAddress");

  function money(n) { return "$" + n.toFixed(2); }
  function qtyOf(it) {
    var v = parseFloat(it.querySelector("input").value);
    return isNaN(v) || v < 0 ? 0 : Math.min(v, 500);
  }
  function fmtQty(q) { return (Math.round(q * 2) / 2).toString(); }
  function unitFor(u, q) { return q === 1 ? ({ pcs: "pc", plates: "plate", trays: "tray" }[u] || u) : u; }

  function chosen() {
    return items.filter(function (it) { return qtyOf(it) > 0; }).map(function (it) {
      var q = qtyOf(it), p = parseFloat(it.dataset.price) || 0;
      return { name: it.dataset.name, unit: it.dataset.unit, qty: q, price: p, sub: p * q };
    });
  }

  function refresh() {
    var c = chosen(), total = 0;
    list.innerHTML = "";
    if (!c.length) {
      list.innerHTML = '<li class="text-muted">No items yet. Use + to add items.</li>';
    }
    c.forEach(function (x) {
      total += x.sub;
      var li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.firstChild.textContent = fmtQty(x.qty) + " " + unitFor(x.unit, x.qty) + " · " + x.name;
      li.lastChild.textContent = x.price ? money(x.sub) : "price on WhatsApp";
      list.appendChild(li);
    });
    totalEl.textContent = money(total);
    items.forEach(function (it) { it.classList.toggle("is-picked", qtyOf(it) > 0); });
  }

  form.addEventListener("click", function (e) {
    var b = e.target.closest(".rmd-plus, .rmd-minus");
    if (!b) return;
    var inp = b.parentNode.querySelector("input");
    var step = parseFloat(inp.step) || 1;
    var v = (parseFloat(inp.value) || 0) + (b.classList.contains("rmd-plus") ? step : -step);
    inp.value = fmtQty(Math.max(0, Math.min(500, v)));
    refresh();
  });
  form.addEventListener("input", function (e) {
    if (e.target.closest(".rmd-item")) refresh();
  });
  form.addEventListener("change", function (e) {
    if (e.target.name === "method") {
      var del = e.target.value === "Delivery";
      addrBox.hidden = !del;
      addr.required = del;
    }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = chosen();
    if (!c.length) {
      status.textContent = "Please add at least one item with the + button.";
      status.className = "js-rmd-status small mt-2 mb-0 text-danger";
      items[0].scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!form.reportValidity()) return;
    var d = {};
    new FormData(form).forEach(function (v, k) { d[k] = String(v).trim(); });
    var total = 0, lines = ["🌙 Ramadan & Eid Pre-order", ""];
    c.forEach(function (x) {
      total += x.sub;
      lines.push("• " + x.name + " — " + fmtQty(x.qty) + " " + unitFor(x.unit, x.qty) + (x.price ? " (" + money(x.sub) + ")" : " (price to confirm)"));
    });
    lines.push("", "Estimated total: " + money(total) + (c.some(function (x) { return !x.price; }) ? " + items to confirm" : ""));
    lines.push("", "Name: " + d.name, "Phone: " + d.phone, "Needed on: " + wsFormatDate(d.date), "Time: " + d.time, "Pickup or delivery: " + d.method);
    if (d.method === "Delivery") lines.push("Address: " + d.address);
    if (d.notes) lines.push("Notes: " + d.notes);
    lines.push("", "Please confirm my order and the final price.");
    window.open("https://wa.me/" + WS_PHONE + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
    status.className = "js-rmd-status small mt-2 mb-0 text-success";
    status.textContent = "✅ WhatsApp opened — press Send there to finish. Didn't open? Call us at (718) 421-4100.";
  });

  refresh();
})();

/* =========================
   CATERING REQUEST (catering.html) → WHATSAPP
========================= */
(function () {
  var form = document.querySelector(".js-catering-form");
  if (!form) return;
  var list = form.querySelector(".cat-list");
  var status = form.querySelector(".js-cat-status");
  var addrBox = form.querySelector(".cat-address");
  var addr = form.querySelector("#ctAddress");
  var suggest = form.querySelector('input[name="suggest"]');

  function picked() {
    return Array.prototype.slice.call(form.querySelectorAll('input[name="dish"]:checked'));
  }
  function grouped() {
    var g = {}, order = [];
    picked().forEach(function (c) {
      var k = c.dataset.group;
      if (!g[k]) { g[k] = []; order.push(k); }
      g[k].push(c.value);
    });
    return order.map(function (k) { return { group: k, dishes: g[k] }; });
  }
  function refresh() {
    var gs = grouped();
    list.innerHTML = "";
    if (suggest.checked) {
      var s = document.createElement("li");
      s.textContent = "✨ Please suggest a menu for my guest count";
      list.appendChild(s);
    }
    gs.forEach(function (x) {
      var li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.firstChild.textContent = x.group;
      li.lastChild.textContent = x.dishes.join(", ");
      li.lastChild.style.textAlign = "right";
      list.appendChild(li);
    });
    if (!gs.length && !suggest.checked) list.innerHTML = '<li class="text-muted">No dishes picked yet.</li>';
  }

  form.addEventListener("change", function (e) {
    if (e.target.name === "method") {
      var del = e.target.value === "Delivery";
      addrBox.hidden = !del;
      addr.required = del;
    }
    if (e.target.name === "dish" || e.target.name === "suggest") refresh();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var gs = grouped();
    if (!gs.length && !suggest.checked) {
      status.className = "js-cat-status small mt-2 mb-0 text-danger";
      status.textContent = "Please pick at least one dish, or tick \"Suggest a menu for me\".";
      form.querySelector(".cat-suggest").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    var g = form.querySelector("#ctGuests");
    var n = parseInt(g.value, 10);
    g.setCustomValidity(g.value && (isNaN(n) || n < 10) ? "Catering starts at 10 guests. For smaller orders, use Order Online." : "");
    if (!form.reportValidity()) return;
    var d = {};
    new FormData(form).forEach(function (v, k) { if (k !== "dish") d[k] = String(v).trim(); });
    var lines = ["🍽️ Catering Request", "",
      "Event: " + d.event, "Guests: " + d.guests, "Date: " + wsFormatDate(d.date), "Serving time: " + d.time,
      "Pickup or delivery: " + d.method];
    if (d.method === "Delivery") lines.push("Venue address: " + d.address);
    lines.push("", "Menu:");
    if (suggest.checked) lines.push("• Please suggest a menu for my guest count");
    gs.forEach(function (x) { lines.push("• " + x.group + ": " + x.dishes.join(", ")); });
    if (d.budget) lines.push("", "Budget per person: " + d.budget);
    lines.push("", "Name: " + d.name, "Phone: " + d.phone);
    if (d.notes) lines.push("Notes: " + d.notes);
    lines.push("", "Please send me a quote.");
    window.open("https://wa.me/" + WS_PHONE + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
    status.className = "js-cat-status small mt-2 mb-0 text-success";
    status.textContent = "✅ WhatsApp opened — press Send there to finish. Didn't open? Call us at (718) 421-4100.";
  });

  form.querySelector("#ctGuests").addEventListener("input", function () { this.setCustomValidity(""); });
  refresh();
})();
