const express = require('express');
const { ObjectId } = require('mongodb');
const { getDatabase } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const appEvents = require('../services/events');

const router = express.Router();
router.use(authenticateToken);

function validNoteId(id) {
  return ObjectId.isValid(id);
}

function canAccessNote(note, user) {
  return user.role === 'admin' || note.ownerId.toString() === user.sub;
}

router.post('/', async (req, res, next) => {
  try {
    const { title, content } = req.body || {};

    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
      return res.status(400).json({ message: 'Title is required and must be at most 120 characters' });
    }
    if (typeof content !== 'string' || !content.trim() || content.trim().length > 5000) {
      return res.status(400).json({ message: 'Content is required and must be at most 5000 characters' });
    }

    const note = {
      title: title.trim(),
      content: content.trim(),
      ownerId: new ObjectId(req.user.sub),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await getDatabase().collection('notes').insertOne(note);
    note._id = result.insertedId;
    appEvents.emit('noteCreated', {
      username: req.user.username,
      noteId: result.insertedId.toString()
    });

    res.status(201).json({
      _id: note._id.toString(),
      title: note.title,
      content: note.content,
      owner: note.ownerId.toString(),
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin'
      ? {}
      : { ownerId: new ObjectId(req.user.sub) };
    const notes = await getDatabase().collection('notes')
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json(notes.map((note) => ({
      _id: note._id.toString(),
      title: note.title,
      content: note.content,
      owner: note.ownerId.toString(),
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    })));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!validNoteId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await getDatabase().collection('notes').findOne({
      _id: new ObjectId(req.params.id)
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    if (!canAccessNote(note, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.status(200).json({
      _id: note._id.toString(),
      title: note.title,
      content: note.content,
      owner: note.ownerId.toString(),
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!validNoteId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const changes = {};
    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'title')) {
      if (typeof req.body.title !== 'string' || !req.body.title.trim() || req.body.title.trim().length > 120) {
        return res.status(400).json({ message: 'Title must be between 1 and 120 characters' });
      }
      changes.title = req.body.title.trim();
    }
    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'content')) {
      if (typeof req.body.content !== 'string' || !req.body.content.trim() || req.body.content.trim().length > 5000) {
        return res.status(400).json({ message: 'Content must be between 1 and 5000 characters' });
      }
      changes.content = req.body.content.trim();
    }
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ message: 'Provide a title or content to update' });
    }

    const collection = getDatabase().collection('notes');
    const note = await collection.findOne({ _id: new ObjectId(req.params.id) });
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    if (!canAccessNote(note, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await collection.updateOne(
      { _id: note._id },
      { $set: { ...changes, updatedAt: new Date() } }
    );
    const updated = await collection.findOne({ _id: note._id });

    res.status(200).json({
      _id: updated._id.toString(),
      title: updated.title,
      content: updated.content,
      owner: updated.ownerId.toString(),
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!validNoteId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const collection = getDatabase().collection('notes');
    const note = await collection.findOne({ _id: new ObjectId(req.params.id) });
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    if (!canAccessNote(note, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await collection.deleteOne({ _id: note._id });
    res.status(200).json({ message: 'Note deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
