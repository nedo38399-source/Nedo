# VYBE Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: Private user data (`email`, `blockedUserIds`, `savedPostIds`, `notificationPrefs`, `privacySettings`) is stored exclusively under `/users/{userId}/private/{docId}` and readable/writable only by `request.auth.uid == userId` or verified admins.
2. **RBAC & Anti-Privilege Escalation**: Users cannot self-assign `isVerified` or `isSuspended` on `/users/{userId}` or write to `/admins/{userId}`. Super Admin authority is locked once via immutable `/system/authority` (`superAdminUid`) and scoped `admin`/`moderator` permissions are enforced server-side via `/admins/{uid}`.
3. **Post Integrity**: Posts must have `authorId == request.auth.uid`, valid `privacy` (`public`, `followers`, `private`), valid `type`, and bounded string/array sizes. Private posts are readable only by their author or admins.
4. **Conversation & Message Access**: Only users present in `conversation.participantIds` (bounded to max 2 participants) may read or send messages in `/conversations/{conversationId}/messages/{messageId}`.
5. **Notification Privacy**: Notifications can only be listed or read when `resource.data.recipientId == request.auth.uid`.
6. **Reports & Admin Moderation**: Any signed-in user may submit a `pending` report with `reporterId == request.auth.uid`, but only admins with scoped permissions may list all reports, update report status, suspend users, manage advertisements, or modify `app_settings`. Every admin action writes an immutable entry to `/audit_logs`.
7. **Temporal & Immutable Fields**: `createdAt` must equal `request.time` on creation and remain immutable on updates; ownership fields (`authorId`, `sellerId`, `creatorId`, `reporterId`, `senderId`) are immutable after creation.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on User Create**: Creating `/users/u1` with extra `isAdmin: true` or `isVerified: true` -> MUST FAIL.
2. **Self-Verification Escalation on User Update**: Updating own `/users/u1` with `isVerified: true` or `isSuspended: false` -> MUST FAIL.
3. **Unauthorized Super Admin Authority Claim**: Unverified user or second user attempting to write `/system/authority` -> MUST FAIL.
4. **Cross-User PII Read**: Authenticated user `u2` reading `/users/u1/private/info` -> MUST FAIL.
5. **Author Spoofing on Post Create**: User `u2` creating a post with `authorId: "u1"` -> MUST FAIL.
6. **Oversized ID Poisoning**: Creating `/posts/aaaa... (200 chars)` or invalid characters `post$1` -> MUST FAIL.
7. **Unbounded Array Injection**: Creating a post with `mediaUrls` containing > 6 items or `hashtags` > 15 items -> MUST FAIL.
8. **Private Post Unauthorized Read**: User `u2` reading a post with `privacy: "private"` authored by `u1` -> MUST FAIL.
9. **Unauthorized Conversation Eavesdropping**: User `u3` reading `/conversations/c1/messages/m1` where `participantIds` is `["u1", "u2"]` -> MUST FAIL.
10. **Notification Scraping (Blanket List)**: User `u2` listing `/notifications` without matching `recipientId == "u2"` -> MUST FAIL.
11. **Non-Admin Advertisement Creation**: Regular user `u1` creating a document in `/advertisements` -> MUST FAIL.
12. **Terminal Report Tampering**: Reporter `u1` updating `/reports/r1` status from `pending` to `resolved` -> MUST FAIL.
