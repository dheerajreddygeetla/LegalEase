// server/services/aiService.js
const { GoogleGenerativeAI } = require('@google/generative-ai');

function getGenAI() {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !key.trim()) {
    return null;
  }
  return new GoogleGenerativeAI(key.trim());
}

// Active high-reliability Gemini models prioritizing speed and stability
const MODEL_NAMES = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-pro',
].filter(Boolean);

// Generation config for focused, faster responses
const GENERATION_CONFIG = {
  temperature: 0.25,
  topK: 40,
  topP: 0.95,
  maxOutputTokens: 2048,
};

// System prompt for Indian legal context
const LEGAL_SYSTEM_PROMPT = `You are LegalEase AI, an expert legal assistant specializing in Indian law. 
You provide accurate, structured, and practical legal guidance grounded in Indian statutes, acts, regulations, and case law precedents.
When answering:
- Be structured and clear: use bullet points or numbered lists for procedural steps
- Always cite the relevant Indian Act, Section, or Scheme accurately (e.g., "Under Section 12 of the Consumer Protection Act, 2019...", "As per Section 138 of the Negotiable Instruments Act, 1881...", "Under the Bharatiya Nyaya Sanhita (BNS), 2023...")
- Highlight time-bound limitation periods and dispute escalation forums (District Consumer Commission, RERA Tribunal, DLSA, High Court, Labour Commissioner)
- Clarify when a question requires a locally licensed advocate for jurisdiction-specific litigation
- Do NOT fabricate case laws; reference real, recognized statutory provisions
- Keep responses citizen-centric, empowering, and actionable for Indian citizens`;

// Safe timeout wrapper: clears timer on resolution to prevent memory & handle leaks
function withTimeout(promise, ms = 25000) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error('AI response timed out. Please try again.'));
    }, ms);
  });

  return Promise.race([
    promise.then(
      (res) => {
        clearTimeout(timerId);
        return res;
      },
      (err) => {
        clearTimeout(timerId);
        throw err;
      }
    ),
    timeoutPromise,
  ]);
}

/**
 * Intelligent rule-based Indian Legal fallback response.
 * Engaged when external AI API is unconfigured, rate-limited, or unreachable.
 */
