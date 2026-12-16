import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  greeting,
  links,
  topic,
  topicIds,
  type Destination,
  type Language,
  type TopicId,
} from '../design/ddujji-chat';

type Props = {
  language: Language;
  onAnswer: () => void;
  onVisit: (place: Destination, post?: string) => void;
};

function WelcomeSticker() {
  return (
    <svg className="chat-sticker" viewBox="0 0 168 104" aria-hidden="true">
      <g transform="rotate(-7 84 58)" strokeLinejoin="round">
        <path d="M110 43q45-7 34 16-5 12-31 12" fill="none" stroke="#ffbd44" strokeWidth="10" />
        <path d="M38 36q2 58 43 58t40-58Z" fill="#ffca53" />
        <path d="M42 47q5 39 34 46Q46 89 38 45Z" fill="#e49023" />
        <ellipse cx="80" cy="36" rx="42" ry="12" fill="#ffe8a1" />
        <ellipse cx="80" cy="38" rx="36" ry="8.5" fill="#804029" />
        <path
          d="M57 61v4m45-4v4m-30 3q8 12 16 0"
          fill="none"
          stroke="#382b33"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path d="M51 70h8m41 0h8" stroke="#fc8970" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M75 25C49 12 62 0 72 9 81-4 96 8 75 25" fill="#ec5b47" />
      <path d="M19 33v17m-8-9h16m110-28v13m-6-6h12" stroke="#e6a424" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function pageSize() {
  if (matchMedia('(max-height: 380px)').matches) return 1;
  if (matchMedia('(max-height: 620px)').matches) return 2;
  return 3;
}

export default function DdujjiChat({ language, onAnswer, onVisit }: Props) {
  const [asked, setAsked] = useState<TopicId[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(pageSize);
  const log = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const ko = language === 'ko';
  const last = asked[asked.length - 1];
  const related = last ? topic(last).next || [] : [];
  const remaining = [...related, ...topicIds.filter((id) => !related.includes(id))].filter(
    (id) => !asked.includes(id),
  );
  const pages = Math.ceil(remaining.length / size);
  const visible = remaining.slice(page * size, (page + 1) * size);
  useLayoutEffect(() => {
    const resize = () => {
      setSize(pageSize());
      setPage(0);
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useLayoutEffect(() => {
    const history = log.current!;
    const reveal = () => {
      const reply = history.querySelector<HTMLElement>('.chat-turn:last-child .chat-reply');
      if (!reply) {
        history.scrollTop = 0;
        return;
      }
      history.scrollTop = Math.min(history.scrollHeight - history.clientHeight, reply.offsetTop - 6);
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(history);
    return () => observer.disconnect();
  }, [asked, language]);

  function select(id: TopicId) {
    onAnswer();
    setAsked((previous) => [...previous, id]);
    setPage(0);
    choices.current?.focus({ preventScroll: true });
  }

  return (
    <div className="chat" lang={language}>
      <div
        className="chat-log"
        role="log"
        aria-label={ko ? '대화 내용' : 'Conversation'}
        ref={log}
        tabIndex={0}
      >
        <div className="chat-welcome">
          <WelcomeSticker />
          <div className="chat-reply">{greeting[language]}</div>
        </div>
        {asked.map((id) => {
          const {
            visit,
            post,
            [language]: [question, answer],
          } = topic(id);
          return (
            <div className="chat-turn" key={id}>
              <div className="chat-question">{question}</div>
              <div className="chat-reply">
                {answer}
                {visit && (
                  <button className="chat-visit" onClick={() => onVisit(visit, post)}>
                    {links[visit][language]}
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m10 6 6 6-6 6" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div
        className="chat-menu"
        ref={choices}
        tabIndex={-1}
        role="group"
        aria-label={ko ? '질문 고르기' : 'Choose a question'}
      >
        <div className="chat-menu-head">
          {pages > 1 && (
            <button onClick={() => setPage((page + 1) % pages)}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 5v6h-6M4 19v-6h6M20 11A8 8 0 0 0 6 7M4 13a8 8 0 0 0 14 4" />
              </svg>
              {ko ? '다른 질문' : 'More questions'}{' '}
              <small>
                {page + 1} / {pages}
              </small>
            </button>
          )}
          {asked.length > 0 && (
            <button
              className="chat-again"
              onClick={() => {
                setAsked([]);
                setPage(0);
                choices.current?.focus({ preventScroll: true });
              }}
            >
              {ko ? '처음부터' : 'Start over'}
            </button>
          )}
        </div>
        <div className="chat-picks" aria-live="polite">
          {visible.map((id) => (
            <button key={id} onClick={() => select(id)}>
              {topic(id)[language][0]}
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 4h18v12H9l-5 4v-4H3zM8 10h.1M12 10h.1M16 10h.1" />
              </svg>
            </button>
          ))}
          {!remaining.length && (
            <button onClick={() => onVisit('guestbook')}>
              {ko ? '나도 방명록에 한마디 남길래!' : 'I’d like to leave a note!'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
