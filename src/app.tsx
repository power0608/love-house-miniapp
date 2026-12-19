import React from 'react'
import { useDidShow, useDidHide } from '@tarojs/taro'
import { UserProvider } from './store/user'
import './app.scss'

function App(props: { children: React.ReactNode }) {
  useDidShow(() => {})

  useDidHide(() => {})

  return <UserProvider>{props.children}</UserProvider>
}

export default App
