const History = require("../models/history");

const toHistoryItem = (item) => ({
  id: item._id.toString(),
  type: item.type,
  query: item.query,
  timestamp: item.updatedAt,
});

exports.getHistory = async (req, res) => {
  try {
    const items = await History.find({ user: req.userId })
      .sort({ updatedAt: -1 })
      .limit(50);
    return res.json(items.map(toHistoryItem));
  } catch (error) {
    console.error("Error fetching history:", error);
    return res.status(500).json({ message: "Failed to fetch history" });
  }
};

exports.addHistory = async (req, res) => {
  try {
    const { type, query } = req.body;
    if (
      !["search", "image", "content", "chat"].includes(type) ||
      typeof query !== "string" ||
      !query.trim() ||
      query.trim().length > 500
    ) {
      return res.status(400).json({ message: "A valid history type and query are required" });
    }

    const item = await History.findOneAndUpdate(
      { user: req.userId, type, query: query.trim() },
      { $set: { updatedAt: new Date() } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    const olderItems = await History.find({ user: req.userId })
      .sort({ updatedAt: -1 })
      .skip(50)
      .select("_id");
    if (olderItems.length) {
      await History.deleteMany({ _id: { $in: olderItems.map(({ _id }) => _id) } });
    }

    return res.status(201).json(toHistoryItem(item));
  } catch (error) {
    console.error("Error saving history:", error);
    return res.status(500).json({ message: "Failed to save history" });
  }
};

exports.clearHistory = async (req, res) => {
  try {
    await History.deleteMany({ user: req.userId });
    return res.status(204).end();
  } catch (error) {
    console.error("Error clearing history:", error);
    return res.status(500).json({ message: "Failed to clear history" });
  }
};
