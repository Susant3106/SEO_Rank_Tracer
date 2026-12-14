import { jest, describe, test, expect, beforeAll, beforeEach, afterAll, afterEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET = "test-secret";
process.env.RATE_LIMIT_MAX = "5";

// Fake the services that would start real browsers / call Gemini.
// These mocks must be registered BEFORE app.js is imported.
jest.unstable_mockModule("../services/scraperService.js", () => ({
    scrapeUrl: jest.fn(),
}));
jest.unstable_mockModule("../services/geminiServices.js", () => ({
    analyzeSeoData: jest.fn(),
}));
jest.unstable_mockModule("../services/keywordTrackingService.js", () => ({
    keywordTracking: jest.fn().mockResolvedValue(undefined),
}));

let mongo;
let app;
let Analysis;
let scraper;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create({ binary: { version: "6.0.14" } });
    await mongoose.connect(mongo.getUri());
    app = (await import("../app.js")).default;
    Analysis = (await import("../models/Analysis.js")).default;
    scraper = await import("../services/scraperService.js");
}, 300000);

beforeEach(() => {
    // the fake scraper never finishes, so audits stay in "processing"
    scraper.scrapeUrl.mockReturnValue(new Promise(() => {}));
});

afterEach(async () => {
    const collections = mongoose.connection.collections;
    for (const name in collections) {
        await collections[name].deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
});

// register a fresh user and return their token
const newUserToken = async (email) => {
    const res = await request(app)
        .post("/api/auth/register")
        .send({ name: "Test User", email, password: "password123" });
    return res.body.token;
};

const analyze = (token, url) =>
    request(app)
        .post("/api/analysis/analyze")
        .set("Authorization", `Bearer ${token}`)
        .send({ url });

describe("analysis", () => {
    test("5. analyze with an invalid URL returns 400", async () => {
        const token = await newUserToken("u5@test.com");

        const ftp = await analyze(token, "ftp://x");
        expect(ftp.status).toBe(400);
        expect(ftp.body.success).toBe(false);

        const junk = await analyze(token, "not a url");
        expect(junk.status).toBe(400);
        expect(junk.body.success).toBe(false);
    });

    test("6. analyze returns an analysisId immediately and the record is 'processing'", async () => {
        const token = await newUserToken("u6@test.com");

        const res = await analyze(token, "https://example.com");
        expect(res.status).toBe(200);
        expect(res.body.analysisId).toBeDefined();

        const saved = await Analysis.findById(res.body.analysisId);
        expect(saved.status).toBe("processing");
    });

    test("7. user B cannot read user A's analysis (404)", async () => {
        const tokenA = await newUserToken("a7@test.com");
        const tokenB = await newUserToken("b7@test.com");

        const created = await analyze(tokenA, "https://example.com");
        const id = created.body.analysisId;

        const asOwner = await request(app)
            .get(`/api/analysis/${id}`)
            .set("Authorization", `Bearer ${tokenA}`);
        expect(asOwner.status).toBe(200);

        const asOther = await request(app)
            .get(`/api/analysis/${id}`)
            .set("Authorization", `Bearer ${tokenB}`);
        expect(asOther.status).toBe(404);
    });

    test("9. the 6th analyze request within a minute returns 429", async () => {
        // a brand new user, because limiter state persists between tests
        const token = await newUserToken("u9@test.com");

        for (let i = 1; i <= 5; i++) {
            const ok = await analyze(token, "https://example.com");
            expect(ok.status).toBe(200);
        }

        const sixth = await analyze(token, "https://example.com");
        expect(sixth.status).toBe(429);
        expect(sixth.body.success).toBe(false);
        expect(sixth.body.message).toBe("Too many requests, try again in a minute");
    });
});

describe("rank tracking", () => {
    test("8. adding the same keyword and domain twice returns 400", async () => {
        const token = await newUserToken("u8@test.com");
        const add = () =>
            request(app)
                .post("/api/rank/add")
                .set("Authorization", `Bearer ${token}`)
                .send({ keyword: "seo tools", url: "example.com" });

        const first = await add();
        expect(first.status).toBe(201);

        const second = await add();
        expect(second.status).toBe(400);
        expect(second.body.success).toBe(false);
    });
});