const request = require("supertest");

jest.mock("bcryptjs", () => ({
  hash: jest.fn().mockResolvedValue("hashed-password"),
  compare: jest.fn(),
}));

jest.mock("../src/models/Admin", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

jest.mock("../src/models/Engineer", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

jest.mock("nodemailer", () => ({
  createTransport: jest.fn(() => ({
    sendMail: jest.fn(),
  })),
}));

const bcrypt = require("bcryptjs");
const Admin = require("../src/models/Admin");
const Engineer = require("../src/models/Engineer");
const { app } = require("../app");

describe("Admin Authentication API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // POST /api/admin/signup
  describe("POST /api/admin/signup", () => {
    test("should reject username shorter than 3 characters", async () => {
      const response = await request(app)
        .post("/api/admin/signup")
        .send({ username: "ab", password: "password123" });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Username must be at least 3 chars."
      );
    });

    test("should reject password shorter than 8 characters", async () => {
      const response = await request(app)
        .post("/api/admin/signup")
        .send({ username: "moeez", password: "123" });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Password must be at least 8 chars."
      );
    });

    test("should reject an already registered username", async () => {
      Admin.findOne.mockResolvedValue({ username: "moeez" });

      const response = await request(app)
        .post("/api/admin/signup")
        .send({
          username: "moeez",
          password: "password123",
          role: "pm",
        });

      expect(response.statusCode).toBe(409);
      expect(response.body.message).toBe("Username already exists.");
    });

    test("should successfully create a project manager", async () => {
      Admin.findOne.mockResolvedValue(null);
      Engineer.findOne.mockResolvedValue(null);

      Admin.create.mockResolvedValue({
        _id: "admin123",
        firstName: "Moeez",
        lastName: "Salman",
        username: "moeez",
      });

      const response = await request(app)
        .post("/api/admin/signup")
        .send({
          firstName: "Moeez",
          lastName: "Salman",
          username: "moeez",
          password: "password123",
          role: "pm",
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.message).toBe("Admin created");
      expect(response.body.user.role).toBe("pm");
      expect(Admin.create).toHaveBeenCalled();
      expect(bcrypt.hash).toHaveBeenCalledWith("password123", 10);
    });

    test("should successfully create a team member", async () => {
      Admin.findOne.mockResolvedValue(null);
      Engineer.findOne.mockResolvedValue(null);

      Engineer.create.mockResolvedValue({
        _id: "engineer123",
        firstName: "Ali",
        lastName: "Khan",
        username: "ali",
        role: "developer",
      });

      const response = await request(app)
        .post("/api/admin/signup")
        .send({
          firstName: "Ali",
          lastName: "Khan",
          username: "ali",
          password: "password123",
          role: "tm",
          subrole: "developer",
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.message).toBe("Engineer created");
      expect(response.body.user.role).toBe("developer");
      expect(Engineer.create).toHaveBeenCalled();
    });
  });

  // POST /api/admin/login
  describe("POST /api/admin/login", () => {
    test("should reject missing username or password", async () => {
      const response = await request(app)
        .post("/api/admin/login")
        .send({ username: "moeez" });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Username and password are required."
      );
    });

    test("should reject unknown users", async () => {
      Admin.findOne.mockResolvedValue(null);
      Engineer.findOne.mockResolvedValue(null);

      const response = await request(app)
        .post("/api/admin/login")
        .send({
          username: "unknown",
          password: "password123",
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe("Invalid credentials.");
    });

    test("should reject an incorrect password", async () => {
      Admin.findOne.mockResolvedValue({
        username: "moeez",
        passwordHash: "stored-hash",
      });

      bcrypt.compare.mockResolvedValue(false);

      const response = await request(app)
        .post("/api/admin/login")
        .send({
          username: "moeez",
          password: "wrongpassword",
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe("Invalid credentials.");
    });

    test("should successfully log in an admin", async () => {
      Admin.findOne.mockResolvedValue({
        _id: "admin123",
        firstName: "Moeez",
        lastName: "Salman",
        username: "moeez",
        passwordHash: "stored-hash",
      });

      bcrypt.compare.mockResolvedValue(true);

      const response = await request(app)
        .post("/api/admin/login")
        .send({
          username: "moeez",
          password: "password123",
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe("Login successful");
      expect(response.body.user.role).toBe("pm");
    });
  });
});