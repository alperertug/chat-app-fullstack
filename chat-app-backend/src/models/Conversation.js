const mongoose = require("mongoose");

const ConversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    lastMessage: {
      content: String,
      sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      timestamp: Date,
      seen: { type: Boolean, default: false },
    },
    // Map of userId -> Date. Messages older than this date are "deleted" for that user.
    clearedAt: {
      type: Map,
      of: Date,
      default: {},
    },
    // Map of userId -> Number of unread messages
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for fast lookups by participants
ConversationSchema.index({ participants: 1 });
// Index for sorting by updated time (recently active chats)
ConversationSchema.index({ updatedAt: -1 });

module.exports = mongoose.model("Conversation", ConversationSchema);
