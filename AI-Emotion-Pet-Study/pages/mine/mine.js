// pages/mine/mine.js - 我的页面

Page({
  data: {
    userInfo: {
      nickname: '主人',
      avatar: ''
    },
    petInfo: {
      name: '小情绪',
      level: 1,
      totalDays: 1,
      totalMoods: 0
    },
    menuList: [
      { id: 1, icon: '🎨', title: '宠物皮肤', desc: '更换萌宠外观' },
      { id: 2, icon: '🏆', title: '成就徽章', desc: '查看获得的徽章' },
      { id: 3, icon: '⚙️', title: '设置', desc: '应用设置' }
    ]
  },

  onLoad() {
    this.loadStats()
  },

  onShow() {
    this.loadStats()
  },

  // 加载统计数据
  loadStats() {
    const db = wx.cloud.database()
    // 查询记录总数
    db.collection('emotion_records').count().then(res => {
      const totalMoods = res.total
      // 简单计算等级：每10条记录升1级
      const level = Math.floor(totalMoods / 10) + 1
      this.setData({
        'petInfo.totalMoods': totalMoods,
        'petInfo.level': level
      })
    })
  }
})
