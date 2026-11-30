/* Application state and DOM references */
const subscriptions = [];
const STORAGE_KEY = "subscriptionGhostHunter_subscriptions";
let editingId = null;
let storageReadFailed = false;
const $ = id => document.getElementById(id);
const form = $("subscription-form");
const message = $("form-message");
const storageMessage = $("storage-message");
const subscriptionList = $("subscription-list");
const subscriptionCount = $("subscription-count");
const formTitle = $("form-title");
const submitButton = $("submit-button");
const cancelEditButton = $("cancel-edit-button");
const cancelModal = $("cancel-modal");
const emailSubject = $("email-subject");
const emailBody = $("email-body");
const copyMessage = $("copy-message");
const categories = [...$("category").options].map(option => option.value);
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const formatCurrency = amount => currency.format(amount);

/* Validation and calendar calculations */
function isValidRenewalDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number(value.slice(0, 4)) < 1000) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validPrice(price) {
  return Number.isFinite(price) && price >= 0.01 && price <= 1000000 && Math.abs(price * 100 - Math.round(price * 100)) < 0.000001;
}
function isValidSubscription(s) {
  return s !== null && typeof s === "object" && typeof s.id === "string" && s.id.length > 0 &&
    typeof s.name === "string" && s.name.trim().length > 0 && s.name.length <= 100 &&
    validPrice(s.price) && ["monthly", "yearly"].includes(s.cycle) &&
    isValidRenewalDate(s.renewal) && categories.includes(s.category);
}
function getDaysUntilRenewal(renewalDate) {
  const today = new Date();
  const [year, month, day] = renewalDate.split("-").map(Number);
  // Compare calendar dates in UTC to avoid daylight saving time errors.
  return (Date.UTC(year, month - 1, day) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000;
}
function getRenewalStatus(days) {
  if (days < 0) return { status: "past", message: `Renewal date passed ${Math.abs(days)} ${days === -1 ? "day" : "days"} ago` };
  if (days === 0) return { status: "urgent", message: "Renews today!" };
  if (days === 1) return { status: "urgent", message: "Renews tomorrow!" };
  return { status: days <= 7 ? "upcoming" : "normal", message: `Renews in ${days} days` };
}
function formatDate(value, month = "short") {
  return new Date(value + "T00:00:00Z").toLocaleDateString("en-US", { month, day: "numeric", year: "numeric", timeZone: "UTC" });
}

/* Local storage */
function loadSubscriptions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data) || !data.every(isValidSubscription) || new Set(data.map(s => s.id)).size !== data.length) throw new Error("Invalid saved subscriptions");
    return data;
  } catch (error) {
    storageReadFailed = true;
    storageMessage.textContent = "Unable to load saved subscriptions. Existing saved data has not been overwritten.";
    console.error("Storage read error:", error);
    return [];
  }
}
function saveSubscriptions() {
  if (storageReadFailed) {
    storageMessage.textContent = "Saved data could not be loaded. Changes are temporary and will not be saved.";
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
    storageMessage.textContent = "";
    return true;
  } catch (error) {
    storageMessage.textContent = "Unable to save your subscriptions. Changes may be lost when you refresh.";
    console.error("Storage write error:", error);
    return false;
  }
}

