import { useMutation } from '@tanstack/react-query';
import { Button, Form, Input, message, Result } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/services/api';
import { notifyError } from '@/utils/notify-error';
import { useTurnstile } from '@/utils/turnstile';

export default function SendEmail() {
  const { t } = useTranslation();
  const [sent, setSent] = useState<boolean>(false);
  const captcha = useTurnstile('resetpwd');
  const { mutateAsync: sendEmail, isPending } = useMutation({
    mutationFn: (email: string) =>
      api.resetpwdSendMail({ email, captchaToken: captcha.token }),
    onSettled: () => captcha.reset(),
    onSuccess: () => {
      message.info(t('reset_password.send_success'));
    },
    // Shows its own fixed copy, so skip the global fallback toast.
    meta: { silentError: true },
    onError: (error) => {
      notifyError(error, t('reset_password.send_failed'));
    },
  });

  if (sent) {
    return (
      <Result
        status="success"
        title={t('reset_password.verification_sent')}
        subTitle={t('reset_password.verification_valid')}
      />
    );
  }
  return (
    <Form
      className="max-w-[360px]"
      layout="vertical"
      requiredMark={false}
      onFinish={async (values: { email: string }) => {
        const email = values?.email;
        await sendEmail(email);
        setSent(true);
      }}
    >
      <Form.Item
        name="email"
        label={t('reset_password.email_placeholder')}
        rules={[{ type: 'email', message: t('reset_password.email_invalid') }]}
      >
        <Input type="email" size="large" autoComplete="email" required />
      </Form.Item>
      {captcha.widget && <Form.Item>{captcha.widget}</Form.Item>}
      <Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          loading={isPending}
          disabled={!captcha.ready}
          block
        >
          {t('reset_password.send_button')}
        </Button>
      </Form.Item>
    </Form>
  );
}