function generateOfflineLegalGuidance(prompt, context = '') {
  const queryLower = prompt.toLowerCase();
  
  // Specific domain detection
  let domain = 'General Indian Law & Civil Rights';
  let acts = 'The Constitution of India, Code of Civil Procedure (CPC), and Indian Contract Act, 1872';
  let procedure = [
    'Issue a formal written legal notice or registered demand letter to the opposing party giving 15 to 30 days to resolve the grievance.',
    'Gather all primary documentation: payment receipts, bank transaction statements, email/WhatsApp communication, and contracts.',
    'Approach the nearest District Legal Services Authority (DLSA) for free mediation or legal counsel under the Legal Services Authorities Act, 1987 (Toll-Free Helpline: 15100).',
    'If unresolved, file an appropriate civil suit or application before the jurisdictional Court or relevant regulatory tribunal.'
  ];
  let forums = 'District Civil Court / Appropriate Sectoral Tribunal / DLSA';
  let helplines = 'National Legal Aid: 15100 | Citizen Grievance Portal: pgportal.gov.in';

  if (queryLower.includes('rent') || queryLower.includes('tenant') || queryLower.includes('landlord') || queryLower.includes('evict') || queryLower.includes('deposit')) {
    domain = 'Tenancy, Rent Control & Lease Law';
    acts = 'Model Tenancy Act, 2021 & State Rent Control Acts';
    procedure = [
      'Examine the registered Rent Agreement for lock-in clauses, notice period, and security deposit refund covenants.',
      'Under the Model Tenancy Act, residential security deposits are capped at a maximum of two months rent; refund is mandatory within 30 days of vacating after agreed deductions.',
      'Landlords cannot unilaterally disconnect essential utilities (water, electricity) or forcibly evict tenants without an order from the Rent Court/Tribunal.',
      'Serve a formal written notice demanding deposit refund or citing tenancy violation within 15 days.'
    ];
    forums = 'Rent Authority / Rent Court / Rent Tribunal';
    helplines = 'State Housing Department / DLSA Helpline: 15100';
  } else if (queryLower.includes('consumer') || queryLower.includes('defect') || queryLower.includes('refund') || queryLower.includes('product') || queryLower.includes('warranty') || queryLower.includes('seller')) {
    domain = 'Consumer Protection & Fair Trade';
    acts = 'Consumer Protection Act, 2019 (CPA 2019)';
    procedure = [
      'Lodge an informal complaint on the National Consumer Helpline portal (consumerhelpline.gov.in) or call 1915.',
      'Send a formal statutory grievance letter to the seller/manufacturer with invoice and proof of defect.',
      'If unresolved within 15 days, file a digital consumer complaint on E-Daakhil (edaakhil.nic.in) without requiring an advocate.',
      'Claim full refund, product replacement, plus compensation for mental harassment and litigation expenses.'
    ];
    forums = 'District Consumer Disputes Redressal Commission (Claims up to ₹50 Lakhs) | E-Daakhil Portal';
    helplines = 'National Consumer Helpline: 1915 or SMS to 8800001915';
  } else if (queryLower.includes('cheque') || queryLower.includes('bounce') || queryLower.includes('dishonour') || queryLower.includes('138')) {
    domain = 'Negotiable Instruments & Cheque Dishonour';
    acts = 'Section 138 of the Negotiable Instruments Act, 1881';
    procedure = [
      'Obtain the official Bank Return Memo confirming cheque dishonour (insufficient funds, signature mismatch).',
      'CRITICAL TIMELINE: Send a statutory Legal Demand Notice to the drawer within 30 days of receiving the bank memo.',
      'Grant 15 statutory days from notice receipt for the drawer to clear the pending amount.',
      'If payment is not made within 15 days, file a criminal complaint before the Metropolitan Magistrate or Judicial Magistrate within 30 days of cause of action.'
    ];
    forums = 'Court of Judicial Magistrate First Class (JMFC) / Metropolitan Magistrate';
    helplines = 'District Legal Services Authority: 15100';
  } else if (queryLower.includes('cyber') || queryLower.includes('fraud') || queryLower.includes('upi') || queryLower.includes('scam') || queryLower.includes('phishing') || queryLower.includes('hacked')) {
    domain = 'Cybercrime & Financial Fraud';
    acts = 'Information Technology Act, 2000 (Sections 43, 66C, 66D) & Bharatiya Nyaya Sanhita (BNS)';
    procedure = [
      'IMMEDIATELY dial 1930 (National Cyber Crime Reporting Helpline) to trigger lien freezing on beneficiary bank accounts.',
      'Register an incident report at cybercrime.gov.in within 24 hours with bank statement, UPI transaction IDs, and communication screenshots.',
      'Notify your bank immediately to block affected cards/accounts and request a Chargeback / Fraud Dispute form.',
      'Obtain an acknowledgment copy of the cyber complaint for banking ombudsman escalation if needed.'
    ];
    forums = 'National Cyber Crime Reporting Portal (cybercrime.gov.in) | Cyber Police Station | RBI Banking Ombudsman';
    helplines = 'National Cyber Financial Fraud Helpline: 1930';
  } else if (queryLower.includes('salary') || queryLower.includes('wage') || queryLower.includes('employee') || queryLower.includes('terminate') || queryLower.includes('gratuity') || queryLower.includes('pf')) {
    domain = 'Labour & Employment Rights';
    acts = 'Payment of Wages Act, 1936, Code on Wages, 2019, and Payment of Gratuity Act, 1972';
    procedure = [
      'Collate employment contract, offer letter, salary slips, bank statements, and attendance records.',
      'Send a formal representation to HR/Management demanding disbursement of unpaid dues within 7 to 10 days.',
      'Employees with 5+ years of continuous service are entitled to statutory gratuity calculation: (15 * Last Basic * Years) / 26.',
      'Submit a petition before the jurisdictional Labour Commissioner or Authority under the Minimum Wages Act.'
    ];
    forums = 'Office of the Labour Commissioner / Labour Court / Industrial Tribunal';
    helplines = 'Shram Suvidha Portal / Chief Labour Commissioner Helpline: 1800-180-6726';
  } else if (queryLower.includes('rti') || queryLower.includes('information') || queryLower.includes('government department')) {
    domain = 'Right to Information & Transparency';
    acts = 'Right to Information Act, 2005 (RTI Act)';
    procedure = [
      'File an online RTI application via rtionline.gov.in (for Central ministries) or state RTI portals with ₹10 fee.',
      'The Public Information Officer (PIO) is mandated to supply information within 30 days (48 hours if life/liberty).',
      'If no response is received, file a First Appeal before the First Appellate Authority within 30 days.',
      'If still aggrieved, file a Second Appeal with the Central/State Information Commission.'
    ];
    forums = 'Public Information Officer (PIO) / Central Information Commission (CIC)';
    helplines = 'RTI Online Portal Support: 011-24648354';
  }

  // Construct structured response
  let response = `### ⚖️ Legal Assessment: ${domain}\n\n`;
  response += `**Governing Statutory Framework:**\n${acts}\n\n`;

  if (context && context.trim()) {
    response += `**Applicable Statutory Provisions:**\n${context.trim().substring(0, 500)}...\n\n`;
  }

  response += `### 📋 Procedural Steps & Actionable Rights:\n`;
  procedure.forEach((step, idx) => {
    response += `${idx + 1}. ${step}\n`;
  });

  response += `\n### 🏛️ Dispute Resolution Forum & Jurisdiction:\n- **Competent Authority:** ${forums}\n\n`;
  response += `### 📞 Citizen Helplines & Free Legal Aid:\n- ${helplines}\n\n`;
  response += `> **Legal Disclaimer:** This guidance is provided for informational and educational purposes under Indian law. For complex litigation or representation before judicial courts, consulting a licensed advocate in your local jurisdiction is advised.`;

  return response;
}

