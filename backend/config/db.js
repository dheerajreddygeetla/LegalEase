const mongoose = require('mongoose');
const env = require('./env');

// Masks credentials in a Mongo connection string before it is ever logged,
// e.g. mongodb+srv://user:pass@host/db -> mongodb+srv://***:***@host/db
function maskUri(uri) {
    try {
        return uri.replace(/\/\/([^:/?#]+):([^@/?#]+)@/, '//***:***@');
    } catch (_) {
        return '[unparseable URI]';
    }
}

mongoose.set('strictQuery', true);

let isConnecting = false;
let retryTimer = null;

const connectDB = async (retryCount = 0) => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }
    if (isConnecting) {
        return;
    }

    isConnecting = true;
    const uri = env.MONGODB_URI;
    console.log(`🔌 Connecting to MongoDB at ${maskUri(uri)} ...`);

    try {
        const conn = await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 8000,
            connectTimeoutMS: 10000,
        });
        isConnecting = false;
        console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
    } catch (err) {
        isConnecting = false;
        console.error(`❌ MongoDB connection attempt failed: ${err.message}`);
        
        // Auto-retry in background rather than killing the server
        const delay = Math.min(30000, 2000 * Math.pow(1.5, Math.min(retryCount, 5)));
        console.warn(`⏳ Will retry connecting to MongoDB in ${Math.round(delay / 1000)}s...`);
        
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
            connectDB(retryCount + 1).catch(() => {});
        }, delay);
        
        // Do not crash the entire server process so that HTTP health endpoints remain responsive
        return null;
    }
};

mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB runtime error:', err.message);
});

mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ MongoDB disconnected.');
});

mongoose.connection.on('reconnected', () => {
    console.log('✅ MongoDB reconnected.');
});

const disconnectDB = async () => {
    if (retryTimer) clearTimeout(retryTimer);
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
    }
};

const isDbReady = () => mongoose.connection.readyState === 1;

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
module.exports.isDbReady = isDbReady;

