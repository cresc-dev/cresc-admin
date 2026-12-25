import { message } from 'antd';
import { type ComponentType, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A modal downloaded the first time it opens, kept out of the initial bundle.
 * It stays mounted afterwards, so its open/close animation is unchanged. A
 * failed download shows a message and closes the modal; the page keeps working.
 */
export function lazyModal<P extends { open: boolean; onClose: () => void }>(
  load: () => Promise<ComponentType<P>>,
) {
  return function LazyModal(props: P) {
    const { t } = useTranslation();
    const { open, onClose } = props;
    const [Loaded, setLoaded] = useState<ComponentType<P> | null>(null);

    useEffect(() => {
      if (!open || Loaded) {
        return;
      }
      let active = true;
      load().then(
        (component) => {
          if (active) {
            setLoaded(() => component);
          }
        },
        () => {
          if (active) {
            message.error(t('error_boundary.section_title'));
            onClose();
          }
        },
      );
      return () => {
        active = false;
      };
    }, [open, Loaded, onClose, t]);

    return Loaded ? <Loaded {...props} /> : null;
  };
}
