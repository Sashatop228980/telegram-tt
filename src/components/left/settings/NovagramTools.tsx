import { memo, useEffect, useState } from '../../../lib/teact/teact';

import styles from './NovagramTools.module.scss';

type ArchiveEntry = {
  chatId: string;
  messageId: number;
  date: number;
  senderId?: string;
  text: string;
  archivedAt: number;
};

type AiMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const DELETED_KEY = 'novagram-deleted-messages';
const EDITED_KEY = 'novagram-edited-messages';

function readArchive(key: string): ArchiveEntry[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function NovagramTools() {
  const [activeTab, setActiveTab] = useState<'ai' | 'deleted' | 'edited'>('ai');
  const [deleted, setDeleted] = useState<ArchiveEntry[]>([]);
  const [edited, setEdited] = useState<ArchiveEntry[]>([]);
  const [accessCode, setAccessCode] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const refreshArchives = () => {
      setDeleted(readArchive(DELETED_KEY));
      setEdited(readArchive(EDITED_KEY));
    };
    refreshArchives();
    window.addEventListener('novagram-deleted-messages-updated', refreshArchives);
    window.addEventListener('novagram-edited-messages-updated', refreshArchives);
    window.addEventListener('storage', refreshArchives);
    return () => {
      window.removeEventListener('novagram-deleted-messages-updated', refreshArchives);
      window.removeEventListener('novagram-edited-messages-updated', refreshArchives);
      window.removeEventListener('storage', refreshArchives);
    };
  }, []);

  const sendMessage = async () => {
    const content = question.trim();
    if (!content || isSending) return;
    if (!accessCode.trim()) {
      setError('Введи код доступа к NOVAGRAM AI.');
      return;
    }

    const nextMessages = [...messages, { role: 'user' as const, content }];
    setMessages(nextMessages);
    setQuestion('');
    setError('');
    setIsSending(true);

    try {
      const response = await fetch('/api/novagram-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-novagram-access-code': accessCode.trim(),
        },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Не удалось получить ответ ИИ.');
      setMessages([...nextMessages, { role: 'assistant', content: result.answer }]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'Ошибка соединения с NOVAGRAM AI.');
      setMessages(messages);
      setQuestion(content);
    } finally {
      setIsSending(false);
    }
  };

  const clearArchive = (kind: 'deleted' | 'edited') => {
    const key = kind === 'deleted' ? DELETED_KEY : EDITED_KEY;
    localStorage.removeItem(key);
    setDeleted(readArchive(DELETED_KEY));
    setEdited(readArchive(EDITED_KEY));
  };

  const archive = activeTab === 'deleted' ? deleted : edited;

  return (
    <section className={styles.root}>
      <div className={styles.heading}>
        <div className={styles.brand}>NOVAGRAM</div>
        <div className={styles.description}>Дополнительные инструменты клиента</div>
      </div>
      <div className={styles.tabs}>
        <button className={activeTab === 'ai' ? styles.activeTab : undefined} onClick={() => setActiveTab('ai')}>
          NOVAGRAM AI
        </button>
        <button className={activeTab === 'deleted' ? styles.activeTab : undefined} onClick={() => setActiveTab('deleted')}>
          Удалённые ({deleted.length})
        </button>
        <button className={activeTab === 'edited' ? styles.activeTab : undefined} onClick={() => setActiveTab('edited')}>
          Изменённые ({edited.length})
        </button>
      </div>

      {activeTab === 'ai' && (
        <div className={styles.panel}>
          <p className={styles.note}>
            ИИ получает только сообщения, которые ты отправляешь в это окно. История чата хранится в памяти этой страницы.
          </p>
          <label className={styles.label} htmlFor="novagram-ai-access">Код доступа</label>
          <input
            id="novagram-ai-access"
            className={styles.input}
            type="password"
            autoComplete="off"
            value={accessCode}
            onChange={(event) => setAccessCode(event.currentTarget.value)}
            placeholder="Код NOVAGRAM AI"
          />
          <div className={styles.messages}>
            {messages.length === 0 && <div className={styles.empty}>Задай вопрос, попроси объяснить тему, перевести или кратко пересказать текст.</div>}
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? styles.userMessage : styles.aiMessage}>
                <div className={styles.messageRole}>{message.role === 'user' ? 'Ты' : 'NOVAGRAM AI'}</div>
                <div>{message.content}</div>
              </div>
            ))}
            {isSending && <div className={styles.note}>NOVAGRAM AI отвечает…</div>}
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <textarea
            className={styles.textarea}
            value={question}
            onChange={(event) => setQuestion(event.currentTarget.value)}
            placeholder="Напиши сообщение ИИ…"
            rows={3}
          />
          <div className={styles.actions}>
            <button onClick={() => { setMessages([]); setError(''); }}>Очистить чат</button>
            <button className={styles.sendButton} disabled={isSending || !question.trim()} onClick={sendMessage}>
              {isSending ? 'Отправка…' : 'Отправить'}
            </button>
          </div>
        </div>
      )}

      {(activeTab === 'deleted' || activeTab === 'edited') && (
        <div className={styles.panel}>
          <div className={styles.archiveHeader}>
            <span>{activeTab === 'deleted' ? 'Локальный архив удалённых сообщений' : 'История предыдущего текста'}</span>
            <button onClick={() => clearArchive(activeTab)}>Очистить</button>
          </div>
          <p className={styles.note}>
            Архив хранится только на этом устройстве. Сохраняются сообщения, которые клиент успел загрузить до удаления или изменения. Недоступные сообщения и медиа восстановить нельзя.
          </p>
          {archive.length === 0 && <div className={styles.empty}>Пока записей нет.</div>}
          <div className={styles.archiveList}>
            {archive.map((entry, index) => (
              <article className={styles.archiveEntry} key={`${entry.chatId}-${entry.messageId}-${entry.archivedAt}-${index}`}>
                <div className={styles.archiveMeta}>Чат {entry.chatId} · сообщение {entry.messageId} · {new Date(entry.archivedAt).toLocaleString()}</div>
                <div className={styles.archiveText}>{entry.text || '[Без текста]'}</div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default memo(NovagramTools);
