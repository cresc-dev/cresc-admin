import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Checkbox,
  ConfigProvider,
  Form,
  Input,
  message,
  theme,
} from 'antd';
import { md5 } from 'hash-wasm';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { registerEmailCooldownStorageKey } from '@/constants/local-storage';
import { api } from '@/services/api';
import { startRegisteredSession } from '@/services/auth';
import { RequestError } from '@/services/response';
import { useLocalStorageCooldown } from '@/utils/hooks';
import {
  confirmPasswordRule,
  passwordFormatRule,
} from '@/utils/password-rules';
import { getBrowserTimezone } from '@/utils/timezone';
import { useTurnstile } from '@/utils/turnstile';
import { ReactComponent as Logo } from '../assets/logo.svg';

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
    <div style={style.body}>
      <div style={style.glow} />
      {/* The card is light in either theme, so its controls have to be too */}
      <ConfigProvider theme={{ algorithm: theme.defaultAlgorithm }}>
        <Form
          form={form}
          style={style.form}
          layout="vertical"
          requiredMark={false}
          scrollToFirstError
          initialValues={{ agreed: false }}
          onFinish={submit}
        >
          <div style={style.logoBlock}>
            <Logo className="mx-auto h-16 w-auto" />
            <div style={style.eyebrow}>{t('register.eyebrow_trial')}</div>
            <div style={style.title}>{t('register.title')}</div>
            <div style={style.slogan}>{t('register.slogan')}</div>
            <div style={style.badgeRow}>
              <span style={style.badge}>{t('register.badge_no_card')}</span>
              <span style={style.badge}>{t('register.badge_activation')}</span>
              <span style={style.badge}>{t('register.badge_ready')}</span>
            </div>
          </div>
          <div style={style.tipCard}>{t('register.tip_card')}</div>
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
          <Form.Item label={t('register.email_code')} required>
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
          <Form.Item style={style.submitRow}>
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
          <div style={style.footer}>
            <span style={style.footerText}>{t('register.has_account')}</span>
            <Link to="/login">{t('register.login_link')}</Link>
          </div>
        </Form>
      </ConfigProvider>
    </div>
  );
};

export const Component = Register;

const style: Record<string, CSSProperties> = {
  body: {
    position: 'relative',
    display: 'flex',
    minHeight: '100%',
    padding: '32px 16px',
    background:
      'radial-gradient(circle at top, #e9f7f2 0%, #f7f3ec 42%, #fcfbf8 100%)',
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    inset: 'auto -120px -160px auto',
    width: 320,
    height: 320,
    borderRadius: '50%',
    background:
      'radial-gradient(circle, rgba(15, 118, 110, 0.18) 0%, rgba(15, 118, 110, 0) 72%)',
    pointerEvents: 'none',
  },
  form: {
    position: 'relative',
    width: '100%',
    maxWidth: 440,
    margin: 'auto',
    padding: 28,
    borderRadius: 24,
    border: '1px solid rgba(15, 23, 42, 0.08)',
    background: 'rgba(255, 255, 255, 0.94)',
    boxShadow: '0 24px 64px rgba(15, 23, 42, 0.10)',
    backdropFilter: 'blur(12px)',
  },
  logoBlock: {
    textAlign: 'center',
    marginBottom: 24,
  },
  eyebrow: {
    marginTop: 18,
    color: '#0f766e',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 10,
    color: '#0f172a',
    fontSize: 30,
    fontWeight: 700,
    lineHeight: 1.15,
  },
  slogan: {
    marginTop: 12,
    color: '#475569',
    fontSize: 15,
    lineHeight: 1.6,
  },
  badgeRow: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  badge: {
    padding: '6px 10px',
    borderRadius: 999,
    background: '#ecfdf5',
    color: '#0f766e',
    fontSize: 12,
    fontWeight: 600,
  },
  tipCard: {
    marginBottom: 20,
    padding: '12px 14px',
    borderRadius: 14,
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    color: '#475569',
    fontSize: 13,
    lineHeight: 1.6,
  },
  submitRow: {
    marginTop: 8,
    marginBottom: 16,
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    color: '#64748b',
    fontSize: 14,
  },
  footerText: {
    color: '#64748b',
  },
};
