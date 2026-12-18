module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    const usage = db.collection('monthly-usage');

    // One document per reader per UTC month, counted up by every finish and new chat.
    await usage.createIndex(
      { user: 1, month: 1 },
      { unique: true, name: 'user_1_month_1' },
    );

    // This month's finishes and chats so far, so the caps start where readers are.
    const now = new Date();
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const counts = async (collection, field) =>
      db
        .collection(collection)
        .aggregate([
          { $match: { [field]: { $gte: month } } },
          { $group: { _id: '$user', count: { $sum: 1 } } },
        ])
        .toArray();

    const chapters = await counts('chapters', 'finishedAt');
    const sessions = await counts('agent-sessions', 'createdAt');

    const backfill = (rows, field, other) =>
      rows.map(({ _id: user, count }) => ({
        updateOne: {
          filter: { user, month },
          update: {
            $set: { [field]: count, updatedAt: now },
            $setOnInsert: { [other]: 0, createdAt: now },
          },
          upsert: true,
        },
      }));

    const writes = [
      ...backfill(chapters, 'chaptersFinished', 'sessionsCreated'),
      ...backfill(sessions, 'sessionsCreated', 'chaptersFinished'),
    ];

    if (writes.length > 0) await usage.bulkWrite(writes, { ordered: true });
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('monthly-usage').drop();
  },
};
