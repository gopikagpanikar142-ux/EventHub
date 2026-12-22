
// Get HTML elements
const eventList = document.getElementById("eventsList");
const eventForm = document.getElementById("eventForm");
const message = document.getElementById("message");

const searchInput = document.getElementById("searchInput");
const locationFilter = document.getElementById("locationFilter");
const dateFilter = document.getElementById("dateFilter");
const eventCount = document.getElementById("eventCount");

const submitButton = document.getElementById("submitButton");
const cancelEdit = document.getElementById("cancelEdit");
const resetFilters = document.getElementById("resetFilters");

let allEvents = [];
let editingEventId = null;

// Check whether required HTML elements exist
if (
    !eventList || !eventForm || !message ||
    !searchInput || !locationFilter || !dateFilter ||
    !eventCount || !submitButton || !cancelEdit ||
    !resetFilters
) {
    console.error("EventHub error: One or more HTML elements are missing.");
} else {

    // Display messages
    function showMessage(text, color = "green") {
        message.textContent = text;
        message.style.color = color;
    }

    // Load events from server
    async function loadEvents() {
        try {
            const response = await fetch("/api/events");

            if (!response.ok) {
                throw new Error("Unable to load events from server.");
            }

            allEvents = await response.json();
            displayEvents();

        } catch (error) {
            console.error("Loading error:", error);
            eventList.textContent = "Unable to load events. Please refresh the page.";
            eventCount.textContent = "0 Events";
        }
    }

    // Display and filter events
    function displayEvents() {
        const search = searchInput.value.trim().toLowerCase();
        const location = locationFilter.value.trim().toLowerCase();
        const date = dateFilter.value;

        const filteredEvents = allEvents.filter(event => {
            return event.name.toLowerCase().includes(search) &&
                event.location.toLowerCase().includes(location) &&
                (!date || event.date === date);
        });

        eventList.innerHTML = "";

        eventCount.textContent =
            filteredEvents.length +
            (filteredEvents.length === 1 ? " Event" : " Events");

        if (filteredEvents.length === 0) {
            const empty = document.createElement("p");

            empty.textContent = allEvents.length === 0
                ? "No events yet. Create your first event!"
                : "No matching events found. Try changing your filters.";

            eventList.appendChild(empty);
            return;
        }

        filteredEvents.forEach(event => {
            const card = document.createElement("div");
            card.className = "event-card";

            const title = document.createElement("h3");
            title.textContent = event.name;

            const dateText = document.createElement("p");
            dateText.textContent = "📅 Date: " + event.date;

            const locationText = document.createElement("p");
            locationText.textContent = "📍 Location: " + event.location;

            const description = document.createElement("p");
            description.textContent = event.description;

            const editButton = document.createElement("button");
            editButton.textContent = "Edit Event";

            editButton.addEventListener("click", () => {
                editEvent(event);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete Event";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", () => {
                deleteEvent(event.id);
            });

            card.append(
                title,
                dateText,
                locationText,
                description,
                editButton,
                deleteButton
            );

            eventList.appendChild(card);
        });
    }

    // Create or update event
    eventForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const eventData = {
            name: document.getElementById("name").value.trim(),
            date: document.getElementById("date").value,
            location: document.getElementById("location").value.trim(),
            description: document.getElementById("description").value.trim()
        };

        try {
            const url = editingEventId
                ? `/api/events/${editingEventId}`
                : "/api/events";

            const response = await fetch(url, {
                method: editingEventId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(eventData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Operation failed");
            }

            showMessage(result.message);
            resetForm();
            await loadEvents();

        } catch (error) {
            console.error("Save error:", error);
            showMessage(error.message, "red");
        }
    });

    // Edit event
    function editEvent(event) {
        editingEventId = event.id;

        document.getElementById("name").value = event.name;
        document.getElementById("date").value = event.date;
        document.getElementById("location").value = event.location;
        document.getElementById("description").value = event.description;

        submitButton.textContent = "Update Event";
        cancelEdit.hidden = false;

        showMessage("Editing: " + event.name, "#4058b5");

        document.getElementById("create").scrollIntoView({
            behavior: "smooth"
        });
    }

    // Reset form
    function resetForm() {
        editingEventId = null;
        eventForm.reset();

        submitButton.textContent = "Create Event";
        cancelEdit.hidden = true;
    }

    // Cancel editing
    cancelEdit.addEventListener("click", () => {
        resetForm();
        showMessage("Editing cancelled", "#4058b5");
    });

    // Delete event
    async function deleteEvent(id) {
        if (!confirm("Are you sure you want to delete this event?")) {
            return;
        }

        try {
            const response = await fetch(`/api/events/${id}`, {
                method: "DELETE"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to delete event");
            }

            if (editingEventId === id) {
                resetForm();
            }

            showMessage(result.message);
            await loadEvents();

        } catch (error) {
            console.error("Delete error:", error);
            showMessage(error.message, "red");
        }
    }

    // Search and filters
    searchInput.addEventListener("input", displayEvents);
    locationFilter.addEventListener("input", displayEvents);
    dateFilter.addEventListener("change", displayEvents);

    // Reset filters
    resetFilters.addEventListener("click", () => {
        searchInput.value = "";
        locationFilter.value = "";
        dateFilter.value = "";
        displayEvents();
    });

    // Initial loading
    loadEvents();
}
