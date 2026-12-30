import { Tag, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';

/** State tag beside an app name: a platform block outranks the owner's own pause; nothing when normal */
export const AppStatusTag = ({
  app,
  pausedLabel,
}: {
  app?: { status?: string | null; blocked?: boolean };
  pausedLabel: string;
}) => {
  const { t } = useTranslation();
  if (app?.blocked) {
    return (
      <Tooltip title={t('app_status.blocked_hint')}>
        <Tag color="error" className="m-0 shrink-0">
          {t('app_status.blocked')}
        </Tag>
      </Tooltip>
    );
  }
  return app?.status === 'paused' ? (
    <Tag className="m-0 shrink-0">{pausedLabel}</Tag>
  ) : null;
};
