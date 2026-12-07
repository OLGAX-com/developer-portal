-- CreateTable
CREATE TABLE "GithubCommit" (
    "id" TEXT NOT NULL,
    "sha" TEXT NOT NULL,
    "authorLogin" TEXT NOT NULL,
    "committedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "projectId" TEXT NOT NULL,

    CONSTRAINT "GithubCommit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GithubPush" (
    "id" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "pusherLogin" TEXT NOT NULL,
    "pushedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "projectId" TEXT NOT NULL,

    CONSTRAINT "GithubPush_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GithubCommit_authorLogin_committedAt_idx" ON "GithubCommit"("authorLogin", "committedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GithubCommit_projectId_sha_key" ON "GithubCommit"("projectId", "sha");

-- CreateIndex
CREATE UNIQUE INDEX "GithubPush_deliveryId_key" ON "GithubPush"("deliveryId");

-- CreateIndex
CREATE INDEX "GithubPush_pusherLogin_pushedAt_idx" ON "GithubPush"("pusherLogin", "pushedAt");

-- AddForeignKey
ALTER TABLE "GithubCommit" ADD CONSTRAINT "GithubCommit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GithubPush" ADD CONSTRAINT "GithubPush_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
