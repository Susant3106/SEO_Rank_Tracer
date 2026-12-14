import { jest, describe, test, expect, beforeAll, afterAll, afterEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET = "test-secret";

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

beforeAll(async () => {
    mongo = await MongoMemoryServer.create({ binary: { version: "6.0.14" } });
    await mongoose.connect(mongo.getUri());
    app = (await import("../app.js")).default;
}, 300000);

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

const registerUser = (email, password = "password123") =>
    request(app).post("/api/auth/register").send({ name: "Test User", email, password });

describe("auth", () => {
    test("1. register succeeds and the response has no password", async () => {
        const res = await registerUser("a@test.com");

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.email).toBe("a@test.com");
        expect(res.body.user.password).toBeUndefined();
        expect(JSON.stringify(res.body)).not.toContain("password");
    });

    test("2. registering a duplicate email (even with different case) returns 400", async () => {
        await registerUser("dup@test.com");
        const res = await registerUser("DUP@Test.com");

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });

    test("3. login: wrong password returns 400, correct password returns 200 and a token", async () => {
        await registerUser("login@test.com", "password123");

        const wrong = await request(app)
            .post("/api/auth/login")
            .send({ email: "login@test.com", password: "wrong-password" });
        expect(wrong.status).toBe(400);

        const ok = await request(app)
            .post("/api/auth/login")
            .send({ email: "login@test.com", password: "password123" });
        expect(ok.status).toBe(200);
        expect(ok.body.token).toBeDefined();
    });

    test("4. GET /api/auth/user without a token returns 401", async () => {
        const res = await request(app).get("/api/auth/user");

        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
    });
});