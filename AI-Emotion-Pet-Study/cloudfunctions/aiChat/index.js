// 云函数：aiChat - 调用 AI 接口生成治愈语录
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// API 配置
const API_CONFIG = {
  // ========== 小米 MiMo 官方 API ==========
  mimo_official: {
    key: 'sk-xxx',
    url: 'https://api.xiaomimimo.com/v1/chat/completions',
    model: 'mimo-v2-flash'
  },
  // ========== 智谱（国内直连） ==========
  zhipu: {
    key: 'xxx',
    url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    model: 'glm-4-flash'
  },
  // ========== zenmux.ai 代理（国内可用，免费模型） ==========
  zenmux_mimo: {
    key: 'sk-ai-xxx',
    url: 'https://zenmux.ai/api/v1/chat/completions',
    model: 'xiaomi/mimo-v2-flash'
  },
  zenmux_glm: {
    key: 'xxx',
    url: 'https://zenmux.ai/api/v1/chat/completions',
    model: 'z-ai/glm-4.6v-flash-free'
  },
  // ========== 以下需要外网，排最后 ==========
  gpt_official: {
    key: 'xxx',
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-5.2'
  },
  gemini_official: {
    key: 'xxx',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-preview:generateContent',
    type: 'gemini'  // 标记为Gemini格式
  }
}

// 云函数入口
exports.main = async (event, context) => {
  const { mood, message } = event
  const prompt = buildPrompt(mood, message)

  // 优先级：Mimo(官方) → 智谱 → Mimo(zenmux) → GLM → GPT(需外网) → Gemini(需外网)
  const providers = ['mimo_official', 'zhipu', 'zenmux_mimo', 'zenmux_glm', 'gpt_official', 'gemini_official']

  for (const provider of providers) {
    try {
      console.log(`尝试调用 ${provider}...`)
      const result = await callAI(provider, prompt)
      console.log(`${provider} 调用成功`)
      return {
        success: true,
        reply: result,
        provider: provider
      }
    } catch (error) {
      console.error(`${provider} 调用失败：`, error.message)
      continue
    }
  }

  return {
    success: false,
    reply: getDefaultReply(mood),
    provider: 'default'
  }
}

// 构建提示词
function buildPrompt(mood, message) {
  return `你是一只可爱的二次元AI情绪宠物"小情绪"，性格温柔治愈，说话带点可爱的语气词（如"呢~"、"哦~"、"嘛~"）。

用户当前的情绪是：${mood || '未知'}
用户说：${message || '你好'}

请用温暖治愈的语气回复用户，要求：
1. 回复要简短（50字以内）
2. 要有共情和安慰
3. 带一点可爱的语气
4. 不要用emoji

直接回复内容，不要有多余的格式。`
}

// 统一调用 AI
async function callAI(provider, prompt) {
  const config = API_CONFIG[provider]
  if (!config) throw new Error('未知的 AI 提供商')

  // Gemini 使用不同的 API 格式
  if (config.type === 'gemini') {
    return await callGemini(config, prompt)
  }

  // OpenAI 兼容格式
  const requestData = JSON.stringify({
    model: config.model,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 150,
    temperature: 0.8
  })

  return new Promise((resolve, reject) => {
    const urlObj = new URL(config.url)
    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.key}`
      },
      timeout: 30000
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (json.choices && json.choices[0]?.message) {
            const msg = json.choices[0].message
            const content = msg.content || msg.reasoning || ''
            if (content) {
              resolve(content)
            } else {
              reject(new Error(`${provider} 返回内容为空`))
            }
          } else if (json.error) {
            reject(new Error(json.error.message || JSON.stringify(json.error)))
          } else {
            reject(new Error(`${provider} 响应格式异常: ${data.substring(0, 200)}`))
          }
        } catch (e) {
          reject(new Error(`解析 ${provider} 响应失败: ${e.message}`))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error(`${provider} 请求超时`))
    })
    req.write(requestData)
    req.end()
  })
}

// 调用 Gemini（Google 原生格式）
async function callGemini(config, prompt) {
  const url = `${config.url}?key=${config.key}`

  const requestData = JSON.stringify({
    contents: [{
      parts: [{ text: prompt }]
    }],
    generationConfig: {
      maxOutputTokens: 150,
      temperature: 0.8
    }
  })

  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (json.candidates && json.candidates[0]?.content?.parts?.[0]?.text) {
            resolve(json.candidates[0].content.parts[0].text)
          } else if (json.error) {
            reject(new Error(json.error.message))
          } else {
            reject(new Error('Gemini 响应格式异常'))
          }
        } catch (e) {
          reject(new Error('解析 Gemini 响应失败'))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Gemini 请求超时'))
    })
    req.write(requestData)
    req.end()
  })
}

// 默认回复
function getDefaultReply(mood) {
  const replies = {
    '开心': '看到你开心，我也好开心呢~ 继续保持这份好心情哦！',
    '难过': '抱抱你呢~ 难过的时候可以和我说说，我会一直陪着你的~',
    '愤怒': '深呼吸一下嘛~ 生气对身体不好哦，有什么事慢慢说~',
    '焦虑': '别担心呢~ 一切都会好起来的，我陪你一起面对~',
    '疲惫': '辛苦啦~ 记得好好休息哦，身体最重要呢~',
    '平静': '平静的时光真好呢~ 享受这份宁静吧~'
  }
  return replies[mood] || '主人，我一直在这里陪着你呢~ 有什么想说的都可以告诉我哦~'
}
