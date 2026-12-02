import "./style.css";
import { prints, SHEET, crop, money, addLine } from "./data.js";
import { createGallery } from "./room.js";
const icons = {
  bag: '<path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 8V5a3 3 0 0 1 6 0v3"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M3 7l9 5v10"/>',
  bookmark: '<path d="M6 3h12v19l-6-4-6 4V3Z"/>',
};
const icon = (n) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${icons[n]}</svg>`;
const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let active = 0,
  qty = 1,
  options = {},
  view = "gallery",
  bag = [],
  detailTimer,
  returnFocus;
try {
  bag = JSON.parse(localStorage.getItem("zestwell-bag") || "[]");
  if (!Array.isArray(bag)) bag = [];
} catch {
  bag = [];
}
document.querySelector("#app").innerHTML = `
<header class="nav"><button class="logo" data-action="gallery">Klaus' Gallery</button><nav aria-label="Main"><button data-action="gallery">Index</button><button data-action="list">Shop</button><button data-info="Info">Info</button><button data-info="Auctions">Auctions</button><button data-info="Help">Help</button></nav><div class="nav-right"><button class="search" data-action="search">${icon("search")}<span>Search…</span><kbd>⌘K</kbd></button><span class="currency">USD⌄</span><button class="icon desktop" aria-label="Account" data-info="Account">${icon("user")}</button><button class="icon desktop" aria-label="Saved prints" data-action="saved">${icon("heart")}</button><button class="icon" aria-label="Open bag" data-action="bag">${icon("bag")}<span id="badge" hidden></span></button></div></header>
<main id="gallery" aria-label="Interactive art gallery"><div id="veil"></div></main>
<div class="gui"><div class="arrows"><button aria-label="Previous print" data-step="-1">←</button><button aria-label="Next print" data-step="1">→</button></div><div class="hint"><span class="mask"><span>Scroll or drag to walk round</span></span><span class="mask"><span>Click a painting to look closer</span></span></div><div class="toggle"><button class="on" data-action="gallery">Gallery</button><button data-action="list">List</button></div><div class="caption"><div class="kicker mask"><span>You are walking past</span></div><div class="mask"><h1>CITRUS <br>SEASON</h1></div><button class="enter mask" data-action="list"><span>Enter the collection →</span></button></div></div>
<div id="pill">Open the print</div><section id="page" hidden aria-label="Print details"></section><section id="list" hidden aria-label="All prints"></section>
<div class="scrim" hidden></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="Your bag" inert><header><h2>Your bag</h2><button class="close" data-action="close-bag" aria-label="Close bag">×</button></header><div id="bag-items"></div><footer><div class="subtotal"><span>Subtotal</span><span id="subtotal"></span></div><button class="primary" data-action="checkout">Checkout →</button></footer></aside><dialog id="modal"><button class="close" data-action="close-modal" aria-label="Close dialog">×</button><div id="modal-content"></div></dialog><div id="toast" role="status"></div>`;
const observer = new ResizeObserver((entries) =>
  entries.forEach(({ target }) => paint(target)),
);
function paint(el) {
  const c = crop(+el.dataset.print),
    r = el.getBoundingClientRect();
  el.style.backgroundImage = `url("${SHEET}")`;
  el.style.backgroundSize = `${(1744 * r.width) / c.w}px ${(2336 * r.height) / c.h}px`;
  el.style.backgroundPosition = `${(-c.x * r.width) / c.w}px ${(-c.y * r.height) / c.h}px`;
}
function crops() {
  document.querySelectorAll("[data-print]").forEach((el) => {
    paint(el);
    observer.observe(el);
  });
}
function art(i, cls = "") {
  return `<div class="art ${cls}" data-print="${i}" role="img" aria-label="${prints[i].title}"></div>`;
}
function card(i) {
  const p = prints[i];
  return `<button class="card" data-open="${i}">${art(i)}<strong>${p.title}</strong><em>${p.artist}</em><small>${money(p.price)}</small></button>`;
}
const room = createGallery($("#gallery"), {
  onOpen: (id, rect) => openPrint(id, rect),
  onFocus: (focused) => {
    $(".hint").innerHTML = focused
      ? "<span>Click the painting to open it</span><span>Esc or click away to step back</span>"
      : "<span>Scroll or drag to walk round</span><span>Click a painting to look closer</span>";
  },
  onHover: (show, x, y) => {
    const el = $("#pill");
    el.classList.toggle("visible", show && view === "gallery");
    el.style.left = x + "px";
    el.style.top = y + "px";
  },
});
function setView(next) {
  view = next;
  $("#page").hidden = next !== "page";
  $("#list").hidden = next !== "list";
  $(".gui").classList.toggle("hide", next !== "gallery");
  $(".nav").classList.toggle("solid", next !== "gallery");
  room.setEnabled(next === "gallery");
  $("#pill").classList.remove("visible");
}
function list(query = "", saved = false) {
  setView("list");
  const favorites = JSON.parse(localStorage.getItem("zestwell-saved") || "[]");
  const filtered = prints.filter(
    (p) =>
      (!saved || favorites.includes(p.id)) &&
      `${p.title} ${p.artist}`.toLowerCase().includes(query.toLowerCase()),
  );
  $("#list").innerHTML =
    `<div class="list-heading"><h2>${saved ? "SAVED PRINTS" : "CITRUS SEASON — ALL PRINTS"}</h2><button class="text-link" data-action="gallery">Back to gallery</button></div><input id="filter" placeholder="Search prints or artists…" aria-label="Search prints" value=""><div class="cards">${filtered.map((p) => card(p.id)).join("") || "<p>No prints found.</p>"}</div>`;
  $("#filter").value = query;
  $("#filter").oninput = (e) => {
    const value = e.target.value;
    list(value, saved);
    $("#filter").focus();
    $("#filter").setSelectionRange(value.length, value.length);
  };
  crops();
}
const groups = {
  Paper: ["Art Paper", "Fine Art Paper", "Recycled Paper"],
  Size: [
    '11.7 × 16.5" (A3)',
    '16.5 × 23.4" (A2)',
    '23.4 × 33.1" (A1)',
    '33.1 × 46.8" (A0)',
  ],
  Signature: ["Unsigned", "Signed and Numbered"],
  Frame: ["Unframed", "Classic Frame", "Framed Canvas"],
};
function openPrint(id, source) {
  active = id;
  qty = 1;
  options = Object.fromEntries(
    Object.entries(groups).map(([k, v]) => [k, v[0]]),
  );
  const p = prints[id];
  clearTimeout(detailTimer);
  setView("page");
  $("#page").innerHTML =
    `<div class="product"><div class="product-left">${art(id, "hero-art")}<div class="meta"><span>1/1</span><button data-action="room">${icon("cube")} View in room</button><button data-action="save" aria-label="Save print">${icon("bookmark")}</button></div></div><div class="details"><h2>${p.title}</h2><em class="artist">${p.artist}</em><p class="description">${p.description}</p><p class="price">${money(p.price)}</p><p class="tax">Prices include VAT. Shipping calculated at checkout.</p>${Object.entries(
      groups,
    )
      .map(
        ([name, values]) =>
          `<div class="option"><div class="option-label">${name}: <span id="choice-${name}">${values[0]}</span></div><div class="chips ${name === "Frame" ? "frames" : ""}">${values.map((value, j) => `<button data-group="${name}" data-choice="${j}" aria-pressed="${j === 0}" class="chip ${j === 0 ? "selected" : ""}">${name === "Frame" ? art(id, "frame-" + j) : ""}${value}</button>`).join("")}</div></div>`,
      )
      .join(
        "",
      )}<div class="buy"><div class="qty"><button data-qty="-1" aria-label="Decrease quantity">−</button><span id="qty">1</span><button data-qty="1" aria-label="Increase quantity">+</button></div><button class="primary" data-action="add">Add to bag</button></div><div class="accordions">${[
        [
          "Paper & Sizes",
          "Art Paper is a smooth 200 gsm matte stock. Fine Art Paper is a 310 gsm cotton rag with a soft texture. Recycled Paper is 100% post-consumer fibre.",
        ],
        [
          "Delivery Info",
          "Prints are made to order and ship rolled in a tube within 3–5 working days. Framed pieces ship flat within 7–10 working days.",
        ],
        [
          "Returns Policy",
          "Unframed prints can be returned within 30 days in their original tube. Signed editions are final sale.",
        ],
      ]
        .map(
          ([title, text]) =>
            `<details><summary>${title}<span>+</span></summary><div><p>${text}</p></div></details>`,
        )
        .join(
          "",
        )}</div></div></div><div class="collection"><h2>Get the collection</h2><div class="cards">${Array.from({ length: 4 }, (_, j) => card((id + j) % 9)).join("")}</div></div>`;
  $("#page").scrollTop = 0;
  crops();
  const image = $(".hero-art");
  if (source && !reduced) {
    const end = image.getBoundingClientRect(),
      fly = document.createElement("div");
    fly.className = "art flyer";
    fly.dataset.print = id;
    Object.assign(fly.style, {
      left: source.left + "px",
      top: source.top + "px",
      width: source.width + "px",
      height: source.height + "px",
    });
    document.body.append(fly);
    paint(fly);
    image.style.visibility = "hidden";
    fly
      .animate(
        [
          { transform: "none" },
          {
            transform: `translate(${end.left - source.left}px,${end.top - source.top}px) scale(${end.width / source.width},${end.height / source.height})`,
          },
        ],
        {
          duration: 300,
          easing: "cubic-bezier(.25,.75,.25,1)",
          fill: "forwards",
        },
      )
      .finished.then(() => {
        fly.remove();
        image.style.visibility = "";
      });
  }
  detailTimer = setTimeout(
    () => $("#page").classList.add("ready"),
    reduced ? 0 : 1000,
  );
  $("#page").classList.remove("ready");
}
function persist() {
  localStorage.setItem("zestwell-bag", JSON.stringify(bag));
  renderBag();
}
function renderBag() {
  const total = bag.reduce((n, l) => n + l.qty, 0);
  $("#badge").textContent = total;
  $("#badge").hidden = !total;
  $("#subtotal").textContent = money(
    bag.reduce((n, l) => n + prints[l.id].price * l.qty, 0),
  );
  $("#bag-items").innerHTML = bag.length
    ? bag
      .map(
        (l) =>
          `<article class="bag-item">${art(l.id)}<div><strong>${prints[l.id].title}</strong><em>${prints[l.id].artist}</em><small>${l.options.Size}</small><small>${l.options.Paper} · ${l.options.Frame}</small><div class="bag-controls"><button data-line="${l.key}" data-delta="-1" aria-label="Decrease ${prints[l.id].title} quantity">−</button><span>${l.qty}</span><button data-line="${l.key}" data-delta="1" aria-label="Increase ${prints[l.id].title} quantity">+</button><button data-remove="${l.key}" aria-label="Remove ${prints[l.id].title}">Remove</button></div></div></article>`,
      )
      .join("")
    : '<p class="empty">Your bag is empty</p>';
  crops();
}
function drawer(open) {
  if (open) returnFocus = document.activeElement;
  $(".drawer").classList.toggle("open", open);
  $(".drawer").inert = !open;
  $(".scrim").hidden = !open;
  for (const selector of [".nav", "#gallery", ".gui", "#page", "#list"])
    $(selector).inert = open;
  if (open) $('[data-action="close-bag"]').focus();
  else returnFocus?.focus();
}
function modal(title, body) {
  $("#modal-content").innerHTML = `<h2>${title}</h2><p>${body}</p>`;
  $("#modal").showModal();
}
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  setTimeout(() => $("#toast").classList.remove("visible"), 2500);
}
function save() {
  const stored = JSON.parse(localStorage.getItem("zestwell-saved") || "[]"),
    index = stored.indexOf(active);
  if (index < 0) stored.push(active);
  else stored.splice(index, 1);
  localStorage.setItem("zestwell-saved", JSON.stringify(stored));
  toast(index < 0 ? "Print saved" : "Print removed from saved");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.open !== undefined) {
    openPrint(+b.dataset.open, b.querySelector(".art").getBoundingClientRect());
    return;
  }
  if (b.dataset.step) {
    room.step(+b.dataset.step);
    return;
  }
  if (b.dataset.group) {
    const name = b.dataset.group;
    options[name] = groups[name][+b.dataset.choice];
    b.parentElement.querySelectorAll("button").forEach((el) => {
      el.classList.toggle("selected", el === b);
      el.setAttribute("aria-pressed", el === b);
    });
    $("#choice-" + name).textContent = options[name];
    return;
  }
  if (b.dataset.qty) {
    qty = Math.max(1, Math.min(9, qty + +b.dataset.qty));
    $("#qty").textContent = qty;
    return;
  }
  if (b.dataset.line) {
    const line = bag.find((l) => l.key === b.dataset.line);
    line.qty = Math.max(1, line.qty + +b.dataset.delta);
    persist();
    return;
  }
  if (b.dataset.remove) {
    bag = bag.filter((l) => l.key !== b.dataset.remove);
    persist();
    return;
  }
  if (b.dataset.info) {
    const info = {
      Info: "Klaus' Gallery is a fictional art-print shop. Citrus Season brings together nine sunlit still lifes in a gallery you can explore.",
      Auctions:
        "There are no live auctions. Explore Citrus Season in the shop.",
      Help: "Scroll or drag to walk. Click a print to look closer, then click it again for details. Use Escape to step back.",
      Account:
        "This local demo supports a saved bag and favorite prints on this device. Account sign-in is not connected.",
    };
    modal(b.dataset.info, info[b.dataset.info]);
    return;
  }
  switch (b.dataset.action) {
    case "gallery":
    case "room":
      setView("gallery");
      room.focusIndex(active);
      break;
    case "list":
      list();
      break;
    case "search":
      list();
      $("#filter").focus();
      break;
    case "saved":
      list("", true);
      break;
    case "save":
      save();
      break;
    case "bag":
      drawer(true);
      break;
    case "close-bag":
      drawer(false);
      break;
    case "add":
      addLine(bag, { id: active, options: { ...options }, qty });
      persist();
      drawer(true);
      break;
    case "checkout":
      modal(
        "Checkout",
        bag.length
          ? "This is a storefront demo. Your bag is saved on this device; payments and order placement are not connected."
          : "Your bag is empty. Add a print to begin.",
      );
      break;
    case "close-modal":
      $("#modal").close();
      break;
  }
});
$(".scrim").onclick = () => drawer(false);
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Tab" &&
    $(".drawer").classList.contains("open") &&
    !$("#modal").open
  ) {
    const nodes = [...$(".drawer").querySelectorAll("button")];
    if (e.shiftKey && document.activeElement === nodes[0]) {
      e.preventDefault();
      nodes.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
      e.preventDefault();
      nodes[0].focus();
    }
  }
  if ((e.metaKey || e.ctrlKey) && e.key === "k") {
    e.preventDefault();
    list();
    $("#filter").focus();
  }
  if (e.key === "Escape" && !$("#modal").open) {
    if ($(".drawer").classList.contains("open")) drawer(false);
    else if (view !== "gallery") {
      setView("gallery");
      room.focusIndex(active);
    } else room.back();
  }
  if (
    view === "gallery" &&
    !$(".drawer").classList.contains("open") &&
    !$("#modal").open &&
    ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)
  ) {
    e.preventDefault();
    room.step(["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1);
  }
});
renderBag();
