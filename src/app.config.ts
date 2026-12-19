export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/plan/index',
    'pages/whisper/index',
    'pages/mine/index',
    'pages/bind/index',
    'pages/plan-edit/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#fff5f6',
    navigationBarTitleText: '恋爱小屋',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#a8a8b8',
    selectedColor: '#ff6b81',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页',
        iconPath: 'assets/tabbar/home.png',
        selectedIconPath: 'assets/tabbar/home-selected.png'
      },
      {
        pagePath: 'pages/plan/index',
        text: '计划',
        iconPath: 'assets/tabbar/plan.png',
        selectedIconPath: 'assets/tabbar/plan-selected.png'
      },
      {
        pagePath: 'pages/whisper/index',
        text: '悄悄话',
        iconPath: 'assets/tabbar/whisper.png',
        selectedIconPath: 'assets/tabbar/whisper-selected.png'
      },
      {
        pagePath: 'pages/mine/index',
        text: '我的',
        iconPath: 'assets/tabbar/mine.png',
        selectedIconPath: 'assets/tabbar/mine-selected.png'
      }
    ]
  }
})
