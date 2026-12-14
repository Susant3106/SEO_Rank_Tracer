import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";

const bb = new Browserbase({
  apiKey: process.env.BROWSERBASE_API_KEY,
});

// Searching Google for a keyword and extract ranking results for a target domain
export async function rankTracker(keyword, targetDomain) {
    let browser;
    try {
        //1. Initialise Browserbase session & connect Playwright
        const session = await bb.sessions.create({ browserSettings: { blockAds: true } });
        browser = await chromium.connectOverCDP(session.connectUrl);
        const page = browser.contexts()[0].pages()[0];
        page.setDefaultNavigationTimeout(45000);

        //2. Initial Google visit & consent handling
        await page.goto("https://www.google.com", { waitUntil: "domcontentloaded" });
        try {
            const btn = await page.$('button[id="L2AGLb"],form[action*="consent"]button');
            if (btn) {
                await btn.click();
                await page.waitForTimeout(1500);
            }
        } catch {}
        let found = null,
            allResults = [];

        const cleanTarget = targetDomain.replace("www.", "").toLowerCase();

        // exact domain or a subdomain of it, so "x.com" does not match "fox.com"
        const matchesTarget = (d) => {
            const host = d.toLowerCase();
            return host === cleanTarget || host.endsWith("." + cleanTarget);
        };

        //3. Search loop: iterate through up to 5 pages of Google results
        for (let gPage = 0; gPage < 5; gPage++) {
            await page.goto(`https://www.google.com/search?q=${encodeURIComponent(keyword)}&start=${gPage * 10}&num=10&hl=en&gl=us`, { waitUntil: "domcontentloaded" });

            //4. Page extraction: retry up to 3 times if results are missing
            let pageResults = [];
            for (let retry = 0; retry < 3; retry++) {
                try {
                    await page.waitForSelector('h3', { timeout: 8000 });
                    await page.waitForTimeout(1500);
                    pageResults = await page.evaluate(() => Array.from(document.querySelectorAll("h3")).map((h3) => {
                        let a = h3.closest('a');
                        if (!a) {
                            let p = h3.parentElement;
                            for (let j = 0; j < 5 && p; j++, p = p.parentElement) {
                                if (p.tagName === "A") {
                                    a = p;
                                    break;
                                }
                                const sub = p.querySelector("a[href]");
                                if (sub && sub.contains(h3)) {
                                    a = sub;
                                    break;
                                }
                            }
                        }
                        if (!a || !a.href.startsWith("http") || a.href.includes('google.')) return null;
                        let s = "",
                            c = a.parentElement;
                        for (let j = 0; j < 6 && c; j++, c = c.parentElement) {
                            const txt = c.innerText || "";
                            if (txt.length > h3.innerText.length + 50) {
                                s = (txt.split("\n").find((l) => l.length > 30 && !l.includes(h3.innerText.substring(0, 20))) || "").substring(0, 300);
                                if (s) break;
                            }
                        }
                        return { url: a.href, domain: new URL(a.href).hostname.replace("www.", ""), title: h3.innerText.trim(), snippet: s };
                    }).filter(Boolean)
                    );
                    if (pageResults.length > 0) break;
                    await page.reload({ waitUntil: "domcontentloaded" });
                } catch (err) {
                    if (retry === 2) break;
                    await page.reload({ waitUntil: "domcontentloaded" });
                }
            }
            if (!pageResults.length) break;
            // 5. Result synthesis: update global results and check for target match
            for (const r of pageResults) {
                r.position = allResults.length + 1;
                allResults.push(r);
                if (!found && matchesTarget(r.domain)) {
                    found = { ...r, page: gPage + 1 };
                }
            }
            if (found) break;
            await page.waitForTimeout(200 + Math.random() * 2000);
        }
        // 6. Finalization: extract competitors
        const competitors = allResults
            .filter((r) => !matchesTarget(r.domain))
            .slice(0, 10);

        return {
            success: true,
            data: {
                keyword,
                targetDomain,
                position: found?.position || null,
                page: found?.page || null,
                title: found?.title || "",
                competitors,
                totalResultsScanned: allResults.length
            }
        };

    } catch (error) {
        console.error("Rank check error:", error.message);
        return {
            success: false,
            error: error.message,
        };
    } finally {
        // always close the browser (success or failure) so Browserbase sessions don't leak
        await browser?.close().catch(() => {});
    }
}