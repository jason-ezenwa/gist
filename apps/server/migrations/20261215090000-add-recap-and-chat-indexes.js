// An index left from the template's archived sessions and notes may be
// missing on a fresh database, where the collection may not exist either.
async function dropIndexIfPresent(collection, name) {
  try {
    await collection.dropIndex(name);
  } catch (error) {
    if (!['IndexNotFound', 'NamespaceNotFound'].includes(error.codeName)) {
      throw error;
    }
  }
}

module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    const recaps = db.collection('recaps');
    const sessions = db.collection('agent-sessions');

    // One recap per chapter.
    await recaps.createIndex(
      { chapter: 1 },
      { unique: true, name: 'chapter_1' },
    );

    // A book's recaps in reading order, for cast continuity and the chat's tools.
    await recaps.createIndex(
      { user: 1, book: 1, position: 1 },
      { name: 'user_1_book_1_position_1' },
    );

    // Recaps still being written, failed on startup.
    await recaps.createIndex({ status: 1 }, { name: 'status_1' });

    // One chat per chapter; a whole-book chat has no chapter.
    await sessions.createIndex(
      { user: 1, chapter: 1 },
      {
        unique: true,
        partialFilterExpression: { chapter: { $exists: true } },
        name: 'user_1_chapter_1',
      },
    );

    // The Chats tab for one book, latest activity first.
    await sessions.createIndex(
      { user: 1, book: 1, updatedAt: -1 },
      { name: 'user_1_book_1_updatedAt_-1' },
    );

    // The Chats tab for every book, latest activity first, ties by id.
    await sessions.createIndex(
      { user: 1, updatedAt: -1, _id: -1 },
      { name: 'user_1_updatedAt_-1__id_-1' },
    );

    // Sessions are no longer archived, and notes are gone.
    await dropIndexIfPresent(sessions, 'user_1_archivedAt_1_createdAt_-1');
    await dropIndexIfPresent(db.collection('notes'), 'session_1_createdAt_-1');
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    const recaps = db.collection('recaps');
    const sessions = db.collection('agent-sessions');

    await recaps.dropIndex('chapter_1');
    await recaps.dropIndex('user_1_book_1_position_1');
    await recaps.dropIndex('status_1');

    await sessions.dropIndex('user_1_chapter_1');
    await sessions.dropIndex('user_1_book_1_updatedAt_-1');
    await sessions.dropIndex('user_1_updatedAt_-1__id_-1');

    await sessions.createIndex(
      { user: 1, archivedAt: 1, createdAt: -1 },
      { name: 'user_1_archivedAt_1_createdAt_-1' },
    );

    await db
      .collection('notes')
      .createIndex(
        { session: 1, createdAt: -1 },
        { name: 'session_1_createdAt_-1' },
      );
  },
};
