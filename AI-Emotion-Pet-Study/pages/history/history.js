// pages/history/history.js - 历史记录页

Page({
  data: {
    records: [],
    loading: true,
    // 情绪对应表情
    emojiMap: {
      '开心': '😸',
      '难过': '😿',
      '愤怒': '😾',
      '焦虑': '🙀',
      '疲惫': '😪',
      '平静': '😺'
    }
  },

  onLoad() {
    this.loadRecords()
  },

  // 每次显示页面时刷新数据
  onShow() {
    this.loadRecords()
  },

  // 从数据库加载记录
  loadRecords() {
    const db = wx.cloud.database()
    db.collection('emotion_records')
      .orderBy('createTime', 'desc')  // 按时间倒序
      .limit(50)  // 最多50条
      .get()
      .then(res => {
        console.log('加载记录：', res.data)
        // 格式化时间
        const records = res.data.map(item => ({
          ...item,
          emoji: this.data.emojiMap[item.mood] || '😺',
          dateStr: this.formatDate(item.createTime)
        }))
        this.setData({ records, loading: false })
      })
      .catch(err => {
        console.error('加载记录失败：', err)
        this.setData({ loading: false })
      })
  },

  // 格式化日期
  formatDate(date) {
    if (!date) return ''
    const d = new Date(date)
    const month = d.getMonth() + 1
    const day = d.getDate()
    const hour = d.getHours().toString().padStart(2, '0')
    const minute = d.getMinutes().toString().padStart(2, '0')
    return `${month}月${day}日 ${hour}:${minute}`
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadRecords()
    wx.stopPullDownRefresh()
  }
})
