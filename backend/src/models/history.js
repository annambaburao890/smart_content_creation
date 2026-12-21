const mongoose = require("mongoose");

const historySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["search", "image", "content", "chat"],
      required: true,
    },
    query: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

historySchema.index({ user: 1, type: 1, query: 1 }, { unique: true });

module.exports = mongoose.model("History", historySchema);
