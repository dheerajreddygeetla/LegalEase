import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  chunkDocument,
  buildLexicalIndex,
  calculateLexicalScore,
  calculateBM25Score,
  retrieveRelevantDocs,
  initVectorStore,
  addDocumentToKnowledgeBase,
  searchAllChunks,
} from '../services/ragService.js';

describe('ragService - chunkDocument', () => {
  it('returns single chunk for short text', () => {
    const text = 'Short text content.';
    const chunks = chunkDocument(text, { chunkSize: 512, overlap: 100 });
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).toBe(text);
  });

  it('splits long text into overlapping chunks', () => {
    const text = 'A'.repeat(1000);
    const chunks = chunkDocument(text, { chunkSize: 200, overlap: 50 });
    expect(chunks.length).toBeGreaterThan(1);
    // Verify overlap
    for (let i = 1; i < chunks.length; i++) {
      const prevEnd = chunks[i - 1].endIndex;
      const currStart = chunks[i].startIndex;
      expect(prevEnd - currStart).toBe(50); // overlap
    }
  });

  it('breaks at sentence boundaries when possible', () => {
    const text = 'First sentence. Second sentence. Third sentence. Fourth sentence. Fifth sentence.';
    const chunks = chunkDocument(text, { chunkSize: 40, overlap: 10 });
    // Should prefer breaking at periods
    chunks.forEach(chunk => {
      expect(chunk.text.trim().endsWith('.')).toBe(true);
    });
  });

  it('handles empty text', () => {
    const chunks = chunkDocument('', { chunkSize: 512 });
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).toBe('');
  });

  it('respects minChunkSize', () => {
    const text = 'A'.repeat(50);
    const chunks = chunkDocument(text, { chunkSize: 100, overlap: 20, minChunkSize: 60 });
    expect(chunks).toHaveLength(1); // Too small to split
  });
});

describe('ragService - buildLexicalIndex', () => {
  it('builds index from documents', () => {
    const docs = [
      { id: '1', content: 'The tenant must pay rent on time' },
      { id: '2', content: 'Landlord cannot evict without court order' },
    ];
    const index = buildLexicalIndex(docs);
    expect(index.size).toBeGreaterThan(0);
    expect(index.has('tenant')).toBe(true);
    expect(index.has('rent')).toBe(true);
    expect(index.has('landlord')).toBe(true);
    expect(index.has('evict')).toBe(true);
  });

  it('excludes stop words', () => {
    const docs = [{ id: '1', content: 'the and or but in on at to for' }];
    const index = buildLexicalIndex(docs);
    expect(index.has('the')).toBe(false);
    expect(index.has('and')).toBe(false);
  });

  it('handles empty documents', () => {
    const index = buildLexicalIndex([]);
    expect(index.size).toBe(0);
  });
});

describe('ragService - calculateLexicalScore', () => {
  it('returns 0 for empty query', () => {
    expect(calculateLexicalScore('', 'some document')).toBe(0);
    expect(calculateLexicalScore('   ', 'some document')).toBe(0);
  });

  it('calculates overlap ratio', () => {
    const score = calculateLexicalScore('tenant rent', 'The tenant must pay rent');
    expect(score).toBe(1.0); // 2 matches / 2 query words
  });

  it('handles partial matches', () => {
    const score = calculateLexicalScore('tenant landlord', 'The tenant pays rent');
    expect(score).toBe(0.5); // 1 match / 2 query words
  });

  it('ignores short words', () => {
    const score = calculateLexicalScore('a an the', 'The tenant pays rent');
    expect(score).toBe(0); // All filtered out
  });
});

describe('ragService - calculateBM25Score', () => {
  it('returns 0 for empty query', () => {
    expect(calculateBM25Score('', 'document')).toBe(0);
  });

  it('scores higher for more frequent terms', () => {
    const doc1 = 'tenant tenant tenant rent';
    const doc2 = 'tenant rent';
    const score1 = calculateBM25Score('tenant', doc1);
    const score2 = calculateBM25Score('tenant', doc2);
    expect(score1).toBeGreaterThan(score2);
  });

  it('returns 0 for terms not in document', () => {
    const score = calculateBM25Score('nonexistent', 'tenant rent');
    expect(score).toBe(0);
  });
});

describe('ragService - initVectorStore', () => {
  it('initializes without throwing', async () => {
    await expect(initVectorStore()).resolves.not.toThrow();
  });
});

describe('ragService - addDocumentToKnowledgeBase', () => {
  it('adds document and returns it', async () => {
    const doc = await addDocumentToKnowledgeBase(
      'Test Act',
      'This is a test legal act about tenant rights.',
      { category: 'Legal Aid' }
    );
    expect(doc.title).toBe('Test Act');
    expect(doc.content).toContain('tenant rights');
    expect(doc.category).toBe('Legal Aid');
  });

  it('creates chunks for long content', async () => {
    const longContent = 'A'.repeat(1000);
    const doc = await addDocumentToKnowledgeBase('Long Doc', longContent);
    // The function doesn't return chunks, but internally it should chunk
    expect(doc).toBeDefined();
  });
});

describe('ragService - retrieveRelevantDocs', () => {
  it('returns empty array for empty query', async () => {
    const results = await retrieveRelevantDocs('');
    expect(results).toEqual([]);
  });

  it('returns relevant documents for tenant query', async () => {
    const results = await retrieveRelevantDocs('tenant rights security deposit', 3);
    expect(results.length).toBeGreaterThan(0);
    expect(results.length).toBeLessThanOrEqual(3);
    // Should find the tenancy act document
    const found = results.some(r => r.title.includes('Tenancy') || r.title.includes('tenant'));
    expect(found).toBe(true);
  });

  it('returns relevant documents for consumer query', async () => {
    const results = await retrieveRelevantDocs('consumer protection refund', 3);
    expect(results.length).toBeGreaterThan(0);
    const found = results.some(r => r.title.includes('Consumer'));
    expect(found).toBe(true);
  });

  it('returns relevant documents for RTI query', async () => {
    const results = await retrieveRelevantDocs('right to information RTI', 3);
    expect(results.length).toBeGreaterThan(0);
    const found = results.some(r => r.title.includes('RTI') || r.title.includes('Right to Information'));
    expect(found).toBe(true);
  });
});

describe('ragService - searchAllChunks', () => {
  it('returns more results with higher limit', async () => {
    const results5 = await searchAllChunks('tenant', 5);
    const results10 = await searchAllChunks('tenant', 10);
    expect(results10.length).toBeGreaterThanOrEqual(results5.length);
  });
});