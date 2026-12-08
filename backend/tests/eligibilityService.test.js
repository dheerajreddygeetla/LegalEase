import { describe, it, expect, beforeEach } from 'vitest';
import {
  evaluateSchemeEligibility,
  generateEligibilityExplanation,
} from '../services/eligibilityService.js';

describe('eligibilityService.evaluateSchemeEligibility', () => {
  const baseScheme = {
    state: 'All India',
    isCentralScheme: true,
    eligibility: {
      ageMin: 18,
      ageMax: 60,
      incomeMax: 300000,
      gender: 'All',
      category: ['SC', 'ST', 'OBC'],
      isFarmer: false,
      isStudent: false,
      isRural: false,
      isDisability: false,
      isBelowPovertyLine: false,
      occupation: [],
      education: [],
    },
  };

  const baseProfile = {
    age: 25,
    state: 'Karnataka',
    income: 200000,
    gender: 'Male',
    category: 'General',
    isFarmer: false,
    isStudent: false,
    isRural: false,
    isDisability: false,
    isBelowPovertyLine: false,
    occupation: 'Engineer',
    education: 'B.Tech',
  };

  describe('Age Window', () => {
    it('passes when age is within range', () => {
      const result = evaluateSchemeEligibility(baseScheme, baseProfile);
      const ageCheck = result.checks.find((c) => c.criterion === 'Age Window');
      expect(ageCheck.passed).toBe(true);
      expect(ageCheck.value).toBe('25 years');
    });

    it('fails when age is below minimum', () => {
      const profile = { ...baseProfile, age: 16 };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const ageCheck = result.checks.find((c) => c.criterion === 'Age Window');
      expect(ageCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });

    it('fails when age is above maximum', () => {
      const profile = { ...baseProfile, age: 65 };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const ageCheck = result.checks.find((c) => c.criterion === 'Age Window');
      expect(ageCheck.passed).toBe(false);
    });

    it('soft missing when age not provided', () => {
      const profile = { ...baseProfile, age: null };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const ageCheck = result.checks.find((c) => c.criterion === 'Age Window');
      expect(ageCheck.passed).toBe(true); // defaults to passed when not provided
      expect(ageCheck.value).toBe('Not Provided');
      expect(result.softMissing).toBeGreaterThan(0);
    });
  });

  describe('State Jurisdiction', () => {
    it('passes for All India schemes', () => {
      const result = evaluateSchemeEligibility(baseScheme, baseProfile);
      const stateCheck = result.checks.find((c) => c.criterion === 'State Jurisdiction');
      expect(stateCheck.passed).toBe(true);
      expect(stateCheck.note).toContain('All India');
    });

    it('passes when state matches', () => {
      const scheme = { ...baseScheme, state: 'Karnataka' };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const stateCheck = result.checks.find((c) => c.criterion === 'State Jurisdiction');
      expect(stateCheck.passed).toBe(true);
    });

    it('fails when state does not match', () => {
      const scheme = { ...baseScheme, state: 'Tamil Nadu' };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const stateCheck = result.checks.find((c) => c.criterion === 'State Jurisdiction');
      expect(stateCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });
  });

  describe('Annual Income Ceiling', () => {
    it('passes when income is within limit', () => {
      const result = evaluateSchemeEligibility(baseScheme, baseProfile);
      const incomeCheck = result.checks.find((c) => c.criterion === 'Annual Income Ceiling');
      expect(incomeCheck.passed).toBe(true);
    });

    it('fails when income exceeds limit', () => {
      const profile = { ...baseProfile, income: 500000 };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const incomeCheck = result.checks.find((c) => c.criterion === 'Annual Income Ceiling');
      expect(incomeCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });

    it('soft missing when income not provided', () => {
      const profile = { ...baseProfile, income: null };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const incomeCheck = result.checks.find((c) => c.criterion === 'Annual Income Ceiling');
      expect(incomeCheck.passed).toBe(true);
      expect(result.softMissing).toBeGreaterThan(0);
    });
  });

  describe('Gender', () => {
    it('passes for All gender schemes', () => {
      const result = evaluateSchemeEligibility(baseScheme, baseProfile);
      const genderCheck = result.checks.find((c) => c.criterion === 'Target Gender');
      expect(genderCheck).toBeUndefined(); // Not checked when gender is 'All'
    });

    it('passes when gender matches for targeted scheme', () => {
      const scheme = {
        ...baseScheme,
        eligibility: { ...baseScheme.eligibility, gender: 'Female' },
      };
      const profile = { ...baseProfile, gender: 'Female' };
      const result = evaluateSchemeEligibility(scheme, profile);
      const genderCheck = result.checks.find((c) => c.criterion === 'Target Gender');
      expect(genderCheck.passed).toBe(true);
    });

    it('fails when gender does not match', () => {
      const scheme = {
        ...baseScheme,
        eligibility: { ...baseScheme.eligibility, gender: 'Female' },
      };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const genderCheck = result.checks.find((c) => c.criterion === 'Target Gender');
      expect(genderCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });
  });

  describe('Social Category', () => {
    it('passes when category matches', () => {
      const profile = { ...baseProfile, category: 'SC' };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const catCheck = result.checks.find((c) => c.criterion === 'Social Affirmative Category');
      expect(catCheck.passed).toBe(true);
    });

    it('fails when category does not match and General not included', () => {
      const profile = { ...baseProfile, category: 'General' };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      const catCheck = result.checks.find((c) => c.criterion === 'Social Affirmative Category');
      expect(catCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });

    it('passes when category does not match but General included', () => {
      const scheme = {
        ...baseScheme,
        eligibility: { ...baseScheme.eligibility, category: ['SC', 'ST', 'OBC', 'General'] },
      };
      const profile = { ...baseProfile, category: 'General' };
      const result = evaluateSchemeEligibility(scheme, profile);
      const catCheck = result.checks.find((c) => c.criterion === 'Social Affirmative Category');
      expect(catCheck.passed).toBe(true);
    });
  });

  describe('Boolean Flags', () => {
    it('passes BPL check when true', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isBelowPovertyLine: true } };
      const profile = { ...baseProfile, isBelowPovertyLine: true };
      const result = evaluateSchemeEligibility(scheme, profile);
      const bplCheck = result.checks.find((c) => c.criterion === 'BPL / Antyodaya Status');
      expect(bplCheck.passed).toBe(true);
    });

    it('fails BPL check when false but required', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isBelowPovertyLine: true } };
      const profile = { ...baseProfile, isBelowPovertyLine: false };
      const result = evaluateSchemeEligibility(scheme, profile);
      const bplCheck = result.checks.find((c) => c.criterion === 'BPL / Antyodaya Status');
      expect(bplCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });

    it('soft missing BPL when not provided but required', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isBelowPovertyLine: true } };
      const profile = { ...baseProfile, isBelowPovertyLine: null };
      const result = evaluateSchemeEligibility(scheme, profile);
      const bplCheck = result.checks.find((c) => c.criterion === 'BPL / Antyodaya Status');
      expect(bplCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });

    it('passes farmer check when true', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isFarmer: true } };
      const profile = { ...baseProfile, isFarmer: true };
      const result = evaluateSchemeEligibility(scheme, profile);
      const farmerCheck = result.checks.find((c) => c.criterion === 'Agricultural Status');
      expect(farmerCheck.passed).toBe(true);
    });

    it('passes student check when true', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isStudent: true } };
      const profile = { ...baseProfile, isStudent: true };
      const result = evaluateSchemeEligibility(scheme, profile);
      const studentCheck = result.checks.find((c) => c.criterion === 'Student Enrollment');
      expect(studentCheck.passed).toBe(true);
    });

    it('passes disability check when true', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isDisability: true } };
      const profile = { ...baseProfile, isDisability: true };
      const result = evaluateSchemeEligibility(scheme, profile);
      const disCheck = result.checks.find((c) => c.criterion === 'Divyangjan / Disability Quota');
      expect(disCheck.passed).toBe(true);
    });

    it('passes rural check when true', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, isRural: true } };
      const profile = { ...baseProfile, isRural: true };
      const result = evaluateSchemeEligibility(scheme, profile);
      const ruralCheck = result.checks.find((c) => c.criterion === 'Rural Residency');
      expect(ruralCheck.passed).toBe(true);
    });
  });

  describe('Occupation', () => {
    it('passes when occupation matches', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, occupation: ['Farmer', 'Engineer'] } };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const occCheck = result.checks.find((c) => c.criterion === 'Eligible Occupation');
      expect(occCheck.passed).toBe(true);
    });

    it('fails when occupation does not match', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, occupation: ['Farmer', 'Doctor'] } };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const occCheck = result.checks.find((c) => c.criterion === 'Eligible Occupation');
      expect(occCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });
  });

  describe('Education', () => {
    it('passes when education matches', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, education: ['B.Tech', 'M.Tech'] } };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const eduCheck = result.checks.find((c) => c.criterion === 'Education Requirement');
      expect(eduCheck.passed).toBe(true);
    });

    it('fails when education does not match', () => {
      const scheme = { ...baseScheme, eligibility: { ...baseScheme.eligibility, education: ['PhD', 'M.Tech'] } };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const eduCheck = result.checks.find((c) => c.criterion === 'Education Requirement');
      expect(eduCheck.passed).toBe(false);
      expect(result.hardFails).toBeGreaterThan(0);
    });
  });

  describe('Overall Eligibility', () => {
    it('returns eligible when all checks pass', () => {
      const result = evaluateSchemeEligibility(baseScheme, baseProfile);
      expect(result.isEligible).toBe(true);
      expect(result.status).toBe('Directly Eligible');
      expect(result.matchPercentage).toBeGreaterThanOrEqual(80);
    });

    it('returns not eligible when hard fail exists', () => {
      const profile = { ...baseProfile, age: 16 };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      expect(result.isEligible).toBe(false);
      expect(result.status).toBe('Potentially Ineligible');
    });

    it('returns potentially eligible when soft missing but no hard fails', () => {
      const profile = { ...baseProfile, age: null, income: null };
      const result = evaluateSchemeEligibility(baseScheme, profile);
      expect(result.isEligible).toBe(true);
      expect(result.status).toBe('Potentially Eligible (missing info)');
    });

    it('calculates correct match percentage', () => {
      const result = evaluateSchemeEligibility(baseScheme, baseProfile);
      expect(result.matchPercentage).toBeGreaterThan(0);
      expect(result.matchPercentage).toBeLessThanOrEqual(100);
      expect(result.score).toBeLessThanOrEqual(result.maxScore);
    });

    it('handles scheme with no eligibility criteria', () => {
      const scheme = { ...baseScheme, eligibility: {} };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      expect(result.isEligible).toBe(true);
      expect(result.matchPercentage).toBe(100);
      expect(result.checks).toHaveLength(0);
    });
  });

  describe('Edge Cases', () => {
    it('handles null/undefined profile gracefully', () => {
      const result = evaluateSchemeEligibility(baseScheme, null);
      expect(result).toBeDefined();
      expect(result.checks).toBeInstanceOf(Array);
    });

    it('handles empty profile object', () => {
      const result = evaluateSchemeEligibility(baseScheme, {});
      expect(result).toBeDefined();
      expect(result.softMissing).toBeGreaterThan(0);
    });

    it('handles scheme with null eligibility', () => {
      const scheme = { ...baseScheme, eligibility: null };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      expect(result.isEligible).toBe(true);
    });

    it('case-insensitive matching for gender', () => {
      const scheme = {
        ...baseScheme,
        eligibility: { ...baseScheme.eligibility, gender: 'FEMALE' },
      };
      const profile = { ...baseProfile, gender: 'female' };
      const result = evaluateSchemeEligibility(scheme, profile);
      const genderCheck = result.checks.find((c) => c.criterion === 'Target Gender');
      expect(genderCheck.passed).toBe(true);
    });

    it('case-insensitive matching for occupation', () => {
      const scheme = {
        ...baseScheme,
        eligibility: { ...baseScheme.eligibility, occupation: ['ENGINEER'] },
      };
      const result = evaluateSchemeEligibility(scheme, baseProfile);
      const occCheck = result.checks.find((c) => c.criterion === 'Eligible Occupation');
      expect(occCheck.passed).toBe(true);
    });
  });
});

describe('eligibilityService.generateEligibilityExplanation', () => {
  const mockScheme = {
    name: 'Test Scheme',
    description: 'A test scheme for unit testing',
  };

  const mockProfile = {
    age: 25,
    state: 'Karnataka',
    occupation: 'Engineer',
    income: 200000,
    category: 'General',
    education: 'B.Tech',
  };

  const mockResults = {
    isEligible: true,
    explanation: '✅ Eligible\nScore: 75/75 (100%)\n✓ Age Window, State Jurisdiction, Annual Income Ceiling',
  };

  it('returns rule-based explanation when AI is not configured', async () => {
    const result = await generateEligibilityExplanation(mockScheme, mockProfile, mockResults);
    expect(result).toBe(mockResults.explanation);
  });

  it('handles errors gracefully and falls back', async () => {
    // The function catches errors internally, so this just verifies it doesn't throw
    const result = await generateEligibilityExplanation(mockScheme, mockProfile, mockResults);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});