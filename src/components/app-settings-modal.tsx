import { DeleteFilled } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Form,
  Input,
  message,
  Modal,
  Spin,
  Switch,
  Typography,
} from 'antd';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { rootRouterPath, router } from '@/router';
import { api } from '@/services/api';
import { useDeleteApp, useUpdateApp } from '@/services/mutations';
import { notifyError } from '@/utils/notify-error';
import type { useModalWidth } from '@/utils/responsive';
import { AppTransferSection } from './app-transfer-section';

export interface AppSettingsTarget {
  id: number;
  name?: string;
  appKey?: string | null;
  downloadUrl?: string | null;
  status?: string | null;
}

type AppSettingsFormValues = Pick<
  App,
  'appKey' | 'downloadUrl' | 'name' | 'status'
>;

/** A new object per open, so opening the same app twice in a row works too. */
export interface AppSettingsRequest {
  app: AppSettingsTarget;
  /**
   * Computed by the page: on its first mount this component has no breakpoints
   * yet and would take the screen for a phone.
   */
  width: ReturnType<typeof useModalWidth>;
}

export interface AppSettingsHostProps {
  request: AppSettingsRequest;
}

/** Opens the settings for each new request. Pages go through use-app-settings-modal. */
export function AppSettingsHost({ request }: AppSettingsHostProps) {
  const { t } = useTranslation();
  const [modal, contextHolder] = Modal.useModal();
  const [form] = Form.useForm<AppSettingsFormValues>();
  const updateApp = useUpdateApp();

  const openAppSettings = useEffectEvent(
    ({ app, width }: AppSettingsRequest) => {
      form.resetFields();
      form.setFieldsValue(normalizeAppSettings(app));
      modal.confirm({
        title: t('app_settings_modal.title'),
        icon: null,
        closable: true,
        maskClosable: true,
        width,
        content: (
          <AppSettingsModalContent
            appId={app.id}
            form={form}
            initialApp={app}
          />
        ),
        async onOk() {
          try {
            const values = form.getFieldsValue();
            await updateApp.mutateAsync({
              appId: app.id,
              params: {
                name: values.name,
                downloadUrl: values.downloadUrl,
                status: values.status,
              },
            });
          } catch (error) {
            notifyError(error);
            return Promise.reject(error);
          }
          message.success(t('app_settings_modal.updated'));
        },
      });
    },
  );

  useEffect(() => {
    openAppSettings(request);
  }, [request]);

  return contextHolder;
}

function AppSettingsModalContent({
  appId,
  form,
  initialApp,
}: {
  appId: number;
  form: ReturnType<typeof Form.useForm<AppSettingsFormValues>>[0];
  initialApp: AppSettingsTarget;
}) {
  const { t } = useTranslation();
  const deleteApp = useDeleteApp();
  const { data: app, isLoading } = useQuery({
    queryKey: ['app', appId],
    queryFn: () => api.getApp(appId),
  });
  const appKey = Form.useWatch('appKey', form) as string;

  useEffect(() => {
    if (app) {
      form.setFieldsValue(normalizeAppSettings(app));
    }
  }, [app, form]);

  return (
    <Spin spinning={isLoading}>
      <Form
        layout="vertical"
        form={form}
        initialValues={normalizeAppSettings(initialApp)}
      >
        <Form.Item label={t('app_settings_modal.app_id')} layout="vertical">
          <Typography.Paragraph className="!mb-0" type="secondary" copyable>
            {appId}
          </Typography.Paragraph>
        </Form.Item>
        <Form.Item
          label={t('app_settings_modal.app_key')}
          name="appKey"
          layout="vertical"
        >
          <Typography.Paragraph className="!mb-0" type="secondary" copyable>
            {appKey}
          </Typography.Paragraph>
        </Form.Item>
        <Form.Item
          label={t('app_settings_modal.app_name')}
          name="name"
          layout="vertical"
        >
          <Input />
        </Form.Item>
        <Form.Item
          label={t('app_settings_modal.download_url')}
          name="downloadUrl"
          layout="vertical"
        >
          <Input />
        </Form.Item>
        <Form.Item
          layout="vertical"
          label={t('app_settings_modal.hot_updates')}
          name="status"
          normalize={(value) => (value ? 'normal' : 'paused')}
          getValueProps={(value) => ({
            value: value === 'normal' || value === null || value === undefined,
          })}
        >
          <Switch
            checkedChildren={t('app_settings_modal.enabled')}
            unCheckedChildren={t('app_settings_modal.paused')}
          />
        </Form.Item>
        <AppTransferSection
          appId={appId}
          appName={app?.name ?? initialApp.name ?? ''}
          blocked={app?.blocked}
        />
        <Form.Item
          label={t('app_settings_modal.delete_app')}
          layout="vertical"
          extra={app?.blocked ? t('app_status.blocked_hint') : undefined}
        >
          <Button
            type="primary"
            icon={<DeleteFilled />}
            onClick={() => {
              Modal.confirm({
                title: t('app_settings_modal.delete_confirm'),
                okText: t('app_settings_modal.delete_ok'),
                okButtonProps: { danger: true },
                async onOk() {
                  await deleteApp.mutateAsync(appId);
                  Modal.destroyAll();
                  router.navigate(rootRouterPath.apps);
                },
              });
            }}
            danger
            disabled={app?.blocked}
          >
            {t('app_settings_modal.delete_button')}
          </Button>
        </Form.Item>
      </Form>
    </Spin>
  );
}

function normalizeAppSettings(app: AppSettingsTarget): AppSettingsFormValues {
  return {
    appKey: app.appKey ?? undefined,
    downloadUrl: app.downloadUrl ?? undefined,
    name: app.name ?? '',
    status: app.status === 'paused' ? 'paused' : 'normal',
  };
}
