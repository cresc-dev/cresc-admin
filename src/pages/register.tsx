import { useMutation } from '@tanstack/react-query';
import { Button, Checkbox, Form, Input, message } from 'antd';
import { md5 } from 'hash-wasm';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { registerEmailCooldownStorageKey } from '@/constants/local-storage';
import { AuthFormShell } from '@/pages/auth/auth-form-shell';
import { api } from '@/services/api';
import { startRegisteredSession } from '@/services/auth';
import { RequestError } from '@/services/response';
import { useLocalStorageCooldown } from '@/utils/hooks';
import {
  confirmPasswordRule,
  passwordFormatRule,
} from '@/utils/password-rules';
import { readSignupSource } from '@/utils/signup-source';
import { getBrowserTimezone } from '@/utils/timezone';
import { useTurnstile } from '@/utils/turnstile';

interface RegisterFormValues {
  name: string;
  email: string;
  emailCode: string;
  pwd: string;
  pwd2: string;
  agreed: boolean;
}

const Register = () => {
  const { t } = useTranslation();
  const [form] = Form.useForm<RegisterFormValues>();
  const [loading, setLoading] = useState<boolean>(false);
  const agreed = Form.useWatch('agreed', form);
  const captcha = useTurnstile('register');

  // Only the time is stored, never the address
  const { isCoolingDown, remainingSeconds, startCooldown } =
    useLocalStorageCooldown({
      storageKey: registerEmailCooldownStorageKey,
      durationMs: 60_000,
    });
  // The request layer already shows the server's message on failure
  const { mutate: mailCode, isPending: mailingCode } = useMutation({
    mutationFn: api.sendRegisterEmailCode,
    onSuccess: () => {
      startCooldown();
      message.success(t('register.email_code_sent'));
    },
    onError: (error) => {
      if (error instanceof RequestError && error.status === 429) {
        startCooldown();
      }
    },
    // A Turnstile token is good for one request
    onSettled: captcha.reset,
  });
  async function sendCode() {
    try {
      const { email } = await form.validateFields(['email']);
      mailCode({ email: email.trim(), captchaToken: captcha.token });
    } catch {
      // The error shows under the field
    }
  }

  async function submit(values: RegisterFormValues) {
    form.setFields([{ name: 'email', errors: [] }]);
    setLoading(true);
    try {
      const { token } = await api.register({
        email: values.email.trim(),
        emailCode: values.emailCode,
        pwd: await md5(values.pwd),
        name: values.name.trim(),
        timezone: getBrowserTimezone(),
        signupSource: readSignupSource(),
      });
      startRegisteredSession(token);
    } catch (error) {
      if (error instanceof RequestError && error.status === 409) {
        form.setFields([
          {
            name: 'email',
            errors: [error.message || t('register.email_exists')],
          },
        ]);
        return;
      }

      message.error(
        error instanceof Error ? error.message : t('register.create_failed'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFormShell title={t('register.title')} slogan={t('register.slogan')}>
      <div className="-mt-3 mb-7 text-sm">
        <div className="font-medium">{t('register.eyebrow_trial')}</div>
        <div className="mt-1 text-text-tertiary text-xs">
          {[
            t('register.badge_no_card'),
            t('register.badge_activation'),
            t('register.badge_ready'),
          ].join(' · ')}
        </div>
      </div>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        scrollToFirstError
        initialValues={{ agreed: false }}
        onFinish={submit}
      >
        <Form.Item
          label={t('register.username')}
          name="name"
          hasFeedback
          rules={[
            {
              required: true,
              whitespace: true,
              message: t('register.username_required'),
            },
            { min: 2, message: t('register.username_min') },
            { max: 32, message: t('register.username_max') },
          ]}
        >
          <Input
            placeholder={t('register.username_placeholder')}
            size="large"
            autoComplete="username"
          />
        </Form.Item>
        <Form.Item
          label={t('register.email')}
          name="email"
          hasFeedback
          rules={[
            { required: true, message: t('register.email_required') },
            { type: 'email', message: t('register.email_invalid') },
          ]}
        >
          <Input
            placeholder={t('register.email_placeholder')}
            size="large"
            type="email"
            autoComplete="email"
          />
        </Form.Item>
        {captcha.widget && <Form.Item>{captcha.widget}</Form.Item>}
        <Form.Item
          label={t('register.email_code')}
          required
          extra={t('register.tip_card')}
        >
          <div className="flex gap-2">
            <Form.Item
              name="emailCode"
              noStyle
              normalize={(value?: string) =>
                (value ?? '').replace(/\D/g, '').slice(0, 6)
              }
              validateTrigger="onBlur"
              rules={[
                {
                  required: true,
                  pattern: /^\d{6}$/,
                  message: t('register.email_code_invalid'),
                },
              ]}
            >
              <Input
                className="min-w-0 flex-1"
                placeholder={t('register.email_code_placeholder')}
                size="large"
                inputMode="numeric"
                autoComplete="one-time-code"
              />
            </Form.Item>
            <Button
              className="min-w-36"
              size="large"
              onClick={sendCode}
              loading={mailingCode}
              disabled={isCoolingDown || !captcha.ready}
            >
              {isCoolingDown
                ? t('register.email_code_countdown', {
                    seconds: remainingSeconds,
                  })
                : t('register.email_code_button')}
            </Button>
          </div>
        </Form.Item>
        <Form.Item
          label={t('register.password')}
          name="pwd"
          hasFeedback
          validateTrigger="onBlur"
          rules={[
            { required: true, message: t('register.password_required') },
            passwordFormatRule(t('register.password_rules')),
          ]}
        >
          <Input
            type="password"
            placeholder={t('register.password_placeholder')}
            size="large"
            autoComplete="new-password"
          />
        </Form.Item>
        <Form.Item
          label={t('register.confirm_password')}
          name="pwd2"
          hasFeedback
          dependencies={['pwd']}
          validateTrigger="onBlur"
          rules={[
            {
              required: true,
              message: t('register.confirm_password_required'),
            },
            confirmPasswordRule({
              field: 'pwd',
              message: t('register.password_mismatch'),
              allowEmpty: true,
            }),
          ]}
        >
          <Input
            type="password"
            placeholder={t('register.confirm_password_placeholder')}
            size="large"
            autoComplete="new-password"
          />
        </Form.Item>
        <Form.Item
          name="agreed"
          valuePropName="checked"
          rules={[
            {
              validator: (_, value) =>
                value
                  ? Promise.resolve()
                  : Promise.reject(Error(t('register.agreement_required'))),
            },
          ]}
        >
          <Checkbox>
            {t('register.agreement_prefix')}{' '}
            <a
              target="_blank"
              href="https://cresc.dev/policy/"
              rel="noreferrer"
            >
              {t('register.agreement_link')}
            </a>
          </Checkbox>
        </Form.Item>
        <Form.Item className="mb-4">
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={loading}
            disabled={loading || !agreed}
            block
          >
            {t('register.create_button')}
          </Button>
        </Form.Item>
        <div className="flex justify-center gap-2 text-sm">
          <span className="text-text-secondary">
            {t('register.has_account')}
          </span>
          <Link to="/login">{t('register.login_link')}</Link>
        </div>
      </Form>
    </AuthFormShell>
  );
};

export const Component = Register;
