module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    const books = db.collection('books');
    const chapters = db.collection('chapters');

    // Drafts expire a day after upload; books on the shelf have no expiresAt.
    await books.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'expiresAt_ttl' },
    );

    // The same file once per shelf. Drafts are free to repeat.
    await books.createIndex(
      { user: 1, fileHash: 1 },
      {
        unique: true,
        partialFilterExpression: { status: 'on-shelf' },
        name: 'user_1_fileHash_1_on_shelf',
      },
    );

    // The shelf, Reading now first.
    await books.createIndex(
      { user: 1, status: 1, lastChapterFinishedAt: -1, addedToShelfAt: -1 },
      { name: 'user_1_status_1_lastChapterFinishedAt_-1_addedToShelfAt_-1' },
    );

    await chapters.createIndex(
      { book: 1, position: 1 },
      { unique: true, name: 'book_1_position_1' },
    );

    await chapters.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'expiresAt_ttl' },
    );
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    const books = db.collection('books');
    await books.dropIndex('expiresAt_ttl');
    await books.dropIndex('user_1_fileHash_1_on_shelf');

    await books.dropIndex(
      'user_1_status_1_lastChapterFinishedAt_-1_addedToShelfAt_-1',
    );

    const chapters = db.collection('chapters');
    await chapters.dropIndex('book_1_position_1');
    await chapters.dropIndex('expiresAt_ttl');
  },
};
