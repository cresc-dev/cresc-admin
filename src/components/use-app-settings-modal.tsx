import { message } from 'antd';
import { type ComponentType, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useModalWidth } from '@/utils/responsive';
import type {
  AppSettingsHostProps,
  AppSettingsRequest,
  AppSettingsTarget,
} from './app-settings-modal';

/** App settings modal, downloaded when opened. contextHolder must be rendered. */
export function useAppSettingsModal() {
  const { t } = useTranslation();
  const width = useModalWidth(520);
  const [state, setState] = useState<{
    Host: ComponentType<AppSettingsHostProps>;
    request: AppSettingsRequest;
  } | null>(null);

  const openAppSettings = (app: AppSettingsTarget) => {
    import('./app-settings-modal').then(
      ({ AppSettingsHost }) =>
        setState({ Host: AppSettingsHost, request: { app, width } }),
      () => message.error(t('error_boundary.section_title')),
    );
  };

  return {
    contextHolder: state && <state.Host request={state.request} />,
    openAppSettings,
  };
}
