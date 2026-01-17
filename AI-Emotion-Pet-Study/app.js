// app.js - 小程序入口文件
// 这个文件在小程序启动时第一个执行

App({
  // 小程序启动时触发
  onLaunch() {
    // 初始化云开发（加 try-catch 防止阻塞页面）
    if (wx.cloud) {
      try {
        wx.cloud.init({
          env: 'cloud1-3gwtmxaxc7e32854',
          traceUser: true
        })
        console.log('云开发初始化成功')
      } catch (e) {
        console.error('云开发初始化失败：', e)
      }
    } else {
      console.log('当前环境不支持云开发')
    }
  },

  // 全局数据，所有页面都能访问
  globalData: {
    userInfo: null,
    petName: '小情绪'
  }
})
