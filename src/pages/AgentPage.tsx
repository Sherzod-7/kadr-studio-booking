// "AI Agent" — Pro obuna uchun demo yordamchi.
// Tepada tayyor savollar: bosilganda "yozmoqda…" ko‘rinadi, keyin javob AI kabi so‘zma-so‘z chiqadi.
// Pastdagi chatga yozilgan xabarlarga ham javob beradi: salomlashish, narx, bo‘sh vaqt, manzil va h.k.
// (kalit so‘zlar bo‘yicha oldindan tayyorlangan javoblar — src/data/agentChat.ts).
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useSession } from '../auth/auth';
import { Icon } from '../components/ui/Icon';
import { AGENT_QUESTIONS, type AgentAnswer, type AgentLink } from '../data/agentAnswers';
import { replyTo } from '../data/agentChat';
import { playSfx } from '../sfx/sfx';
import { useI18n } from '../i18n';

interface Msg {
  id: number;
  role: 'user' | 'bot';
  text: string;
  links?: AgentLink[];
  streaming?: boolean;
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** **qalin** va "• " bilan boshlangan qatorlarni ko‘rsatish (to‘liq markdown emas). */
function renderRich(text: string): ReactNode {
  // Yozilish davomida yopilmagan ** ko‘rinib qolmasin.
  const pairs = text.split('**').length - 1;
  const safe = pairs % 2 === 1 ? text.slice(0, text.lastIndexOf('**')) + text.slice(text.lastIndexOf('**') + 2) : text;
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
    );
  return safe.split('\n\n').map((block, bi) => {
    const lines = block.split('\n');
    if (lines.every((l) => l.startsWith('• '))) {
      return (
        <ul key={bi}>
          {lines.map((l, li) => (
            <li key={li}>{inline(l.slice(2))}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={bi}>
        {lines.map((l, li) => (
          <Fragment key={li}>
            {li > 0 && <br />}
            {inline(l)}
          </Fragment>
        ))}
      </p>
    );
  });
}

export function AgentPage() {
  const f = useI18n();
  const session = useSession();
  const user = session?.user;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLElement>(null);
  const seq = useRef(0);
  const alive = useRef(true);
  const runId = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Har yangilanishda chat pastga suriladi.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [msgs, typing]);

  if (user?.plan !== 'pro') {
    return (
      <div className="container narrow">
        <div className="empty glass bounce-in agent-locked">
          <span className="agent-avatar agent-avatar--lg" aria-hidden="true">
            <Icon name="spark" size={30} />
          </span>
          <h1 tabIndex={-1} data-page-title className="empty__title">
            {f.t('agent.locked.title')}
          </h1>
          <p className="muted">{f.t('agent.locked.text')}</p>
          <a className="btn btn--primary" href="#/obunalar">
            {f.t('agent.locked.cta')}
          </a>
        </div>
      </div>
    );
  }

  const push = (m: Omit<Msg, 'id'>) => {
    const id = ++seq.current;
    setMsgs((list) => [...list, { ...m, id }]);
    return id;
  };

  /** Foydalanuvchi xabarini qo‘shadi, "yozmoqda…" ko‘rsatadi va javobni so‘zma-so‘z chiqaradi. */
  async function respond(userText: string, getAnswer: () => Promise<AgentAnswer>) {
    if (busy) return;
    const run = ++runId.current;
    const ok = () => alive.current && run === runId.current;
    setBusy(true);
    push({ role: 'user', text: userText });
    // Telefonda chat pastda qolib ketmasin — savol yuborilganda unga suriladi.
    chatRef.current?.scrollIntoView({ block: 'end', behavior: reducedMotion() ? 'auto' : 'smooth' });
    await sleep(350);
    if (!ok()) return;
    setTyping(true);
    const started = Date.now();
    const answer = await getAnswer();
    // "O‘ylash" vaqti: 0,8–1,6 soniya (uzun javobda biroz ko‘proq).
    const think = Math.min(1600, 800 + answer.text.length * 1.5) + Math.random() * 300;
    await sleep(Math.max(0, think - (Date.now() - started)));
    if (!ok()) return;
    setTyping(false);
    playSfx('message');
    const id = push({ role: 'bot', text: '', streaming: true });
    // So‘zma-so‘z chiqarish (bo‘sh joy va qator ko‘chishlari saqlanadi).
    const tokens = answer.text.match(/\S+\s*/g) ?? [answer.text];
    const step = reducedMotion() ? tokens.length : 2;
    for (let i = 0; i < tokens.length; i += step) {
      if (!ok()) return;
      const text = tokens.slice(0, i + step).join('');
      setMsgs((list) => list.map((m) => (m.id === id ? { ...m, text } : m)));
      await sleep(26 + Math.random() * 34);
    }
    if (!ok()) return;
    setMsgs((list) => list.map((m) => (m.id === id ? { ...m, text: answer.text, links: answer.links, streaming: false } : m)));
    setBusy(false);
  }

  function ask(qid: string) {
    const q = AGENT_QUESTIONS.find((x) => x.id === qid);
    if (q) void respond(q.question[f.lang], () => q.answer(f));
  }

  function send(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    void respond(text, () => replyTo(text, f.lang));
  }

  function clear() {
    runId.current++;
    setMsgs([]);
    setTyping(false);
    setBusy(false);
  }

  return (
    <div className="container agent">
      <div className="page-head bounce-in">
        <h1 tabIndex={-1} data-page-title>
          <Icon name="spark" size={30} /> {f.t('agent.title')} <span className="pro-chip">PRO</span>
        </h1>
        <p className="muted">{f.t('agent.lead')}</p>
      </div>

      <section className="agent-presets glass bounce-in" aria-labelledby="presets-title">
        <h2 id="presets-title">{f.t('agent.presets')}</h2>
        <div className="agent-presets__list">
          {AGENT_QUESTIONS.map((q) => (
            <button key={q.id} type="button" className="preset-btn" onClick={() => ask(q.id)} disabled={busy}>
              <Icon name="spark" size={16} />
              <span>{q.question[f.lang]}</span>
            </button>
          ))}
        </div>
      </section>

      <section ref={chatRef} className="chat glass bounce-in" aria-label={f.t('agent.title')}>
        <div className="chat__head">
          <span className="agent-avatar" aria-hidden="true">
            <Icon name="spark" size={18} />
          </span>
          <div>
            <strong>{f.t('agent.bot')}</strong>
            <small className={`chat__status ${typing ? 'is-typing' : ''}`}>{typing ? `${f.t('agent.typing')}…` : f.t('agent.online')}</small>
          </div>
          <button type="button" className="btn btn--ghost btn--sm chat__clear" onClick={clear} disabled={msgs.length === 0}>
            {f.t('agent.clear')}
          </button>
        </div>

        <div className="chat__list" ref={listRef} role="log" aria-live="polite">
          <div className="msg msg--bot">
            <div className="msg__bubble">{renderRich(f.t('agent.hello', { name: user.name }))}</div>
          </div>
          {msgs.map((m) => (
            <div key={m.id} className={`msg msg--${m.role}`}>
              <div className={`msg__bubble ${m.streaming ? 'is-streaming' : ''}`}>
                {m.role === 'bot' ? renderRich(m.text) : m.text}
                {m.streaming && <span className="caret" aria-hidden="true" />}
              </div>
              {m.links && m.links.length > 0 && (
                <div className="msg__links">
                  {m.links.map((l) => (
                    <a key={l.href} className="btn btn--secondary btn--sm" href={l.href}>
                      {l.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          {typing && (
            <div className="msg msg--bot">
              <div className="msg__bubble msg__bubble--typing" aria-label={`${f.t('agent.bot')} ${f.t('agent.typing')}`}>
                <span className="dot" />
                <span className="dot" />
                <span className="dot" />
              </div>
            </div>
          )}
        </div>

        <form className="chat__input" onSubmit={send}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={f.t('agent.placeholder')}
            aria-label={f.t('agent.placeholder')}
            maxLength={500}
          />
          <button type="submit" className="btn btn--primary chat__send" disabled={!draft.trim() || busy} aria-label={f.t('agent.send')}>
            <Icon name="next" size={20} />
          </button>
        </form>
        <p className="chat__note">{f.t('agent.demoNote')}</p>
      </section>
    </div>
  );
}
