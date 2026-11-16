const request = require("supertest");

jest.mock("../src/models/Feedback", () => ({
  countDocuments: jest.fn(),
  aggregate: jest.fn(),
  find: jest.fn(),
  findByIdAndUpdate: jest.fn()
}));

jest.mock("../src/models/Sentimentresult", () => ({
  countDocuments: jest.fn()
}));

jest.mock("../src/models/KeywordStats", () => ({
  findOne: jest.fn()
}));

const Feedback = require("../src/models/Feedback");
const SentimentResult = require("../src/models/Sentimentresult");
const KeywordStats = require("../src/models/KeywordStats");

const { app } = require("../app");

describe("Feedback API Tests", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // GET /api/feedback/stats
  describe("GET /api/feedback/stats", () => {

    test("should return feedback statistics successfully", async () => {
      Feedback.countDocuments
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(3);

      Feedback.aggregate.mockResolvedValue([
        { totalMentions: 25 }
      ]);

      SentimentResult.countDocuments
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(7);

      const response = await request(app)
        .get("/api/feedback/stats");

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual({
        totalFeedback: 10,
        positiveSentiment: 70,
        unresolvedItems: 3,
        totalMentions: 25
      });
    });

    test("should return 500 if database operation fails", async () => {
      Feedback.countDocuments.mockRejectedValue(
        new Error("Database error")
      );

      const response = await request(app)
        .get("/api/feedback/stats");

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({
        message: "Server error"
      });
    });

  });

  // GET /api/feedback/keywords
  describe("GET /api/feedback/keywords", () => {

    test("should return keywords sorted by count", async () => {
      KeywordStats.findOne.mockResolvedValue({
        category: "positive",
        keywords: [
          { keyword: "Helpful", count: 5 },
          { keyword: "Easy", count: 12 },
          { keyword: "Fast", count: 8 }
        ],
        generatedAt: "2026-11-17T00:00:00.000Z"
      });

      const response = await request(app)
        .get("/api/feedback/keywords?category=positive");

      expect(response.statusCode).toBe(200);
      expect(response.body.category).toBe("positive");
      expect(response.body.keywords.map(k => k.count))
        .toEqual([12, 8, 5]);
    });

    test("should reject an invalid category", async () => {
      const response = await request(app)
        .get("/api/feedback/keywords?category=unknown");

      expect(response.statusCode).toBe(400);
      expect(response.body).toEqual({
        message: "Invalid category"
      });
    });

    test("should return an empty array when no keywords exist", async () => {
      KeywordStats.findOne.mockResolvedValue(null);

      const response = await request(app)
        .get("/api/feedback/keywords");

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual({
        category: "all",
        keywords: []
      });
    });

    test("should return 500 if keyword query fails", async () => {
      KeywordStats.findOne.mockRejectedValue(
        new Error("Database error")
      );

      const response = await request(app)
        .get("/api/feedback/keywords");

      expect(response.statusCode).toBe(500);
    });

  });

  // GET /api/feedback
  describe("GET /api/feedback", () => {

    test("should return all feedback records", async () => {
      const mockFeedback = [
        { _id: "1", message: "Great service", mentions: 10 },
        { _id: "2", message: "Needs improvement", mentions: 5 }
      ];

      Feedback.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockFeedback)
      });

      const response = await request(app)
        .get("/api/feedback");

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].message).toBe("Great service");
    });

    test("should return 500 if fetching feedback fails", async () => {
      Feedback.find.mockReturnValue({
        sort: jest.fn().mockRejectedValue(
          new Error("Database error")
        )
      });

      const response = await request(app)
        .get("/api/feedback");

      expect(response.statusCode).toBe(500);
    });

  });

  // PATCH /api/feedback/:id/mention
  describe("PATCH /api/feedback/:id/mention", () => {

    test("should increment feedback mention count", async () => {
      Feedback.findByIdAndUpdate.mockResolvedValue({
        _id: "123",
        message: "Great service",
        mentions: 6
      });

      const response = await request(app)
        .patch("/api/feedback/123/mention");

      expect(response.statusCode).toBe(200);
      expect(response.body.mentions).toBe(6);

      expect(Feedback.findByIdAndUpdate).toHaveBeenCalledWith(
        "123",
        { $inc: { mentions: 1 } },
        { new: true }
      );
    });

    test("should return 404 if feedback does not exist", async () => {
      Feedback.findByIdAndUpdate.mockResolvedValue(null);

      const response = await request(app)
        .patch("/api/feedback/unknown/mention");

      expect(response.statusCode).toBe(404);
      expect(response.body).toEqual({
        message: "Feedback not found"
      });
    });

    test("should return 500 if updating feedback fails", async () => {
      Feedback.findByIdAndUpdate.mockRejectedValue(
        new Error("Database error")
      );

      const response = await request(app)
        .patch("/api/feedback/123/mention");

      expect(response.statusCode).toBe(500);
    });

  });

});