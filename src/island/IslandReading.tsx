import type { IslandProps } from './Island';
import React, { useLayoutEffect, useState, useRef } from 'react';
import posts from '../design/blog-history.json';

const history = [
  ['2019.03 – 2024.02', 'Korea University', 'Department of Cyber Defense'],
  ['2023.01 – 2023.06', 'University at Buffalo', 'CSE exchange student'],
  ['2023.06 – 2026.03', 'DoEat', 'Backend Engineer'],
  ['2026.06 – Present', 'INFOCZ', 'FDE'],
];

export function IslandProfile() {
  return (
    <div className="island-profile">
      <div className="island-signature">
        <img src="/images/bbangjo-portrait.jpg" alt="Byeong-geun Jo" />
        <div>
          <h3>Byeong-geun Jo</h3>
          <span>@bbangjo</span>
        </div>
      </div>
      <p>
        I play the piano, travel to unfamiliar places, and write about what I feel and learn. This little space
        holds the things I love and the moments that have shaped me.
      </p>
      <ol aria-label="Education and career">
        {history.map(([period, title, role]) => (
          <li key={title}>
            <small>{period}</small>
            <div>
              <strong>{title}</strong>
              <span>{role}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
const letters = posts.slice().sort((a, b) => b.date.localeCompare(a.date));
export function IslandPost({ world, initialPost }: IslandProps & { initialPost?: string }) {
  const [post, setPost] = useState(() => letters.find((entry) => entry.id === initialPost));
  const content = useRef<HTMLDivElement>(null);
  const previous = useRef<string>();
  useLayoutEffect(() => {
    world.current?.setLetter(!!post);
    const container = content.current!;
    container.parentElement!.scrollTop = 0;
    if (post) {
      previous.current = post.id;
      container.querySelector('button')?.focus({ preventScroll: true });
    } else if (previous.current) {
      container.querySelector<HTMLButtonElement>('[data-post="' + previous.current + '"]')?.focus();
    }
    return () => world.current?.setLetter(false);
  }, [post, world]);
  return (
    <div ref={content}>
      {post ? (
        <div className="open-letter">
          <button className="letters-back" onClick={() => setPost(undefined)}>
            ← All posts
          </button>
          <article lang="ko">
            <time>{post.date}</time>
            <h3>{post.title}</h3>
            <div dangerouslySetInnerHTML={{ __html: post.articleHtml }} />
          </article>
        </div>
      ) : (
        <ul className="island-letters">
          {letters.map((entry) => (
            <li key={entry.id}>
              <button data-post={entry.id} lang="ko" onClick={() => setPost(entry)}>
                <span>
                  <time>{entry.date}</time>
                  <strong>{entry.title}</strong>
                </span>
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
