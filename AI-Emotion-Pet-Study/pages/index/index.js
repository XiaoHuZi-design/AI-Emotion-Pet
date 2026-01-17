// pages/index/index.js - 首页逻辑

Page({
  // 页面数据
  data: {
    petName: '小情绪',
    mood: '开心',
    greeting: '主人，今天心情怎么样？',
    moodList: ['开心', '难过', '愤怒', '焦虑', '疲惫', '平静'],
    currentMood: '开心',
    petEmoji: '😸',
    // 情绪对应的表情映射
    emojiMap: {
      '开心': '😸',
      '难过': '😿',
      '愤怒': '😾',
      '焦虑': '🙀',
      '疲惫': '😪',
      '平静': '😺'
    },
    inputText: '',
    loading: false,
    generating: false,
    cardImage: '',
    cardTempPath: ''
  },

  // 页面加载时触发
  onLoad() {
    console.log('首页加载了！')
  },

  // 点击宠物时触发
  onTapPet() {
    wx.showToast({
      title: '你摸了摸我~',
      icon: 'none'
    })
  },

  // 选择情绪标签
  onSelectMood(e) {
    const mood = e.currentTarget.dataset.mood
    const emoji = this.data.emojiMap[mood] || '😸'
    this.setData({
      currentMood: mood,
      mood: mood,
      petEmoji: emoji
    })
  },

  // 输入框内容变化
  onInput(e) {
    this.setData({
      inputText: e.detail.value
    })
  },

  // 发送消息给 AI
  onSendMessage() {
    const { inputText, currentMood, loading } = this.data

    if (loading) return  // 防止重复点击
    if (!inputText.trim()) {
      wx.showToast({ title: '说点什么吧~', icon: 'none' })
      return
    }

    this.setData({ loading: true, greeting: '让我想想...' })

    // 调用 AI 云函数
    wx.cloud.callFunction({
      name: 'aiChat',
      data: {
        mood: currentMood,
        message: inputText
      }
    }).then(res => {
      console.log('AI 回复：', res.result)
      const reply = res.result.reply || '我听到你说的啦~'
      this.setData({
        loading: false,
        greeting: reply,
        inputText: ''  // 清空输入框
      })
      // 保存到数据库
      this.saveRecord(currentMood, inputText, reply)
    }).catch(err => {
      console.error('AI 调用失败：', err)
      this.setData({
        loading: false,
        greeting: '哎呀，我走神了，再说一遍好吗~'
      })
    })
  },

  // 保存图片到相册（带权限处理）
  saveToAlbum(filePath) {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => {
        wx.hideLoading()
        wx.showToast({ title: '保存成功！', icon: 'success' })
      },
      fail: (err) => {
        wx.hideLoading()
        console.log('保存失败：', err)

        if (err.errMsg.includes('auth deny') || err.errMsg.includes('authorize')) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中允许访问相册，才能保存图片哦~',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting()
              }
            }
          })
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' })
        }
      }
    })
  },

  // 生成心情卡片
  onGenerateCard() {
    const { currentMood, greeting, generating } = this.data

    if (generating) return

    this.setData({ generating: true })
    wx.showLoading({ title: '生成中...' })

    // 调用 AI 生图云函数
    wx.cloud.callFunction({
      name: 'aiImage',
      data: {
        mood: currentMood,
        message: greeting
      }
    }).then(res => {
      console.log('生图结果：', res.result)
      wx.hideLoading()

      if (res.result.success && res.result.imageData) {
        const imageData = res.result.imageData

        if (imageData.type === 'base64') {
          // base64 图片需要先写入临时文件
          const base64Data = imageData.data
          const filePath = `${wx.env.USER_DATA_PATH}/card_${Date.now()}.png`
          const fs = wx.getFileSystemManager()

          fs.writeFile({
            filePath: filePath,
            data: base64Data,
            encoding: 'base64',
            success: () => {
              this.setData({
                generating: false,
                cardImage: filePath,
                cardTempPath: filePath
              })
              wx.showToast({ title: '生成成功！', icon: 'success' })
            },
            fail: (err) => {
              console.error('写入文件失败：', err)
              this.setData({ generating: false })
              wx.showToast({ title: '保存图片失败', icon: 'none' })
            }
          })
        } else if (imageData.type === 'url') {
          // URL 图片直接显示
          this.setData({
            generating: false,
            cardImage: imageData.url,
            cardTempPath: imageData.url
          })
          wx.showToast({ title: '生成成功！', icon: 'success' })
        }
      } else {
        this.setData({ generating: false })
        wx.showToast({ title: res.result.error || '生成失败', icon: 'none' })
      }
    }).catch(err => {
      console.error('生图调用失败：', err)
      wx.hideLoading()
      this.setData({ generating: false })
      wx.showToast({ title: '生成失败，请重试~', icon: 'none' })
    })
  },

  // 预览卡片大图
  onPreviewCard() {
    const { cardImage } = this.data
    if (cardImage) {
      wx.previewImage({
        urls: [cardImage],
        current: cardImage
      })
    }
  },

  // 保存卡片到相册
  onSaveCard() {
    const { cardTempPath, cardImage } = this.data

    if (!cardTempPath) {
      wx.showToast({ title: '请先生成卡片', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    // 判断是网络图片还是本地图片
    if (cardTempPath.startsWith('http')) {
      // 网络图片需要先下载
      wx.downloadFile({
        url: cardTempPath,
        success: (res) => {
          if (res.statusCode === 200) {
            this.saveToAlbum(res.tempFilePath)
          } else {
            wx.hideLoading()
            wx.showToast({ title: '下载图片失败', icon: 'none' })
          }
        },
        fail: () => {
          wx.hideLoading()
          wx.showToast({ title: '下载图片失败', icon: 'none' })
        }
      })
    } else {
      // 本地图片直接保存
      this.saveToAlbum(cardTempPath)
    }
  },

  // 保存情绪记录到数据库
  saveRecord(mood, message, reply) {
    const db = wx.cloud.database()
    db.collection('emotion_records').add({
      data: {
        mood: mood,
        message: message,
        reply: reply,
        createTime: db.serverDate()
      }
    }).then(res => {
      console.log('记录保存成功：', res._id)
    }).catch(err => {
      console.error('记录保存失败：', err)
    })
  }
})
