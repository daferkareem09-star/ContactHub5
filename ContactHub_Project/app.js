// ContactHub: CRUD + Search + Favorites + Emergency + LocalStorage

const STORAGE_KEY = "contactHubContacts";
let contacts = loadContacts();
let editingId = null;

const elements = {
  modal: document.getElementById("contactModal"),
  form: document.getElementById("contactForm"),
  title: document.getElementById("modalTitle"),
  saveBtn: document.getElementById("saveBtn"),
  name: document.getElementById("name"),
  phone: document.getElementById("phone"),
  email: document.getElementById("email"),
  address: document.getElementById("address"),
  favorite: document.getElementById("favorite"),
  emergency: document.getElementById("emergency"),
  search: document.getElementById("searchInput"),
  clearSearch: document.getElementById("clearSearch"),
  grid: document.getElementById("contactsGrid"),
  empty: document.getElementById("emptyState")
};

function loadContacts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (error) {
    console.error("Could not read saved contacts:", error);
    return [];
  }
}

function saveContacts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showModal(contact = null) {
  editingId = contact ? contact.id : null;
  elements.form.reset();
  clearErrors();

  elements.title.textContent = contact ? "Update Contact" : "Add New Contact";
  elements.saveBtn.innerHTML = contact ? "Save Changes" : "＋ Add Contact";

  if (contact) {
    elements.name.value = contact.name;
    elements.phone.value = contact.phone;
    elements.email.value = contact.email || "";
    elements.address.value = contact.address || "";
    elements.favorite.checked = Boolean(contact.favorite);
    elements.emergency.checked = Boolean(contact.emergency);
  }

  elements.modal.classList.add("show");
  elements.modal.setAttribute("aria-hidden", "false");
  setTimeout(() => elements.name.focus(), 50);
}

function hideModal() {
  elements.modal.classList.remove("show");
  elements.modal.setAttribute("aria-hidden", "true");
  editingId = null;
}

function clearErrors() {
  ["name", "phone", "email"].forEach(id => {
    document.getElementById(id + "Error").textContent = "";
    document.getElementById(id).classList.remove("invalid");
  });
}

function setError(field, message) {
  document.getElementById(field + "Error").textContent = message;
  document.getElementById(field).classList.add("invalid");
}

function validateForm() {
  clearErrors();
  let valid = true;
  const name = elements.name.value.trim();
  const phone = elements.phone.value.trim();
  const email = elements.email.value.trim();

  if (name.length < 2) {
    setError("name", "Name must contain at least 2 characters.");
    valid = false;
  }

  // Accepts international formats, spaces, brackets and common separators.
  const phonePattern = /^\+?[0-9\s\-().]{7,20}$/;
  if (!phonePattern.test(phone) || phone.replace(/\D/g, "").length < 7) {
    setError("phone", "Enter a valid phone number (at least 7 digits).");
    valid = false;
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    setError("email", "Enter a valid email address.");
    valid = false;
  }

  return valid;
}

elements.form.addEventListener("submit", event => {
  event.preventDefault();
  if (!validateForm()) return;

  const contactData = {
    id: editingId || makeId(),
    name: elements.name.value.trim(),
    phone: elements.phone.value.trim(),
    email: elements.email.value.trim(),
    address: elements.address.value.trim(),
    favorite: elements.favorite.checked,
    emergency: elements.emergency.checked
  };

  if (editingId) {
    const index = contacts.findIndex(contact => contact.id === editingId);
    if (index !== -1) contacts[index] = contactData;
    saveContacts();
    render();
    hideModal();
    Swal.fire({ icon: "success", title: "Contact updated!", text: "Your changes have been saved.", timer: 1600, showConfirmButton: false });
  } else {
    contacts.unshift(contactData);
    saveContacts();
    render();
    hideModal();
    Swal.fire({ icon: "success", title: "Contact added!", text: "The contact was saved successfully.", timer: 1600, showConfirmButton: false });
  }
});

function render() {
  const query = elements.search.value.trim().toLowerCase();
  const filtered = contacts.filter(contact =>
    [contact.name, contact.phone, contact.email].some(value =>
      (value || "").toLowerCase().includes(query)
    )
  );

  document.getElementById("totalCount").textContent = contacts.length;
  document.getElementById("favoriteCount").textContent = contacts.filter(c => c.favorite).length;
  document.getElementById("emergencyCount").textContent = contacts.filter(c => c.emergency).length;
  document.getElementById("contactSubtitle").textContent =
    `Manage and organize your ${contacts.length} contact${contacts.length === 1 ? "" : "s"}`;

  elements.clearSearch.style.display = query ? "block" : "none";
  elements.grid.innerHTML = filtered.map(createContactCard).join("");
  elements.empty.style.display = filtered.length ? "none" : "block";
  elements.empty.querySelector("h3").textContent = contacts.length && query ? "No matching contacts" : "No contacts found";
  elements.empty.querySelector("p").textContent = contacts.length && query ? "Try another name, phone, or email." : 'Click "Add Contact" to get started';

  renderMiniList("favoritesList", contacts.filter(c => c.favorite), "No favorites yet");
  renderMiniList("emergencyList", contacts.filter(c => c.emergency), "No emergency contacts");
}

