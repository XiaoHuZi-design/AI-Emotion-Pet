// 云函数：aiImage - 调用 AI 生成宠物卡片图片
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// API 配置
const API_CONFIG = {
  // ========== 智谱 CogView（国内直连，免费额度） ==========
  zhipu_cogview: {
    key: 'xxx',
    url: 'https://open.bigmodel.cn/api/paas/v4/images/generations',
    model: 'cogview-3-flash'
  },
  // ========== 以下需要外网，排最后 ==========
  gemini_official: {
    key: 'xxx',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent',
    type: 'gemini'
  },
  gpt_dalle: {
    key: 'xxx',
    url: 'https://api.openai.com/v1/images/generations',
    model: 'dall-e-3',
    type: 'dalle'
  }
}

// 云函数入口
exports.main = async (event, context) => {
  const { mood, message } = event
  const prompt = buildImagePrompt(mood, message)

  // 优先级：智谱CogView(国内) → Gemini(需外网) → DALL-E(需外网)
  const providers = ['zhipu_cogview', 'gemini_official', 'gpt_dalle']

  for (const provider of providers) {
    try {
      console.log(`尝试调用 ${provider} 生图...`)
      const result = await generateImage(provider, prompt)
      console.log(`${provider} 生图成功`)
      return {
        success: true,
        imageData: result,
        provider: provider
      }
    } catch (error) {
      console.error(`${provider} 生图失败：`, error.message)
      continue
    }
  }

  return {
    success: false,
    error: '图片生成失败，请稍后重试~',
    provider: 'none'
  }
}

// 构建生图提示词
function buildImagePrompt(mood, message) {
  const moodStyles = {
    '开心': '明亮温暖的色调，阳光灿烂，鲜花盛开，快乐氛围',
    '难过': '柔和的蓝紫色调，细雨绵绵，治愈温馨的氛围',
    '愤怒': '红橙渐变色调，但依然可爱不吓人，嘟嘴表情',
    '焦虑': '淡紫色调，星空背景，宁静舒缓',
    '疲惫': '温暖的橙黄色调，夕阳余晖，慵懒舒适',
    '平静': '淡蓝绿色调，湖面倒影，禅意宁静'
  }

  const style = moodStyles[mood] || '粉色系，温馨可爱'

  return `一只可爱的二次元风格猫咪角色卡片：
- Q版大眼睛猫咪，表情展现"${mood}"的情绪
- 背景风格：${style}
- 日系动漫画风，柔和粉彩配色
- 装饰元素：星星、爱心、花朵
- 正方形构图，干净整洁
- 治愈温馨的整体氛围
- 不要包含任何文字`
}

// 统一调用生图
async function generateImage(provider, prompt) {
  const config = API_CONFIG[provider]
  if (!config) throw new Error('未知的生图提供商')

  if (config.type === 'gemini') {
    return await callGeminiImage(config, prompt)
  } else if (config.type === 'dalle') {
    return await callDalleImage(config, prompt)
  } else {
    return await callZhipuImage(config, prompt)
  }
}

// 智谱 CogView 生图
async function callZhipuImage(config, prompt) {
  const requestData = JSON.stringify({
    model: config.model,
    prompt: prompt,
    size: '1024x1024'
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
      timeout: 60000
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', async () => {
        try {
          const json = JSON.parse(data)
          console.log('智谱响应:', JSON.stringify(json).substring(0, 500))

          if (json.data && json.data[0]?.url) {
            // URL 图片需要下载并转 base64
            try {
              const base64Data = await downloadImageToBase64(json.data[0].url)
              resolve({
                type: 'base64',
                mimeType: 'image/png',
                data: base64Data
              })
            } catch (downloadErr) {
              reject(new Error('下载图片失败: ' + downloadErr.message))
            }
          } else if (json.data && json.data[0]?.b64_json) {
            resolve({
              type: 'base64',
              mimeType: 'image/png',
              data: json.data[0].b64_json
            })
          } else if (json.error) {
            reject(new Error(json.error.message || JSON.stringify(json.error)))
          } else {
            reject(new Error('智谱响应格式异常: ' + data.substring(0, 300)))
          }
        } catch (e) {
          reject(new Error('解析智谱响应失败: ' + e.message))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('智谱生图超时'))
    })
    req.write(requestData)
    req.end()
  })
}

// 下载图片并转为 base64
function downloadImageToBase64(imageUrl) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(imageUrl)
    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      timeout: 30000
    }

    const req = https.request(options, (res) => {
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => {
        const buffer = Buffer.concat(chunks)
        const base64 = buffer.toString('base64')
        resolve(base64)
      })
    })

    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('下载图片超时'))
    })
    req.end()
  })
}

// Gemini 生图
async function callGeminiImage(config, prompt) {
  const url = `${config.url}?key=${config.key}`

  const requestData = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"] }
  })

  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (json.candidates?.[0]?.content?.parts) {
            for (const part of json.candidates[0].content.parts) {
              if (part.inlineData?.data) {
                resolve({
                  type: 'base64',
                  mimeType: part.inlineData.mimeType || 'image/png',
                  data: part.inlineData.data
                })
                return
              }
            }
          }
          if (json.error) reject(new Error(json.error.message))
          else reject(new Error('Gemini 无图片数据'))
        } catch (e) {
          reject(new Error('解析 Gemini 失败'))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('Gemini 超时')) })
    req.write(requestData)
    req.end()
  })
}

// DALL-E 生图
async function callDalleImage(config, prompt) {
  const requestData = JSON.stringify({
    model: config.model,
    prompt: prompt,
    n: 1,
    size: '1024x1024',
    response_format: 'b64_json'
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
      timeout: 60000
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (json.data?.[0]?.b64_json) {
            resolve({
              type: 'base64',
              mimeType: 'image/png',
              data: json.data[0].b64_json
            })
          } else if (json.data?.[0]?.url) {
            resolve({
              type: 'url',
              url: json.data[0].url
            })
          } else if (json.error) {
            reject(new Error(json.error.message))
          } else {
            reject(new Error('DALL-E 无图片数据'))
          }
        } catch (e) {
          reject(new Error('解析 DALL-E 失败'))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('DALL-E 超时')) })
    req.write(requestData)
    req.end()
  })
}
