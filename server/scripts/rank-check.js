// Usage (server must already be running):
//   node scripts/rank-check.js
// Optional: BASE_URL=http://localhost:5000 node scripts/rank-check.js

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";
const EMAIL = "bench@test.com";
const PASSWORD = "Bench@12345";
const POLL_INTERVAL_MS = 3000;
const TIMEOUT_MS = 300000; // 5 minutes per keyword

// Edit these pairs if you like (6 to 8 pairs).
// Pick keywords where you can check the result by hand in Google.
const PAIRS = [
    { keyword: "python tutorial", domain: "w3schools.com" },
    { keyword: "react documentation", domain: "react.dev" },
    { keyword: "learn javascript", domain: "javascript.info" },
    { keyword: "mongodb atlas", domain: "mongodb.com" },
    { keyword: "express js", domain: "expressjs.com" },
    { keyword: "node js download", domain: "nodejs.org" },
    { keyword: "flipkart", domain: "flipkart.com" },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getToken() {
    let res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Bench User", email: EMAIL, password: PASSWORD }),
    });
    let data = await res.json().catch(() => ({}));
    if (res.ok && data.token) return data.token;

    res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
    });
    data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
        throw new Error(`Could not log in (status ${res.status}): ${data.message || "no message"}`);
    }
    return data.token;
}

async function checkOne(pair, token) {
    const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };
    const keyword = pair.keyword.toLowerCase().trim();

    // 1. Try to add the keyword
    const addRes = await fetch(`${BASE_URL}/api/rank/add`, {
        method: "POST",
        headers,
        body: JSON.stringify({ keyword, url: pair.domain }),
    });
    const addData = await addRes.json().catch(() => ({}));

    let id;
    if (addRes.ok && addData.tracking?._id) {
        id = addData.tracking._id;
    } else {
        // 2. Already tracked from an earlier run: find it and refresh it
        const listRes = await fetch(`${BASE_URL}/api/rank/list`, { headers });
        const listData = await listRes.json().catch(() => ({}));
        const existing = (listData.keywords || []).find(
            (k) => k.keyword === keyword && k.domain === pair.domain
        );
        if (!existing) {
            return { ...pair, status: `error ${addRes.status}`, position: null, page: null, note: addData.message || "" };
        }
        id = existing._id;
        const refreshRes = await fetch(`${BASE_URL}/api/rank/${id}/refresh`, {
            method: "POST",
            headers,
        });
        if (!refreshRes.ok) {
            return { ...pair, status: `error ${refreshRes.status}`, position: null, page: null, note: "refresh failed" };
        }
    }

    // 3. Poll until completed or failed
    const start = Date.now();
    while (Date.now() - start < TIMEOUT_MS) {
        await sleep(POLL_INTERVAL_MS);
        const res = await fetch(`${BASE_URL}/api/rank/${id}`, { headers });
        const data = await res.json().catch(() => ({}));
        const t = data.tracking;
        if (t && (t.status === "completed" || t.status === "failed")) {
            return {
                ...pair,
                status: t.status,
                position: t.currentPosition,
                page: t.currentPage,
                note: t.failureReason || "",
            };
        }
    }
    return { ...pair, status: "timeout", position: null, page: null, note: "" };
}

async function main() {
    console.log(`Rank check against ${BASE_URL}`);
    let token;
    try {
        token = await getToken();
    } catch (err) {
        console.error("Setup failed. Is the server running?", err.message);
        process.exit(1);
    }

    const results = [];
    for (let i = 0; i < PAIRS.length; i++) {
        const pair = PAIRS[i];
        process.stdout.write(`[${i + 1}/${PAIRS.length}] "${pair.keyword}" / ${pair.domain} ... `);
        try {
            const r = await checkOne(pair, token);
            results.push(r);
            console.log(`${r.status}${r.position ? `, position ${r.position}` : ""}`);
        } catch (err) {
            results.push({ ...pair, status: "error", position: null, page: null, note: err.message });
            console.log(`error (${err.message})`);
        }
    }

    console.log("\nRESULTS");
    console.log("KEYWORD".padEnd(24) + "DOMAIN".padEnd(20) + "STATUS".padEnd(12) + "POSITION".padEnd(10) + "PAGE");
    for (const r of results) {
        console.log(
            r.keyword.padEnd(24) +
            r.domain.padEnd(20) +
            String(r.status).padEnd(12) +
            String(r.position ?? "not found").padEnd(10) +
            String(r.page ?? "-")
        );
        if (r.note) console.log(`   note: ${r.note}`);
    }
    console.log("\nNow check each pair by hand in an incognito window (see the next step).");
}

main();