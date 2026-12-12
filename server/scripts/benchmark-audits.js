// Usage (server must already be running):
//   node scripts/benchmark-audits.js
// Optional: BASE_URL=http://localhost:5000 node scripts/benchmark-audits.js

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";
const EMAIL = "bench@test.com";
const PASSWORD = "Bench@12345";
const POLL_INTERVAL_MS = 1000;
const TIMEOUT_MS = 120000;

const URLS = [
    "https://example.com",
    "https://en.wikipedia.org/wiki/Search_engine_optimization",
    "https://github.com",
    "https://www.python.org",
    "https://developer.mozilla.org",
    "https://news.ycombinator.com",
    "https://www.bbc.com",
    "https://stackoverflow.com",
    "https://www.nytimes.com",
    "https://www.amazon.in",
    "https://www.flipkart.com",
    "https://www.wikipedia.org",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function median(numbers) {
    if (numbers.length === 0) return null;
    const sorted = [...numbers].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];
}

async function getToken() {
    // Try to register first
    let res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Bench User", email: EMAIL, password: PASSWORD }),
    });
    let data = await res.json().catch(() => ({}));
    if (res.ok && data.token) return data.token;

    // Already registered, so log in instead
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

async function runOne(url, token) {
    const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    const start = Date.now();

    // 1. Start the audit and time only the API response
    const postStart = Date.now();
    const postRes = await fetch(`${BASE_URL}/api/analysis/analyze`, {
        method: "POST",
        headers,
        body: JSON.stringify({ url }),
    });
    const apiMs = Date.now() - postStart;
    const postData = await postRes.json().catch(() => ({}));

    if (!postRes.ok || !postData.analysisId) {
        return { url, apiMs, status: `error ${postRes.status}`, seconds: null };
    }

    // 2. Poll every second until completed / failed / timeout
    while (Date.now() - start < TIMEOUT_MS) {
        await sleep(POLL_INTERVAL_MS);
        const pollRes = await fetch(`${BASE_URL}/api/analysis/${postData.analysisId}`, { headers });
        const pollData = await pollRes.json().catch(() => ({}));
        const status = pollData.analysis?.status;
        if (status === "completed" || status === "failed") {
            return { url, apiMs, status, seconds: (Date.now() - start) / 1000 };
        }
    }
    return { url, apiMs, status: "timeout", seconds: null };
}

async function main() {
    console.log(`Benchmark against ${BASE_URL}`);
    let token;
    try {
        token = await getToken();
    } catch (err) {
        console.error("Setup failed. Is the server running?", err.message);
        process.exit(1);
    }

    const results = [];
    for (let i = 0; i < URLS.length; i++) {
        const url = URLS[i];
        process.stdout.write(`[${i + 1}/${URLS.length}] ${url} ... `);
        try {
            const r = await runOne(url, token);
            results.push(r);
            console.log(`${r.status}${r.seconds ? ` in ${r.seconds.toFixed(1)}s` : ""}`);
        } catch (err) {
            results.push({ url, apiMs: null, status: "error", seconds: null });
            console.log(`error (${err.message})`);
        }
    }

    // Table
    console.log("\nRESULTS");
    console.log("URL".padEnd(58) + "STATUS".padEnd(12) + "API ms".padEnd(9) + "AUDIT s");
    for (const r of results) {
        console.log(
            r.url.padEnd(58) +
            String(r.status).padEnd(12) +
            String(r.apiMs ?? "-").padEnd(9) +
            (r.seconds ? r.seconds.toFixed(1) : "-")
        );
    }

    // Summary
    const completed = results.filter((r) => r.status === "completed");
    const times = completed.map((r) => r.seconds);
    const apiTimes = results.filter((r) => r.apiMs != null).map((r) => r.apiMs);

    console.log("\nSUMMARY");
    console.log(`Completed: ${completed.length}/${URLS.length}`);
    console.log(`Failed: ${results.filter((r) => r.status === "failed").length}`);
    console.log(`Timed out / errors: ${results.filter((r) => r.status === "timeout" || String(r.status).startsWith("error")).length}`);
    console.log(`Median audit time (completed only): ${median(times) != null ? median(times).toFixed(1) + " s" : "n/a"}`);
    console.log(`Max audit time (completed only): ${times.length ? Math.max(...times).toFixed(1) + " s" : "n/a"}`);
    console.log(`Median API response: ${median(apiTimes) != null ? Math.round(median(apiTimes)) + " ms" : "n/a"}`);
}

main();