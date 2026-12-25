import type { ReactNode } from 'react';

/** Frame of the sign-up page: title and slogan on top, the form as children. */
export function AuthFormShell({
  title,
  slogan,
  children,
}: {
  title: ReactNode;
  slogan: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[360px] py-8 md:py-16">
      <h1 className="m-0 font-semibold text-[28px] text-text leading-tight">
        {title}
      </h1>
      <p className="mt-2 mb-8 text-text-secondary">{slogan}</p>
      {children}
    </div>
  );
}
