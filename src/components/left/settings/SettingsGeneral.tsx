import {
  memo, useCallback, useEffect, useState,
} from '../../../lib/teact/teact';
import { getActions, withGlobal } from '../../../global';

import type { SharedSettings } from '../../../global/types';
import type { ThemeKey, TimeFormat } from '../../../types';
import type { IRadioOption } from '../../ui/RadioGroup';
import { SettingsScreens } from '../../../types';

import { selectSharedSettings } from '../../../global/selectors/sharedState';
import { IS_IOS } from '../../../util/browser/windowEnvironment';
import { getSystemTheme } from '../../../util/systemTheme';

import useHistoryBack from '../../../hooks/useHistoryBack';
import useLang from '../../../hooks/useLang';
import useLastCallback from '../../../hooks/useLastCallback';

import Island, { IslandTitle } from '../../gili/layout/Island';
import Row, { RowDividerInset, RowIcon } from '../../gili/layout/Row';
import Checkbox from '../../ui/Checkbox';
import RadioGroup from '../../ui/RadioGroup';
import RangeSlider from '../../ui/RangeSlider';
import InputText from '../../ui/InputText';
import Button from '../../ui/Button';
import ChatThemesPicker from './ChatThemesPicker';

type OwnProps = {
  isActive?: boolean;
  onReset: () => void;
};

type StateProps =
  Pick<SharedSettings, (
    'messageTextSize' |
    'shouldReplaceTextShortcuts' |
    'timeFormat' |
    'theme' |
    'shouldUseSystemTheme'
  )>;

