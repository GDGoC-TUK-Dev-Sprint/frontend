import React from 'react';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainTabParamList } from '../navigation/MainTabs';
import type { RootStackParamList } from '../navigation/RootNavigator';
import Conversation from './chatbot/Conversation';
import IntroCard from './chatbot/IntroCard';
import { detailParams } from './chatbot/detailParams';
import { useChat } from './chatbot/useChat';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Chatbot'>,
  NativeStackScreenProps<RootStackParamList>
>;

// Figma 「05 챗봇」. 만든 일정에는 장소를 넣지 않는다. 담기는 장소 선택의 챗봇에서 한다
export default function ChatbotScreen({ navigation }: Props) {
  const chat = useChat();
  return (
    <Conversation
      chat={chat}
      intro={<IntroCard />}
      onDetail={item => navigation.navigate('PlaceDetail', detailParams(item))}
    />
  );
}
