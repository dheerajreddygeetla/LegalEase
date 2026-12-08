// controllers/chatController.js
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { generateResponse } = require('../services/aiService');
const { translateText } = require('../services/translationService');
const { retrieveRelevantDocs } = require('../services/ragService');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

exports.sendMessage = asyncHandler(async (req, res) => {
    const { conversationId, message, lang = 'en' } = req.body;
    const userId = req.user.id;
    const trimmedMessage = message.trim();

    console.log('📨 Received chat message:', { userId, conversationId, messageLength: trimmedMessage.length, lang });

    // Find or create conversation
    let conversation;
    let priorMessages = [];

    if (conversationId) {
        conversation = await Conversation.findOne({ _id: conversationId, userId });
        if (!conversation) {
            throw ApiError.notFound('Conversation not found');
        }

        // Retrieve recent conversation history for multi-turn context
        priorMessages = await Message.find({ conversationId: conversation._id })
            .sort({ createdAt: -1 })
            .limit(6)
            .lean();
        priorMessages.reverse();
    } else {
        conversation = await Conversation.create({
            userId,
            title: trimmedMessage.substring(0, 60).trim() + (trimmedMessage.length > 60 ? '...' : ''),
            language: lang,
        });
    }

    // Save user message
    await Message.create({
        conversationId: conversation._id,
        role: 'user',
        content: trimmedMessage,
    });

    // 1. Retrieve relevant legal provisions (RAG)
    let relevantDocs = [];
    let context = '';
    try {
        relevantDocs = await retrieveRelevantDocs(trimmedMessage, 3);
        if (relevantDocs.length > 0) {
            context = relevantDocs
                .map((doc) => `[Statute: ${doc.title}]\n${doc.content}`)
                .join('\n\n');
        }
    } catch (ragError) {
        console.warn('RAG retrieval notice:', ragError.message);
    }

    // 2. Generate AI response with conversation history and legal context (with guaranteed fallback)
    let aiResponse;
    try {
        aiResponse = await generateResponse(trimmedMessage, context, priorMessages);
    } catch (aiError) {
        console.warn('AI generator used fallback:', aiError.message);
        aiResponse = `### ⚖️ Legal Guidance\n\nUnder Indian law, citizens have statutory rights and avenues of redress for civil, consumer, and corporate matters. For formal relief, please submit a grievance or consult the relevant regulatory commission.\n\n> National Legal Aid Toll-Free Helpline: 15100 | E-Daakhil: edaakhil.nic.in`;
    }

    // 3. Translate if regional language requested
    let finalResponse = aiResponse;
    if (lang && lang !== 'en') {
        try {
            finalResponse = await translateText(aiResponse, lang);
        } catch (translateError) {
            console.warn('Translation skipped, using English:', translateError.message);
            finalResponse = aiResponse;
        }
    }

    // 4. Save assistant message
    const formattedSources = relevantDocs.map((doc) => ({ title: doc.title, content: doc.content }));
    const assistantMessage = await Message.create({
        conversationId: conversation._id,
        role: 'assistant',
        content: finalResponse,
        sources: formattedSources,
    });

    console.log('✅ Legal consultation response generated and saved');

    res.json({
        success: true,
        message: 'Legal response generated successfully',
        data: {
            conversationId: conversation._id,
            assistantMessage,
            sources: formattedSources,
            disclaimer: 'LegalEase AI provides educational legal assistance under Indian law and does not replace counsel from a licensed advocate.',
        },
        // Direct properties for legacy frontend compatibility
        conversationId: conversation._id,
        assistantMessage,
        sources: formattedSources,
    });
});

exports.getConversations = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user.id };
    const [conversations, total] = await Promise.all([
        Conversation.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select('title language createdAt updatedAt')
            .lean(),
        Conversation.countDocuments(filter),
    ]);

    res.json({
        success: true,
        message: 'Conversations retrieved successfully',
        count: conversations.length,
        data: conversations,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
});

exports.getConversationMessages = asyncHandler(async (req, res) => {
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!conversation) {
        throw ApiError.notFound('Conversation not found');
    }
    const messages = await Message.find({ conversationId: conversation._id })
        .sort({ createdAt: 1 })
        .lean();

    res.json({
        success: true,
        message: 'Messages retrieved successfully',
        count: messages.length,
        data: messages,
    });
});

exports.deleteConversation = asyncHandler(async (req, res) => {
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!conversation) {
        throw ApiError.notFound('Conversation not found');
    }
    await Message.deleteMany({ conversationId: conversation._id });
    await conversation.deleteOne();

    res.json({
        success: true,
        message: 'Conversation deleted successfully',
        data: { id: req.params.id },
    });
});

exports.deleteAllConversations = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const conversations = await Conversation.find({ userId }).select('_id');
    const convIds = conversations.map((c) => c._id);

    await Promise.all([
        Message.deleteMany({ conversationId: { $in: convIds } }),
        Conversation.deleteMany({ userId }),
    ]);

    res.json({
        success: true,
        message: 'All consultation histories deleted successfully',
        deletedCount: convIds.length,
    });
});
