const request = require("supertest");

jest.mock("../src/models/Sentimentresult", () => ({
  find: jest.fn(),
  updateMany: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));

jest.mock("../src/models/Feedback", () => ({
  find: jest.fn(),
}));

const SentimentResult = require("../src/models/Sentimentresult");
const Feedback = require("../src/models/Feedback");

const { app } = require("../app");

const {
  analyzeFeedback,
  getResults,
} = require("../src/controllers/Sentiment.controller");

const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("Sentiment API and Controller Tests", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    jest.clearAllMocks();

    consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  // --------------------------------------------------
  // GET /api/sentiment
  // --------------------------------------------------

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

  // --------------------------------------------------
  // GET /api/sentiment/negative
  // --------------------------------------------------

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

  // --------------------------------------------------
  // PATCH /api/sentiment/resolve-sprint
  // --------------------------------------------------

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

    test("should return 500 when fetching next sprint fails", async () => {
      SentimentResult.updateMany.mockResolvedValue({
        modifiedCount: 1,
      });

      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockRejectedValue(new Error("Database error")),
        }),
      });

      const response = await request(app)
        .patch("/api/sentiment/resolve-sprint")
        .send({ ids: ["101"] });

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({ message: "Server error" });
    });
  });

  // --------------------------------------------------
  // POST controller: analyzeFeedback
  // --------------------------------------------------

  describe("analyzeFeedback controller", () => {
    test("should return an empty result when no feedback exists", async () => {
  Feedback.find.mockReturnValue({
    sort: jest.fn().mockResolvedValue([]),
  });

  const req = {};
  const res = mockResponse();

  await analyzeFeedback(req, res);

  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json).toHaveBeenCalledWith({
    message: "No feedback found",
    summary: {},
    results: [],
  });

  expect(SentimentResult.findOneAndUpdate).not.toHaveBeenCalled();
});

    test("should analyze feedback, save results and generate summary", async () => {
      const feedbacks = [
        {
          _id: "fb1",
          feedback: "Excellent application",
          resolve: false,
          mentions: 5,
        },
        {
          _id: "fb2",
          feedback: "Very poor experience",
          resolve: true,
          mentions: 3,
        },
      ];

      Feedback.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(feedbacks),
      });

      global.fetch = jest.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [[
            { label: "positive", score: 0.95 },
            { label: "negative", score: 0.03 },
            { label: "neutral", score: 0.02 },
          ]],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [[
            { label: "negative", score: 0.90 },
            { label: "positive", score: 0.05 },
            { label: "neutral", score: 0.05 },
          ]],
        });

      const savedResults = [
        {
          _id: "sr1",
          sentiment: "Positive",
          score: 95,
          priority: "Low",
        },
        {
          _id: "sr2",
          sentiment: "Negative",
          score: 90,
          priority: "High",
        },
      ];

      SentimentResult.findOneAndUpdate
        .mockResolvedValueOnce(savedResults[0])
        .mockResolvedValueOnce(savedResults[1]);

      const req = {};
      const res = mockResponse();

      await analyzeFeedback(req, res);

      expect(res.status).toHaveBeenCalledWith(200);

      const responseBody = res.json.mock.calls[0][0];

      expect(responseBody.summary).toEqual({
        total: 2,
        positive: 1,
        negative: 1,
        neutral: 0,
        high: 1,
        medium: 0,
        low: 1,
        avgScore: 93,
      });

      expect(responseBody.results).toHaveLength(2);

      expect(SentimentResult.findOneAndUpdate).toHaveBeenCalledTimes(2);

      expect(SentimentResult.findOneAndUpdate).toHaveBeenCalledWith(
        { feedbackId: "fb1" },
        expect.objectContaining({
          feedbackText: "Excellent application",
          sentiment: "Positive",
          score: 95,
          priority: "Low",
          mentions: 5,
        }),
        { upsert: true, new: true }
      );
    });

    test("should use fallback Neutral result when HuggingFace fails", async () => {
      const feedback = {
        _id: "fb3",
        feedback: "Some feedback",
        resolve: false,
        mentions: 7,
      };

      Feedback.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([feedback]),
      });

      global.fetch = jest.fn().mockRejectedValue(
        new Error("HuggingFace unavailable")
      );

      const fallbackResult = {
        _id: "sr3",
        sentiment: "Neutral",
        score: 50,
        priority: "Medium",
        toObject: () => ({
          _id: "sr3",
          sentiment: "Neutral",
          score: 50,
          priority: "Medium",
        }),
      };

      SentimentResult.findOneAndUpdate.mockResolvedValue(fallbackResult);

      const req = {};
      const res = mockResponse();

      await analyzeFeedback(req, res);

      expect(res.status).toHaveBeenCalledWith(200);

      const responseBody = res.json.mock.calls[0][0];

      expect(responseBody.summary).toEqual({
        total: 1,
        positive: 0,
        negative: 0,
        neutral: 1,
        high: 0,
        medium: 1,
        low: 0,
        avgScore: 50,
      });

      expect(responseBody.results[0].error).toBe(true);

      expect(SentimentResult.findOneAndUpdate).toHaveBeenCalledWith(
        { feedbackId: "fb3" },
        expect.objectContaining({
          sentiment: "Neutral",
          score: 50,
          priority: "Medium",
          mentions: 7,
          rawScores: {},
        }),
        { upsert: true, new: true }
      );
    });

    test("should handle HuggingFace non-OK response using fallback", async () => {
      const feedback = {
        _id: "fb4",
        feedback: "Another feedback",
        resolve: false,
        mentions: 2,
      };

      Feedback.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([feedback]),
      });

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        text: async () => "Model unavailable",
      });

      const fallback = {
        toObject: () => ({
          sentiment: "Neutral",
          score: 50,
        }),
      };

      SentimentResult.findOneAndUpdate.mockResolvedValue(fallback);

      const res = mockResponse();

      await analyzeFeedback({}, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json.mock.calls[0][0].results[0].error).toBe(true);
    });

    test("should return 500 when loading feedback fails", async () => {
      Feedback.find.mockReturnValue({
        sort: jest.fn().mockRejectedValue(new Error("Database error")),
      });

      const req = {};
      const res = mockResponse();

      await analyzeFeedback(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });

    test("should return 500 when saving fallback result fails", async () => {
      const feedback = {
        _id: "fb5",
        feedback: "Test feedback",
        resolve: false,
        mentions: 1,
      };

      Feedback.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([feedback]),
      });

      global.fetch = jest.fn().mockRejectedValue(
        new Error("API error")
      );

      SentimentResult.findOneAndUpdate.mockRejectedValue(
        new Error("Database save error")
      );

      const res = mockResponse();

      await analyzeFeedback({}, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });
  });

  // --------------------------------------------------
  // GET stored results controller
  // --------------------------------------------------

  describe("getResults controller", () => {
    test("should return stored results and summary", async () => {
      const stored = [
        {
          sentiment: "Positive",
          priority: "Low",
          score: 90,
        },
        {
          sentiment: "Negative",
          priority: "High",
          score: 80,
        },
        {
          sentiment: "Neutral",
          priority: "Medium",
          score: 50,
        },
      ];

      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue(stored),
      });

      const req = {};
      const res = mockResponse();

      await getResults(req, res);

      expect(SentimentResult.find).toHaveBeenCalledWith();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        summary: {
          total: 3,
          positive: 1,
          negative: 1,
          neutral: 1,
          high: 1,
          medium: 1,
          low: 1,
          avgScore: 73,
        },
        results: stored,
      });
    });

    test("should return empty summary when no stored results exist", async () => {
      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockResolvedValue([]),
      });

      const res = mockResponse();

      await getResults({}, res);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        summary: {
          total: 0,
          positive: 0,
          negative: 0,
          neutral: 0,
          high: 0,
          medium: 0,
          low: 0,
          avgScore: 0,
        },
        results: [],
      });
    });

    test("should return 500 when database query fails", async () => {
      SentimentResult.find.mockReturnValue({
        sort: jest.fn().mockRejectedValue(new Error("Database error")),
      });

      const res = mockResponse();

      await getResults({}, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });
  });
});