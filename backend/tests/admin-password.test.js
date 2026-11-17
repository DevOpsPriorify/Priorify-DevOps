const request = require("supertest");
const crypto = require("crypto");

jest.mock("bcryptjs", () => ({
  hash: jest.fn().mockResolvedValue("new-hashed-password"),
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

const mockSendMail = jest.fn();

jest.mock("nodemailer", () => ({
  createTransport: jest.fn(() => ({
    sendMail: mockSendMail,
  })),
}));

const Admin = require("../src/models/Admin");
const Engineer = require("../src/models/Engineer");
const bcrypt = require("bcryptjs");
const { app } = require("../app");

const OTP = "2107";
const otpHash = crypto
  .createHash("sha256")
  .update(OTP)
  .digest("hex");

const createMockUser = () => ({
  _id: "user123",
  username: "test@example.com",
  passwordHash: "old-hashed-password",
  resetOtpHash: otpHash,
  resetOtpExpires: new Date(Date.now() + 2 * 60 * 1000),
  save: jest.fn().mockResolvedValue(true),
});

describe("Admin Password Recovery API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    Admin.findOne.mockResolvedValue(null);
    Engineer.findOne.mockResolvedValue(null);

    bcrypt.hash.mockResolvedValue("new-hashed-password");
    mockSendMail.mockResolvedValue({ messageId: "test-message" });
  });

  // ==========================================
  // FORGOT PASSWORD TESTS
  // ==========================================

  describe("POST /api/admin/forgot-password", () => {
    test("should return 400 when username is missing", async () => {
      const response = await request(app)
        .post("/api/admin/forgot-password")
        .send({});

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("Email is required.");
    });

    test("should return 404 when user does not exist", async () => {
      const response = await request(app)
        .post("/api/admin/forgot-password")
        .send({ username: "unknown@example.com" });

      expect(response.statusCode).toBe(404);
      expect(response.body.message).toBe(
        "No user found with this email."
      );
    });

    test("should generate and email OTP successfully", async () => {
      const user = createMockUser();

      Admin.findOne.mockResolvedValue(user);

      const randomSpy = jest
        .spyOn(Math, "random")
        .mockReturnValue(0.123);

      const response = await request(app)
        .post("/api/admin/forgot-password")
        .send({ username: "test@example.com" });

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe("OTP sent to email.");

      expect(user.save).toHaveBeenCalled();

      expect(user.resetOtpHash).toBe(otpHash);

      expect(user.resetOtpExpires).toBeInstanceOf(Date);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "test@example.com",
          subject: "Priorify Reset OTP",
          text: expect.stringContaining(OTP),
        })
      );

      randomSpy.mockRestore();
    });

    test("should search Engineer when Admin is not found", async () => {
      const user = createMockUser();

      Engineer.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/forgot-password")
        .send({ username: "test@example.com" });

      expect(response.statusCode).toBe(200);
      expect(Engineer.findOne).toHaveBeenCalled();
      expect(user.save).toHaveBeenCalled();
    });

    test("should return 500 when database save fails", async () => {
      const user = createMockUser();

      user.save.mockRejectedValue(new Error("Database error"));
      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/forgot-password")
        .send({ username: "test@example.com" });

      expect(response.statusCode).toBe(500);
      expect(response.body.message).toBe("Server error");
    });

    test("should return 500 when email sending fails", async () => {
      const user = createMockUser();

      Admin.findOne.mockResolvedValue(user);
      mockSendMail.mockRejectedValue(new Error("Email error"));

      const response = await request(app)
        .post("/api/admin/forgot-password")
        .send({ username: "test@example.com" });

      expect(response.statusCode).toBe(500);
      expect(response.body.message).toBe("Server error");
    });
  });

  // ==========================================
  // VERIFY OTP TESTS
  // ==========================================

  describe("POST /api/admin/verify-otp", () => {
    test("should return 400 when username or OTP is missing", async () => {
      const response = await request(app)
        .post("/api/admin/verify-otp")
        .send({ username: "test@example.com" });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Email and OTP are required."
      );
    });

    test("should return 404 when user does not exist", async () => {
      const response = await request(app)
        .post("/api/admin/verify-otp")
        .send({
          username: "unknown@example.com",
          otp: OTP,
        });

      expect(response.statusCode).toBe(404);
      expect(response.body.message).toBe("User not found.");
    });

    test("should return 400 when OTP was not requested", async () => {
      const user = createMockUser();

      user.resetOtpHash = null;
      user.resetOtpExpires = null;

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/verify-otp")
        .send({
          username: user.username,
          otp: OTP,
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("OTP not requested.");
    });

    test("should return 400 when OTP has expired", async () => {
      const user = createMockUser();

      user.resetOtpExpires = new Date(Date.now() - 1000);

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/verify-otp")
        .send({
          username: user.username,
          otp: OTP,
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("OTP expired.");
    });

    test("should return 400 when OTP is incorrect", async () => {
      const user = createMockUser();

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/verify-otp")
        .send({
          username: user.username,
          otp: "9999",
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("Invalid OTP.");
    });

    test("should verify OTP successfully", async () => {
      const user = createMockUser();

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/verify-otp")
        .send({
          username: user.username,
          otp: OTP,
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe("OTP verified.");
    });
  });

  // ==========================================
  // RESET PASSWORD TESTS
  // ==========================================

  describe("POST /api/admin/reset-password", () => {
    test("should return 400 when required fields are missing", async () => {
      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({ username: "test@example.com" });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Email, OTP, and newPassword are required."
      );
    });

    test("should return 400 when new password is too short", async () => {
      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: "test@example.com",
          otp: OTP,
          newPassword: "123",
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe(
        "Password must be at least 8 characters."
      );
    });

    test("should return 404 when user does not exist", async () => {
      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: "unknown@example.com",
          otp: OTP,
          newPassword: "newpassword123",
        });

      expect(response.statusCode).toBe(404);
      expect(response.body.message).toBe("User not found.");
    });

    test("should return 400 when OTP was not requested", async () => {
      const user = createMockUser();

      user.resetOtpHash = null;
      user.resetOtpExpires = null;

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: user.username,
          otp: OTP,
          newPassword: "newpassword123",
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("OTP not requested.");
    });

    test("should return 400 when OTP has expired", async () => {
      const user = createMockUser();

      user.resetOtpExpires = new Date(Date.now() - 1000);

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: user.username,
          otp: OTP,
          newPassword: "newpassword123",
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("OTP expired.");
    });

    test("should return 400 when OTP is incorrect", async () => {
      const user = createMockUser();

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: user.username,
          otp: "9999",
          newPassword: "newpassword123",
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe("Invalid OTP.");
    });

    test("should reset password successfully", async () => {
      const user = createMockUser();

      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: user.username,
          otp: OTP,
          newPassword: "newpassword123",
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe(
        "Password updated successfully."
      );

      expect(bcrypt.hash).toHaveBeenCalledWith(
        "newpassword123",
        10
      );

      expect(user.passwordHash).toBe("new-hashed-password");
      expect(user.resetOtpHash).toBeNull();
      expect(user.resetOtpExpires).toBeNull();
      expect(user.save).toHaveBeenCalled();
    });

    test("should return 500 when saving the new password fails", async () => {
      const user = createMockUser();

      user.save.mockRejectedValue(new Error("Database error"));
      Admin.findOne.mockResolvedValue(user);

      const response = await request(app)
        .post("/api/admin/reset-password")
        .send({
          username: user.username,
          otp: OTP,
          newPassword: "newpassword123",
        });

      expect(response.statusCode).toBe(500);
      expect(response.body.message).toBe("Server error");
    });
  });
});
