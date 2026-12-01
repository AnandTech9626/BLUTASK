import { ArrowLeft, Check, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Brand } from '../shell/Brand.jsx';
import { Badge, Button, Input } from '../ui/controls.jsx';
import { PageHeader } from '../ui/navigation.jsx';

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <main className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(21rem,2fr)_3fr]">
      <aside className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex 2xl:p-16" aria-label="About BLUTASK">
        <Brand variant="dark" compact decorative className="self-start" />
        <div className="max-w-md py-16">
          <p className="mb-5 text-xs font-bold tracking-label text-teal-bright uppercase">BLUTASK Workspace</p>
          <p className="text-4xl leading-tight font-semibold tracking-tight 2xl:text-5xl">Clear ownership.<br />Shared progress.</p>
          <p className="mt-5 leading-relaxed text-sidebar-text">Bring teams, projects and day-to-day work into one place.</p>
          <ul className="mt-9 space-y-3 border-t border-white/15 pt-6 text-sm text-sidebar-text">
            {['Coordinate teams', 'Plan projects', 'Track assigned work'].map((item) => <li key={item} className="flex items-center gap-3"><Check size={16} className="text-teal-bright" aria-hidden="true" />{item}</li>)}
          </ul>
        </div>
        <p className="text-xs text-sidebar-muted">Enterprise workspace · Design preview</p>
      </aside>
      <div className="mx-auto flex w-full max-w-login items-center px-4 py-8 sm:px-8 sm:py-12">
        <div className="w-full rounded-panel border border-line bg-surface p-6 shadow-panel sm:p-10">
          <div className="mb-5 flex flex-col items-start gap-4">
            <Link to="/" className="inline-flex items-center gap-2 rounded-control text-sm font-semibold text-primary underline-offset-4 hover:underline"><ArrowLeft size={16} aria-hidden="true" />Back to workspace</Link>
            <Brand className="w-56" />
          </div>
          <PageHeader title="Sign in to BLUTASK" description="Access your organization’s workspace." />
          <form className="mt-6 space-y-4" aria-describedby="sign-in-preview" onSubmit={(event) => event.preventDefault()}>
            <Input label="Work email" type="email" autoComplete="username" placeholder="you@company.com" />
            <div className="relative">
              <Input label="Password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" className="pr-12" />
              <Button variant="quiet" className="absolute right-1 bottom-0.5 min-h-10 min-w-10 px-2 text-muted" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
              </Button>
            </div>
            <Button type="submit" disabled className="min-h-11 w-full"><LockKeyhole size={15} aria-hidden="true" />Sign in</Button>
            <div id="sign-in-preview" className="flex flex-wrap items-center gap-2 text-sm text-muted"><Badge tone="info">Visual preview</Badge><span>Sign-in is not connected. Do not enter real credentials.</span></div>
          </form>
        </div>
      </div>
    </main>
  );
}
