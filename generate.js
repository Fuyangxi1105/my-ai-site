const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'db.json');
function readDB() {
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
}
function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
}

function generateRandomKey(length = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

module.exports = (req, res) => {
    const { action, type, key } = req.query;
    const db = readDB();

    if (action === 'create' && type) {
        let expiresAt = null;
        const now = new Date();
        
        switch (type) {
            case 'day': expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); break;
            case 'week': expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); break;
            case 'month': expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); break;
            case 'season': expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); break;
            case 'permanent': expiresAt = null; break;
            default: return res.status(400).json({ success: false, message: '无效的卡密类型' });
        }

        const newKey = `${type}-${generateRandomKey()}`;
        db.keys.push({
            key: newKey,
            type: type,
            createdAt: now.toISOString(),
            expiresAt: expiresAt ? expiresAt.toISOString() : null,
            used: false
        });

        writeDB(db);
        return res.status(200).json({ success: true, key: newKey });
    }

    if (action === 'verify' && key) {
        const foundKey = db.keys.find(k => k.key === key);
        
        if (!foundKey) {
            return res.status(404).json({ valid: false, message: '卡密不存在' });
        }
        
        if (foundKey.expiresAt && new Date(foundKey.expiresAt) < new Date()) {
            return res.status(403).json({ valid: false, message: '卡密已过期' });
        }

        return res.status(200).json({
            valid: true,
            config: {
                name: process.env.AI_DEFAULT_NAME || "热心助手",
                avatar: process.env.AI_DEFAULT_AVATAR || "https://placehold.co/100x100/3B82F6/white?text=AI",
                prompt: process.env.AI_DEFAULT_PROMPT || "你是一个热心、专业的AI助手，请耐心回答用户的问题。"
            }
        });
    }

    if (action === 'list') {
        return res.status(200).json({ cards: db.keys });
    }

    res.status(400).json({ message: '未知操作' });
};