const SettingsGeneral = ({
  isActive,
  messageTextSize,
  shouldReplaceTextShortcuts,
  timeFormat,
  theme,
  shouldUseSystemTheme,
  onReset,
}: OwnProps & StateProps) => {
  const {
    setSharedSettingOption, openSettingsScreen,
  } = getActions();

  const lang = useLang();
  const [isStreamerModeEnabled, setStreamerModeEnabled] = useState(
    () => localStorage.getItem('novagram-streamer-mode') === 'true',
  );
  const [isGhostModeEnabled, setGhostModeEnabled] = useState(
    () => localStorage.getItem('novagram-ghost-mode') === 'true',
  );
  const [messageFilterWords, setMessageFilterWords] = useState(
    () => localStorage.getItem('novagram-message-filter-words') || '',
  );
  const [aiAccessCode, setAiAccessCode] = useState(() => sessionStorage.getItem('novagram-ai-access-code') || '');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiConversation, setAiConversation] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiError, setAiError] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [deletedMessages, setDeletedMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('novagram-deleted-messages') || '[]') as Array<{
        chatId: string; messageId: number; date: number; text: string; archivedAt: number;
      }>;
    } catch {
      return [];
    }
  });
  const [editedMessages, setEditedMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('novagram-edited-messages') || '[]') as Array<{
        chatId: string; messageId: number; date: number; text: string; archivedAt: number;
      }>;
    } catch {
      return [];
    }
  });


  useEffect(() => {
    const refreshDeletedMessages = () => {
      try {
        setDeletedMessages(JSON.parse(localStorage.getItem('novagram-deleted-messages') || '[]'));
      } catch {
        setDeletedMessages([]);
      }
    };
    const refreshEditedMessages = () => {
      try {
        setEditedMessages(JSON.parse(localStorage.getItem('novagram-edited-messages') || '[]'));
      } catch {
        setEditedMessages([]);
      }
    };
    window.addEventListener('novagram-deleted-messages-updated', refreshDeletedMessages);
    window.addEventListener('novagram-edited-messages-updated', refreshEditedMessages);
    return () => {
      window.removeEventListener('novagram-deleted-messages-updated', refreshDeletedMessages);
      window.removeEventListener('novagram-edited-messages-updated', refreshEditedMessages);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('novagram-ghost-mode', String(isGhostModeEnabled));
  }, [isGhostModeEnabled]);

  useEffect(() => {
    document.documentElement.classList.toggle('novagram-streamer-mode', isStreamerModeEnabled);
    localStorage.setItem('novagram-streamer-mode', String(isStreamerModeEnabled));
  }, [isStreamerModeEnabled]);

  const timeFormatOptions: IRadioOption[] = [{
    label: lang('SettingsTimeFormat12'),
    value: '12h',
  }, {
    label: lang('SettingsTimeFormat24'),
    value: '24h',
  }];

  const appearanceThemeOptions: IRadioOption[] = [{
    label: lang('EmptyChatAppearanceSystem'),
    value: 'auto',
  }, {
    label: lang('EmptyChatAppearanceLight'),
    value: 'light',
  }, {
    label: lang('EmptyChatAppearanceDark'),
    value: 'dark',
  }];

  const handleAskNovagramAi = useCallback(async () => {
    if (!aiPrompt.trim() || isAiLoading) return;
    const nextConversation = [...aiConversation, { role: 'user' as const, content: aiPrompt.trim() }].slice(-12);

    setIsAiLoading(true);
    setAiError('');
    setAiAnswer('');

    try {
      const response = await fetch('/api/novagram-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-novagram-access-code': aiAccessCode },
        body: JSON.stringify({ messages: nextConversation }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'AI request failed');
      }
      setAiAnswer(result.answer || '');
      setAiConversation([...nextConversation, { role: 'assistant', content: result.answer || '' }]);
      setAiPrompt('');
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'AI request failed');
    } finally {
      setIsAiLoading(false);
    }
  }, [aiAccessCode, aiConversation, aiPrompt, isAiLoading]);

  const handleMessageTextSizeChange = useCallback((newSize: number) => {
    document.documentElement.style.setProperty(
      '--composer-text-size', `${Math.max(newSize, IS_IOS ? 16 : 15)}px`,
    );
    document.documentElement.style.setProperty('--message-meta-height', `${Math.floor(newSize * 1.25)}px`);
    document.documentElement.style.setProperty('--message-text-size', `${newSize}px`);
    document.documentElement.setAttribute('data-message-text-size', newSize.toString());

    setSharedSettingOption({ messageTextSize: newSize });
  }, []);

  const handleAppearanceThemeChange = useCallback((value: string) => {
    const newTheme = value === 'auto' ? getSystemTheme() : value as ThemeKey;

    setSharedSettingOption({ theme: newTheme });
    setSharedSettingOption({ shouldUseSystemTheme: value === 'auto' });
  }, []);

  const handleTimeFormatChange = useCallback((newTimeFormat: string) => {
    setSharedSettingOption({ timeFormat: newTimeFormat as TimeFormat });
    setSharedSettingOption({ wasTimeFormatSetManually: true });
  }, []);

  const handleTextShortcutReplacementChange = useLastCallback((shouldReplace: boolean) => {
    setSharedSettingOption({ shouldReplaceTextShortcuts: shouldReplace });
  });

  useHistoryBack({
    isActive,
    onBack: onReset,
  });

  return (
    <div className="settings-content custom-scroll">
      <IslandTitle dir={lang.isRtl ? 'rtl' : undefined}>{lang('Settings')}</IslandTitle>
      <Island>
        <RangeSlider
          label={lang('TextSize')}
          min={12}
          max={20}
          value={messageTextSize}
          testId="text-size-slider"
          onChange={handleMessageTextSizeChange}
        />
        <Row
          before={<RowIcon name="appearance-filled" color="orange" />}
          title={lang('ChatBackground')}
          dividerInset={RowDividerInset.IconCompact}
          onClick={() => openSettingsScreen({ screen: SettingsScreens.GeneralChatBackground })}
        />
      </Island>

      <IslandTitle dir={lang.isRtl ? 'rtl' : undefined}>{lang('ColorTheme')}</IslandTitle>
      <Island>
        <ChatThemesPicker />
        <RadioGroup
          name="theme"
          options={appearanceThemeOptions}
          selected={shouldUseSystemTheme ? 'auto' : theme}
          onChange={handleAppearanceThemeChange}
        />
      </Island>

      <IslandTitle dir={lang.isRtl ? 'rtl' : undefined}>{lang('SettingsTimeFormat')}</IslandTitle>
      <Island>
        <RadioGroup
          name="timeformat"
          options={timeFormatOptions}
          selected={timeFormat}
          onChange={handleTimeFormatChange}
        />
      </Island>

      <IslandTitle dir={lang.isRtl ? 'rtl' : undefined}>{lang('SettingsKeyboard')}</IslandTitle>
      <Island>
        <Checkbox
          label={lang('SettingsAutomaticTextReplacements')}
          subLabel={lang('SettingsAutomaticTextReplacementsInfo')}
          checked={shouldReplaceTextShortcuts}
          onCheck={handleTextShortcutReplacementChange}
        />
      </Island>

      <IslandTitle dir={lang.isRtl ? 'rtl' : undefined}>{lang('NovagramAiTitle')}</IslandTitle>
      <Island>
        <InputText
          label={lang('NovagramAiAccessCode')}
          placeholder={lang('NovagramAiAccessCodePlaceholder')}
          value={aiAccessCode}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setAiAccessCode(value);
            sessionStorage.setItem('novagram-ai-access-code', value);
          }}
        />
        <InputText
          label={lang('NovagramAiPrompt')}
          placeholder={lang('NovagramAiPromptPlaceholder')}
          value={aiPrompt}
          onChange={(event) => setAiPrompt(event.currentTarget.value)}
        />
        <Button
          fluid
          isLoading={isAiLoading}
          disabled={!aiPrompt.trim() || isAiLoading}
          onClick={handleAskNovagramAi}
        >
          {lang('NovagramAiAsk')}
        </Button>
        {aiError && <div className="settings-item-description">{aiError}</div>}
        {aiConversation.map((item, index) => (
          <div className="settings-item-description" dir="auto" key={`ai-${index}`}>
            <strong>{item.role === 'user' ? 'You' : 'NOVAGRAM AI'}:</strong> {item.content}
          </div>
        ))}
        {aiConversation.length > 0 && (
          <Button size="smaller" color="secondary" onClick={() => setAiConversation([])}>
            {lang('NovagramAiClear')}
          </Button>
        )}
        <div className="settings-item-description">{lang('NovagramAiSetupInfo')}</div>
      </Island>

      <IslandTitle dir={lang.isRtl ? 'rtl' : undefined}>{lang('NovagramTitle')}</IslandTitle>
      <Island>
        <Checkbox
          label={lang('NovagramGhostMode')}
          subLabel={lang('NovagramGhostModeInfo')}
          checked={isGhostModeEnabled}
          onCheck={setGhostModeEnabled}
        />
        <Checkbox
          label={lang('NovagramStreamerMode')}
          subLabel={lang('NovagramStreamerModeInfo')}
          checked={isStreamerModeEnabled}
          onCheck={setStreamerModeEnabled}
        />
        <InputText
          label={lang('NovagramMessageFilter')}
          placeholder={lang('NovagramMessageFilterPlaceholder')}
          value={messageFilterWords}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setMessageFilterWords(value);
            localStorage.setItem('novagram-message-filter-words', value);
          }}
        />
        <div className="settings-item-description">{lang('NovagramMessageFilterInfo')}</div>
        <div className="settings-item-description">{lang('NovagramDeletedMessagesCount', { count: deletedMessages.length })}</div>
        {deletedMessages.slice(0, 20).map((item) => (
          <div className="settings-item-description" key={`${item.chatId}-${item.messageId}`}>
            {new Date(item.date * 1000).toLocaleString()} · {item.text}
          </div>
        ))}
        <div className="settings-item-description">{lang('NovagramEditedMessagesCount', { count: editedMessages.length })}</div>
        {editedMessages.slice(0, 20).map((item, index) => (
          <div className="settings-item-description" key={`edited-${item.chatId}-${item.messageId}-${item.archivedAt}-${index}`}>
            {new Date(item.date * 1000).toLocaleString()} · {item.text}
          </div>
        ))}
      </Island>
    </div>
  );
};

export default memo(withGlobal<OwnProps>(
  (global): Complete<StateProps> => {
    const {
      theme,
      shouldUseSystemTheme,
      shouldReplaceTextShortcuts,
      messageTextSize,
      timeFormat,
    } = selectSharedSettings(global);

    return {
      shouldReplaceTextShortcuts,
      messageTextSize,
      timeFormat,
      theme,
      shouldUseSystemTheme,
    };
  },
)(SettingsGeneral));