function createContactCard(contact) {
  const safeName = escapeHTML(contact.name);
  const safePhone = escapeHTML(contact.phone);
  const safeEmail = escapeHTML(contact.email);
  const safeAddress = escapeHTML(contact.address);
  return `
    <article class="contact-card">
      <div class="contact-top">
        <div class="contact-avatar">${escapeHTML(initials(contact.name))}</div>
        <div style="min-width:0">
          <div class="contact-name">${safeName}</div>
          <div class="contact-sub">${safeEmail || "No email address"}</div>
        </div>
        <div class="card-flags">
          ${contact.favorite ? '<span class="flag" title="Favorite">⭐</span>' : ""}
          ${contact.emergency ? '<span class="flag" title="Emergency">❤️</span>' : ""}
        </div>
      </div>
      <div class="contact-details">
        <div class="detail-line">📞 <a href="tel:${safePhone}">${safePhone}</a></div>
        ${contact.email ? `<div class="detail-line">✉️ <a href="mailto:${safeEmail}">${safeEmail}</a></div>` : ""}
        ${contact.address ? `<div class="detail-line">📍 <span>${safeAddress}</span></div>` : ""}
      </div>
      <div class="card-actions">
        <a class="action-btn" href="tel:${safePhone}" title="Call" aria-label="Call ${safeName}">📞</a>
        ${contact.email ? `<a class="action-btn" href="mailto:${safeEmail}" title="Send email" aria-label="Email ${safeName}">✉️</a>` : ""}
        <button class="action-btn" data-action="favorite" data-id="${contact.id}" title="${contact.favorite ? "Remove from favorites" : "Add to favorites"}">${contact.favorite ? "★" : "☆"}</button>
        <button class="action-btn" data-action="emergency" data-id="${contact.id}" title="${contact.emergency ? "Remove emergency status" : "Mark as emergency"}">♥</button>
        <span class="action-spacer"></span>
        <button class="action-btn" data-action="edit" data-id="${contact.id}" title="Edit">✎</button>
        <button class="action-btn delete" data-action="delete" data-id="${contact.id}" title="Delete">🗑</button>
      </div>
    </article>`;
}

function renderMiniList(containerId, list, emptyMessage) {
  const container = document.getElementById(containerId);
  if (!list.length) {
    container.innerHTML = `<p class="muted-empty">${emptyMessage}</p>`;
    return;
  }
  container.innerHTML = list.map(contact => `
    <div class="mini-contact">
      <div class="contact-avatar">${escapeHTML(initials(contact.name))}</div>
      <div class="mini-contact-info"><strong>${escapeHTML(contact.name)}</strong><small>${escapeHTML(contact.phone)}</small></div>
      <a class="mini-call" href="tel:${escapeHTML(contact.phone)}" title="Call">☎</a>
    </div>`).join("");
}

elements.grid.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const contact = contacts.find(c => c.id === button.dataset.id);
  if (!contact) return;

  switch (button.dataset.action) {
    case "favorite":
      contact.favorite = !contact.favorite;
      saveContacts();
      render();
      break;
    case "emergency":
      contact.emergency = !contact.emergency;
      saveContacts();
      render();
      break;
    case "edit":
      showModal(contact);
      break;
    case "delete":
      confirmDelete(contact);
      break;
  }
});

async function confirmDelete(contact) {
  const result = await Swal.fire({
    title: "Delete contact?",
    text: `Are you sure you want to delete ${contact.name}?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#e63757",
    cancelButtonColor: "#7b8495",
    confirmButtonText: "Yes, delete",
    cancelButtonText: "Cancel"
  });

  if (result.isConfirmed) {
    contacts = contacts.filter(c => c.id !== contact.id);
    saveContacts();
    render();
    Swal.fire({ icon: "success", title: "Deleted!", text: "Contact has been removed.", timer: 1400, showConfirmButton: false });
  }
}

document.getElementById("openAdd").addEventListener("click", () => showModal());
document.getElementById("railAdd").addEventListener("click", () => showModal());
document.getElementById("closeModal").addEventListener("click", hideModal);
document.getElementById("cancelModal").addEventListener("click", hideModal);
elements.modal.addEventListener("click", event => {
  if (event.target === elements.modal) hideModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && elements.modal.classList.contains("show")) hideModal();
});
elements.search.addEventListener("input", render);
elements.clearSearch.addEventListener("click", () => {
  elements.search.value = "";
  render();
  elements.search.focus();
});
document.getElementById("focusSearch").addEventListener("click", () => elements.search.focus());

render();