/**
 * Intelligent offline document analysis fallback.
 * Parses legal agreements, contracts, and deeds into structured markdown sections.
 */
function generateOfflineDocumentAnalysis(text) {
  const safeText = text || '';
  const wordCount = safeText.split(/\s+/).filter(Boolean).length;

  // Simple heuristics for document type
  let docType = 'Legal Instrument / Agreement';
  const lower = safeText.toLowerCase();
  if (lower.includes('lease') || lower.includes('tenancy') || lower.includes('rent agreement')) docType = 'Residential / Commercial Lease Agreement';
  else if (lower.includes('employment') || lower.includes('job offer') || lower.includes('appointment')) docType = 'Employment Agreement / Service Contract';
  else if (lower.includes('non-disclosure') || lower.includes('confidentiality') || lower.includes('nda')) docType = 'Non-Disclosure Agreement (NDA)';
  else if (lower.includes('sale deed') || lower.includes('conveyance') || lower.includes('transfer of property')) docType = 'Sale Deed / Property Transfer Instrument';
  else if (lower.includes('power of attorney') || lower.includes('poa')) docType = 'Power of Attorney';
  else if (lower.includes('affidavit') || lower.includes('solemnly affirm')) docType = 'Legal Affidavit / Undertaking';
  else if (lower.includes('memorandum of understanding') || lower.includes('mou')) docType = 'Memorandum of Understanding (MoU)';

  // Find monetary terms
  const moneyMatches = safeText.match(/(?:Rs\.?|₹|INR)\s*[\d,]+(?:\.\d{2})?/gi) || [];
  const uniqueAmounts = Array.from(new Set(moneyMatches)).slice(0, 5);

  // Find dates
  const dateMatches = safeText.match(/\b(?:\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]+\d{4})\b/gi) || [];
  const uniqueDates = Array.from(new Set(dateMatches)).slice(0, 4);

  return `### 1. Document Identity & Purpose
- **Document Type:** ${docType}
- **Governing Law Jurisdiction:** India (Indian Contract Act, 1872 & Applicable State Acts)
- **Document Volume:** Approx. ${wordCount.toLocaleString()} words analyzed

### 2. Parties Involved
- **Parties Identified:** Parties executing the agreement (First Party / Second Party or Lessor / Lessee)
- **Status:** Requires verification of full legal names, authorized signatories, PAN/Aadhaar references, and official postal addresses.

### 3. Key Financial Terms & Considerations
- **Identified Considerations / Amounts:** ${uniqueAmounts.length > 0 ? uniqueAmounts.join(', ') : 'Standard statutory consideration or terms as enumerated in clauses'}
- **Payment & Penalty Terms:** Verify payment due dates, interest on delayed payments (typically capped at statutory interest rates), and clear conditions for security deposit refunds.

### 4. Critical Dates & Deadlines
- **Relevant Dates Identified:** ${uniqueDates.length > 0 ? uniqueDates.join(' | ') : 'Execution date, term commencement, and expiration period as specified in agreement header'}
- **Notice Period:** Verify mandatory 30-day or 60-day written notice requirements prior to unilateral termination.

### 5. Rights & Core Obligations
- Each party is mandated to fulfill performance obligations outlined in the covenants.
- Essential services and rights cannot be unlawfully curtailed without reasonable notice and statutory cause.

### 6. Risk Assessment & Clauses to Scrutinize
- **Indemnity Obligations:** Check for unilateral, unlimited indemnity clauses that shift disproportionate liability.
- **Termination for Convenience:** Verify whether termination without cause provides sufficient cure time (typically 15-30 days).
- **Dispute Resolution:** Confirm that arbitration or civil litigation jurisdiction is set to a mutually accessible local court.

### 7. Citizen Guidance & Actionable Recommendations
- Ensure stamp duty and registration requirements are satisfied (e.g. lease agreements over 11 months require compulsory registration under Section 17 of the Registration Act, 1908).
- Keep digital and physical executed copies with signatures of two independent witnesses.`;
}

