# Security Specification — Verdant Bastion

## 1. Data Invariants
1. **User Isolation**: `/users/{userId}` can only be read or written by the verified authenticated user whose `request.auth.uid == userId`.
2. **Strict Room Existence & Identity**: A player cannot join or mutate subcollections under `/rooms/{roomCode}` unless `/rooms/{roomCode}` already exists (`exists()`).
3. **Unique Room Ownership**: On room creation (`/rooms/{roomCode}`), `hostUid` must equal `request.auth.uid`, `code` must match the 6-character uppercase alphanumeric path variable `roomCode`, and `createdAt == request.time`.
4. **Master Gate Membership**: Players can only read or write `/plots`, `/defenses`, `/resources`, `/animals`, or `/chat` inside a room if they are a registered member at `/rooms/{roomCode}/players/$(request.auth.uid)`.
5. **Player Slot Ownership**: Inside `/rooms/{roomCode}/players/{playerId}`, only `request.auth.uid == playerId` can create, update, or delete their own player state.
6. **Public Directory Safety**: `allow list` on `/rooms` strictly enforces `resource.data.isPublic == true` on the server rules side; private ("Friends Only") rooms cannot be listed.
7. **Timestamp & Payload Integrity**: All `createdAt`/`updatedAt` fields must equal `request.time`; all string fields have strict `.size()` bounds; all writes enforce exact `hasAll` / `hasOnly` / `affectedKeys().hasOnly` key allowlists.

## 2. Dirty Dozen Attack Payloads
1. **Spoofed Host UID on Room Create**: `{ code: "ABC123", hostUid: "victim_uid", ... }` -> DENIED (`hostUid == request.auth.uid`).
2. **Shadow Field Injection on Room Create**: `{ code: "ABC123", ..., isAdmin: true }` -> DENIED (`hasOnly` rejects ghost key).
3. **Oversized Room Code / ID Poisoning**: `/rooms/AAAA...1000chars` -> DENIED (`isValidRoomCode` enforces `^[A-Z0-9]{6}$`).
4. **Spoofed Client Timestamp**: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` -> DENIED (`createdAt == request.time`).
5. **Private Room Scraping**: `list` `/rooms` without `where('isPublic', '==', true)` -> DENIED (`allow list: if isVerified() && resource.data.isPublic == true`).
6. **Unverified Auth Token**: User with `email_verified: false` attempting write -> DENIED (`isVerified()` check).
7. **Orphaned Plot Write**: Writing `/rooms/NONEXISTENT/plots/10_10` -> DENIED (Master Gate `isRoomMember` + parent `exists()` check).
8. **Non-Member Plot Griefing**: Authenticated user who hasn't joined `/rooms/ABC123/players/{uid}` writing `/rooms/ABC123/plots/60_46` -> DENIED.
9. **Impersonating Another Player**: User A updating `/rooms/ABC123/players/USER_B` -> DENIED (`request.auth.uid == playerId`).
10. **Host Hijack Update**: Non-host attempting to change `hostUid` or `code` on `/rooms/ABC123` -> DENIED (`hostUid == existing().hostUid`, `code == existing().code`).
11. **Chat Impersonation**: Sending chat message with `senderUid: "other_user"` -> DENIED (`senderUid == request.auth.uid`).
12. **Unbounded Text / Resource Poisoning**: Sending 100KB chat `text` or `displayName` -> DENIED (`.size() <= 140` / `<= 24`).
