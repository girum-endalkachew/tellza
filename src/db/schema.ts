import { pgTable, text, timestamp, boolean, integer, index } from "drizzle-orm/pg-core";

/**
 * Spaces: Represents a cryptographic inbox space.
 * Authenticated strictly via publicSigningKey (Ed25519) challenge signatures.
 */
export const spaces = pgTable(
  "spaces",
  {
    id: text("id").primaryKey(), // e.g. spc_0123456789abcdef
    publicSigningKey: text("public_signing_key").notNull(), // Hex Ed25519 public key
    publicEncryptionKey: text("public_encryption_key").notNull(), // Hex X25519 public key
    isPaused: boolean("is_paused").default(false).notNull(), // Owner paused incoming messages
    isSuspended: boolean("is_suspended").default(false).notNull(), // Moderation hold
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_spaces_signing_key").on(table.publicSigningKey),
  ]
);

/**
 * Public Profiles: Publicly queryable identity information.
 */
export const publicProfiles = pgTable(
  "public_profiles",
  {
    spaceId: text("space_id")
      .primaryKey()
      .references(() => spaces.id, { onDelete: "cascade" }),
    handle: text("handle").notNull().unique(), // e.g. "alex"
    displayName: text("display_name").notNull(),
    bio: text("bio").default(""),
    theme: text("theme").default("ocean"),
    showAnswers: boolean("show_answers").default(true).notNull(),
    acceptsMessages: boolean("accepts_messages").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_public_profiles_handle").on(table.handle),
  ]
);

/**
 * Messages: Client-side encrypted incoming messages.
 * Contains ZERO plaintext on the server.
 */
export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(), // msg_...
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    // Cryptographic Envelope (HPKE / X25519 + AES-256-GCM)
    ephemeralPublicKey: text("ephemeral_public_key").notNull(),
    iv: text("iv").notNull(),
    ciphertext: text("ciphertext").notNull(),
    tag: text("tag").notNull(),
    context: text("context").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_messages_space_created").on(table.spaceId, table.createdAt),
  ]
);

/**
 * Message States: Metadata controlled by inbox owner.
 */
export const messageStates = pgTable(
  "message_states",
  {
    messageId: text("message_id")
      .primaryKey()
      .references(() => messages.id, { onDelete: "cascade" }),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    isRead: boolean("is_read").default(false).notNull(),
    isStarred: boolean("is_starred").default(false).notNull(),
    isArchived: boolean("is_archived").default(false).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_message_states_space").on(table.spaceId, table.isArchived, table.isRead),
  ]
);

/**
 * Conversations: Sender-scoped reply capability.
 * Enables the owner to reply to an accountless sender without revealing sender identity.
 */
export const conversations = pgTable(
  "conversations",
  {
    id: text("id").primaryKey(), // conv_...
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    messageId: text("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    senderPublicEncryptionKey: text("sender_public_encryption_key").notNull(),
    senderPublicSigningKey: text("sender_public_signing_key").notNull(),
    // Hash of the recovery credential issued to sender (never plaintext)
    returnCredentialHash: text("return_credential_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_conversations_message").on(table.messageId),
  ]
);

/**
 * Replies: Encrypted owner replies to anonymous senders.
 */
export const replies = pgTable(
  "replies",
  {
    id: text("id").primaryKey(), // rep_...
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    ephemeralPublicKey: text("ephemeral_public_key").notNull(),
    iv: text("iv").notNull(),
    ciphertext: text("ciphertext").notNull(),
    tag: text("tag").notNull(),
    ownerSignature: text("owner_signature").notNull(), // Proves reply came from space owner
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_replies_conversation").on(table.conversationId),
  ]
);

/**
 * Published Answers: Intentionally public Q&A cards.
 * Plaintext is authorized by owner and completely decoupled from private inbox records.
 */
export const publishedAnswers = pgTable(
  "published_answers",
  {
    id: text("id").primaryKey(), // ans_...
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    questionExcerpt: text("question_excerpt").notNull(),
    answerText: text("answer_text").notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_published_answers_space").on(table.spaceId, table.isPublished),
  ]
);

/**
 * Abuse Reports: User-submitted moderation reports.
 */
export const abuseReports = pgTable(
  "abuse_reports",
  {
    id: text("id").primaryKey(), // rep_...
    targetType: text("target_type").notNull(), // "space" | "message" | "answer"
    targetId: text("target_id").notNull(),
    category: text("category").notNull(), // "harassment" | "threats" | "spam" | "impersonation" | "other"
    reason: text("reason").notNull(),
    decryptedEvidence: text("decrypted_evidence"), // Only populated if owner explicitly opted in to share decrypted text
    status: text("status").default("pending").notNull(), // "pending" | "resolved" | "dismissed"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  }
);

/**
 * Admin Audit Logs: Tracks moderation actions for accountability.
 */
export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: text("id").primaryKey(), // aud_...
    action: text("action").notNull(), // e.g. "SUSPEND_SPACE", "DELIST_ANSWER", "RESOLVE_REPORT", etc.
    actor: text("actor").default("admin").notNull(),
    targetType: text("target_type").notNull(), // "space" | "answer" | "report" | "ip" | "system"
    targetId: text("target_id").notNull(),
    reason: text("reason"),
    metadata: text("metadata"), // JSON string
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_audit_created_at").on(table.createdAt),
  ]
);

/**
 * Admin Blocked Entities: IP and pattern-based rate/traffic filters.
 */
export const adminBlockedEntities = pgTable(
  "admin_blocked_entities",
  {
    id: text("id").primaryKey(), // blk_...
    entityType: text("entity_type").notNull(), // "ip" | "handle_pattern" | "user_agent"
    value: text("value").notNull(),
    reason: text("reason"),
    createdBy: text("created_by").default("admin").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_blocked_entities_val").on(table.entityType, table.value),
  ]
);

