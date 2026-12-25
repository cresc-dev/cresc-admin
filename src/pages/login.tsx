import { GithubOutlined } from '@ant-design/icons';
import { Button, Divider, Form, Input } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AuthFormShell } from '@/pages/auth/auth-form-shell';
import { login, loginWithOAuth, type OAuthProvider } from '@/services/auth';

interface LoginFormValues {
  email: string;
  password: string;
}

const GoogleIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 48 48"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

const Login = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<OAuthProvider | null>(
    null,
  );

  async function startOAuth(provider: OAuthProvider) {
    setOauthProvider(provider);
    try {
      await loginWithOAuth(provider);
    } catch {
      // The auth service already shows the user-facing error.
      setOauthProvider(null);
    }
  }

  async function submit(values: LoginFormValues) {
    setLoading(true);
    try {
      await login(values.email.trim(), values.password);
    } finally {
      setLoading(false);
    }
  }

  const busyElsewhere = (provider: OAuthProvider) =>
    loading || (oauthProvider !== null && oauthProvider !== provider);

  return (
    <AuthFormShell
      title={t('login.welcome_back')}
      slogan={t('login.identity_trust')}
    >
      <div className="grid gap-3">
        <Button
          size="large"
          block
          icon={<GoogleIcon />}
          loading={oauthProvider === 'google'}
          disabled={busyElsewhere('google')}
          onClick={() => void startOAuth('google')}
        >
          {oauthProvider === 'google'
            ? t('login.signing_in_google')
            : t('login.sign_in_google')}
        </Button>
        <Button
          size="large"
          block
          icon={<GithubOutlined />}
          loading={oauthProvider === 'github'}
          disabled={busyElsewhere('github')}
          onClick={() => void startOAuth('github')}
        >
          {oauthProvider === 'github'
            ? t('login.signing_in_github')
            : t('login.sign_in_github')}
        </Button>
      </div>

      <Divider plain className="my-6! text-text-tertiary! text-xs!">
        {t('login.password_login')}
      </Divider>

      <Form<LoginFormValues>
        layout="vertical"
        requiredMark={false}
        onFinish={submit}
      >
        <Form.Item
          label={t('login.email')}
          name="email"
          rules={[
            { required: true, message: t('login.email_required') },
            {
              type: 'email',
              message: t('login.email_invalid'),
            },
          ]}
        >
          <Input
            placeholder={t('login.email_placeholder')}
            size="large"
            type="email"
            autoComplete="email"
          />
        </Form.Item>
        <Form.Item
          label={t('login.password')}
          name="password"
          rules={[{ required: true, message: t('login.password_required') }]}
        >
          <Input.Password
            placeholder={t('login.password_placeholder')}
            size="large"
            autoComplete="current-password"
          />
        </Form.Item>
        <Button
          className="mt-2"
          type="primary"
          htmlType="submit"
          size="large"
          loading={loading}
          disabled={Boolean(oauthProvider)}
          block
        >
          {t('login.login_button')}
        </Button>
      </Form>

      <div className="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm">
        <Link to="/register">{t('login.create_account')}</Link>
        <Link
          className="text-text-secondary hover:text-primary"
          to="/reset-password/0"
        >
          {t('login.forgot_password')}
        </Link>
      </div>
    </AuthFormShell>
  );
};

export const Component = Login;
