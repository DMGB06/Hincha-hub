import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();

vi.mock("@/server/db/supabase", () => ({
  supabaseAdmin: { rpc },
}));

const { profileStore } = await import("@/server/profile/store");

describe("profileStore.createProfile", () => {
  beforeEach(() => {
    rpc.mockResolvedValue({
      data: [
        {
          id: "profile-1",
          guest_id: "guest-1",
          alias: "Golazo",
          avatar_key: null,
          xp: 45,
          level: 1,
          deleted_at: null,
          created_at: "2026-07-30T00:00:00Z",
          updated_at: "2026-07-30T00:00:00Z",
          published_scores: 3,
        },
      ],
      error: null,
    });
  });

  it("activa con backfill en una sola llamada transaccional", async () => {
    const result = await profileStore.createProfile(
      "guest-1",
      "Golazo",
      null,
      "scrypt$salt$hash",
    );

    expect(rpc).toHaveBeenCalledWith("activate_profile", {
      p_guest_id: "guest-1",
      p_alias: "Golazo",
      p_avatar_key: null,
      p_password_hash: "scrypt$salt$hash",
    });
    expect(result.publishedScores).toBe(3);
    expect(result.profile).toMatchObject({
      id: "profile-1",
      alias: "Golazo",
      xp: 45,
      avatarLook: null,
    });
  });

  it("traduce el alias tomado y el perfil duplicado", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "HH002" } });
    await expect(
      profileStore.createProfile("guest-1", "Golazo", null, "scrypt$salt$hash"),
    ).rejects.toMatchObject({ code: "ALIAS_TAKEN", status: 409 });

    rpc.mockResolvedValue({ data: null, error: { code: "HH001" } });
    await expect(
      profileStore.createProfile("guest-1", "Golazo", null, "scrypt$salt$hash"),
    ).rejects.toMatchObject({ code: "PROFILE_ALREADY_EXISTS", status: 409 });
  });

  it("traduce carreras de unique index por nombre de constraint", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: {
        code: "23505",
        message:
          'duplicate key value violates unique constraint "profiles_active_alias_unique"',
      },
    });
    await expect(
      profileStore.createProfile("guest-1", "Golazo", null, "scrypt$salt$hash"),
    ).rejects.toMatchObject({ code: "ALIAS_TAKEN" });
  });
});

describe("profileStore.deleteProfile", () => {
  it("delega el borrado anonimizado al RPC", async () => {
    rpc.mockResolvedValue({ data: true, error: null });

    await expect(profileStore.deleteProfile("profile-1")).resolves.toBe(true);
    expect(rpc).toHaveBeenCalledWith("soft_delete_profile", {
      p_profile_id: "profile-1",
    });
  });

  it("devuelve false si el perfil ya estaba borrado", async () => {
    rpc.mockResolvedValue({ data: false, error: null });

    await expect(profileStore.deleteProfile("profile-1")).resolves.toBe(false);
  });
});

describe("profileStore.attachSubmission", () => {
  it("devuelve null cuando el guest no tiene perfil activo", async () => {
    rpc.mockResolvedValue({ data: [], error: null });

    await expect(
      profileStore.attachSubmission({
        guestId: "guest-1",
        answerId: "answer-1",
        mode: "practice",
        gameSlug: "trivia_speed",
        score: 100,
        durationMs: 5_000,
      }),
    ).resolves.toBeNull();
    expect(rpc).toHaveBeenCalledWith("apply_profile_submission", {
      p_guest_id: "guest-1",
      p_answer_id: "answer-1",
      p_mode: "practice",
      p_game_slug: "trivia_speed",
      p_score: 100,
      p_duration_ms: 5_000,
      p_challenge_date: null,
    });
  });

  it("propaga el perfil actualizado del RPC", async () => {
    rpc.mockResolvedValue({
      data: [
        { profile_id: "profile-1", alias: "Golazo", xp: 35, level: 1 },
      ],
      error: null,
    });

    await expect(
      profileStore.attachSubmission({
        guestId: "guest-1",
        answerId: "answer-2",
        mode: "daily",
        gameSlug: "either_or",
        score: 900,
        durationMs: 4_000,
        challengeDate: "2026-07-30",
      }),
    ).resolves.toEqual({
      profileId: "profile-1",
      alias: "Golazo",
      xp: 35,
      level: 1,
    });
  });
});
