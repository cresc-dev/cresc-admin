import { message } from 'antd';
import i18n from '@/i18n';
import type { CreateAppModalOptions } from './create-app-modal';

/** Downloads the create-app modal when it is asked for, not on first paint. */
export async function openCreateAppModal(options?: CreateAppModalOptions) {
  try {
    const { showCreateAppModal } = await import('./create-app-modal');
    showCreateAppModal(options);
  } catch {
    message.error(i18n.t('error_boundary.section_title'));
  }
}
