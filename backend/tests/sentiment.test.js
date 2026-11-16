const request = require("supertest");

jest.mock("../src/models/Sentimentresult", () => ({
  find: jest.fn(),
  updateMany: jest.fn(),
}));

const SentimentResult = require("../src/models/Sentimentresult");
const { app } = require("../app");

describe("Sentiment API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // GET /api/sentiment
  describe("GET /api/sentiment", () => {
    test("should return all sentiment results", async () => {
      const results = [
        { _id: "1", sentiment: "Negative", priority: "High" },
        { _id: "2", sentiment: "Positive", priority: "Low" },
      ];

      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(results),
      });

      const response = await request(app).get("/api/sentiment");

      expect(response.statusCode).toBe(200);
      expect(response.body.total).toBe(2);
      expect(response.body.results).toHaveLength(2);
    });

    test("should return 500 when database query fails", async () => {
      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockRejectedValue(new Error("Database error")),
      });

      const response = await request(app).get("/api/sentiment");

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({ message: "Server error" });
    });
  });

  // GET /api/sentiment/negative
  describe("GET /api/sentiment/negative", () => {
    test("should return only negative sentiment results", async () => {
      const negatives = [
        { _id: "1", sentiment: "Negative", mentions: 10 },
        { _id: "2", sentiment: "Negative", mentions: 5 },
      ];

      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(negatives),
      });

      const response = await request(app).get("/api/sentiment/negative");

      expect(response.statusCode).toBe(200);
      expect(response.body.total).toBe(2);
      expect(response.body.results).toHaveLength(2);

      expect(SentimentResult.find).toHaveBeenCalledWith({
        sentiment: "Negative",
      });
    });

    test("should return 500 when database query fails", async () => {
      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockRejectedValue(new Error("Database error")),
      });

      const response = await request(app).get("/api/sentiment/negative");

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({ message: "Server error" });
    });
  });

  // PATCH /api/sentiment/resolve-sprint
  describe("PATCH /api/sentiment/resolve-sprint", () => {
    test("should return 400 when IDs are missing", async () => {
      const response = await request(app)
        .patch("/api/sentiment/resolve-sprint")
        .send({});

      expect(response.statusCode).toBe(400);
      expect(response.body).toEqual({
        message: "ids array required",
      });
    });

    test("should return 400 when IDs array is empty", async () => {
      const response = await request(app)
        .patch("/api/sentiment/resolve-sprint")
        .send({ ids: [] });

      expect(response.statusCode).toBe(400);
    });

    test("should resolve selected items and return next sprint", async () => {
      const ids = ["101", "102"];

      const nextSprint = [
        { _id: "103", sentiment: "Negative", priority: "High" },
      ];

      SentimentResult.updateMany.mockResolvedValue({
        modifiedCount: 2,
      });

      const limit = jest.fn().mockResolvedValue(nextSprint);
      const sort = jest.fn().mockReturnValue({ limit });

      SentimentResult.find.mockReturnValue({ sort });

      const response = await request(app)
        .patch("/api/sentiment/resolve-sprint")
        .send({ ids });

      expect(response.statusCode).toBe(200);
      expect(response.body.resolved).toBe(2);
      expect(response.body.nextSprint).toHaveLength(1);

      expect(SentimentResult.updateMany).toHaveBeenCalledWith(
        { _id: { $in: ids } },
        { $set: { resolve: true } }
      );

      expect(SentimentResult.find).toHaveBeenCalledWith({
        sentiment: "Negative",
        priority: "High",
        resolve: { $ne: true },
      });

      expect(limit).toHaveBeenCalledWith(3);
    });

    test("should return 500 when database update fails", async () => {
      SentimentResult.updateMany.mockRejectedValue(
        new Error("Database error")
      );

      const response = await request(app)
        .patch("/api/sentiment/resolve-sprint")
        .send({ ids: ["101"] });

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({ message: "Server error" });
    });
  });
});
