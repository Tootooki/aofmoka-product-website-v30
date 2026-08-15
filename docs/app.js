const { amazonLink, products, sizes } = window.AOFMOKA;

const productGrid = document.querySelector("#product-grid");
const siteHeader = document.querySelector(".site-header");
const headerHomeLink = document.querySelector(".header-bar");
const sizePopover = document.querySelector("#size-popover");
const popoverSizes = document.querySelector("#popover-sizes");
let closeTimer;
let activeProductIndex = null;
let activeSelection = null;
let pendingSelection = null;
const POPOVER_EXIT_MS = 180;

function updateHeaderFade() {
  siteHeader.classList.toggle("site-header-scrolled", window.scrollY > 0);
}

function scrollPageToAbsoluteTop(event) {
  event.preventDefault();
  window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  if (window.location.hash) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
}

function setExpandedProduct(productIndex) {
  productGrid.querySelectorAll(".product-card").forEach((card) => {
    card.setAttribute("aria-expanded", String(Number(card.dataset.productIndex) === productIndex));
  });
}

function closeOrSwitchSizePopover(nextSelection = null) {
  window.clearTimeout(closeTimer);
  pendingSelection = nextSelection;
  sizePopover.classList.remove("size-popover-open");
  sizePopover.classList.add("size-popover-closing");
  setExpandedProduct(null);
  closeTimer = window.setTimeout(() => {
    sizePopover.hidden = true;
    sizePopover.classList.remove("size-popover-closing");
    activeProductIndex = null;
    activeSelection = null;
    const queued = pendingSelection;
    pendingSelection = null;
    if (queued) showSizePopover(queued);
  }, POPOVER_EXIT_MS);
}

function positionSizePopover(pointerX, pointerY) {
  const edge = 12;
  const gap = 16;
  const width = sizePopover.offsetWidth;
  const height = sizePopover.offsetHeight;
  let left = pointerX + gap;
  let top = pointerY + gap;

  if (left + width > window.innerWidth - edge) left = pointerX - width - gap;
  if (top + height > window.innerHeight - edge) top = pointerY - height - gap;

  sizePopover.style.left = `${Math.min(Math.max(left, edge), window.innerWidth - width - edge)}px`;
  sizePopover.style.top = `${Math.min(Math.max(top, edge), window.innerHeight - height - edge)}px`;
}

function showSizePopover(selection) {
  window.clearTimeout(closeTimer);
  const { product, productIndex, pointerX, pointerY } = selection;
  activeSelection = selection;
  activeProductIndex = productIndex;
  popoverSizes.innerHTML = sizes.map((size) => (
    `<a href="${amazonLink(product.sizes[size])}" aria-label="Buy ${product.name} in size ${size} on Amazon">${size.toLowerCase()}</a>`
  )).join("");
  sizePopover.setAttribute("aria-label", `${product.name} sizes`);
  sizePopover.hidden = false;
  sizePopover.classList.remove("size-popover-open", "size-popover-closing");
  positionSizePopover(pointerX, pointerY);
  setExpandedProduct(productIndex);

  window.requestAnimationFrame(() => sizePopover.classList.add("size-popover-open"));
}

function toggleSizePopover(event, product, productIndex) {
  const bounds = event.currentTarget.getBoundingClientRect();
  const pointerX = event.clientX || bounds.left + (bounds.width / 2);
  const pointerY = event.clientY || bounds.top + (bounds.height / 2);
  const selection = { product, productIndex, pointerX, pointerY };

  if (sizePopover.hidden) {
    showSizePopover(selection);
    return;
  }

  if (activeProductIndex === productIndex || pendingSelection?.productIndex === productIndex) {
    closeOrSwitchSizePopover();
    return;
  }

  closeOrSwitchSizePopover(selection);
}

function renderProducts() {
  productGrid.innerHTML = products.map((product, index) => (
    `<button class="product-card" type="button" data-product-index="${index}" aria-label="Choose a size for ${product.name}" aria-controls="size-popover" aria-expanded="false">
      <div class="product-image">
        <img src="./products/${product.image}" alt="${product.name} AOFMOKA graphic shirt" />
      </div>
      <div class="product-meta">
        <h2>${product.name.toLowerCase()}</h2>
      </div>
    </button>`
  )).join("");

  productGrid.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", (event) => {
      const productIndex = Number(card.dataset.productIndex);
      toggleSizePopover(event, products[productIndex], productIndex);
    });
  });
}

window.addEventListener("scroll", updateHeaderFade, { passive: true });
headerHomeLink.addEventListener("click", scrollPageToAbsoluteTop);
window.addEventListener("resize", () => {
  if (!sizePopover.hidden && activeSelection) {
    positionSizePopover(activeSelection.pointerX, activeSelection.pointerY);
  }
});

renderProducts();
updateHeaderFade();
