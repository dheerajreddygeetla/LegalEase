const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');

// pdf-parse version 1.1.1 exports a function directly
const pdfParse = require('pdf-parse');
const { extractTextFromImage } = require('./ragService');

/**
 * Extract text from a file based on its extension
 */
const extractTextFromFile = async (filePath, fileType) => {
    try {
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }
        const fileBuffer = fs.readFileSync(filePath);

        switch (fileType.toLowerCase()) {
            case 'pdf':
                return await extractFromPDF(fileBuffer);
            case 'docx':
                return await extractFromDOCX(fileBuffer);
            case 'txt':
                return extractFromTXT(fileBuffer);
            case 'png':
            case 'jpg':
            case 'jpeg':
            case 'tiff':
            case 'bmp':
            case 'webp':
                return await extractFromImage(fileBuffer);
            default:
                throw new Error(`Unsupported file type: ${fileType}`);
        }
    } catch (error) {
        console.error('Extraction Error:', error);
        throw new Error(`Failed to extract text: ${error.message}`);
    }
};

const extractFromPDF = async (buffer) => {
    try {
        const data = await pdfParse(buffer);

        // If extracted text is minimal, the PDF might be scanned/image-based
        // In production, you'd use pdf2pic or similar to extract images then OCR
        // For now, we return what we have and log a warning
        if (!data.text || data.text.trim().length < 100) {
            console.warn('⚠️ PDF appears to have minimal text content - may be scanned/image-based. Consider OCR processing.');
        }

        return data.text;
    } catch (error) {
        console.error('PDF Parse Error:', error);
        throw new Error(`PDF parsing failed: ${error.message}`);
    }
};

const extractFromDOCX = async (buffer) => {
    try {
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
    } catch (error) {
        console.error('DOCX Parse Error:', error);
        throw new Error(`DOCX parsing failed: ${error.message}`);
    }
};

const extractFromTXT = (buffer) => {
    return buffer.toString('utf-8');
};

const extractFromImage = async (buffer) => {
    try {
        const text = await extractTextFromImage(buffer);
        if (!text || text.trim().length === 0) {
            console.warn('⚠️ OCR returned no text from image');
        }
        return text;
    } catch (error) {
        console.error('Image OCR Error:', error);
        throw new Error(`Image OCR failed: ${error.message}`);
    }
};

module.exports = { extractTextFromFile };