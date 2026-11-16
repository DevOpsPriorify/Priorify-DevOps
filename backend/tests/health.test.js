const request = require("supertest");
const { createApp } = require("../app");

describe("GET /health", () => {

  test("should return 200 when MongoDB is connected", async () => {
    const app = createApp(() => 1);

    const response = await request(app).get("/health");

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      status: "healthy",
      service: "priorify-backend",
      database: "connected"
    });
  });

  test("should return 503 when MongoDB is disconnected", async () => {
    const app = createApp(() => 0);

    const response = await request(app).get("/health");

    expect(response.statusCode).toBe(503);
    expect(response.body).toEqual({
      status: "unhealthy",
      database: "disconnected"
    });
  });

});