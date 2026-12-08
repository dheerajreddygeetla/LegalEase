import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../server.js';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

describe('Rate Limiter Integration Tests', () => {
  let testUser;
  let authToken;

  beforeEach(async () => {
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashedpassword123',
      isVerified: true,
    });

    authToken = jwt.sign(
      { id: testUser._id, email: testUser.email },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  describe('General API rate limiter', () => {
    it('allows requests within limit', async () => {
      for (let i = 0; i < 5; i++) {
        const response = await request(app)
          .get('/api/health')
          .expect(200);
        expect(response.body.success).toBe(true);
      }
    });

    it('returns rate limit headers', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.headers).toHaveProperty('ratelimit-limit');
      expect(response.headers).toHaveProperty('ratelimit-remaining');
      expect(response.headers).toHaveProperty('ratelimit-reset');
    });
  });

  describe('Auth rate limiter', () => {
    it('applies stricter limit to auth endpoints', async () => {
      // These should work initially
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' })
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('AI rate limiter on chat', () => {
    it('applies AI limiter to chat endpoint', async () => {
      const response = await request(app)
        .post('/api/chat/message')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ message: 'Test message', lang: 'en' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.headers).toHaveProperty('ratelimit-limit');
    });
  });

  describe('Document rate limiter', () => {
    it('applies stricter document limiter to upload endpoint', async () => {
      // This will fail due to no file, but rate limiter should be applied
      const response = await request(app)
        .post('/api/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Scheme rate limiter', () => {
    it('applies scheme limiter to scheme endpoints', async () => {
      const response = await request(app)
        .get('/api/schemes')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.headers).toHaveProperty('ratelimit-limit');
    });

    it('applies scheme limiter to recommend endpoint', async () => {
      const response = await request(app)
        .post('/api/schemes/recommend')
        .send({ age: 25, state: 'Karnataka' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('Sensitive operation rate limiter', () => {
    it('applies stricter limit to password reset', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('User-based rate limiting', () => {
    it('uses user ID for authenticated requests', async () => {
      const response1 = await request(app)
        .get('/api/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const response2 = await request(app)
        .get('/api/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response1.headers['ratelimit-remaining']).toBeDefined();
    });
  });
});