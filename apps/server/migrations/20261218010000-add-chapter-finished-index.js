module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    // Chapters a reader finished this month, for the monthly cap.
    await db
      .collection('chapters')
      .createIndex(
        { user: 1, finishedAt: 1 },
        {
          partialFilterExpression: { finishedAt: { $exists: true } },
          name: 'user_1_finishedAt_1',
        },
      );
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('chapters').dropIndex('user_1_finishedAt_1');
  },
};
