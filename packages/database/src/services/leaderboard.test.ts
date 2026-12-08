import { afterEach, describe, expect, it, vi } from "vitest";

const database = vi.hoisted(() => ({
  githubIssue: { groupBy: vi.fn() },
  githubReview: { groupBy: vi.fn() },
  xpEntry: { groupBy: vi.fn() },
  profile: { findMany: vi.fn() },
}));

vi.mock("../client", () => ({ prisma: database }));

import { getMonthlyLeaderboard } from "./leaderboard";

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("getMonthlyLeaderboard", () => {
  it("ranks GitHub activity and other awards by monthly XP without double counting", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    database.githubIssue.groupBy
      .mockResolvedValueOnce([{ authorLogin: "bob", _count: { authorLogin: 1 } }])
      .mockResolvedValueOnce([
        { authorLogin: "alice", _count: { authorLogin: 2 } },
        { authorLogin: "bob", _count: { authorLogin: 1 } },
      ]);
    database.githubReview.groupBy.mockResolvedValue([
      { reviewerLogin: "alice", _count: { reviewerLogin: 1 } },
    ]);
    database.xpEntry.groupBy.mockResolvedValue([
      { userId: "alice-id", _sum: { amount: 5 } },
      { userId: "carol-id", _sum: { amount: 50 } },
    ]);
    database.profile.findMany.mockResolvedValue([
      { userId: "alice-id", githubUsername: "alice", user: { name: "Alice", image: null } },
      { userId: "carol-id", githubUsername: "carol", user: { name: "Carol", image: null } },
    ]);

    const entries = await getMonthlyLeaderboard();

    expect(entries).toEqual([
      { githubUsername: "carol", name: "Carol", image: null, xp: 50, rank: 1, isRegistered: true },
      { githubUsername: "alice", name: "Alice", image: null, xp: 40, rank: 2, isRegistered: true },
      { githubUsername: "bob", name: "bob", image: null, xp: 35, rank: 3, isRegistered: false },
    ]);
    const month = { gte: new Date("2026-12-01T00:00:00Z"), lt: new Date("2027-01-01T00:00:00Z") };
    expect(database.githubIssue.groupBy).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: expect.objectContaining({ isPullRequest: true, isMerged: true, mergedAt: month }),
    }));
    expect(database.githubIssue.groupBy).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: expect.objectContaining({ isPullRequest: false, openedAt: month }),
    }));
    expect(database.githubReview.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ submittedAt: month }),
    }));
    expect(database.xpEntry.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        createdAt: month,
        sourceType: { notIn: ["GithubIssue:merged", "GithubIssue:opened", "GithubReview"] },
      },
    }));
  });

  it("applies the limit after including mission XP", async () => {
    database.githubIssue.groupBy
      .mockResolvedValueOnce([{ authorLogin: "bob", _count: { authorLogin: 1 } }])
      .mockResolvedValueOnce([]);
    database.githubReview.groupBy.mockResolvedValue([]);
    database.xpEntry.groupBy.mockResolvedValue([{ userId: "alice-id", _sum: { amount: 50 } }]);
    database.profile.findMany.mockResolvedValue([
      { userId: "alice-id", githubUsername: "alice", user: { name: "Alice", image: null } },
    ]);

    expect(await getMonthlyLeaderboard(1)).toEqual([
      { githubUsername: "alice", name: "Alice", image: null, xp: 50, rank: 1, isRegistered: true },
    ]);
  });
});