/* CRUD operations */
function showMessage(text, error = false) {
  message.textContent = text;
  message.classList.toggle("error", error);
}
function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = "Add a Subscription";
  submitButton.textContent = "+ Add Subscription";
  cancelEditButton.hidden = true;
}
form.addEventListener("submit", event => {
  event.preventDefault();
  const name = $("name").value.trim();
  const price = Number($("price").value);
  const cycle = $("cycle").value;
  const renewal = $("renewal").value;
  const category = $("category").value;
  if (!name || name.length > 100) return showMessage("Please enter a valid subscription name.", true);
  if (!validPrice(price)) return showMessage("Please enter a valid price with up to two decimal places.", true);
  if (!["monthly", "yearly"].includes(cycle)) return showMessage("Please select a valid billing cycle.", true);
  if (!isValidRenewalDate(renewal)) return showMessage("Please enter a valid renewal date.", true);
  if (!categories.includes(category)) return showMessage("Please select a valid category.", true);
  const isEditing = editingId !== null;
  const id = editingId ?? (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const subscription = { id, name, price, cycle, renewal, category };
  if (isEditing) {
    const index = subscriptions.findIndex(s => s.id === editingId);
    if (index === -1) {
      resetForm(); renderSubscriptions();
      return showMessage("Subscription not found.", true);
    }
    subscriptions[index] = subscription;
  } else {
    subscriptions.push(subscription);
  }
  const saved = saveSubscriptions();
  resetForm();
  renderSubscriptions();
  showMessage(`${name} was ${isEditing ? "updated" : "added"}.${saved ? "" : " (Not saved to browser storage.)"}`, !saved);
});
function editSubscription(id) {
  const subscription = subscriptions.find(s => s.id === id);
  if (!subscription) return;
  editingId = id;
  for (const field of ["name", "price", "cycle", "renewal", "category"]) $(field).value = subscription[field];
  formTitle.textContent = "Edit Subscription";
  submitButton.textContent = "Save Changes";
  cancelEditButton.hidden = false;
  showMessage("");
  renderSubscriptions();
  formTitle.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  $("name").focus({ preventScroll: true });
}
function deleteSubscription(id) {
  const index = subscriptions.findIndex(s => s.id === id);
  if (index === -1) return;
  const { name } = subscriptions[index];
  if (!window.confirm(`Are you sure you want to delete ${name}? This only removes it from your tracker.`)) return;
  subscriptions.splice(index, 1);
  const saved = saveSubscriptions();
  if (editingId === id) resetForm();
  renderSubscriptions();
  showMessage(`${name} was deleted from the tracker.${saved ? "" : " (Not saved to browser storage.)"}`, !saved);
}
cancelEditButton.addEventListener("click", () => { resetForm(); renderSubscriptions(); showMessage("Editing canceled."); });

/* Dashboard rendering */
function updateTotals() {
  // Sum annual cents first to avoid accumulating rounding errors.
  const yearlyCents = subscriptions.reduce((total, s) => total + Math.round(s.price * 100) * (s.cycle === "monthly" ? 12 : 1), 0);
  $("monthly-total").textContent = formatCurrency(yearlyCents / 1200);
  $("yearly-total").textContent = formatCurrency(yearlyCents / 100);
  $("total-subscriptions").textContent = subscriptions.length;
}
function updateRenewalAlert() {
  const upcoming = subscriptions.filter(s => { const days = getDaysUntilRenewal(s.renewal); return days >= 0 && days <= 7; });
  $("renewal-alert").hidden = upcoming.length === 0;
  if (!upcoming.length) return;
  const cents = upcoming.reduce((total, s) => total + Math.round(s.price * 100), 0);
  $("renewal-alert-title").textContent = `${upcoming.length} Upcoming ${upcoming.length === 1 ? "Renewal" : "Renewals"}`;
  $("renewal-alert-message").textContent = `${formatCurrency(cents / 100)} in scheduled renewals within the next 7 days. Review these subscriptions before they renew.`;
}
// Use textContent rather than HTML strings to keep user-entered data safe.
function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function actionButton(label, className, callback, name) {
  const button = element("button", className, label);
  button.type = "button";
  button.setAttribute("aria-label", `${label}: ${name}`);
  button.addEventListener("click", callback);
  return button;
}
function updateCardCountdown(card, subscription) {
  const { status, message: countdownMessage } = getRenewalStatus(getDaysUntilRenewal(subscription.renewal));
  card.classList.remove("renewal-normal", "renewal-past", "renewal-upcoming", "renewal-urgent");
  card.classList.add(`renewal-${status}`);
  const countdown = card.querySelector(".renewal-countdown");
  countdown.className = `renewal-countdown ${status}`;
  if (countdown.textContent !== countdownMessage) countdown.textContent = countdownMessage;
}
function renderSubscriptions() {
  updateTotals();
  updateRenewalAlert();
  subscriptionList.replaceChildren();
  subscriptionCount.textContent = `${subscriptions.length} ${subscriptions.length === 1 ? "subscription" : "subscriptions"}`;
  if (!subscriptions.length) {
    subscriptionList.append(element("p", "empty-state", "No subscriptions yet. Add your first one!"));
    return;
  }
  const sortedSubscriptions = [...subscriptions].sort((a, b) => a.renewal.localeCompare(b.renewal));
  sortedSubscriptions.forEach(subscription => {
    const card = element("article", "subscription-card");
    card.dataset.id = subscription.id;
    card.classList.toggle("is-editing", editingId === subscription.id);
    const top = element("div", "subscription-top");
    const details = document.createElement("div");
    details.append(element("h3", "subscription-name", subscription.name), element("span", "subscription-category", subscription.category));
    const cost = element("div", "subscription-cost");
    cost.append(element("p", "subscription-price", formatCurrency(subscription.price)), element("span", "subscription-cycle", subscription.cycle));
    top.append(details, cost);
    const renewal = element("p", "subscription-renewal", `📅 Next renewal: ${formatDate(subscription.renewal)}`);
    const countdown = element("p", "renewal-countdown");
    const actions = element("div", "subscription-actions");
    actions.append(
      actionButton("Edit", "edit-button", () => editSubscription(subscription.id), subscription.name),
      actionButton("Delete", "delete-button", () => deleteSubscription(subscription.id), subscription.name),
      actionButton("Cancel Subscription", "cancel-button", () => generateCancellationEmail(subscription.id), subscription.name)
    );
    card.append(top, renewal, countdown, actions);
    updateCardCountdown(card, subscription);
    subscriptionList.append(card);
  });
}

/* Cancellation email dialog */
function generateCancellationEmail(id) {
  const s = subscriptions.find(subscription => subscription.id === id);
  if (!s) return;
  $("modal-title").textContent = `Cancel ${s.name}`;
  emailSubject.value = `Request to Cancel ${s.name} Subscription`;
  emailBody.value = `Hello ${s.name} Support Team,\n\nI would like to request the cancellation of my ${s.name} subscription.\n\nSubscription details:\n\nService: ${s.name}\nCurrent price: ${formatCurrency(s.price)}\nBilling cycle: ${s.cycle}\nRecorded renewal date: ${formatDate(s.renewal, "long")}\n\nPlease cancel my subscription and stop any future automatic payments as soon as possible.\n\nI would appreciate written confirmation of the cancellation, its effective date, and whether any further charges will apply.\n\nThank you for your time and assistance.\n\nBest regards,\n[Your Name]\n[Your Account Email]`;
  copyMessage.textContent = "";
  copyMessage.classList.remove("error");
  cancelModal.showModal();
}
$("close-modal").addEventListener("click", () => cancelModal.close());
$("copy-email").addEventListener("click", async () => {
  copyMessage.classList.remove("error");
  try {
    await navigator.clipboard.writeText(`Subject: ${emailSubject.value}\n\n${emailBody.value}`);
    copyMessage.textContent = "Cancellation email copied successfully!";
  } catch (error) {
    copyMessage.classList.add("error");
    copyMessage.textContent = "Unable to copy automatically. Please copy the subject and message manually.";
    console.error("Clipboard error:", error);
  }
});
for (const field of [emailSubject, emailBody]) field.addEventListener("input", () => { copyMessage.textContent = ""; copyMessage.classList.remove("error"); });

/* Initialize and refresh only the renewal labels, preserving keyboard focus. */
subscriptions.push(...loadSubscriptions());
renderSubscriptions();
function refreshRenewals() {
  if (document.hidden) return;
  updateRenewalAlert();
  for (const card of subscriptionList.querySelectorAll(".subscription-card")) {
    const subscription = subscriptions.find(s => s.id === card.dataset.id);
    if (subscription) updateCardCountdown(card, subscription);
  }
}
document.addEventListener("visibilitychange", refreshRenewals);
setInterval(refreshRenewals, 60000);
