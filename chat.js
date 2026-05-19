// 这是专门负责和大模型（豆包）对话的后端代码
module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { message, config } = req.body;
        const API_KEY = process.env.DOUBAO_API_KEY;
        const ENDPOINT_ID = process.env.DOUBAO_ENDPOINT_ID;

        if (!API_KEY || !ENDPOINT_ID) {
            return res.status(500).json({ reply: '管理员还未配置豆包API密钥，请稍后再试。' });
        }

        const response = await fetch("https://ark.cn-beijing.volces.com/api/v3/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: ENDPOINT_ID,
                messages: [
                    {
                        role: "system",
                        content: config.prompt 
                    },
                    {
                        role: "user",
                        content: message
                    }
                ]
            })
        });

        const data = await response.json();

        if (data.choices && data.choices.length > 0) {
            const aiReply = data.choices[0].message.content;
            return res.status(200).json({ reply: aiReply });
        } else {
            console.error("豆包API返回错误:", data);
            return res.status(500).json({ reply: `AI回复出错：${data.error.message || '未知错误'}` });
        }

    } catch (error) {
        console.error("云函数执行错误:", error);
        return res.status(500).json({ reply: '服务器内部错误，请稍后再试。' });
    }
};