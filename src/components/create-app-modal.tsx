import { Form, Input, message, Modal, Select } from 'antd';
import i18n from '@/i18n';
import { createApp } from '@/services/mutations';
import { notifyError } from '@/utils/notify-error';
import PlatformIcon from './platform-icon';

export interface CreateAppModalOptions {
  onCreated?: (id: number) => void | Promise<void>;
}

export const showCreateAppModal = ({
  onCreated,
}: CreateAppModalOptions = {}) => {
  let name = '';
  let platform = 'android';

  Modal.confirm({
    icon: null,
    closable: true,
    maskClosable: true,
    content: (
      <Form initialValues={{ platform }}>
        <br />
        <Form.Item label={i18n.t('create_app_modal.app_name')} name="name">
          <Input
            placeholder={i18n.t('create_app_modal.app_name_placeholder')}
            onChange={({ target }) => {
              name = target.value;
            }}
          />
        </Form.Item>
        <Form.Item
          label={i18n.t('create_app_modal.select_platform')}
          name="platform"
        >
          <Select
            onSelect={(value: string) => {
              platform = value;
            }}
            options={[
              {
                value: 'android',
                label: (
                  <>
                    <PlatformIcon platform="android" className="mr-2" /> Android
                  </>
                ),
              },
              {
                value: 'ios',
                label: (
                  <>
                    <PlatformIcon platform="ios" className="mr-2" /> iOS
                  </>
                ),
              },
            ]}
          />
        </Form.Item>
      </Form>
    ),
    async onOk() {
      const trimmedName = name.trim();
      if (!trimmedName) {
        message.warning(i18n.t('create_app_modal.app_name_required'));
        return false;
      }

      try {
        const id = await createApp({ name: trimmedName, platform });
        if (typeof id === 'number') {
          await onCreated?.(id);
        }
      } catch (error) {
        notifyError(error);
        return false;
      }
    },
  });
};