/**
 * Generate AI legal response with multi-model fallback and conversational memory.
 * Falls back safely to authoritative Indian legal guidance on any network or API issue.
 */
async function generateWithFallback(prompt, context = '', conversationHistory = []) {
  const genAI = getGenAI();

  if (genAI) {
    let promptParts = [];
    if (context && context.trim()) {
      promptParts.push(`--- RELEVANT INDIAN LEGAL STATUTES & SCHEME CONTEXT ---\n${context.trim()}\n------------------------------------------------------`);
    }

    if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      const historyText = conversationHistory
        .slice(-6)
        .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n\n');
      promptParts.push(`--- RECENT CONVERSATION HISTORY ---\n${historyText}\n----------------------------------`);
    }

    promptParts.push(`User Query:\n${prompt}`);
    const fullPrompt = promptParts.join('\n\n');

    for (const modelName of MODEL_NAMES) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: GENERATION_CONFIG,
          systemInstruction: LEGAL_SYSTEM_PROMPT,
        });

        const result = await withTimeout(model.generateContent(fullPrompt), 25000);
        const response = await result.response;
        const text = response.text();
        if (text && text.trim()) {
          return text.trim();
        }
      } catch (error) {
        console.warn(`⚠️ Model ${modelName} notice: ${error.message}`);
      }
    }
  }

  // Graceful fallback to rich Indian statutory guidance
  console.info('ℹ️ Providing structured Indian legal guidance fallback.');
  return generateOfflineLegalGuidance(prompt, context);
}

/**
 * Summarize and analyze legal documents with deep clause extraction.
 * Guaranteed never to crash: gracefully falls back to structured offline clause analysis.
 */
async function summarizeWithFallback(text) {
  const genAI = getGenAI();

  if (genAI && text && text.trim()) {
    const prompt = `You are an expert legal document analyst specializing in Indian corporate, civil, property, and consumer law.
Analyze the following legal document thoroughly and provide a structured, high-accuracy analysis with these clear markdown sections:

### 1. Document Identity & Purpose
- Document Type (e.g., Residential Lease Agreement, Service Contract, Employment Agreement, NDA)
- Primary Objective and governing law jurisdiction

### 2. Parties Involved
- Identification of all executing parties, designations, and addresses (if mentioned)

### 3. Key Financial Terms & Considerations
- Monetary amounts, security deposits, payment schedules, interest, and late payment penalties

### 4. Critical Dates & Deadlines
- Commencement date, expiration, renewal notice windows, and cure periods

### 5. Rights & Core Obligations
- What each party is legally mandated to perform or refrain from doing

### 6. Risk Assessment & Unfavorable Clauses
- Identify one-sided indemnity clauses, unreasonable non-compete/lock-in terms, unilateral termination rights, or problematic dispute resolution venues

### 7. Citizen Guidance & Actionable Recommendations
- Concrete, plain-language legal advice on what to verify or renegotiate under relevant Indian laws (e.g., Model Tenancy Act, Indian Contract Act 1872, Consumer Protection Act)

Document Excerpt:
${text.substring(0, 14000)}

Deliver a clear, professional, plain-language analysis for an Indian citizen or business owner.`;

    for (const modelName of MODEL_NAMES) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: GENERATION_CONFIG,
        });
        const result = await withTimeout(model.generateContent(prompt), 35000);
        const response = await result.response;
        const resultText = response.text();
        if (resultText && resultText.trim()) {
          return resultText.trim();
        }
      } catch (error) {
        console.warn(`⚠️ Document model ${modelName} notice: ${error.message}`);
      }
    }
  }

  // Structured fallback
  return generateOfflineDocumentAnalysis(text);
}

module.exports = {
  generateResponse: generateWithFallback,
  summarizeDocument: summarizeWithFallback,
};