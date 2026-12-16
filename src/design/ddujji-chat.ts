import type { Place } from '../island/framing';

export type Language = 'ko' | 'en';
type Line = Record<Language, string>;
export type Destination = Exclude<Place, 'chat' | 'coffee'>;

export const greeting: Line = {
  ko: '섬을 한 바퀴 돌고 오는 길이야. 둘러보다 궁금한 거 있었어?',
  en: 'I just got back from a walk around the island. Anything catch your eye?',
};

type Topic = {
  ko: readonly [question: string, answer: string];
  en: readonly [question: string, answer: string];
  visit?: Destination;
  post?: string;
  next?: readonly TopicId[];
};

const topics = {
  island: {
    ko: [
      '이 섬은 어떻게 만들었어?',
      '빵조가 블렌더로 집이랑 등대를 만들고, Three.js로 브라우저에서 움직이게 했어. 배가 기우는 각도는 그 순간 배 밑을 지나는 파도에 따라 달라져.',
    ],
    en: [
      'How was this island built?',
      'bbangjo modeled the cottage and lighthouse in Blender and brought them to life in the browser with Three.js. Even the sailboat tilts with the waves passing under it.',
    ],
    next: ['arcade', 'piano', 'about'],
  },
  about: {
    ko: ['빵조는 무슨 일을 해?', '두잇에서 백엔드 개발자로 일했고, 지금은 INFOCZ에서 FDE로 일해.'],
    en: [
      'What does bbangjo do?',
      'He worked as a backend engineer at DoEat and now works as an FDE at INFOCZ.',
    ],
    visit: 'developer',
    next: ['work', 'nickname', 'basketball'],
  },
  piano: {
    ko: [
      '여기서 한 곡만 듣는다면?',
      '빵조가 가장 좋아하는 곡은 〈En avril, à Paris〉야. 피아노에서 재생 버튼을 누르면 연주에 맞춰 섬에 있는 건반도 같이 움직여.',
    ],
    en: [
      'If I only listen to one piece, which one?',
      'En avril, à Paris is bbangjo’s favorite. Press play at the piano and watch the keys on the island move along with the recording.',
    ],
    visit: 'piano',
    next: ['arcade', 'island', 'travel'],
  },
  nickname: {
    ko: [
      '빵조라는 별명은 어디서 왔어?',
      '이름이 병근인데, 유독 ‘빵’이 들어간 별명이 여럿 있었대. 빵조도 그중 하나야.',
    ],
    en: [
      'Where did the name bbangjo come from?',
      'His name is Byeong-geun. A lot of his nicknames have included “bbang,” the Korean word for bread. This one stuck.',
    ],
    visit: 'developer',
    next: ['about', 'work'],
  },
  basketball: {
    ko: [
      '교환학생 때 기억에 남는 일은?',
      'LA 베니스 비치에서 처음 본 사람들이랑 4 대 4 농구를 했대. 점수는 아마 15 대 0. 빵조가 진 쪽이야. 그래도 그날을 봄방학 여행 베스트 세 장면에 꼽았어.',
    ],
    en: [
      'What stood out from his semester abroad?',
      'He played four-on-four basketball with strangers at Venice Beach in LA. He remembers the score as 15–0. He was on the losing side. It still made his top three spring break memories.',
    ],
    visit: 'blog',
    post: 'exchange-student-2',
    next: ['travel', 'arcade'],
  },
  work: {
    ko: [
      '백엔드 개발자로 해 보고 싶었던 일은?',
      '회사 인프라 비용을 직접 줄여 보고 싶었대. 2025년 회고를 보면 처음 세운 목표보다 훨씬 많이 줄였더라.',
    ],
    en: [
      'What did he want to tackle as a backend engineer?',
      'He wanted to bring down infrastructure costs. In his 2025 review he wrote that he beat his savings target by a wide margin.',
    ],
    visit: 'blog',
    post: '2025-3',
    next: ['about', 'island'],
  },
  travel: {
    ko: [
      '켄터키까지 왜 간 거야?',
      '친구들이랑 몇 년 전부터 계획한 버번 여행이었어. 양조장을 아홉 군데나 돌았는데, 한 곳만 추천한다면 짐빔이래. 병에 담는 과정을 바로 옆에서 볼 수 있었거든.',
    ],
    en: [
      'What took him to Kentucky?',
      'He and his friends had been planning a bourbon trip for years. They toured nine distilleries. His pick was Jim Beam, where he got to see the bottling process up close.',
    ],
    visit: 'blog',
    post: '2025-1',
    next: ['basketball', 'about'],
  },
  arcade: {
    ko: [
      '빨간 게임기는 어떻게 하는 거야?',
      '음악에 맞춰 내려오는 글자가 선에 닿을 때 D, F, J, K를 누르면 돼. 휴대폰에선 화면 아래 버튼을 누르면 되고. 옆에서 춤추는 건 나야.',
    ],
    en: [
      'How do I play the arcade game?',
      'Press D, F, J or K when the matching letter reaches the line. On a phone, tap the buttons below the lanes. That’s me dancing next to the cabinet.',
    ],
    visit: 'ai',
    next: ['piano', 'basketball'],
  },
  note: {
    ko: [
      '빵조한테 메시지를 남길 수 있어?',
      '선착장에 있는 로봇을 누르면 방명록이 열려. 다른 사람들도 읽을 수 있으니까 공개해도 되는 얘기만 남겨 줘.',
    ],
    en: [
      'Can I leave bbangjo a message?',
      'Tap the robot on the jetty to open the guestbook. Other visitors can read it too, so only share what you’re comfortable making public.',
    ],
    visit: 'guestbook',
  },
} as const;

export type TopicId = keyof typeof topics;
export const topicIds = Object.keys(topics) as TopicId[];
export function topic(id: TopicId): Topic {
  return topics[id];
}

export const links: Record<Destination, Line> = {
  developer: { ko: '빵조 소개 보기', en: 'Meet bbangjo' },
  piano: { ko: '피아노로 가기', en: 'Visit the piano' },
  blog: { ko: '이야기 읽기', en: 'Read the story' },
  ai: { ko: '게임 시작하기', en: 'Visit the arcade' },
  guestbook: { ko: '방명록 열기', en: 'Open the guestbook' },
};
