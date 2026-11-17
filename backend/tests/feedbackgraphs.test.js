const express = require("express");
const request = require("supertest");
const mongoose = require("mongoose");

jest.mock("../src/models/Sentimentresult", () => ({
  find: jest.fn(),
}));

const SentimentResult = require("../src/models/Sentimentresult");

// Import the router after mocking SentimentResult.
// This also registers the History_feedback model.
const feedbackgraphsRouter = require("../src/routes/feedbackgraphs");

const HistoryFeedback = mongoose.model("History_feedback");

const app = express();
app.use("/graphs", feedbackgraphsRouter);

describe("Feedback Graphs API Tests", () => {
  let consoleErrorSpy;
  let consoleLogSpy;

  beforeEach(() => {
    jest.clearAllMocks();

    consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    consoleLogSpy = jest
      .spyOn(console, "log")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  // --------------------------------------------------
  // GET /graphs/stats
  // --------------------------------------------------

  describe("GET /graphs/stats", () => {
    test("should return sentiment statistics and monthly trends", async () => {
      SentimentResult.find.mockResolvedValue([
        {
          sentiment: "Positive",
          priority: "Low",
          createdAt: new Date(2026, 0, 10),
        },
        {
          sentiment: "Positive",
          priority: "Low",
          createdAt: new Date(2026, 0, 15),
        },
        {
          sentiment: "Negative",
          priority: "High",
          createdAt: new Date(2026, 1, 5),
        },
        {
          sentiment: "Neutral",
          priority: "Medium",
          createdAt: new Date(2026, 1, 10),
        },
      ]);

      const response = await request(app).get("/graphs/stats");

      expect(response.statusCode).toBe(200);

      expect(response.body.total).toBe(4);

      expect(response.body.sentimentCounts).toEqual({
        positive: 2,
        negative: 1,
        neutral: 1,
      });

      expect(response.body.sentimentPercentages).toEqual({
        positive: 50,
        negative: 25,
        neutral: 25,
      });

      expect(response.body.priorityCounts).toEqual({
        high: 1,
        medium: 1,
        low: 2,
      });

      expect(response.body.sentimentTrend).toEqual([
        {
          month: "Jan",
          positive: 2,
          negative: 0,
          monthIndex: 0,
        },
        {
          month: "Feb",
          positive: 0,
          negative: 1,
          monthIndex: 1,
        },
      ]);

      expect(SentimentResult.find).toHaveBeenCalledWith({});
    });

    test("should return zero statistics when no sentiment records exist", async () => {
      SentimentResult.find.mockResolvedValue([]);

      const response = await request(app).get("/graphs/stats");

      expect(response.statusCode).toBe(200);
      expect(response.body.total).toBe(0);

      expect(response.body.sentimentCounts).toEqual({
        positive: 0,
        negative: 0,
        neutral: 0,
      });

      expect(response.body.sentimentPercentages).toEqual({
        positive: 0,
        negative: 0,
        neutral: 0,
      });

      expect(response.body.priorityCounts).toEqual({
        high: 0,
        medium: 0,
        low: 0,
      });

      expect(response.body.sentimentTrend).toEqual([]);
    });

    test("should return 500 when database query fails", async () => {
      SentimentResult.find.mockRejectedValue(
        new Error("Database error")
      );

      const response = await request(app).get("/graphs/stats");

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({
        message: "Server error",
      });
    });
  });

  // --------------------------------------------------
  // GET /graphs/history-stats
  // --------------------------------------------------

  describe("GET /graphs/history-stats", () => {
    test("should return history statistics for records within the last 30 days", async () => {
      const now = new Date();

      const today = new Date(now);
      today.setHours(12, 0, 0, 0);

      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      const olderRecord = new Date(today);
      olderRecord.setDate(olderRecord.getDate() - 40);

      const records = [
        {
          timestamp: today,
          positive: 10,
          negative: {
            high: 3,
            low: 2,
          },
        },
        {
          timestamp: yesterday,
          positive: 5,
          negative: {
            high: 2,
            low: 1,
          },
        },
        {
          timestamp: olderRecord,
          positive: 100,
          negative: {
            high: 50,
            low: 50,
          },
        },
      ];

      jest
        .spyOn(HistoryFeedback, "find")
        .mockResolvedValue(records);

      const response = await request(app).get("/graphs/history-stats");

      expect(response.statusCode).toBe(200);

      // The record older than 30 days should be excluded.
      expect(response.body.total).toBe(23);

      expect(response.body.sentimentCounts).toEqual({
        positive: 15,
        negative: 8,
        neutral: 0,
      });

      expect(response.body.sentimentPercentages).toEqual({
        positive: 65,
        negative: 35,
        neutral: 0,
      });

      expect(response.body.priorityCounts).toEqual({
        high: 5,
        medium: 3,
        low: 15,
      });

      expect(response.body.sentimentTrend).toHaveLength(30);

      const todayLabel = today.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      const todayTrend = response.body.sentimentTrend.find(
        (item) => item.day === todayLabel
      );

      expect(todayTrend).toEqual({
        day: todayLabel,
        positive: 10,
        negative: 5,
      });

      expect(HistoryFeedback.find).toHaveBeenCalledWith({});
    });

    test("should support records that use date instead of timestamp", async () => {
      const today = new Date();
      today.setHours(12, 0, 0, 0);

      const records = [
        {
          date: today.toISOString(),
          positive: 4,
          negative: {
            high: 1,
            low: 2,
          },
        },
      ];

      jest
        .spyOn(HistoryFeedback, "find")
        .mockResolvedValue(records);

      const response = await request(app).get("/graphs/history-stats");

      expect(response.statusCode).toBe(200);

      expect(response.body.total).toBe(7);

      expect(response.body.sentimentCounts).toEqual({
        positive: 4,
        negative: 3,
        neutral: 0,
      });

      expect(response.body.priorityCounts).toEqual({
        high: 1,
        medium: 2,
        low: 4,
      });
    });

    test("should return zero statistics when no history records exist", async () => {
      jest
        .spyOn(HistoryFeedback, "find")
        .mockResolvedValue([]);

      const response = await request(app).get("/graphs/history-stats");

      expect(response.statusCode).toBe(200);

      expect(response.body.total).toBe(0);

      expect(response.body.sentimentCounts).toEqual({
        positive: 0,
        negative: 0,
        neutral: 0,
      });

      expect(response.body.sentimentPercentages).toEqual({
        positive: 0,
        negative: 0,
        neutral: 0,
      });

      expect(response.body.priorityCounts).toEqual({
        high: 0,
        medium: 0,
        low: 0,
      });

      expect(response.body.sentimentTrend).toHaveLength(30);

      expect(
        response.body.sentimentTrend.every(
          (item) => item.positive === 0 && item.negative === 0
        )
      ).toBe(true);
    });

    test("should handle missing positive and negative values", async () => {
      const today = new Date();
      today.setHours(12, 0, 0, 0);

      jest
        .spyOn(HistoryFeedback, "find")
        .mockResolvedValue([
          {
            timestamp: today,
          },
        ]);

      const response = await request(app).get("/graphs/history-stats");

      expect(response.statusCode).toBe(200);
      expect(response.body.total).toBe(0);

      expect(response.body.sentimentCounts).toEqual({
        positive: 0,
        negative: 0,
        neutral: 0,
      });
    });

    test("should return 500 when history database query fails", async () => {
      jest
        .spyOn(HistoryFeedback, "find")
        .mockRejectedValue(new Error("Database error"));

      const response = await request(app).get("/graphs/history-stats");

      expect(response.statusCode).toBe(500);

      expect(response.body).toEqual({
        message: "Server error",
      });
    });
  });

  // --------------------------------------------------
  // GET /graphs/debug
  // --------------------------------------------------

  describe("GET /graphs/debug", () => {
    test("should return record count and sample records", async () => {
      const records = [
        { date: "2026-11-15", positive: 10 },
        { date: "2026-11-14", positive: 5 },
        { date: "2026-11-13", positive: 3 },
        { date: "2026-11-12", positive: 2 },
      ];

      jest
        .spyOn(HistoryFeedback, "find")
        .mockResolvedValue(records);

      const response = await request(app).get("/graphs/debug");

      expect(response.statusCode).toBe(200);

      expect(response.body.count).toBe(4);
      expect(response.body.sample).toHaveLength(3);

      expect(response.body.sample).toEqual(records.slice(0, 3));

      expect(HistoryFeedback.find).toHaveBeenCalledWith({});
    });

    test("should return an empty sample when no records exist", async () => {
      jest
        .spyOn(HistoryFeedback, "find")
        .mockResolvedValue([]);

      const response = await request(app).get("/graphs/debug");

      expect(response.statusCode).toBe(200);

      expect(response.body).toEqual({
        count: 0,
        sample: [],
      });
    });
  });
});