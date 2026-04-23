const customerList = document.getElementById("customer-list");
const form = document.getElementById("customer-management-form");
const statusBox = document.getElementById("form-status");
const saveButton = document.getElementById("save-button");
const resetButton = document.getElementById("reset-button");
const deleteButton = document.getElementById("delete-button");

let customers = [];
let selectedCustomerId = null;

function setStatus(message, type = "info") {
  statusBox.textContent = message;
  statusBox.className = `form-status status-${type}`;
}

function resetForm() {
  form.reset();
  selectedCustomerId = null;
  saveButton.textContent = "Add Customer";
  deleteButton.disabled = true;
  document.querySelectorAll(".customer-card").forEach((card) => {
    card.classList.remove("selected");
  });
  setStatus("Select a customer to edit, or add a new one below.", "info");
}

function fillForm(person) {
  form.elements.first_name.value = person.first_name || "";
  form.elements.last_name.value = person.last_name || "";
  form.elements.email.value = person.email || "";
  form.elements.phone.value = person.phone || "";
  form.elements.birth_date.value = person.birth_date ? person.birth_date.split("T")[0] : "";
}

function selectCustomer(person) {
  selectedCustomerId = person.id;
  fillForm(person);
  saveButton.textContent = "Update Customer";
  deleteButton.disabled = false;
  document.querySelectorAll(".customer-card").forEach((card) => {
    card.classList.toggle("selected", Number(card.dataset.id) === person.id);
  });
  setStatus(`Editing customer #${person.id}: ${person.first_name} ${person.last_name}`, "info");
}

function getFormData() {
  return {
    first_name: form.elements.first_name.value.trim(),
    last_name: form.elements.last_name.value.trim(),
    email: form.elements.email.value.trim(),
    phone: form.elements.phone.value.trim(),
    birth_date: form.elements.birth_date.value || null,
  };
}

function renderCustomers() {
  customerList.innerHTML = "";

  if (customers.length === 0) {
    customerList.innerHTML = "<p>No customers found.</p>";
    return;
  }

  customers.forEach((person) => {
    const div = document.createElement("button");
    div.type = "button";
    div.className = "customer-card";
    div.dataset.id = person.id;
    div.innerHTML = `
      <strong>${person.first_name} ${person.last_name}</strong>
      <span>Email: ${person.email}</span>
      <span>Phone: ${person.phone || "-"}</span>
      <span>Birth Date: ${person.birth_date ? person.birth_date.split("T")[0] : "-"}</span>
    `;

    if (person.id === selectedCustomerId) {
      div.classList.add("selected");
    }

    div.addEventListener("click", () => {
      selectCustomer(person);
    });

    customerList.appendChild(div);
  });
}

async function loadCustomers() {
  try {
    const res = await fetch("/api/persons");

    if (!res.ok) {
      throw new Error("Failed to fetch data");
    }

    customers = await res.json();
    renderCustomers();

    if (selectedCustomerId !== null) {
      const freshSelection = customers.find((person) => person.id === selectedCustomerId);
      if (freshSelection) {
        selectCustomer(freshSelection);
      } else {
        resetForm();
      }
    }
  } catch (err) {
    console.error(err);
    customerList.innerHTML = "<p class='error-message'>Error loading data</p>";
    setStatus("Could not load customers. Please try again.", "error");
  }
}

async function saveCustomer(event) {
  event.preventDefault();

  const payload = getFormData();
  const isEditing = selectedCustomerId !== null;
  const endpoint = isEditing ? `/api/persons/${selectedCustomerId}` : "/api/persons";
  const method = isEditing ? "PUT" : "POST";

  try {
    setStatus(isEditing ? "Updating customer..." : "Creating customer...", "info");

    const res = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.error || "Request failed");
    }

    if (isEditing) {
      selectedCustomerId = result.person.id;
    }

    await loadCustomers();

    if (isEditing) {
      setStatus("Customer updated successfully.", "success");
    } else {
      resetForm();
      setStatus("Customer added successfully.", "success");
    }
  } catch (err) {
    console.error(err);
    setStatus(err.message || "Something went wrong.", "error");
  }
}

async function deleteCustomer() {
  if (selectedCustomerId === null) {
    return;
  }

  try {
    setStatus("Deleting customer...", "info");

    const res = await fetch(`/api/persons/${selectedCustomerId}`, {
      method: "DELETE",
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.error || "Delete failed");
    }

    resetForm();
    setStatus("Customer deleted successfully.", "success");
    await loadCustomers();
  } catch (err) {
    console.error(err);
    setStatus(err.message || "Could not delete customer.", "error");
  }
}

form.addEventListener("submit", saveCustomer);
resetButton.addEventListener("click", resetForm);
deleteButton.addEventListener("click", deleteCustomer);

loadCustomers();
