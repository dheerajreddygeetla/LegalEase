import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../server.js';
import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

describe('Chat Routes Integration Tests', () => {
  let testUser;
  let authToken;

  beforeEach(async () => {
    // Create a test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashedpassword123',
      isVerified: true,
    });

    // Generate JWT token
    authToken = jwt.sign(
      { id: testUser._id, email: testUser.email },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  describe('POST /api/chat/message', () => {
    it('creates a new conversation and returns AI response', async () => {
      const response = await request(app)
        .post('/api/chat/message')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          message: 'What are my rights as a tenant in India?',
          lang: 'en',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.conversationId).toBeDefined();
      expect(response.body.data.assistantMessage).toBeDefined();
      expect(response.body.data.assistantMessage.content).toBeDefined();
      expect(response.body.data.sources).toBeInstanceOf(Array);
    });

    it('continues existing conversation', async () => {
      // Create conversation first
      const conv = await Conversation.create({
        userId: testUser._id,
        title: 'Test Conversation',
        language: 'en',
      });

      const response = await request(app)
        .post('/api/chat/message')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          conversationId: conv._id.toString(),
          message: 'Follow up question',
          lang: 'en',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.conversationId).toBe(conv._id.toString());
    });

    it('returns 401 without auth token', async () => {
      const response = await request(app)
        .post('/api/chat/message')
        .send({
          message: 'Test message',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('returns 400 for empty message', async () => {
      const response = await request(app)
        .post('/api/chat/message')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          message: '',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('returns 404 for non-existent conversation ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .post('/api/chat/message')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          conversationId: fakeId.toString(),
          message: 'Test',
        })
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/chat/conversations', () => {
    it('returns paginated conversations for user', async () => {
      // Create some conversations
      await Conversation.create([
        { userId: testUser._id, title: 'Conv 1', language: 'en' },
        { userId: testUser._id, title: 'Conv 2', language: 'en' },
        { userId: testUser._id, title: 'Conv 3', language: 'hi' },
      ]);

      const response = await request(app)
        .get('/api/chat/conversations')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(3);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.total).toBe(3);
    });

    it('returns empty array for user with no conversations', async () => {
      const newUser = await User.create({
        name: 'New User',
        email: 'new@example.com',
        password: 'hashedpassword123',
        isVerified: true,
      });
      const newToken = jwt.sign(
        { id: newUser._id, email: newUser.email },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/api/chat/conversations')
        .set('Authorization', `Bearer ${newToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(0);
    });
  });

  describe('GET /api/chat/conversations/:id/messages', () => {
    it('returns messages for a conversation', async () => {
      const conv = await Conversation.create({
        userId: testUser._id,
        title: 'Test',
        language: 'en',
      });

      await Message.create([
        { conversationId: conv._id, role: 'user', content: 'Hello' },
        { conversationId: conv._id, role: 'assistant', content: 'Hi there!' },
      ]);

      const response = await request(app)
        .get(`/api/chat/conversations/${conv._id}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data[0].role).toBe('user');
      expect(response.body.data[1].role).toBe('assistant');
    });

    it('returns 404 for non-existent conversation', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/chat/conversations/${fakeId}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    it('returns 404 for conversation owned by another user', async () => {
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        password: 'hashedpassword123',
        isVerified: true,
      });
      const conv = await Conversation.create({
        userId: otherUser._id,
        title: 'Private',
        language: 'en',
      });

      const response = await request(app)
        .get(`/api/chat/conversations/${conv._id}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/chat/conversations/:id', () => {
    it('deletes a conversation and its messages', async () => {
      const conv = await Conversation.create({
        userId: testUser._id,
        title: 'To Delete',
        language: 'en',
      });

      await Message.create([
        { conversationId: conv._id, role: 'user', content: 'Hello' },
        { conversationId: conv._id, role: 'assistant', content: 'Hi' },
      ]);

      const response = await request(app)
        .delete(`/api/chat/conversations/${conv._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify deletion
      const deletedConv = await Conversation.findById(conv._id);
      expect(deletedConv).toBeNull();

      const messages = await Message.find({ conversationId: conv._id });
      expect(messages).toHaveLength(0);
    });
  });

  describe('DELETE /api/chat/conversations', () => {
    it('deletes all conversations for user', async () => {
      const convs = await Conversation.create([
        { userId: testUser._id, title: 'Conv 1', language: 'en' },
        { userId: testUser._id, title: 'Conv 2', language: 'en' },
      ]);

      await Message.create([
        { conversationId: convs[0]._id, role: 'user', content: 'Hello' },
        { conversationId: convs[1]._id, role: 'user', content: 'Hi' },
      ]);

      const response = await request(app)
        .delete('/api/chat/conversations')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.deletedCount).toBe(2);

      const remaining = await Conversation.find({ userId: testUser._id });
      expect(remaining).toHaveLength(0);
    });
  });
});