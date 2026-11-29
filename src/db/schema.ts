import { pgTable, text, timestamp, boolean, integer, bigint, index } from "drizzle-orm/pg-core";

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
 * Drops: Time-bound, shareable anonymous interactions.
 * Supported formats: "ama" | "feedback" | "impressions" | "suggestions" | "pulse"
 */
export const drops = pgTable(
  "drops",
  {
    id: text("id").primaryKey(), // drp_...
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(), // e.g. "alex-ama-1"
    format: text("format").notNull(), // "ama" | "feedback" | "impressions" | "suggestions" | "pulse"
    title: text("title").notNull(), // Headline / prompt title
    prompt: text("prompt").default("").notNull(), // Full question / context
    status: text("status").default("live").notNull(), // "draft" | "live" | "paused" | "closed" | "archived"
    durationHours: integer("duration_hours"), // Optional expiry window in hours (null = no auto-expiry)
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    responseCap: integer("response_cap"), // Optional submission limit
    responseCount: integer("response_count").default(0).notNull(),
    categories: text("categories").default("[]").notNull(), // JSON string array for suggestion categories
    settings: text("settings").default("{}").notNull(), // JSON string for format-specific settings
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_drops_space_status").on(table.spaceId, table.status),
    index("idx_drops_slug").on(table.slug),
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
    dropId: text("drop_id").references(() => drops.id, { onDelete: "set null" }),
    dropPromptSnapshot: text("drop_prompt_snapshot"),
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
    index("idx_messages_space_drop").on(table.spaceId, table.dropId),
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
 * Pulse Options: Structured poll / voting choices inside a Drop.
 */
export const pulseOptions = pgTable(
  "pulse_options",
  {
    id: text("id").primaryKey(), // opt_...
    dropId: text("drop_id")
      .notNull()
      .references(() => drops.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    order: integer("order").default(0).notNull(),
    voteCount: integer("vote_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_pulse_options_drop").on(table.dropId, table.order),
  ]
);

/**
 * Pulse Votes: Anonymously deduplicated votes using hashed session tokens.
 * Zero voter identity labels or tracking stored.
 */
export const pulseVotes = pgTable(
  "pulse_votes",
  {
    id: text("id").primaryKey(), // pvt_...
    dropId: text("drop_id")
      .notNull()
      .references(() => drops.id, { onDelete: "cascade" }),
    optionId: text("option_id")
      .notNull()
      .references(() => pulseOptions.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(), // SHA-256 of visitor token
    explanation: text("explanation"), // Optional short text for "vote + explanation" format
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_pulse_votes_drop").on(table.dropId),
    index("idx_pulse_votes_dedupe").on(table.dropId, table.tokenHash),
  ]
);

/**
 * Studio Cards: Curated social cards for owner-approved answers, poll results, or drop prompts.
 */
export const studioCards = pgTable(
  "studio_cards",
  {
    id: text("id").primaryKey(), // scd_...
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    cardType: text("card_type").notNull(), // "answer" | "drop" | "pulse"
    sourceId: text("source_id").notNull(), // references answerId or dropId
    preset: text("preset").default("clean").notNull(), // "clean" | "bold" | "midnight" | "aurora"
    aspectRatio: text("aspect_ratio").default("story").notNull(), // "story" (9:16) | "square" (1:1)
    headline: text("headline").notNull(),
    bodyText: text("body_text").notNull(),
    subText: text("sub_text").default("").notNull(),
    badge: text("badge").default("").notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_studio_cards_space").on(table.spaceId, table.cardType),
  ]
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

/**
 * Auth Challenges: Multi-region replay protection and atomic single-use nonce consumption.
 * Stored centrally in Postgres to support serverless across independent containers.
 */
export const authChallenges = pgTable(
  "auth_challenges",
  {
    nonce: text("nonce").primaryKey(),
    spaceId: text("space_id").notNull(),
    expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (table) => [
    index("idx_auth_challenges_expires").on(table.expiresAt),
  ]
);

/**
 * Analytics Events: Privacy-preserving real-time page hits and unique visitors.
 * Stores anonymized daily visitor hash (zero raw IP persistence) + referrer domain.
 */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: text("id").primaryKey(), // evt_...
    path: text("path").notNull(), // e.g. "/u/alex"
    referrer: text("referrer").default("direct").notNull(), // "instagram.com" | "tiktok.com" | "direct"
    device: text("device").default("Other").notNull(), // "iOS Safari" | "Android Chrome" | "Desktop"
    country: text("country").default("UNKNOWN").notNull(), // "US", "GB", etc.
    visitorHash: text("visitor_hash").notNull(), // SHA-256 daily identifier for unique counting
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_analytics_created_at").on(table.createdAt),
    index("idx_analytics_path").on(table.path),
    index("idx_analytics_referrer").on(table.referrer),
    index("idx_analytics_visitor_created").on(table.visitorHash, table.createdAt),
  ]
);


