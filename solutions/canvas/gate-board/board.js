/* global document */

const gates = ["12", "14", "15", "17"];
const statuses = { SCHEDULED: "Scheduled", BOARDING: "Boarding", DELAYED: "Delayed" };
const day = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
});
const clock = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const board = document.querySelector("#board");
const status = document.querySelector("#status");
const error = document.querySelector("#error");
let dragged;
let saving = false;
let refreshing = false;
let revision;
let previous;
let refreshFailed = false;
let moveMessage = "";

function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
}

function flightCard(flight) {
    const item = node("li");
    item.draggable = true;
    item.addEventListener("dragstart", (event) => {
        dragged = flight;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", flight.flightNumber);
    });
    item.addEventListener("dragend", () => {
        dragged = undefined;
        for (const lane of board.querySelectorAll("[data-target]")) delete lane.dataset.target;
    });
    const when = new Date(flight.estimatedDeparture);
    const time = node("time", clock.format(when));
    time.dateTime = flight.estimatedDeparture;
    time.setAttribute("aria-label", `${day.format(when)}, ${time.textContent} IST`);
    const line = node("div", "", "flight-line");
    line.append(node("strong", flight.flightNumber), time);
    const select = node("select");
    select.dataset.flight = flight.flightNumber;
    select.setAttribute("aria-label", `Move ${flight.flightNumber} to gate`);
    for (const gate of gates) {
        const option = node("option", gate === flight.gate ? "Move to…" : `Gate ${gate}`);
        option.value = gate;
        select.append(option);
    }
    select.value = flight.gate;
    select.addEventListener("change", () => {
        const gate = select.value;
        select.value = flight.gate;
        void move(flight, gate);
    });
    item.append(line, node("p", `${flight.destination} · ${flight.city}`, "city"),
        node("p", `${day.format(when)} · ${statuses[flight.status] ?? flight.status}`, "status"), select);
    return item;
}

function render(flights) {
    const focused = document.activeElement?.dataset.flight;
    board.replaceChildren(...gates.map((gate) => {
        const lane = node("section");
        const departures = flights.filter((flight) => flight.gate === gate);
        const heading = node("div", "", "gate-heading");
        const title = node("h2", `Gate ${gate}`);
        title.id = `gate-${gate}`;
        heading.append(title, node("span", `${departures.length} ${departures.length === 1 ? "flight" : "flights"}`, "count"));
        lane.setAttribute("aria-labelledby", title.id);
        lane.append(heading);
        if (departures.length) {
            const list = node("ul");
            list.append(...departures.map(flightCard));
            lane.append(list);
        } else {
            lane.append(node("p", "No departures", "empty"));
        }
        lane.addEventListener("dragover", (event) => {
            if (!dragged || dragged.gate === gate || saving) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            lane.dataset.target = "";
        });
        lane.addEventListener("dragleave", (event) => {
            if (!lane.contains(event.relatedTarget)) delete lane.dataset.target;
        });
        lane.addEventListener("drop", (event) => {
            event.preventDefault();
            delete lane.dataset.target;
            if (dragged) void move(dragged, gate);
            dragged = undefined;
        });
        return lane;
    }));
    if (focused) {
        [...board.querySelectorAll("select")].find((select) => select.dataset.flight === focused)?.focus();
    }
}

async function request(path, body) {
    const response = await fetch(path, body && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
}

async function refresh() {
    const current = revision;
    try {
        const flights = await request("departures");
        if (revision !== current || dragged) return;
        const snapshot = JSON.stringify(flights);
        if (snapshot !== previous) {
            render(flights);
            previous = snapshot;
        }
        if (refreshFailed) error.textContent = "";
        refreshFailed = false;
        status.textContent = moveMessage;
    } catch (failure) {
        if (revision !== current) return;
        refreshFailed = true;
        const stale = previous ? "Showing the last loaded departures." : "No departure data loaded.";
        status.textContent = moveMessage ? `${moveMessage} ${stale}` : stale;
        error.textContent = failure.message;
    }
}

async function move(flight, gate) {
    if (saving || gate === flight.gate) return;
    saving = true;
    revision = Symbol();
    refreshFailed = false;
    moveMessage = "";
    error.textContent = "";
    status.textContent = `Moving ${flight.flightNumber}…`;
    try {
        await request("move", { flightNumber: flight.flightNumber, gate });
        moveMessage = `Moved ${flight.flightNumber} to gate ${gate}.`;
        await refresh();
    } catch (failure) {
        status.textContent = "";
        error.textContent = failure.message;
    } finally {
        saving = false;
    }
}

async function poll() {
    if (saving || dragged || refreshing) return;
    refreshing = true;
    try {
        await refresh();
    } finally {
        refreshing = false;
    }
}

void poll();
setInterval(poll, 3000);
