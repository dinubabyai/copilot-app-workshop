import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { CanvasError, createCanvas, joinSession } from "@microsoft/copilot-sdk/extension";
import manifest from "./extension.json" with { type: "json" };

const [declaration] = manifest.canvases;
const gates = declaration.actions.find(({ name }) => name === "reassign_flight").inputSchema.properties.gate.enum;
const panels = new Map();
const assets = new Map([
    ["", ["board.html", "text/html; charset=utf-8"]],
    ["board.js", ["board.js", "text/javascript; charset=utf-8"]],
]);

function card(flight) {
    return {
        flightNumber: flight.flightNumber,
        destination: flight.destination.code,
        city: flight.destination.city,
        gate: flight.gate,
        status: flight.status,
        scheduledDeparture: flight.scheduledDeparture,
        estimatedDeparture: flight.estimatedDeparture,
    };
}

async function api(port, path, body) {
    const key = process.env.OPS_API_KEY || "dev-ops-key";
    let response;
    try {
        response = await fetch(`http://127.0.0.1:${port}/api/flights${path}`, {
            redirect: "error",
            signal: AbortSignal.timeout(5000),
            ...(body && {
                method: "PATCH",
                headers: { "content-type": "application/json", "x-api-key": key },
                body: JSON.stringify(body),
            }),
        });
    } catch {
        throw new CanvasError("gate_board_offline", `Cannot reach Flight Ops API on port ${port}. Check the local server, then refresh before retrying.`);
    }
    if (response.status === 401 || response.status === 403) {
        throw new CanvasError("gate_board_auth", "The API rejected the write key. Check OPS_API_KEY and reload the extension.");
    }
    const result = await response.json().catch(() => {
        throw new CanvasError("gate_board_response", "The local server did not return a Flight Ops API response.");
    });
    if (!response.ok) {
        throw new CanvasError("gate_board_api", result?.error?.message ?? `Flight Ops API returned HTTP ${response.status}.`);
    }
    return result.data;
}

async function listDepartures(port) {
    const flights = await api(port, "");
    if (!Array.isArray(flights)) {
        throw new CanvasError("gate_board_response", "The local server did not return a list of flights.");
    }
    return flights
        .filter((flight) => flight.origin.code === "DEL" && gates.includes(flight.gate)
            && !["DEPARTED", "CANCELLED", "ARRIVED"].includes(flight.status))
        .map(card)
        .sort((a, b) => a.estimatedDeparture.localeCompare(b.estimatedDeparture));
}

async function reassignFlight(port, { flightNumber, gate }) {
    if (typeof flightNumber !== "string" || !/^AI-[0-9]{2,4}$/.test(flightNumber) || !gates.includes(gate)) {
        throw new CanvasError("gate_board_input", "Provide a flight number and one of gates 12, 14, 15, or 17.");
    }
    return card(await api(port, `/${flightNumber}/gate`, { gate }));
}

const handlers = {
    list_departures: (port) => listDepartures(port),
    reassign_flight: reassignFlight,
    retime_flight: async (port, { flightNumber, delayMinutes }) => (
        card(await api(port, `/${flightNumber}/status`, { status: "DELAYED", delayMinutes }))
    ),
};

function json(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

async function startServer(apiPort) {
    const prefix = `/${randomUUID()}/`;
    const server = createServer(async (req, res) => {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "no-referrer");
        res.setHeader("X-Content-Type-Options", "nosniff");
        const path = req.url?.startsWith(prefix) ? req.url.slice(prefix.length) : null;
        try {
            if (req.method === "GET" && assets.has(path)) {
                const [file, type] = assets.get(path);
                const content = await readFile(new URL(`./${file}`, import.meta.url));
                res.writeHead(200, {
                    "Content-Type": type,
                    "Content-Security-Policy": "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; base-uri 'none'",
                });
                res.end(content);
            } else if (req.method === "GET" && path === "departures") {
                json(res, 200, await listDepartures(apiPort));
            } else if (req.method === "POST" && path === "move") {
                if (req.headers["content-type"] !== "application/json") {
                    return json(res, 415, { error: "Expected JSON." });
                }
                let raw = "";
                req.setEncoding("utf8");
                for await (const chunk of req.iterator({ destroyOnReturn: false })) {
                    raw += chunk;
                    if (raw.length > 256) return json(res, 413, { error: "Move request is too large." });
                }
                let input;
                try {
                    input = JSON.parse(raw);
                } catch {
                    return json(res, 400, { error: "Invalid JSON move request." });
                }
                json(res, 200, await reassignFlight(apiPort, input ?? {}));
            } else {
                json(res, 404, { error: "Not found." });
            }
        } catch (error) {
            const known = error instanceof CanvasError;
            if (!known) process.stderr.write(`Gate board request failed: ${error.message}\n`);
            json(res, known ? 400 : 500, { error: known ? error.message : "Gate board request failed." });
        }
    });
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });
    return { server, apiPort, url: `http://127.0.0.1:${server.address().port}${prefix}` };
}

await joinSession({
    requestedEnvironmentVariables: ["OPS_API_KEY"],
    canvases: { definitions: [createCanvas({
        ...declaration,
        actions: declaration.actions.map((action) => ({
            ...action,
            handler: async ({ instanceId, input }) => {
                const panel = await panels.get(instanceId);
                if (!panel) throw new CanvasError("gate_board_closed", "Open the gate board first.");
                return handlers[action.name](panel.apiPort, input);
            },
        })),
        open: async ({ instanceId, input }) => {
            if (!panels.has(instanceId)) {
                panels.set(instanceId, startServer(input?.apiPort ?? 3000));
            }
            try {
                return { title: declaration.displayName, url: (await panels.get(instanceId)).url };
            } catch (error) {
                panels.delete(instanceId);
                throw error;
            }
        },
        onClose: async ({ instanceId }) => {
            const panel = await panels.get(instanceId);
            panels.delete(instanceId);
            if (panel) await new Promise((resolve) => panel.server.close(resolve));
        },
    })] },
});
