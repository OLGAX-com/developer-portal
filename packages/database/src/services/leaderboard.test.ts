import { afterEach, describe, expect, it, vi } from "vitest";

const database = vi.hoisted(() => ({
  githubCommit: { groupBy: vi.fn() },
  githubPush: { groupBy: vi.fn() },
  githubIssue: { groupBy: vi.fn() },
  profile: { findMany: vi.fn() },
}));

vi.mock("../client", () => ({ prisma: database }));

import { getMonthlyLeaderboard } from "./leaderboard";

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("getMonthlyLeaderboard", () => {
  it("ranks commits and merged PRs without counting pushes", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    database.githubCommit.groupBy.mockResolvedValue([
      { authorLogin: "alice", _count: { authorLogin: 2 } },
      { authorLogin: "bob", _count: { authorLogin: 3 } },
    ]);
    database.githubPush.groupBy.mockResolvedValue([
      { pusherLogin: "bob", _count: { pusherLogin: 100 } },
      { pusherLogin: "push-only", _count: { pusherLogin: 200 } },
    ]);
    database.githubIssue.groupBy.mockResolvedValue([
      { authorLogin: "alice", _count: { authorLogin: 2 } },
      { authorLogin: "carol", _count: { authorLogin: 1 } },
    ]);
    database.profile.findMany.mockResolvedValue([
      { githubUsername: "alice", user: { name: "Alice", image: null } },
    ]);

    const entries = await getMonthlyLeaderboard();

    expect(entries).toEqual([
      { githubUsername: "alice", name: "Alice", image: null, commits: 2, mergedPullRequests: 2, rank: 1, isRegistered: true },
      { githubUsername: "bob", name: "bob", image: null, commits: 3, mergedPullRequests: 0, rank: 2, isRegistered: false },
      { githubUsername: "carol", name: "carol", image: null, commits: 0, mergedPullRequests: 1, rank: 3, isRegistered: false },
    ]);
    expect(database.githubPush.groupBy).not.toHaveBeenCalled();
    expect(database.githubIssue.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        isPullRequest: true,
        isMerged: true,
        mergedAt: { gte: new Date("2026-12-01T00:00:00Z") },
      }),
    }));
  });
});
