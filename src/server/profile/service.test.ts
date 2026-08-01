import { beforeEach, describe, expect, it, vi } from "vitest";

const profileStoreMock = {
  getProfileByGuestId: vi.fn(),
  getProfileDetails: vi.fn(),
  createProfile: vi.fn(),
  updateProfile: vi.fn(),
  deleteProfile: vi.fn(),
  getHistory: vi.fn(),
  listLeaderboard: vi.fn(),
  attachSubmission: vi.fn(),
  getAuthByAlias: vi.fn(),
};

vi.mock("@/server/profile/store", () => ({
  profileStore: profileStoreMock,
}));

vi.mock("@/server/auth/password", () => ({
  hashPassword: vi.fn(async () => "scrypt$salt$hash"),
  verifyPassword: vi.fn(async () => true),
}));

vi.mock("@/server/store", () => ({
  store: {
    upsertGuest: vi.fn(async () => ({ id: "guest-1", nick: "Golazo" })),
  },
}));

const {
  createProfile,
  deleteMyProfile,
  getMyHistory,
  listLeaderboard,
  loginProfile,
  updateMyProfile,
} = await import("@/server/profile/service");

describe("profile service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    profileStoreMock.getProfileByGuestId.mockResolvedValue(null);
  });

  it("exige aceptación legal y edad", async () => {
    await expect(
      createProfile("guest-1", {
        alias: "Golazo",
        password: "Hincha1!",
      }),
    ).rejects.toMatchObject({ code: "NO_RECOVERY_NOT_ACCEPTED" });
  });

  it("exige contraseña válida", async () => {
    await expect(
      createProfile("guest-1", {
        alias: "Golazo",
        password: "corta",
        acceptLegal: true,
        ageConfirmed: true,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("normaliza el alias al crear y hashea la contraseña", async () => {
    profileStoreMock.createProfile.mockResolvedValue({
      profile: { id: "profile-1" },
      publishedScores: 0,
    });
    await createProfile("guest-1", {
      alias: "  La   Doce ",
      password: "Hincha1!",
      acceptLegal: true,
      ageConfirmed: true,
    });
    expect(profileStoreMock.createProfile).toHaveBeenCalledWith(
      "guest-1",
      "La Doce",
      null,
      "scrypt$salt$hash",
    );
  });

  it("informa los scores previos publicados al activar", async () => {
    profileStoreMock.createProfile.mockResolvedValue({
      profile: { id: "profile-1", alias: "Golazo" },
      publishedScores: 3,
    });
    await expect(
      createProfile("guest-1", {
        alias: "Golazo",
        password: "Hincha1!",
        acceptLegal: true,
        ageConfirmed: true,
      }),
    ).resolves.toEqual({
      id: "profile-1",
      alias: "Golazo",
      publishedScores: 3,
    });
  });

  it("impide recrear un perfil incluso si fue borrado", async () => {
    profileStoreMock.getProfileByGuestId.mockResolvedValue({
      id: "profile-1",
      deletedAt: "2026-07-30T00:00:00Z",
    });
    await expect(
      createProfile("guest-1", {
        alias: "Golazo",
        password: "Hincha1!",
        acceptLegal: true,
        ageConfirmed: true,
      }),
    ).rejects.toMatchObject({ code: "PROFILE_ALREADY_EXISTS" });
  });

  it("hace login con alias y contraseña", async () => {
    profileStoreMock.getAuthByAlias.mockResolvedValue({
      profile: { id: "profile-1", guestId: "guest-1", alias: "Golazo" },
      passwordHash: "scrypt$salt$hash",
    });
    await expect(
      loginProfile({ alias: "Golazo", password: "Hincha1!" }),
    ).resolves.toMatchObject({ alias: "Golazo", guestId: "guest-1" });
  });

  it("borra el perfil del guest activo", async () => {
    profileStoreMock.getProfileByGuestId.mockResolvedValue({
      id: "profile-1",
    });
    profileStoreMock.deleteProfile.mockResolvedValue(true);

    await expect(deleteMyProfile("guest-1")).resolves.toEqual({
      deleted: true,
    });
    expect(profileStoreMock.deleteProfile).toHaveBeenCalledWith("profile-1");
  });

  it("rechaza borrar cuando no hay perfil activo", async () => {
    await expect(deleteMyProfile("guest-1")).rejects.toMatchObject({
      code: "PROFILE_NOT_FOUND",
      status: 404,
    });
    expect(profileStoreMock.deleteProfile).not.toHaveBeenCalled();
  });

  it("valida actualizaciones vacías", async () => {
    profileStoreMock.getProfileDetails.mockResolvedValue({
      id: "profile-1",
      level: 1,
      medals: [],
      streak: { dailyStreak: 0, lastDailyDate: null },
    });
    await expect(updateMyProfile("guest-1", {})).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });

  it("persiste avatarLook validado contra el catálogo", async () => {
    const { DEFAULT_AVATAR_LOOK } = await import("@/domain/avatar");
    profileStoreMock.getProfileDetails.mockResolvedValue({
      id: "profile-1",
      level: 10,
      medals: [{ medalKey: "score_1000", earnedAt: "2026-07-30" }],
      streak: { dailyStreak: 5, lastDailyDate: "2026-07-30" },
    });
    profileStoreMock.updateProfile.mockResolvedValue({
      id: "profile-1",
      avatarLook: DEFAULT_AVATAR_LOOK,
    });

    await updateMyProfile("guest-1", { avatarLook: DEFAULT_AVATAR_LOOK });

    expect(profileStoreMock.updateProfile).toHaveBeenCalledWith(
      "profile-1",
      expect.objectContaining({
        avatarLook: expect.objectContaining({
          schema: 1,
          hair: expect.objectContaining({ id: "hair_01" }),
        }),
      }),
    );
  });

  it("rechaza avatarLook con ítem inexistente", async () => {
    const { cloneDefaultAvatarLook } = await import("@/domain/avatar");
    profileStoreMock.getProfileDetails.mockResolvedValue({
      id: "profile-1",
      level: 10,
      medals: [],
      streak: { dailyStreak: 0, lastDailyDate: null },
    });
    const bad = cloneDefaultAvatarLook();
    bad.hair.id = "hair_99";

    await expect(
      updateMyProfile("guest-1", { avatarLook: bad }),
    ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });
    expect(profileStoreMock.updateProfile).not.toHaveBeenCalled();
  });

  it("rechaza avatarLook con ítem locked por nivel", async () => {
    const { cloneDefaultAvatarLook } = await import("@/domain/avatar");
    profileStoreMock.getProfileDetails.mockResolvedValue({
      id: "profile-1",
      level: 1,
      medals: [],
      streak: { dailyStreak: 0, lastDailyDate: null },
    });
    const locked = cloneDefaultAvatarLook();
    locked.hair.id = "hair_04";

    await expect(
      updateMyProfile("guest-1", { avatarLook: locked }),
    ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });
    expect(profileStoreMock.updateProfile).not.toHaveBeenCalled();
  });

  it("limita historial y leaderboard a 50", async () => {
    profileStoreMock.getProfileByGuestId.mockResolvedValue({
      id: "profile-1",
    });
    profileStoreMock.getHistory.mockResolvedValue([]);
    profileStoreMock.listLeaderboard.mockResolvedValue([]);

    await getMyHistory("guest-1", "1000");
    await listLeaderboard("trivia_speed", "1000");

    expect(profileStoreMock.getHistory).toHaveBeenCalledWith("guest-1", 50);
    expect(profileStoreMock.listLeaderboard).toHaveBeenCalledWith(
      "trivia_speed",
      50,
    );
  });
});
