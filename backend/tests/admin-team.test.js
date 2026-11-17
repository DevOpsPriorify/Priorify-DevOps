const Admin = require("../src/models/Admin");
const Engineer = require("../src/models/Engineer");

const {
  createTeam,
  getEngineers,
  getTeams,
  updateTeam,
  deleteTeam,
  getEngineerTeam,
} = require("../src/controllers/admin.controller");

jest.mock("../src/models/Admin");
jest.mock("../src/models/Engineer");

const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("Admin Team Management", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // CREATE TEAM
  // ==========================================

  describe("createTeam", () => {
    test("should create a team and appoint its members", async () => {
      const admin = {
        team: [],
        save: jest.fn().mockResolvedValue(true),
      };

      Admin.findById.mockResolvedValue(admin);
      Engineer.updateMany.mockResolvedValue({ modifiedCount: 2 });

      const req = {
        body: {
          adminId: "admin123",
          teamName: "Backend Team",
          focus: "Backend Development",
          members: ["eng1", "eng2"],
        },
      };

      const res = mockResponse();

      await createTeam(req, res);

      expect(Admin.findById).toHaveBeenCalledWith("admin123");
      expect(admin.team).toHaveLength(1);
      expect(admin.team[0]).toEqual({
        teamName: "Backend Team",
        focus: "Backend Development",
        members: ["eng1", "eng2"],
      });
      expect(admin.save).toHaveBeenCalled();

      expect(Engineer.updateMany).toHaveBeenCalledWith(
        { _id: { $in: ["eng1", "eng2"] } },
        {
          $set: {
            appointed: true,
            appointedBy: "admin123",
          },
        }
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Team created successfully",
      });
    });

    test("should return 404 if admin does not exist", async () => {
      Admin.findById.mockResolvedValue(null);

      const req = {
        body: {
          adminId: "unknown",
          teamName: "Backend Team",
          focus: "Backend",
          members: ["eng1"],
        },
      };

      const res = mockResponse();

      await createTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Admin not found",
      });
    });

    test("should return 500 if team creation fails", async () => {
      Admin.findById.mockRejectedValue(new Error("Database error"));

      const req = {
        body: {
          adminId: "admin123",
          teamName: "Backend Team",
          focus: "Backend",
          members: ["eng1"],
        },
      };

      const res = mockResponse();

      await createTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });
  });

  // ==========================================
  // GET ENGINEERS
  // ==========================================

  describe("getEngineers", () => {
    test("should return engineers who are not appointed", async () => {
      const engineers = [
        { _id: "eng1", username: "engineer1", appointed: false },
        { _id: "eng2", username: "engineer2", appointed: false },
      ];

      Engineer.find.mockResolvedValue(engineers);

      const req = {};
      const res = mockResponse();

      await getEngineers(req, res);

      expect(Engineer.find).toHaveBeenCalledWith({
        appointed: false,
      });
      expect(res.json).toHaveBeenCalledWith(engineers);
    });

    test("should return an empty array when no unappointed engineers exist", async () => {
      Engineer.find.mockResolvedValue([]);

      const req = {};
      const res = mockResponse();

      await getEngineers(req, res);

      expect(res.json).toHaveBeenCalledWith([]);
    });
  });

  // ==========================================
  // GET TEAMS
  // ==========================================

  describe("getTeams", () => {
    test("should return all teams belonging to an admin", async () => {
      const teams = [
        { teamName: "Backend Team", focus: "Backend Development" },
        { teamName: "Frontend Team", focus: "Frontend Development" },
      ];

      const admin = { team: teams };

      const populate = jest.fn().mockResolvedValue(admin);
      Admin.findById.mockReturnValue({ populate });

      const req = {
        params: { adminId: "admin123" },
      };

      const res = mockResponse();

      await getTeams(req, res);

      expect(Admin.findById).toHaveBeenCalledWith("admin123");
      expect(populate).toHaveBeenCalledWith("team.members");
      expect(res.json).toHaveBeenCalledWith(teams);
    });

    test("should return 404 if admin does not exist", async () => {
      const populate = jest.fn().mockResolvedValue(null);
      Admin.findById.mockReturnValue({ populate });

      const req = {
        params: { adminId: "unknown" },
      };

      const res = mockResponse();

      await getTeams(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Admin not found",
      });
    });

    test("should return 500 if database operation fails", async () => {
      const populate = jest.fn().mockRejectedValue(
        new Error("Database error")
      );

      Admin.findById.mockReturnValue({ populate });

      const req = {
        params: { adminId: "admin123" },
      };

      const res = mockResponse();

      await getTeams(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });
  });

  // ==========================================
  // UPDATE TEAM
  // ==========================================

  describe("updateTeam", () => {
    test("should update team name and members", async () => {
      const team = {
        teamName: "Old Team",
        members: ["eng1", "eng2"],
      };

      const admin = {
        team: {
          id: jest.fn().mockReturnValue(team),
        },
        save: jest.fn().mockResolvedValue(true),
      };

      Admin.findById.mockResolvedValue(admin);
      Engineer.updateMany.mockResolvedValue({ modifiedCount: 1 });

      const req = {
        params: { teamId: "team123" },
        body: {
          adminId: "admin123",
          teamName: "Updated Team",
          members: ["eng2", "eng3"],
        },
      };

      const res = mockResponse();

      await updateTeam(req, res);

      expect(Admin.findById).toHaveBeenCalledWith("admin123");
      expect(team.teamName).toBe("Updated Team");
      expect(team.members).toEqual(["eng2", "eng3"]);

      expect(Engineer.updateMany).toHaveBeenCalledTimes(2);
      expect(admin.save).toHaveBeenCalled();

      expect(res.json).toHaveBeenCalledWith({
        message: "Team updated successfully",
      });
    });

    test("should return 404 if admin does not exist", async () => {
      Admin.findById.mockResolvedValue(null);

      const req = {
        params: { teamId: "team123" },
        body: {
          adminId: "unknown",
          teamName: "Updated Team",
          members: [],
        },
      };

      const res = mockResponse();

      await updateTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Admin not found",
      });
    });

    test("should return 404 if team does not exist", async () => {
      const admin = {
        team: {
          id: jest.fn().mockReturnValue(null),
        },
      };

      Admin.findById.mockResolvedValue(admin);

      const req = {
        params: { teamId: "unknown" },
        body: {
          adminId: "admin123",
          teamName: "Updated Team",
          members: [],
        },
      };

      const res = mockResponse();

      await updateTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Team not found",
      });
    });

    test("should unappoint removed members", async () => {
      const team = {
        teamName: "Backend Team",
        members: ["eng1", "eng2"],
      };

      const admin = {
        team: {
          id: jest.fn().mockReturnValue(team),
        },
        save: jest.fn().mockResolvedValue(true),
      };

      Admin.findById.mockResolvedValue(admin);
      Engineer.updateMany.mockResolvedValue({ modifiedCount: 1 });

      const req = {
        params: { teamId: "team123" },
        body: {
          adminId: "admin123",
          teamName: "Backend Team",
          members: ["eng2"],
        },
      };

      const res = mockResponse();

      await updateTeam(req, res);

      expect(Engineer.updateMany).toHaveBeenCalledWith(
        { _id: { $in: ["eng1"] } },
        {
          $set: {
            appointed: false,
            appointedBy: null,
          },
        }
      );
    });

    test("should appoint newly added members", async () => {
      const team = {
        teamName: "Backend Team",
        members: ["eng1"],
      };

      const admin = {
        team: {
          id: jest.fn().mockReturnValue(team),
        },
        save: jest.fn().mockResolvedValue(true),
      };

      Admin.findById.mockResolvedValue(admin);
      Engineer.updateMany.mockResolvedValue({ modifiedCount: 1 });

      const req = {
        params: { teamId: "team123" },
        body: {
          adminId: "admin123",
          teamName: "Backend Team",
          members: ["eng1", "eng2"],
        },
      };

      const res = mockResponse();

      await updateTeam(req, res);

      expect(Engineer.updateMany).toHaveBeenCalledWith(
        { _id: { $in: ["eng2"] } },
        {
          $set: {
            appointed: true,
            appointedBy: "admin123",
          },
        }
      );
    });

    test("should return 500 if database operation fails", async () => {
      Admin.findById.mockRejectedValue(new Error("Database error"));

      const req = {
        params: { teamId: "team123" },
        body: {
          adminId: "admin123",
          teamName: "Updated Team",
          members: [],
        },
      };

      const res = mockResponse();

      await updateTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: "Database error",
      });
    });
  });

  // ==========================================
  // DELETE TEAM
  // ==========================================

  describe("deleteTeam", () => {
    test("should delete a team and unappoint its members", async () => {
      const team = {
        members: ["eng1", "eng2"],
      };

      const admin = {
        team: {
          id: jest.fn().mockReturnValue(team),
          pull: jest.fn(),
        },
        save: jest.fn().mockResolvedValue(true),
      };

      Admin.findById.mockResolvedValue(admin);
      Engineer.updateMany.mockResolvedValue({ modifiedCount: 2 });

      const req = {
        params: { teamId: "team123" },
        body: { adminId: "admin123" },
      };

      const res = mockResponse();

      await deleteTeam(req, res);

      expect(Admin.findById).toHaveBeenCalledWith("admin123");
      expect(admin.team.pull).toHaveBeenCalledWith("team123");

      expect(Engineer.updateMany).toHaveBeenCalledWith(
        { _id: { $in: ["eng1", "eng2"] } },
        {
          $set: {
            appointed: false,
            appointedBy: null,
          },
        }
      );

      expect(admin.save).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: "Team deleted successfully",
      });
    });

    test("should return 404 if admin does not exist", async () => {
      Admin.findById.mockResolvedValue(null);

      const req = {
        params: { teamId: "team123" },
        body: { adminId: "unknown" },
      };

      const res = mockResponse();

      await deleteTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Admin not found",
      });
    });

    test("should return 404 if team does not exist", async () => {
      const admin = {
        team: {
          id: jest.fn().mockReturnValue(null),
        },
      };

      Admin.findById.mockResolvedValue(admin);

      const req = {
        params: { teamId: "unknown" },
        body: { adminId: "admin123" },
      };

      const res = mockResponse();

      await deleteTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: "Team not found",
      });
    });

    test("should return 500 if database operation fails", async () => {
      Admin.findById.mockRejectedValue(new Error("Database error"));

      const req = {
        params: { teamId: "team123" },
        body: { adminId: "admin123" },
      };

      const res = mockResponse();

      await deleteTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });
  });

  // ==========================================
  // GET ENGINEER TEAM
  // ==========================================

  describe("getEngineerTeam", () => {
    test("should return the team assigned to an engineer", async () => {
      const team = {
        teamName: "Backend Team",
        members: [
          { _id: { toString: () => "eng1" } },
          { _id: { toString: () => "eng2" } },
        ],
      };

      const admin = { team: [team] };

      const populate = jest.fn().mockResolvedValue(admin);
      Admin.findOne.mockReturnValue({ populate });

      const req = {
        params: { engineerId: "eng1" },
      };

      const res = mockResponse();

      await getEngineerTeam(req, res);

      expect(Admin.findOne).toHaveBeenCalledWith({
        "team.members": "eng1",
      });
      expect(populate).toHaveBeenCalledWith("team.members");
      expect(res.json).toHaveBeenCalledWith(team);
    });

    test("should return null if engineer has no team", async () => {
      const populate = jest.fn().mockResolvedValue(null);
      Admin.findOne.mockReturnValue({ populate });

      const req = {
        params: { engineerId: "eng1" },
      };

      const res = mockResponse();

      await getEngineerTeam(req, res);

      expect(res.json).toHaveBeenCalledWith(null);
    });

    test("should return null if no matching team is found", async () => {
      const admin = {
        team: [
          {
            teamName: "Frontend Team",
            members: [
              { _id: { toString: () => "eng2" } },
            ],
          },
        ],
      };

      const populate = jest.fn().mockResolvedValue(admin);
      Admin.findOne.mockReturnValue({ populate });

      const req = {
        params: { engineerId: "eng1" },
      };

      const res = mockResponse();

      await getEngineerTeam(req, res);

      expect(res.json).toHaveBeenCalledWith(undefined);
    });

    test("should return 500 if database operation fails", async () => {
      const populate = jest.fn().mockRejectedValue(
        new Error("Database error")
      );

      Admin.findOne.mockReturnValue({ populate });

      const req = {
        params: { engineerId: "eng1" },
      };

      const res = mockResponse();

      await getEngineerTeam(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "Server error",
      });
    });
  });
});